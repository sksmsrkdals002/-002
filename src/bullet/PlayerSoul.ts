/** The player-controlled soul in the bullet-hell phase */
export class PlayerSoul {
  x: number;
  y: number;
  private baseSpeed   = 3.2;
  private _hitboxScale: number;
  private flashTimer  = 0;

  // injected by BulletEngine via duck-typing
  _getKeys?: () => Set<string>;

  constructor(x: number, y: number, hitboxScale = 1.0) {
    this.x = x;
    this.y = y;
    this._hitboxScale = hitboxScale;
  }

  get hitRadius(): number { return 6 * this._hitboxScale; }

  setHitboxScale(s: number): void { this._hitboxScale = s; }

  reset(x: number, y: number): void {
    this.x = x;
    this.y = y;
    this.flashTimer = 0;
  }

  flash(): void { this.flashTimer = 12; }

  update(W: number, H: number): void {
    const keys  = this._getKeys?.() ?? new Set<string>();
    const speed = this.baseSpeed;
    const r     = 10;

    if (keys.has('ArrowLeft')  || keys.has('a')) this.x = Math.max(r, this.x - speed);
    if (keys.has('ArrowRight') || keys.has('d')) this.x = Math.min(W - r, this.x + speed);
    if (keys.has('ArrowUp')    || keys.has('w')) this.y = Math.max(r, this.y - speed);
    if (keys.has('ArrowDown')  || keys.has('s')) this.y = Math.min(H - r, this.y + speed);

    if (this.flashTimer > 0) this.flashTimer--;
  }

  render(ctx: CanvasRenderingContext2D): void {
    const flashing = this.flashTimer > 0 && Math.floor(this.flashTimer / 2) % 2 === 0;

    // Outer glow
    ctx.beginPath();
    ctx.arc(this.x, this.y, 14, 0, Math.PI * 2);
    ctx.fillStyle = flashing ? 'rgba(255,255,255,0.5)' : 'rgba(100,160,255,0.15)';
    ctx.fill();

    // Heart shape — scale up from 0.55 → 1.0
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.scale(1.0, 1.0);
    ctx.beginPath();
    ctx.moveTo(0, 10);
    ctx.bezierCurveTo(-12, -2, -14, -14, 0, -8);
    ctx.bezierCurveTo( 14, -14,  12,  -2, 0, 10);
    ctx.fillStyle = flashing ? '#ffffff' : '#ff4466';
    ctx.shadowColor = '#ff4466';
    ctx.shadowBlur  = 14;
    ctx.fill();
    ctx.restore();
    ctx.shadowBlur = 0;

    // Hitbox dot
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.hitRadius, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth   = 1.5;
    ctx.stroke();
  }
}
