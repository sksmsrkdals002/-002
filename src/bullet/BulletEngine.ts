import { PlayerSoul } from './PlayerSoul';
import { getPattern, type BulletPatternDef, type SpawnWave } from './BasicPatterns';

interface Bullet {
  x: number; y: number;
  vx: number; vy: number;
  radius: number;
  color: string;
  bounces: number;
}

interface WarnMarker {
  x: number; y: number;
  color: string;
  warnColor: string; // color of the warning marker itself
  radius: number;
  spawnAt: number;
  warnMs: number;
}

/**
 * Canvas-based bullet-hell dodge phase.
 * Called by BattleManager during enemy turn.
 * Returns a Promise<number> — the number of times the player was hit.
 */
export class BulletEngine {
  static readonly W = 480;
  static readonly H = 480;

  private canvas: HTMLCanvasElement;
  private ctx:    CanvasRenderingContext2D;
  private soul:   PlayerSoul;

  private bullets:  Bullet[]       = [];
  private markers:  WarnMarker[]   = [];
  private running   = false;
  private startTime = 0;
  private hits      = 0;
  private duration  = 4000;
  private pattern!: BulletPatternDef;
  private pendingWaves:  SpawnWave[] = [];
  private pendingWarn:   SpawnWave[] = []; // copy shifted 600ms earlier
  private resolve?: (hits: number) => void;
  private rafId?:   number;
  private readonly GRACE        = 700;
  private readonly WARN_MS      = 600;  // border types
  private readonly WARN_MS_CTR  = 1500; // radial (center spawn)

  constructor(canvas: HTMLCanvasElement, soulHitboxScale = 1.0) {
    this.canvas         = canvas;
    this.canvas.width   = BulletEngine.W;
    this.canvas.height  = BulletEngine.H;
    this.ctx            = canvas.getContext('2d')!;
    this.soul           = new PlayerSoul(BulletEngine.W / 2, BulletEngine.H / 2, soulHitboxScale);
    this.setupInput();
  }

  /** Start a pattern. Returns total hit count when finished. */
  run(patternId: string): Promise<number> {
    this.pattern = getPattern(patternId);
    return new Promise(res => {
      this.resolve = res;
      this.showPatternWarning(this.pattern.name, () => this.startLoop());
    });
  }

  private showPatternWarning(patternName: string, onDone: () => void): void {
    const W = BulletEngine.W, H = BulletEngine.H;
    const ctx = this.ctx;
    const WARN_TOTAL = 2000; // ms
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed  = now - start;
      const progress = Math.min(elapsed / WARN_TOTAL, 1);
      const countdown = Math.ceil((WARN_TOTAL - elapsed) / 1000);
      const flash = Math.abs(Math.sin(elapsed / 180));

      // Background
      ctx.fillStyle = '#0a0a1a';
      ctx.fillRect(0, 0, W, H);

      // Red vignette overlay
      const vigAlpha = 0.25 + 0.2 * flash;
      const grad = ctx.createRadialGradient(W/2, H/2, H*0.2, W/2, H/2, H*0.85);
      grad.addColorStop(0, `rgba(180,0,0,0)`);
      grad.addColorStop(1, `rgba(180,0,0,${vigAlpha})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // ⚠ icon
      ctx.font = `bold ${28 + flash * 6}px monospace`;
      ctx.textAlign = 'center';
      ctx.fillStyle = `rgba(255,${Math.round(80 + flash*120)},0,${0.7 + flash*0.3})`;
      ctx.shadowColor = '#ff4400';
      ctx.shadowBlur  = 20 + flash * 15;
      ctx.fillText('⚠', W / 2, H / 2 - 36);

      // Pattern name
      ctx.font = 'bold 20px monospace';
      ctx.fillStyle = `rgba(255,220,60,${0.8 + flash * 0.2})`;
      ctx.shadowColor = '#ffcc00';
      ctx.shadowBlur  = 14;
      ctx.fillText(patternName, W / 2, H / 2 + 2);

      // "공격 패턴" sub label
      ctx.font = '11px monospace';
      ctx.fillStyle = `rgba(200,180,180,${0.6 + flash * 0.2})`;
      ctx.shadowBlur = 0;
      ctx.fillText('공격 패턴', W / 2, H / 2 - 14);

      // Countdown number
      ctx.font = `bold ${36 + flash * 8}px monospace`;
      ctx.fillStyle = `rgba(255,255,255,${0.5 + flash * 0.5})`;
      ctx.shadowColor = '#ffffff';
      ctx.shadowBlur  = 10 + flash * 10;
      ctx.fillText(String(countdown), W / 2, H / 2 + 46);

      // Progress bar at bottom
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#1a1a3a';
      ctx.fillRect(0, H - 5, W, 5);
      ctx.fillStyle = `rgba(255,${Math.round(80 + progress * 140)},0,0.9)`;
      ctx.fillRect(0, H - 5, W * progress, 5);

      ctx.textAlign = 'left';
      ctx.shadowBlur = 0;

      if (elapsed < WARN_TOTAL) {
        requestAnimationFrame(tick);
      } else {
        onDone();
      }
    };

    requestAnimationFrame(tick);
  }

  private startLoop(): void {
    this.duration     = this.pattern.duration;
    this.bullets      = [];
    this.markers      = [];
    this.hits         = 0;
    this.pendingWaves = [...this.pattern.waves];
    this.pendingWarn = [
      ...this.pattern.waves
        .filter(w => w.type !== 'radial')
        .map(w => ({ ...w, at: Math.max(0, w.at - this.WARN_MS) })),
      ...this.pattern.waves
        .filter(w => w.type === 'radial')
        .map(w => ({ ...w, at: Math.max(0, w.at - this.WARN_MS_CTR) })),
    ].sort((a, b) => a.at - b.at);
    this.soul.reset(BulletEngine.W / 2, BulletEngine.H / 2);
    this.running   = true;
    this.startTime = performance.now();
    this.rafId     = requestAnimationFrame(t => this.loop(t));
  }

  stop(): void {
    this.running = false;
    if (this.rafId !== undefined) cancelAnimationFrame(this.rafId);
    this.resolve?.(this.hits);
    this.resolve = undefined;
  }

  updateSoulScale(scale: number): void { this.soul.setHitboxScale(scale); }

  // ── Main loop ────────────────────────────────────────────────────────

  private loop(now: number): void {
    if (!this.running) return;
    const elapsed = now - this.startTime;
    if (elapsed >= this.duration) { this.stop(); return; }

    this.spawnWarnings(elapsed);
    this.spawnFromWaves(elapsed);
    this.updateBullets();
    this.checkCollision(elapsed);
    this.render(elapsed);

    this.rafId = requestAnimationFrame(t => this.loop(t));
  }

  private spawnWarnings(elapsed: number): void {
    while (this.pendingWarn.length > 0 && this.pendingWarn[0].at <= elapsed) {
      this.buildMarkers(this.pendingWarn.shift()!);
    }
    // Remove markers whose wave has already fired
    this.markers = this.markers.filter(m => m.spawnAt > elapsed);
  }

  private spawnFromWaves(elapsed: number): void {
    while (this.pendingWaves.length > 0 && this.pendingWaves[0].at <= elapsed) {
      this.executeWave(this.pendingWaves.shift()!);
    }
  }

  private executeWave(wave: SpawnWave): void {
    const W = BulletEngine.W, H = BulletEngine.H;
    const cx = W / 2, cy = H / 2;

    switch (wave.type) {
      case 'radial': {
        const count = wave.count ?? 8;
        const offset = (wave.angleOffset ?? 0) * Math.PI / 180;
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2 + offset;
          this.spawnBullet(cx, cy, Math.cos(a) * wave.speed, Math.sin(a) * wave.speed, wave);
        }
        break;
      }
      case 'linear': {
        const rows = wave.rows ?? 4;
        const gap  = wave.gap  ?? 55;
        const startY = cy - (rows - 1) * gap / 2;
        for (let r = 0; r < rows; r++) {
          const y  = startY + r * gap;
          const vx = wave.fromRight ? -wave.speed : wave.speed;
          const sx = wave.fromRight ? W + 10 : -10;
          this.spawnBullet(sx, y, vx, 0, wave);
        }
        break;
      }
      case 'aimed': {
        const baseAngle = wave.angle !== undefined
          ? wave.angle * Math.PI / 180           // fixed angle from editor
          : Math.atan2(this.soul.y - cy, this.soul.x - cx); // track player
        const spread = (wave.spread ?? 0) * Math.PI / 180;
        const count  = wave.count ?? 1;
        for (let i = 0; i < count; i++) {
          const a  = baseAngle - spread / 2 + (count > 1 ? (i / (count - 1)) * spread : 0);
          const da = a + Math.PI;
          const tx = Math.max(0, Math.min(W, cx + Math.cos(da) * 999));
          const ty = Math.max(0, Math.min(H, cy + Math.sin(da) * 999));
          this.spawnBullet(tx, ty, Math.cos(a) * wave.speed, Math.sin(a) * wave.speed, wave);
        }
        break;
      }
      case 'wall': {
        // Row of bullets with a single gap
        const count  = wave.count ?? 10;
        const gapAt  = wave.gapAt ?? Math.floor(count / 2);
        const gapSize = wave.gapSize ?? 2;
        for (let i = 0; i < count; i++) {
          if (i >= gapAt && i < gapAt + gapSize) continue;
          const y  = (i / (count - 1)) * (H - 20) + 10;
          const vx = wave.fromRight ? -wave.speed : wave.speed;
          const sx = wave.fromRight ? W + 10 : -10;
          this.spawnBullet(sx, y, vx, 0, wave);
        }
        break;
      }
      case 'random': {
        const count = wave.count ?? 5;
        for (let i = 0; i < count; i++) {
          const side = Math.floor(Math.random() * 4);
          let sx = 0, sy = 0, vx = 0, vy = 0;
          if      (side === 0) { sx = Math.random() * W; sy = -10; vy = wave.speed; vx = (Math.random()-.5)*wave.speed*0.5; }
          else if (side === 1) { sx = W+10; sy = Math.random()*H; vx = -wave.speed; vy = (Math.random()-.5)*wave.speed*0.5; }
          else if (side === 2) { sx = Math.random()*W; sy = H+10; vy = -wave.speed; vx = (Math.random()-.5)*wave.speed*0.5; }
          else                  { sx = -10; sy = Math.random()*H; vx = wave.speed; vy = (Math.random()-.5)*wave.speed*0.5; }
          this.spawnBullet(sx, sy, vx, vy, wave);
        }
        break;
      }
    }
  }

  private buildMarkers(wave: SpawnWave): void {
    const W = BulletEngine.W, H = BulletEngine.H;
    const cx = W / 2, cy = H / 2;
    const color    = wave.color ?? '#ff4444';
    const size     = wave.size  ?? 7;
    const isCtr    = wave.type === 'radial';
    const warnMs   = isCtr ? this.WARN_MS_CTR : this.WARN_MS;
    const spawnAt  = wave.at + warnMs;
    // radial: fixed large ring regardless of bullet size; others match bullet size
    const markerR    = isCtr ? 55 : size;
    const warnColor  = isCtr ? '#ffdd00' : '#ffffff';
    const push = (x: number, y: number) =>
      this.markers.push({ x, y, color, warnColor, radius: markerR, spawnAt, warnMs });

    switch (wave.type) {
      case 'radial': {
        // Single large marker at center
        push(cx, cy);
        break;
      }
      case 'linear':
      case 'wall': {
        const isWall  = wave.type === 'wall';
        const count   = isWall ? (wave.count ?? 10) : (wave.rows ?? 4);
        const gap     = wave.gap ?? 55;
        const startY  = isWall ? 10 : cy - (count - 1) * gap / 2;
        const sx      = wave.fromRight ? W : 0;
        for (let i = 0; i < count; i++) {
          if (isWall) {
            const gapAt = wave.gapAt ?? Math.floor(count / 2);
            const gs    = wave.gapSize ?? 2;
            if (i >= gapAt && i < gapAt + gs) continue;
            push(sx, (i / (count - 1)) * (H - 20) + startY);
          } else {
            push(sx, startY + i * gap);
          }
        }
        break;
      }
      case 'aimed': {
        const baseAngle = wave.angle !== undefined
          ? wave.angle * Math.PI / 180
          : Math.atan2(this.soul.y - cy, this.soul.x - cx);
        const spread = (wave.spread ?? 0) * Math.PI / 180;
        const count  = wave.count ?? 1;
        for (let i = 0; i < count; i++) {
          const a  = baseAngle - spread / 2 + (count > 1 ? (i / (count - 1)) * spread : 0);
          const da = a + Math.PI;
          push(
            Math.max(0, Math.min(W, cx + Math.cos(da) * 999)),
            Math.max(0, Math.min(H, cy + Math.sin(da) * 999)),
          );
        }
        break;
      }
      case 'random': {
        for (let i = 0; i < (wave.count ?? 5); i++) {
          const side = Math.floor(Math.random() * 4);
          if      (side === 0) push(Math.random() * W, 0);
          else if (side === 1) push(W, Math.random() * H);
          else if (side === 2) push(Math.random() * W, H);
          else                 push(0, Math.random() * H);
        }
        break;
      }
    }
  }

  private spawnBullet(x: number, y: number, vx: number, vy: number, wave: SpawnWave): void {
    // Scale speed so every bullet takes the same time to reach the center
    // regardless of which edge it spawns from.
    const cx   = BulletEngine.W / 2, cy = BulletEngine.H / 2;
    const BASE = BulletEngine.W / 2; // reference distance (240px)
    const dist = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);
    const scale = dist > 0 ? dist / BASE : 1;
    this.bullets.push({
      x, y,
      vx: vx * scale,
      vy: vy * scale,
      radius:  wave.size   ?? 7,
      color:   wave.color  ?? '#ff4444',
      bounces: wave.bounces ?? 0,
    });
  }

  private updateBullets(): void {
    const W = BulletEngine.W, H = BulletEngine.H;
    this.soul.update(W, H);

    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.x += b.vx;
      b.y += b.vy;

      if (b.bounces > 0) {
        if (b.x < b.radius || b.x > W - b.radius) { b.vx *= -1; b.bounces--; }
        if (b.y < b.radius || b.y > H - b.radius) { b.vy *= -1; b.bounces--; }
      } else if (b.x < -30 || b.x > W+30 || b.y < -30 || b.y > H+30) {
        this.bullets.splice(i, 1);
      }
    }
  }

  private checkCollision(elapsed: number): void {
    if (elapsed < this.GRACE) return; // grace period — no damage
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      const dx = b.x - this.soul.x;
      const dy = b.y - this.soul.y;
      if (Math.sqrt(dx*dx + dy*dy) < b.radius + this.soul.hitRadius) {
        this.hits++;
        this.bullets.splice(i, 1);
        this.soul.flash();
      }
    }
  }

  // ── Render ────────────────────────────────────────────────────────────

  private render(elapsed: number): void {
    const ctx = this.ctx;
    const W = BulletEngine.W, H = BulletEngine.H;

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, W, H);

    // Arena border
    ctx.strokeStyle = '#2a2a6a';
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, W-4, H-4);

    // Warning markers
    for (const m of this.markers) {
      const timeLeft = m.spawnAt - elapsed;
      const progress = 1 - timeLeft / m.warnMs;          // 0→1
      const pulse    = 0.5 + 0.5 * Math.abs(Math.sin(progress * Math.PI * 5));
      const alpha    = pulse * (0.4 + 0.6 * progress);
      const isCtr    = m.warnMs >= this.WARN_MS_CTR;
      // shrinks from start radius down to bullet radius
      const r        = m.radius * (1 + (1 - progress) * (isCtr ? 1.2 : 1.5));
      const hex      = (v: number) => Math.round(v).toString(16).padStart(2, '0');

      ctx.shadowColor = m.warnColor;
      ctx.shadowBlur  = isCtr ? 30 : 12;

      // outer ring
      ctx.beginPath();
      ctx.arc(m.x, m.y, r, 0, Math.PI * 2);
      ctx.strokeStyle = m.warnColor + hex(alpha * 255);
      ctx.lineWidth   = isCtr ? 4 : 2;
      ctx.stroke();

      // second inner ring (center type only)
      if (isCtr) {
        ctx.beginPath();
        ctx.arc(m.x, m.y, r * 0.6, 0, Math.PI * 2);
        ctx.strokeStyle = m.warnColor + hex(alpha * 180);
        ctx.lineWidth   = 2;
        ctx.stroke();
      }

      // X crosshair
      const cs = r * 0.55;
      ctx.beginPath();
      ctx.moveTo(m.x - cs, m.y - cs); ctx.lineTo(m.x + cs, m.y + cs);
      ctx.moveTo(m.x + cs, m.y - cs); ctx.lineTo(m.x - cs, m.y + cs);
      ctx.strokeStyle = m.warnColor + hex(alpha * 180);
      ctx.lineWidth   = isCtr ? 2.5 : 1.5;
      ctx.stroke();
    }
    ctx.shadowBlur = 0;

    // Bullets
    for (const b of this.bullets) {
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.radius, 0, Math.PI*2);
      ctx.fillStyle = b.color;
      ctx.shadowColor = b.color;
      ctx.shadowBlur  = 6;
      ctx.fill();
    }
    ctx.shadowBlur = 0;

    // Soul
    this.soul.render(ctx);

    // Timer bar (top)
    const pct = Math.max(0, 1 - elapsed / this.duration);
    ctx.fillStyle = '#1a1a3a';
    ctx.fillRect(0, 0, W, 5);
    ctx.fillStyle = pct > 0.3 ? '#44ff88' : '#ff4444';
    ctx.fillRect(0, 0, W * pct, 5);

    // Hit count
    ctx.fillStyle = this.hits > 0 ? '#ff6666' : '#555588';
    ctx.font = '11px monospace';
    ctx.fillText(`피격: ${this.hits}`, 8, H - 6);

    // Grace period overlay
    if (elapsed < this.GRACE) {
      const remaining = ((this.GRACE - elapsed) / 1000).toFixed(1);
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#aaffcc';
      ctx.font = 'bold 18px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('준비하세요!', W / 2, H / 2 - 12);
      ctx.font = '13px monospace';
      ctx.fillStyle = '#ffffff88';
      ctx.fillText(`${remaining}초 후 시작`, W / 2, H / 2 + 12);
      ctx.textAlign = 'left';
    }
  }

  // ── Keyboard input ────────────────────────────────────────────────────

  private keys = new Set<string>();

  private setupInput(): void {
    window.addEventListener('keydown', e => {
      this.keys.add(e.key);
      e.preventDefault();
    });
    window.addEventListener('keyup', e => { this.keys.delete(e.key); });
    // Pass key set to soul each frame via update
    (this.soul as any)._getKeys = () => this.keys;
  }
}
