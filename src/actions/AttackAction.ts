import { BattleAction } from './BattleAction';
import { calcPhysical, calcCritical, rollCrit } from '../core/DamageCalculator';
import { battleEvents } from '../core/BattleEvents';
import type { Character } from '../characters/Character';

export class AttackAction extends BattleAction {
  readonly name = 'Attack';
  readonly description = 'Physical strike';

  constructor(private readonly critChance = 0.10) { super(); }

  execute(user: Character, target: Character): boolean {
    const isCrit = rollCrit(this.critChance);
    const dmg    = isCrit
      ? calcCritical(user.stats, target.stats)
      : calcPhysical(user.stats, target.stats);

    target.receiveDamage(dmg, isCrit);

    const tag = isCrit ? ' 【CRITICAL!】' : '';
    battleEvents.emit('log', {
      message: `${user.name} attacks ${target.name} for ${dmg} damage!${tag}`,
      type: isCrit ? 'crit' : 'damage',
    });
    return true;
  }
}
