import { BattleAction } from './BattleAction';
import type { Character } from '../characters/Character';

/**
 * Adds cooldown tracking to BattleAction.
 * Subclasses only need to implement execute() and set name/description/maxCooldown.
 */
export abstract class SkillAction extends BattleAction {
  abstract readonly maxCooldown: number;

  // Unique ID used by SkillFactory for save/load
  abstract readonly id: string;

  currentCooldown = 0;

  get isOnCooldown(): boolean { return this.currentCooldown > 0; }

  override canUse(_user: Character): boolean { return !this.isOnCooldown; }

  /** Called by Player at the start of each player turn */
  tickCooldown(): void {
    if (this.currentCooldown > 0) this.currentCooldown--;
  }

  protected triggerCooldown(): void {
    this.currentCooldown = this.maxCooldown;
  }

  override previewText(_user: Character, _target: Character): string {
    if (this.isOnCooldown) return `Ready in ${this.currentCooldown} turns`;
    return this.description;
  }
}
