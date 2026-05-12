import { battleEvents, BattleState } from '../core/BattleEvents';
import { calcPhysical } from '../core/DamageCalculator';
import { BulletEngine } from '../bullet/BulletEngine';
import type { Player }    from '../characters/Player';
import type { Enemy }     from '../characters/Enemy';
import type { BossEnemy } from '../characters/BossEnemy';
import type { BattleAction } from '../actions/BattleAction';
import type { DefendAction } from '../actions/ActionAction';
import type { RunManager }   from '../roguelike/RunManager';
import type { WaveDef }      from '../types/GameTypes';

type AnyEnemy = Enemy | BossEnemy;

export class BattleManager {
  private resolveInput?: (action: BattleAction) => void;
  private defendAction?: DefendAction;

  // Active enemy list for current wave (1–3 normal or 1 boss)
  private enemies: AnyEnemy[] = [];
  private _activeTarget = 0;   // index into enemies[]

  constructor(
    readonly player: Player,
    private readonly bulletCanvas: HTMLCanvasElement,
    _runManager: RunManager,
  ) {}

  get currentEnemies(): AnyEnemy[]   { return this.enemies; }
  get activeTarget():   AnyEnemy     { return this.enemies[this._activeTarget]; }
  get activeTargetIdx():number       { return this._activeTarget; }

  setTarget(idx: number): void {
    if (idx >= 0 && idx < this.enemies.length) this._activeTarget = idx;
  }

  setDefendAction(a: DefendAction):  void { this.defendAction   = a; }
  setObserveMultiplier(_m: number):  void { /* observe effect applied via emotion system */ }

  // ── Start a wave ─────────────────────────────────────────────────────

  async startWave(wave: WaveDef, enemyInstances: AnyEnemy[]): Promise<'victory' | 'defeat'> {
    this.enemies      = enemyInstances;
    this._activeTarget = 0;

    if (this.player.focusGemActive) {
      this.player.emotion.setEmotion('focus', 70);
      battleEvents.emit('emotionChanged', { emotion: 'focus', intensity: 70 });
    }

    battleEvents.emit('log', {
      message: `— 웨이브 ${wave.waveNumber} 시작 —`,
      type: 'system',
    });

    while (this.player.isAlive && this.enemies.some(e => e.isAlive)) {
      this.advanceActiveTarget();

      // ── Player turn ───────────────────────────────────────────────
      this.player.onTurnStart();
      this.setState(BattleState.PlayerTurn);

      const action = await this.awaitPlayerInput();
      this.setState(BattleState.EnemyTurn);

      if (action.canUse(this.player)) {
        action.execute(this.player, this.activeTarget);
      } else {
        battleEvents.emit('log', { message: '행동 준비 안 됨!', type: 'system' });
      }
      this.player.reactToDamage(0); // update emotion display

      await this.delay(300);

      // ── Enemy turns ───────────────────────────────────────────────
      for (const enemy of this.enemies) {
        if (!enemy.isAlive || !this.player.isAlive) break;

        // Bullet phase
        const patternId = (enemy as any).currentPatternId ?? (enemy as any).patternId ?? 'simple_aimed';
        const hits      = await this.runBulletPhase(patternId);

        // Convert hits → damage (base enemy attack ÷ (1 + miss %))
        const baseDmg   = calcPhysical(enemy.stats, this.player.stats);
        const dmgPerHit = Math.round(baseDmg * 0.35);
        const rawDamage = hits === 0
          ? Math.round(baseDmg * 0.1)   // grazed — minor chip
          : dmgPerHit * hits;

        let finalDamage = rawDamage;

        // Apply defend
        if (this.defendAction?.active) { finalDamage = Math.round(finalDamage * 0.5); this.defendAction.consume(); }

        // Apply emotion mods
        finalDamage = Math.round(finalDamage * this.player.emotion.info.defenseMod);

        // Death negation
        if (finalDamage >= this.player.stats.currentHp) {
          if (this.player.emotion.tryNegotiateDeath()) {
            this.player.stats.currentHp = 1;
            battleEvents.emit('log', { message: '절망이 죽음을 막았다! HP 1 생존!', type: 'emotion' });
            continue;
          }
        }

        this.player.receiveDamage(finalDamage, false);
        this.player.reactToDamage(finalDamage);

        // Select AI action (affects log, enemy's own attack modifiers already applied)
        enemy.selectAction(this.player);

        await this.delay(400);
        if (!this.player.isAlive) break;
      }
    }

    if (!this.player.isAlive) {
      this.setState(BattleState.Defeat);
      return 'defeat';
    }

    // Collect gold from dead enemies
    for (const e of this.enemies) {
      const reward = (e as any).config?.goldReward ?? 0;
      if (reward > 0) this.player.earnGold(reward);
    }

    this.setState(BattleState.Victory);
    return 'victory';
  }

  submitAction(action: BattleAction): void {
    this.resolveInput?.(action);
    this.resolveInput = undefined;
  }

  // ── Bullet phase ──────────────────────────────────────────────────────

  private bulletEngine?: BulletEngine;

  private async runBulletPhase(patternId: string): Promise<number> {
    if (!this.bulletEngine) {
      const scale = Math.max(0.5, 1.0 - this.player.soulBarrierLevel * 0.25);
      this.bulletEngine = new BulletEngine(this.bulletCanvas, scale);
    }

    // Show canvas
    this.bulletCanvas.parentElement!.classList.remove('hidden');
    battleEvents.emit('stateChanged', { state: BattleState.BulletPhase });

    const hits = await this.bulletEngine.run(patternId);

    // Hide canvas
    this.bulletCanvas.parentElement!.classList.add('hidden');
    return hits;
  }

  // ── Helpers ───────────────────────────────────────────────────────────

  private awaitPlayerInput(): Promise<BattleAction> {
    return new Promise(res => { this.resolveInput = res; });
  }

  private setState(s: BattleState): void {
    battleEvents.emit('stateChanged', { state: s });
  }

  private delay(ms: number): Promise<void> {
    return new Promise(res => setTimeout(res, ms));
  }

  private advanceActiveTarget(): void {
    // Skip dead enemies
    for (let i = 0; i < this.enemies.length; i++) {
      if (this.enemies[i].isAlive) { this._activeTarget = i; return; }
    }
  }
}
