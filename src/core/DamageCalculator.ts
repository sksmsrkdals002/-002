import type { CharacterStats } from './CharacterStats';

const DEF_SCALE  = 0.5;
const CRIT_MULT  = 1.75;
const SKILL_DEF  = 0.25; // skills partially ignore defense
const MIN        = 1;

export function calcPhysical(atk: CharacterStats, def: CharacterStats): number {
  return Math.max(MIN, Math.round(atk.attack - def.defense * DEF_SCALE));
}

export function calcSkill(atk: CharacterStats, def: CharacterStats, mult: number): number {
  return Math.max(MIN, Math.round(atk.attack * mult - def.defense * SKILL_DEF));
}

export function calcCritical(atk: CharacterStats, def: CharacterStats): number {
  return Math.round(calcPhysical(atk, def) * CRIT_MULT);
}

export function rollCrit(chance: number): boolean {
  return Math.random() < chance;
}
