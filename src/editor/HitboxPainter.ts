import type { HitboxShape } from './PatternEditorState';

type Tool = 'circle' | 'rect' | 'erase';

export class HitboxPainter {
  private tool:    Tool   = 'circle';
  private size     = 16;
  private painting = false;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly shapes: HitboxShape[],
    private readonly onChange: () => void,
  ) {
    canvas.addEventListener('mousedown', e => { this.painting = true; this.handle(e); });
    canvas.addEventListener('mousemove', e => { if (this.painting) this.handle(e); });
    canvas.addEventListener('mouseup',   () => { this.painting = false; });
    canvas.addEventListener('mouseleave',() => { this.painting = false; });

    canvas.addEventListener('touchstart', e => { e.preventDefault(); this.painting = true; this.handleTouch(e); }, { passive: false });
    canvas.addEventListener('touchmove',  e => { e.preventDefault(); if (this.painting) this.handleTouch(e); }, { passive: false });
    canvas.addEventListener('touchend',   () => { this.painting = false; });
  }

  setTool(t: Tool): void { this.tool = t; }
  setSize(s: number): void { this.size = s; }

  private pos(e: MouseEvent): { x: number; y: number } {
    const r = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width  / r.width;
    const scaleY = this.canvas.height / r.height;
    return { x: (e.clientX - r.left) * scaleX, y: (e.clientY - r.top) * scaleY };
  }

  private handleTouch(e: TouchEvent): void {
    const t = e.touches[0];
    const r = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width  / r.width;
    const scaleY = this.canvas.height / r.height;
    this.apply((t.clientX - r.left) * scaleX, (t.clientY - r.top) * scaleY);
  }

  private handle(e: MouseEvent): void {
    const { x, y } = this.pos(e);
    this.apply(x, y);
  }

  private apply(x: number, y: number): void {
    if (this.tool === 'erase') {
      for (let i = this.shapes.length - 1; i >= 0; i--) {
        const sh = this.shapes[i];
        if (sh.type === 'circle') {
          const dx = x - sh.x, dy = y - sh.y;
          if (Math.sqrt(dx * dx + dy * dy) < sh.r! + this.size / 2) { this.shapes.splice(i, 1); }
        } else {
          if (x >= sh.x - sh.w! / 2 && x <= sh.x + sh.w! / 2 &&
              y >= sh.y - sh.h! / 2 && y <= sh.y + sh.h! / 2) { this.shapes.splice(i, 1); }
        }
      }
    } else if (this.tool === 'circle') {
      this.shapes.push({ type: 'circle', x, y, r: this.size / 2 });
    } else {
      this.shapes.push({ type: 'rect', x, y, w: this.size, h: this.size });
    }
    this.onChange();
  }
}
