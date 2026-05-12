import { PreviewEngine }    from './PreviewEngine';
import { HitboxPainter }    from './HitboxPainter';
import { TimelineRenderer } from './TimelineRenderer';
import { WavePropsPanel }   from './WavePropsPanel';
import { defaultPattern, defaultWave } from './PatternEditorState';
import type { HitboxShape }  from './PatternEditorState';
import type { BulletPatternDef } from '../bullet/BasicPatterns';

// ── State ──────────────────────────────────────────────────────────────────
let pattern: BulletPatternDef = defaultPattern();
let selectedIdx: number | null = null;
let hitboxShapes: HitboxShape[] = [];

// ── DOM refs ───────────────────────────────────────────────────────────────
const $ = (id: string) => document.getElementById(id)!;
const previewCanvas  = $('preview-canvas')  as HTMLCanvasElement;
const hitboxCanvas   = $('hitbox-canvas')   as HTMLCanvasElement;
const timelineCanvas = $('timeline-canvas') as HTMLCanvasElement;
const waveListEl     = $('wave-list');
const wavePropsEl    = $('wave-props');

// ── Engines ────────────────────────────────────────────────────────────────
const preview   = new PreviewEngine(previewCanvas, hitboxCanvas);
const timeline  = new TimelineRenderer(timelineCanvas);
const propsPanel = new WavePropsPanel(wavePropsEl, _wave => {
  redrawTimeline();
  renderWaveList();
});

function showWaveProps(wave: ReturnType<typeof defaultWave> | null): void {
  propsPanel.render(wave);
  if (wave?.type === 'aimed') propsPanel.wireAngleDial(wave);
}

preview.onTime(t => {
  ($('preview-time') as HTMLElement).textContent = t.toFixed(1) + 's';
  timeline.setTime(t);
  redrawTimeline();
});

// ── Metadata inputs ────────────────────────────────────────────────────────
['pat-id', 'pat-name', 'pat-duration'].forEach(id => {
  $(id).addEventListener('change', () => {
    pattern.id       = ($('pat-id')       as HTMLInputElement).value;
    pattern.name     = ($('pat-name')     as HTMLInputElement).value;
    pattern.duration = Number(($('pat-duration') as HTMLInputElement).value);
    redrawTimeline();
  });
});

// ── Wave list ──────────────────────────────────────────────────────────────
function renderWaveList(): void {
  waveListEl.innerHTML = '';
  pattern.waves.forEach((w, i) => {
    const li = document.createElement('li');
    li.className = `wave-item${i === selectedIdx ? ' selected' : ''}`;
    li.innerHTML = `
      <span class="wave-badge" style="background:${typeColor(w.type)}">${w.type[0].toUpperCase()}</span>
      <span class="wave-label">${w.type} @ ${w.at}ms</span>
      <button class="wave-del" data-idx="${i}" title="삭제">✕</button>`;
    li.addEventListener('click', e => {
      if ((e.target as HTMLElement).classList.contains('wave-del')) return;
      selectedIdx = i;
      renderWaveList();
      showWaveProps(pattern.waves[i]);
      redrawTimeline();
    });
    li.querySelector('.wave-del')!.addEventListener('click', () => {
      pattern.waves.splice(i, 1);
      if (selectedIdx === i) { selectedIdx = null; showWaveProps(null); }
      else if (selectedIdx !== null && selectedIdx > i) selectedIdx--;
      renderWaveList();
      redrawTimeline();
    });
    waveListEl.appendChild(li);
  });
}

$('btn-add-wave').addEventListener('click', () => {
  const w = defaultWave();
  pattern.waves.push(w);
  pattern.waves.sort((a, b) => a.at - b.at);
  selectedIdx = pattern.waves.indexOf(w);
  renderWaveList();
  showWaveProps(w);
  redrawTimeline();
});

// ── Preview ────────────────────────────────────────────────────────────────
$('btn-play').addEventListener('click', () => {
  preview.start(pattern);
  ($('btn-play')  as HTMLButtonElement).disabled = true;
  ($('btn-stop')  as HTMLButtonElement).disabled = false;
});

$('btn-stop').addEventListener('click', () => {
  preview.stop();
  ($('btn-play')  as HTMLButtonElement).disabled = false;
  ($('btn-stop')  as HTMLButtonElement).disabled = true;
});

// ── Timeline click to select wave ─────────────────────────────────────────
timelineCanvas.addEventListener('click', e => {
  const r   = timelineCanvas.getBoundingClientRect();
  const cx  = (e.clientX - r.left) * (timelineCanvas.width / r.width);
  const ms  = (cx / timelineCanvas.width) * pattern.duration;
  let closest = -1, minDist = Infinity;
  pattern.waves.forEach((w, i) => {
    const d = Math.abs(w.at - ms);
    if (d < minDist) { minDist = d; closest = i; }
  });
  if (closest >= 0 && minDist < pattern.duration * 0.04) {
    selectedIdx = closest;
    renderWaveList();
    showWaveProps(pattern.waves[closest]);
    redrawTimeline();
  }
});

// ── Hitbox painter ─────────────────────────────────────────────────────────
const painter = new HitboxPainter(hitboxCanvas, hitboxShapes, () => {
  preview.setHitboxShapes(hitboxShapes);
});

document.querySelectorAll<HTMLButtonElement>('.tool-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    painter.setTool(btn.dataset['tool'] as any);
  });
});

const hbSizeInput = $('hb-size') as HTMLInputElement;
hbSizeInput.addEventListener('input', () => {
  ($('hb-size-val') as HTMLElement).textContent = hbSizeInput.value;
  painter.setSize(Number(hbSizeInput.value));
});

$('btn-clear-hb').addEventListener('click', () => {
  hitboxShapes.length = 0;
  preview.setHitboxShapes(hitboxShapes);
});

// ── Background image ───────────────────────────────────────────────────────
($('bg-upload') as HTMLInputElement).addEventListener('change', e => {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (!file) return;
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => { preview.setBackground(img); };
  img.src = url;
});

$('btn-clear-bg').addEventListener('click', () => preview.setBackground(null));

// ── Export / Import JSON ───────────────────────────────────────────────────
$('btn-export').addEventListener('click', () => {
  const exportData = {
    pattern,
    hitboxShapes,
  };
  const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
  const a    = document.createElement('a');
  a.href     = URL.createObjectURL(blob);
  a.download = `${pattern.id}.json`;
  a.click();
});

$('btn-import-json').addEventListener('click', () => ($('import-json-file') as HTMLInputElement).click());

($('import-json-file') as HTMLInputElement).addEventListener('change', e => {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    try {
      const data = JSON.parse(ev.target!.result as string);
      if (data.pattern) {
        pattern = data.pattern;
        hitboxShapes.length = 0;
        if (data.hitboxShapes) hitboxShapes.push(...data.hitboxShapes);
        selectedIdx = null;
        syncMetaInputs();
        renderWaveList();
        showWaveProps(null);
        preview.setHitboxShapes(hitboxShapes);
        redrawTimeline();
      }
    } catch { alert('JSON 파싱 실패'); }
  };
  reader.readAsText(file);
});

// ── Helpers ────────────────────────────────────────────────────────────────
function redrawTimeline(): void { timeline.draw(pattern, selectedIdx); }

function syncMetaInputs(): void {
  ($('pat-id')       as HTMLInputElement).value = pattern.id;
  ($('pat-name')     as HTMLInputElement).value = pattern.name;
  ($('pat-duration') as HTMLInputElement).value = String(pattern.duration);
}

function typeColor(t: string): string {
  return { aimed:'#ff6666', radial:'#cc66ff', linear:'#ffaa44', wall:'#4488ff', random:'#44ffaa' }[t] ?? '#888';
}

// ── Init ───────────────────────────────────────────────────────────────────
renderWaveList();
redrawTimeline();
