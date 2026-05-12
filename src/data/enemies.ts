export interface EnemyConfig {
  id:      string;
  name:    string;
  sprite:  string; // emoji or future image path
  maxHp:   number;
  attack:  number;
  defense: number;
}

/** Add new enemy types here — no other file needs to change. */
export const ENEMIES: EnemyConfig[] = [
  {
    id:      'ancient_armor',
    name:    'Ancient Armor',
    sprite:  '💀',
    maxHp:   150,
    attack:  14,
    defense: 6,
  },
  {
    id:      'void_knight',
    name:    'Void Knight',
    sprite:  '👁️',
    maxHp:   200,
    attack:  18,
    defense: 10,
  },
];

export function getEnemy(id: string): EnemyConfig {
  const cfg = ENEMIES.find(e => e.id === id);
  if (!cfg) throw new Error(`Unknown enemy id: ${id}`);
  return cfg;
}

export const DEFAULT_ENEMY = ENEMIES[0];
