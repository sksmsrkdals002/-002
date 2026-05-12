import { SkillAction } from '../SkillAction';
import { battleEvents } from '../../core/BattleEvents';
import type { Character } from '../../characters/Character';

export class HealingWaveSkill extends SkillAction {
  readonly id          = 'healing_wave';
  readonly name        = 'Healing Wave';
  readonly description = 'Restore 30% max HP';
  readonly maxCooldown = 4;

  private static readonly HEAL_RATIO = 0.30;

  execute(user: Character, _target: Character): boolean {
    const amount = Math.round(user.stats.maxHp * HealingWaveSkill.HEAL_RATIO);
    user.receiveHealing(amount);
    this.triggerCooldown();

    battleEvents.emit('log', {
      message: `${user.name} uses Healing Wave and recovers ${amount} HP!`,
      type: 'heal',
    });
    return true;
  }
}
