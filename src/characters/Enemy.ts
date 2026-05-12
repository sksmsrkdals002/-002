import { Character } from './Character';
import { createStats } from '../core/CharacterStats';
import { battleEvents } from '../core/BattleEvents';
import { AttackAction } from '../actions/AttackAction';
import type { BattleAction } from '../actions/BattleAction';
import type { MonsterConfig } from '../types/GameTypes';
import type { Character as Char } from './Character';

/** Regular (non-boss) enemy — single HP pool, simple AI */
export class Enemy extends Character {
  readonly config:    MonsterConfig;
  private turnCount = 0;
  private readonly normalAtk  = new AttackAction(0.08);
  private readonly heavyAtk   = new AttackAction(0.18);

  constructor(cfg: MonsterConfig, spriteEl: HTMLElement) {
    super(cfg.name, createStats(cfg.maxHp, cfg.attack, cfg.defense), spriteEl);
    this.config = cfg;
  }

  get patternId(): string { return this.config.patternId; }

  selectAction(_target: Char): BattleAction {
    this.turnCount++;
    // Every 3rd turn use a heavier attack
    return (this.turnCount % 3 === 0) ? this.heavyAtk : this.normalAtk;
  }

  protected override onDeath(): void {
    super.onDeath();
    battleEvents.emit('log', {
      message: `${this.name}을(를) 처치했다! +${this.config.goldReward}G`,
      type: 'gold',
    });
  }
}
