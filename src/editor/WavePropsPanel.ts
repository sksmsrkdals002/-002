import type { SpawnWave } from '../bullet/BasicPatterns';
import { WAVE_TYPE_OPTIONS } from './PatternEditorState';

export class WavePropsPanel {
  constructor(
    private readonly container: HTMLElement,
    private readonly onChange: (wave: SpawnWave) => void,
  ) {}

  render(wave: SpawnWave | null): void {
    if (!wave) { this.container.innerHTML = '<div class="no-select">웨이브를 선택하세요</div>'; return; }

    this.container.innerHTML = `
      <div class="prop-grid">
        ${this.row('시작 시간 (ms)', 'prop-at',    'number', wave.at,    100, 50)}
        ${this.row('타입',          'prop-type',  'select', wave.type)}
        ${this.row('속도',          'prop-speed', 'number', wave.speed, 0.1, 0.5)}
        ${this.row('색상',          'prop-color', 'color',  wave.color ?? '#ff4444')}
        ${this.row('크기',          'prop-size',  'number', wave.size  ?? 7, 1, 1)}
        ${this.row('개수',          'prop-count', 'number', wave.count ?? 1, 1, 1)}
        ${this.sectionTitle('타입별 옵션')}
        ${this.typeFields(wave)}
      </div>`;

    // Populate select
    const sel = this.container.querySelector<HTMLSelectElement>('#prop-type')!;
    WAVE_TYPE_OPTIONS.forEach(t => {
      const opt = document.createElement('option');
      opt.value = t; opt.textContent = t;
      if (t === wave.type) opt.selected = true;
      sel.appendChild(opt);
    });

    this.container.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[data-key]').forEach(el => {
      el.addEventListener('change', () => {
        const key = (el as HTMLElement).dataset['key'] as keyof SpawnWave;
        const raw = (el as HTMLInputElement).type === 'color'
          ? (el as HTMLInputElement).value
          : el.tagName === 'SELECT'
            ? (el as HTMLSelectElement).value
            : Number((el as HTMLInputElement).value);
        (wave as any)[key] = raw;
        this.onChange(wave);
        // Re-render if type changed (show/hide type-specific fields)
        if (key === 'type') this.render(wave);
      });
    });
  }

  private row(label: string, id: string, type: string, value: any, _min?: number, _step?: number): string {
    if (type === 'select') return `
      <label class="prop-row"><span>${label}</span>
        <select id="${id}" data-key="${id.replace('prop-', '')}"></select>
      </label>`;
    if (type === 'color') return `
      <label class="prop-row"><span>${label}</span>
        <input id="${id}" type="color" value="${value ?? '#ff4444'}" data-key="${id.replace('prop-', '')}" />
      </label>`;
    return `
      <label class="prop-row"><span>${label}</span>
        <input id="${id}" type="number" value="${value ?? 0}"
          step="${_step ?? 1}" min="${_min ?? 0}"
          data-key="${id.replace('prop-', '')}" />
      </label>`;
  }

  private sectionTitle(t: string): string {
    return `<div class="prop-section-title">${t}</div>`;
  }

  private typeFields(wave: SpawnWave): string {
    switch (wave.type) {
      case 'radial':  return this.row('각도 오프셋(°)', 'prop-angleOffset', 'number', wave.angleOffset ?? 0, 0, 5);
      case 'linear':  return `
        ${this.row('행 수',   'prop-rows',      'number', wave.rows ?? 4,  1, 1)}
        ${this.row('간격(px)','prop-gap',       'number', wave.gap  ?? 55, 5, 5)}
        ${this.checkRow('오른쪽→왼쪽', 'prop-fromRight', wave.fromRight ?? false)}`;
      case 'aimed':   return `
        ${this.angleDial('발사 각도(°)', 'prop-angle', wave.angle)}
        ${this.row('퍼짐(°)', 'prop-spread', 'number', wave.spread ?? 0, 0, 5)}
        ${this.row('탄 개수', 'prop-count',  'number', wave.count  ?? 1, 1, 1)}`;
      case 'wall':    return `
        ${this.row('탄 개수',   'prop-count',   'number', wave.count   ?? 10, 1, 1)}
        ${this.row('갭 시작',   'prop-gapAt',   'number', wave.gapAt   ?? 4,  0, 1)}
        ${this.row('갭 크기',   'prop-gapSize', 'number', wave.gapSize ?? 2,  1, 1)}
        ${this.checkRow('오른쪽→왼쪽', 'prop-fromRight', wave.fromRight ?? false)}`;
      case 'random':  return this.row('탄 개수', 'prop-count', 'number', wave.count ?? 5, 1, 1);
      default:        return '';
    }
  }

  private checkRow(label: string, id: string, checked: boolean): string {
    return `<label class="prop-row check-row"><span>${label}</span>
      <input id="${id}" type="checkbox" ${checked ? 'checked' : ''} data-key="${id.replace('prop-', '')}" />
    </label>`;
  }

  private angleDial(label: string, id: string, value: number | undefined): string {
    const hasFixed = value !== undefined;
    const deg      = value ?? 180;
    return `
      <div class="prop-section-title">${label}</div>
      <label class="prop-row check-row">
        <span>고정 각도 사용</span>
        <input id="${id}-enable" type="checkbox" ${hasFixed ? 'checked' : ''} />
      </label>
      <div id="${id}-wrap" class="angle-wrap" ${hasFixed ? '' : 'style="opacity:0.3;pointer-events:none"'}>
        <canvas id="${id}-dial" width="80" height="80" class="angle-dial"></canvas>
        <div class="angle-inputs">
          <input id="${id}" type="number" value="${deg}" min="0" max="359" step="1"
            data-key="${id.replace('prop-', '')}" ${hasFixed ? '' : 'disabled'} />
          <span class="angle-unit">°</span>
          <div class="angle-hint">0=우 90=하 180=좌 270=상</div>
        </div>
      </div>`;
  }

  // call after render() to wire up the dial canvas
  wireAngleDial(wave: SpawnWave): void {
    const wrap   = document.getElementById('prop-angle-wrap');
    const canvas = document.getElementById('prop-angle-dial') as HTMLCanvasElement | null;
    const input  = document.getElementById('prop-angle')      as HTMLInputElement  | null;
    const enable = document.getElementById('prop-angle-enable') as HTMLInputElement | null;
    if (!canvas || !input || !enable || !wrap) return;

    const ctx = canvas.getContext('2d')!;
    const drawDial = (deg: number) => {
      const W = 80, H = 80, cx = W/2, cy = H/2, R = 30;
      ctx.clearRect(0, 0, W, H);
      // bg circle
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI*2);
      ctx.strokeStyle = '#2a2a5a'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#0d0d22'; ctx.fill();
      // cardinal marks
      ctx.fillStyle = '#333366'; ctx.font = '8px monospace'; ctx.textAlign = 'center';
      ctx.fillText('우', cx + R + 8, cy + 3);
      ctx.fillText('하', cx, cy + R + 10);
      ctx.fillText('좌', cx - R - 8, cy + 3);
      ctx.fillText('상', cx, cy - R - 4);
      // direction arrow
      const rad = deg * Math.PI / 180;
      const ax  = cx + Math.cos(rad) * R;
      const ay  = cy + Math.sin(rad) * R;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(ax, ay);
      ctx.strokeStyle = '#ffdd00'; ctx.lineWidth = 2.5;
      ctx.shadowColor = '#ffdd00'; ctx.shadowBlur = 8; ctx.stroke(); ctx.shadowBlur = 0;
      // center dot
      ctx.beginPath(); ctx.arc(cx, cy, 3, 0, Math.PI*2);
      ctx.fillStyle = '#ffdd00'; ctx.fill();
    };

    drawDial(Number(input.value));

    // Drag on dial canvas to set angle
    let dragging = false;
    const setFromMouse = (e: MouseEvent) => {
      const r   = canvas.getBoundingClientRect();
      const dx  = (e.clientX - r.left) - 40;
      const dy  = (e.clientY - r.top)  - 40;
      const deg = Math.round(Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360;
      input.value    = String(deg);
      wave.angle     = deg;
      drawDial(deg);
      this.onChange(wave);
    };
    canvas.addEventListener('mousedown', e => { dragging = true; setFromMouse(e); });
    window.addEventListener('mousemove', e => { if (dragging) setFromMouse(e); });
    window.addEventListener('mouseup',   () => { dragging = false; });

    // Number input → update dial
    input.addEventListener('input', () => {
      const deg = ((Number(input.value) % 360) + 360) % 360;
      wave.angle = deg; drawDial(deg); this.onChange(wave);
    });

    // Enable toggle
    enable.addEventListener('change', () => {
      if (enable.checked) {
        wave.angle     = Number(input.value);
        input.disabled = false;
        (wrap as HTMLElement).style.opacity        = '1';
        (wrap as HTMLElement).style.pointerEvents  = 'auto';
      } else {
        delete (wave as any).angle;
        input.disabled = true;
        (wrap as HTMLElement).style.opacity        = '0.3';
        (wrap as HTMLElement).style.pointerEvents  = 'none';
      }
      this.onChange(wave);
    });
  }
}
