import type { MonsterConfig, BossConfig } from '../types/GameTypes';

export const NORMAL_MONSTERS: MonsterConfig[] = [
  {
    id: 'skeleton',      name: '해골 병사',    sprite: '💀',
    maxHp: 60,  attack: 10, defense: 3, goldReward: 15,
    isBoss: false, patternId: 'simple_aimed',
  },
  {
    id: 'dark_slime',    name: '어둠 슬라임',  sprite: '🫧',
    maxHp: 45,  attack: 8,  defense: 5, goldReward: 12,
    isBoss: false, patternId: 'random_spread',
  },
  {
    id: 'cursed_knight', name: '저주 기사',    sprite: '🛡️',
    maxHp: 90,  attack: 14, defense: 8, goldReward: 22,
    isBoss: false, patternId: 'linear_sweep',
  },
  {
    id: 'wraith',        name: '원혼',         sprite: '👻',
    maxHp: 50,  attack: 12, defense: 2, goldReward: 18,
    isBoss: false, patternId: 'spiral_light',
  },
  {
    id: 'stone_golem',   name: '돌 골렘',      sprite: '🗿',
    maxHp: 120, attack: 11, defense: 12, goldReward: 25,
    isBoss: false, patternId: 'slow_burst',
  },
];

export const BOSSES: BossConfig[] = [
  {
    id: 'ancient_armor', name: '고대 갑옷', sprite: '⚔️',
    totalHp: 300, baseAttack: 18, baseDefense: 8, goldReward: 80,
    isBoss: true,
    bodyParts: [
      { id: 'left_arm',  name: '왼팔',   hpRatio: 0.25, attackDebuff: 0.35, defenseDebuff: 0 },
      { id: 'armor',     name: '갑옷',   hpRatio: 0.35, attackDebuff: 0,    defenseDebuff: 0.4 },
      { id: 'core',      name: '핵심부', hpRatio: 0.40, attackDebuff: 0,    defenseDebuff: 0 },
    ],
    patterns: { phase0: 'boss_cross', phase1: 'boss_spiral', phase2: 'boss_chaos' },
  },
  {
    id: 'void_sovereign', name: '허공의 지배자', sprite: '🌑',
    totalHp: 450, baseAttack: 24, baseDefense: 12, goldReward: 150,
    isBoss: true,
    bodyParts: [
      { id: 'left_eye',  name: '왼쪽 눈',  hpRatio: 0.20, attackDebuff: 0.2, defenseDebuff: 0 },
      { id: 'right_eye', name: '오른쪽 눈',hpRatio: 0.20, attackDebuff: 0.2, defenseDebuff: 0 },
      { id: 'shell',     name: '외피',     hpRatio: 0.25, attackDebuff: 0,   defenseDebuff: 0.5 },
      { id: 'core',      name: '존재의 핵',hpRatio: 0.35, attackDebuff: 0,   defenseDebuff: 0 },
    ],
    patterns: { phase0: 'boss_wave', phase1: 'boss_cross', phase2: 'boss_chaos' },
  },
];

export function getRandomMonsters(count: 1 | 2 | 3): MonsterConfig[] {
  const shuffled = [...NORMAL_MONSTERS].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

export function getBossForWave(waveNumber: number): BossConfig {
  const idx = Math.floor((waveNumber - 1) / 4) % BOSSES.length;
  return BOSSES[idx];
}
