// Pure data — no DOM, no game-logic deps. Safe to use anywhere.

export interface CharacterStats {
  maxHp: number;
  currentHp: number;
  attack: number;
  defense: number;
  speed: number; // reserved for future speed-order turns
}

export function createStats(
  maxHp: number,
  attack: number,
  defense: number,
  speed = 10,
): CharacterStats {
  return { maxHp, currentHp: maxHp, attack, defense, speed };
}

export const isAlive    = (s: CharacterStats): boolean => s.currentHp > 0;
export const hpPercent  = (s: CharacterStats): number  => s.currentHp / s.maxHp;

export function takeDamage(s: CharacterStats, amount: number): void {
  s.currentHp = Math.max(0, s.currentHp - amount);
}

export function heal(s: CharacterStats, amount: number): void {
  s.currentHp = Math.min(s.maxHp, s.currentHp + amount);
}

export function applyRunBonuses(
  s: CharacterStats,
  hpBonus: number,
  atkBonus: number,
  defBonus: number,
): void {
  s.maxHp    += hpBonus;
  s.currentHp = s.maxHp;
  s.attack   += atkBonus;
  s.defense  += defBonus;
}
