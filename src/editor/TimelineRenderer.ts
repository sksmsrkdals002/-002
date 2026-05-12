import type { BulletPatternDef } from '../bullet/BasicPatterns';

const W = 480, H = 60;
const COLORS: Record<string, string> = {
  aimed: '#ff6666', radial: '#cc66ff', linear: '#ffaa44',
  wall: '#4488ff', random: '#44ffaa',
};

export class TimelineRenderer {
  private ctx: CanvasRenderingContext2D;
  private currentTime = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
  }

  setTime(t: number): void { this.currentTime = t; }

  draw(pattern: BulletPatternDef, selectedIdx: number | null): void {
    const ctx  = this.ctx;
    const dur  = pattern.duration;

    ctx.fillStyle = '#0d0d20';
    ctx.fillRect(0, 0, W, H);

    // Grid lines every 500ms
    ctx.strokeStyle = '#22224a'; ctx.lineWidth = 1;
    for (let ms = 0; ms <= dur; ms += 500) {
      const x = (ms / dur) * W;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }

    // Second labels
    ctx.fillStyle = '#555588'; ctx.font = '9px monospace';
    for (let ms = 0; ms <= dur; ms += 1000) {
      ctx.fillText(`${ms / 1000}s`, (ms / dur) * W + 2, H - 4);
    }

    // Wave ticks
    pattern.waves.forEach((w, i) => {
      const x   = (w.at / dur) * W;
      const col = COLORS[w.type] ?? '#ffffff';
      ctx.fillStyle = (i === selectedIdx) ? '#ffffff' : col;
      ctx.fillRect(x - 2, 8, 4, H - 24);
      ctx.fillStyle = col + 'cc';
      ctx.font = '8px monospace';
      ctx.fillText(w.type[0].toUpperCase(), x - 3, 8);
    });

    // Playhead
    const px = (this.currentTime / (dur / 1000)) * W;
    ctx.strokeStyle = '#ffffff88'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, H); ctx.stroke();
  }
}
