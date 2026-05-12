import { SkillAction } from '../SkillAction';
import { calcSkill } from '../../core/DamageCalculator';
import { battleEvents } from '../../core/BattleEvents';
import type { Character } from '../../characters/Character';

export class PowerStrikeSkill extends SkillAction {
  readonly id          = 'power_strike';
  readonly name        = 'Power Strike';
  readonly description = '200% skill damage';
  readonly maxCooldown = 3;

  private static readonly MULT = 2.0;

  execute(user: Character, target: Character): boolean {
    const dmg = calcSkill(user.stats, target.stats, PowerStrikeSkill.MULT);
    target.receiveDamage(dmg, false);
    this.triggerCooldown();

    battleEvents.emit('log', {
      message: `${user.name} uses Power Strike on ${target.name} for ${dmg} damage!`,
      type: 'damage',
    });
    return true;
  }
}
