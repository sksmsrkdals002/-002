import type { BulletPatternDef, SpawnWave } from '../bullet/BasicPatterns';
import type { HitboxShape } from './PatternEditorState';

interface LiveBullet {
  x: number; y: number;
  vx: number; vy: number;
  radius: number; color: string; bounces: number;
}

const W = 480, H = 480;

export class PreviewEngine {
  private ctx:      CanvasRenderingContext2D;
  private rafId?:  number;
  private running  = false;
  private startTs  = 0;
  private bullets: LiveBullet[] = [];
  private pending: SpawnWave[]  = [];
  private soulX = W / 2;
  private soulY = H / 2;
  private keys  = new Set<string>();
  private onTimeUpdate?: (t: number) => void;
  private bgImage: HTMLImageElement | null = null;
  private hitboxShapes: HitboxShape[] = [];

  constructor(
    canvas: HTMLCanvasElement,
    private readonly hbCanvas: HTMLCanvasElement,
  ) {
    this.ctx = canvas.getContext('2d')!;
    this.setupInput();
    this.drawIdle();
  }

  setBackground(img: HTMLImageElement | null): void { this.bgImage = img; }
  setHitboxShapes(shapes: HitboxShape[]): void { this.hitboxShapes = shapes; this.redrawHitboxOverlay(); }
  onTime(cb: (t: number) => void): void { this.onTimeUpdate = cb; }

  start(pattern: BulletPatternDef): void {
    this.stop();
    this.bullets  = [];
    this.pending  = [...pattern.waves].sort((a, b) => a.at - b.at);
    this.running  = true;
    this.startTs  = performance.now();
    this.soulX    = W / 2;
    this.soulY    = H / 2;
    this.rafId    = requestAnimationFrame(t => this.loop(t, pattern.duration));
  }

  stop(): void {
    this.running = false;
    if (this.rafId !== undefined) { cancelAnimationFrame(this.rafId); this.rafId = undefined; }
    this.drawIdle();
  }

  get isRunning(): boolean { return this.running; }

  // ── Loop ────────────────────────────────────────────────────────────────

  private loop(now: number, duration: number): void {
    if (!this.running) return;
    const elapsed = now - this.startTs;
    if (elapsed >= duration) { this.stop(); return; }

    this.onTimeUpdate?.(elapsed / 1000);
    this.spawnPending(elapsed);
    this.moveSoul();
    this.moveBullets();
    this.draw(elapsed, duration);
    this.rafId = requestAnimationFrame(t => this.loop(t, duration));
  }

  private spawnPending(elapsed: number): void {
    while (this.pending.length && this.pending[0].at <= elapsed) {
      this.executeWave(this.pending.shift()!);
    }
  }

  private executeWave(wave: SpawnWave): void {
    const cx = W / 2, cy = H / 2;
    const BASE = W / 2;
    const push = (x: number, y: number, vx: number, vy: number) => {
      const dist  = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);
      const scale = dist > 0 ? dist / BASE : 1;
      this.bullets.push({ x, y, vx: vx * scale, vy: vy * scale, radius: wave.size ?? 7, color: wave.color ?? '#ff4444', bounces: wave.bounces ?? 0 });
    };

    switch (wave.type) {
      case 'radial': {
        const n = wave.count ?? 8;
        const off = (wave.angleOffset ?? 0) * Math.PI / 180;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + off;
          push(cx, cy, Math.cos(a) * wave.speed, Math.sin(a) * wave.speed);
        }
        break;
      }
      case 'linear': {
        const rows = wave.rows ?? 4, gap = wave.gap ?? 55;
        const sy0  = cy - (rows - 1) * gap / 2;
        for (let r = 0; r < rows; r++) {
          const vx = wave.fromRight ? -wave.speed : wave.speed;
          const sx = wave.fromRight ? W + 10 : -10;
          push(sx, sy0 + r * gap, vx, 0);
        }
        break;
      }
      case 'aimed': {
        const baseAngle = wave.angle !== undefined
          ? wave.angle * Math.PI / 180
          : Math.atan2(this.soulY - cy, this.soulX - cx);
        const spread = (wave.spread ?? 0) * Math.PI / 180;
        const n      = wave.count ?? 1;
        for (let i = 0; i < n; i++) {
          const a  = baseAngle - spread / 2 + (n > 1 ? (i / (n - 1)) * spread : 0);
          const da = a + Math.PI;
          const sx = Math.max(0, Math.min(W, cx + Math.cos(da) * 999));
          const sy = Math.max(0, Math.min(H, cy + Math.sin(da) * 999));
          push(sx, sy, Math.cos(a) * wave.speed, Math.sin(a) * wave.speed);
        }
        break;
      }
      case 'wall': {
        const n = wave.count ?? 10, gapAt = wave.gapAt ?? Math.floor(n / 2), gs = wave.gapSize ?? 2;
        for (let i = 0; i < n; i++) {
          if (i >= gapAt && i < gapAt + gs) continue;
          const vx = wave.fromRight ? -wave.speed : wave.speed;
          const sx = wave.fromRight ? W + 10 : -10;
          push(sx, (i / (n - 1)) * (H - 20) + 10, vx, 0);
        }
        break;
      }
      case 'random': {
        const n = wave.count ?? 5;
        for (let i = 0; i < n; i++) {
          const side = Math.floor(Math.random() * 4);
          let x = 0, y = 0, vx = 0, vy = 0;
          if      (side === 0) { x = Math.random() * W; y = -10; vy = wave.speed; vx = (Math.random() - .5) * wave.speed * .5; }
          else if (side === 1) { x = W + 10; y = Math.random() * H; vx = -wave.speed; vy = (Math.random() - .5) * wave.speed * .5; }
          else if (side === 2) { x = Math.random() * W; y = H + 10; vy = -wave.speed; vx = (Math.random() - .5) * wave.speed * .5; }
          else                  { x = -10; y = Math.random() * H; vx = wave.speed; vy = (Math.random() - .5) * wave.speed * .5; }
          push(x, y, vx, vy);
        }
        break;
      }
    }
  }

  private moveSoul(): void {
    const spd = 3.2, r = 6;
    if (this.keys.has('ArrowLeft')  || this.keys.has('a')) this.soulX = Math.max(r, this.soulX - spd);
    if (this.keys.has('ArrowRight') || this.keys.has('d')) this.soulX = Math.min(W - r, this.soulX + spd);
    if (this.keys.has('ArrowUp')    || this.keys.has('w')) this.soulY = Math.max(r, this.soulY - spd);
    if (this.keys.has('ArrowDown')  || this.keys.has('s')) this.soulY = Math.min(H - r, this.soulY + spd);
  }

  private moveBullets(): void {
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.x += b.vx; b.y += b.vy;
      if (b.bounces > 0) {
        if (b.x < b.radius || b.x > W - b.radius) { b.vx *= -1; b.bounces--; }
        if (b.y < b.radius || b.y > H - b.radius) { b.vy *= -1; b.bounces--; }
      } else if (b.x < -30 || b.x > W + 30 || b.y < -30 || b.y > H + 30) {
        this.bullets.splice(i, 1);
      }
    }
  }

  // ── Drawing ──────────────────────────────────────────────────────────────

  private draw(elapsed: number, duration: number): void {
    const ctx = this.ctx;
    if (this.bgImage) {
      ctx.drawImage(this.bgImage, 0, 0, W, H);
      ctx.fillStyle = 'rgba(10,10,26,0.55)';
      ctx.fillRect(0, 0, W, H);
    } else {
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, W, H);
    }

    ctx.strokeStyle = '#2a2a6a'; ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, W - 4, H - 4);

    for (const b of this.bullets) {
      ctx.beginPath(); ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
      ctx.fillStyle = b.color; ctx.shadowColor = b.color; ctx.shadowBlur = 6;
      ctx.fill();
    }
    ctx.shadowBlur = 0;

    // Soul
    ctx.beginPath(); ctx.arc(this.soulX, this.soulY, 14, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(100,160,255,0.15)'; ctx.fill();
    ctx.save(); ctx.translate(this.soulX, this.soulY); ctx.scale(1.0, 1.0);
    ctx.beginPath();
    ctx.moveTo(0, 10); ctx.bezierCurveTo(-12, -2, -14, -14, 0, -8); ctx.bezierCurveTo(14, -14, 12, -2, 0, 10);
    ctx.fillStyle = '#ff4466'; ctx.shadowColor = '#ff4466'; ctx.shadowBlur = 14; ctx.fill(); ctx.restore();
    ctx.shadowBlur = 0;

    // Timer bar
    const pct = Math.max(0, 1 - elapsed / duration);
    ctx.fillStyle = '#1a1a3a'; ctx.fillRect(0, 0, W, 5);
    ctx.fillStyle = pct > 0.3 ? '#44ff88' : '#ff4444';
    ctx.fillRect(0, 0, W * pct, 5);
  }

  private drawIdle(): void {
    const ctx = this.ctx;
    ctx.fillStyle = '#0a0a1a'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#2a2a6a'; ctx.lineWidth = 2; ctx.strokeRect(2, 2, W - 4, H - 4);
    ctx.fillStyle = '#444466'; ctx.font = '14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('▶ 미리보기를 눌러 패턴을 확인하세요', W / 2, H / 2);
    ctx.textAlign = 'left';
  }

  // ── Hitbox overlay canvas ────────────────────────────────────────────────

  redrawHitboxOverlay(): void {
    const hbCtx = this.hbCanvas.getContext('2d')!;
    hbCtx.clearRect(0, 0, W, H);
    for (const sh of this.hitboxShapes) {
      hbCtx.fillStyle   = 'rgba(255,80,80,0.35)';
      hbCtx.strokeStyle = '#ff5050';
      hbCtx.lineWidth   = 1.5;
      if (sh.type === 'circle') {
        hbCtx.beginPath(); hbCtx.arc(sh.x, sh.y, sh.r!, 0, Math.PI * 2);
        hbCtx.fill(); hbCtx.stroke();
      } else {
        hbCtx.fillRect(sh.x - sh.w! / 2, sh.y - sh.h! / 2, sh.w!, sh.h!);
        hbCtx.strokeRect(sh.x - sh.w! / 2, sh.y - sh.h! / 2, sh.w!, sh.h!);
      }
    }
  }

  // ── Input ────────────────────────────────────────────────────────────────

  private setupInput(): void {
    window.addEventListener('keydown', e => { this.keys.add(e.key); });
    window.addEventListener('keyup',   e => { this.keys.delete(e.key); });
  }
}
