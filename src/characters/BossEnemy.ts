import { Character } from './Character';
import { createStats, takeDamage } from '../core/CharacterStats';
import { battleEvents } from '../core/BattleEvents';
import { AttackAction } from '../actions/AttackAction';
import { PowerStrikeSkill } from '../actions/skills/PowerStrikeSkill';
import type { BattleAction } from '../actions/BattleAction';
import type { BossConfig, BodyPartState } from '../types/GameTypes';
import type { Character as Char } from './Character';

export class BossEnemy extends Character {
  readonly config:    BossConfig;
  readonly bodyParts: BodyPartState[];
  private phase      = 0;
  private turnCount  = 0;

  private readonly normalAtk     = new AttackAction(0.05);
  private readonly aggressiveAtk = new AttackAction(0.20);
  private readonly powerStrike   = new PowerStrikeSkill();

  constructor(cfg: BossConfig, spriteEl: HTMLElement) {
    super(cfg.name, createStats(cfg.totalHp, cfg.baseAttack, cfg.baseDefense), spriteEl);
    this.config = cfg;

    // Initialise body part states from definitions
    this.bodyParts = cfg.bodyParts.map(def => ({
      ...def,
      maxHp:     Math.round(cfg.totalHp * def.hpRatio),
      currentHp: Math.round(cfg.totalHp * def.hpRatio),
      destroyed: false,
    }));
  }

  // ── Body part targeting ───────────────────────────────────────────────

  /** Attack a specific body part by ID. Returns actual damage dealt. */
  receiveDamageOnPart(partId: string, amount: number, isCrit = false): number {
    const part = this.bodyParts.find(p => p.id === partId);
    if (!part || part.destroyed) {
      // Hit goes to overall pool but at -30% efficiency
      this.receiveDamage(Math.round(amount * 0.7), isCrit);
      return Math.round(amount * 0.7);
    }

    const actual = Math.min(part.currentHp, amount);
    part.currentHp -= actual;

    // Also reduce overall boss HP
    takeDamage(this.stats, actual);

    this.feedback.triggerHitFlash(isCrit);
    this.feedback.triggerShake();
    this.feedback.showDamageNumber(actual, isCrit);
    battleEvents.emit('damageDealt', { targetName: this.name, amount: actual, isCrit, partName: part.name });

    if (part.currentHp <= 0 && !part.destroyed) {
      this.destroyPart(part);
    }
    if (!this.isAlive) {
      this.onDeath();
      battleEvents.emit('characterDied', { name: this.name });
    }
    return actual;
  }

  private destroyPart(part: BodyPartState): void {
    part.destroyed  = true;
    part.currentHp  = 0;

    // Apply debuffs to boss stats
    this.stats.attack  = Math.round(this.stats.attack  * (1 - part.attackDebuff));
    this.stats.defense = Math.round(this.stats.defense * (1 - part.defenseDebuff));

    battleEvents.emit('bodyPartDestroyed', { partName: part.name });
    battleEvents.emit('log', {
      message: `${this.name}의 ${part.name}이(가) 파괴됐다!`,
      type: 'phase',
    });
  }

  // ── AI ────────────────────────────────────────────────────────────────

  get currentPhase(): number { return this.phase; }
  get turns():        number { return this.turnCount; }

  get currentPatternId(): string {
    const p = this.config.patterns;
    return this.phase === 2 ? p.phase2 : this.phase === 1 ? p.phase1 : p.phase0;
  }

  selectAction(_target: Char): BattleAction {
    this.updatePhase();
    this.turnCount++;
    switch (this.phase) {
      case 0: return this.normalAtk;
      case 1: return Math.random() > 0.4 ? this.powerStrike : this.aggressiveAtk;
      case 2: return this.powerStrike;
      default: return this.normalAtk;
    }
  }

  private updatePhase(): void {
    const prev = this.phase;
    this.phase = this.hpPercent < 0.30 ? 2 : this.hpPercent < 0.60 ? 1 : 0;
    if (this.phase !== prev) {
      battleEvents.emit('log', {
        message: `${this.name}이(가) 페이즈 ${this.phase + 1}에 진입했다!`,
        type: 'phase',
      });
    }
  }

  protected override onDeath(): void {
    super.onDeath();
    battleEvents.emit('log', {
      message: `${this.name} 처치! +${this.config.goldReward}G`,
      type: 'gold',
    });
  }
}
