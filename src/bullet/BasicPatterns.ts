export type WaveType = 'radial' | 'linear' | 'aimed' | 'wall' | 'random';

export interface SpawnWave {
  at:          number;       // ms after pattern start to trigger
  type:        WaveType;
  speed:       number;
  color?:      string;
  size?:       number;
  count?:      number;
  angleOffset?:number;       // radial: degrees
  rows?:       number;       // linear: number of rows
  gap?:        number;       // linear: px between rows
  fromRight?:  boolean;      // linear/wall: come from right side
  spread?:     number;       // aimed: spread between bullets in degrees
  angle?:      number;       // aimed: fixed fire angle in degrees (0=right, 90=down, 180=left, 270=up). if omitted → tracks player
  gapAt?:      number;       // wall: index of gap start
  gapSize?:    number;       // wall: gap width in bullets
  bounces?:    number;       // how many times bullet bounces off walls
}

export interface BulletPatternDef {
  id:       string;
  name:     string;
  duration: number;         // ms
  waves:    SpawnWave[];
}

const PATTERNS: Record<string, BulletPatternDef> = {

  // ── Normal monster patterns ──────────────────────────────────────────

  simple_aimed: {
    id: 'simple_aimed', name: '조준 사격', duration: 3500,
    waves: [
      { at: 200,  type: 'aimed',  speed: 3.5, color: '#ff6666', size: 8, count: 1 },
      { at: 1000, type: 'aimed',  speed: 3.5, color: '#ff6666', size: 8, count: 1 },
      { at: 1800, type: 'aimed',  speed: 4,   color: '#ff4444', size: 9, count: 1 },
      { at: 2500, type: 'aimed',  speed: 4,   color: '#ff4444', size: 9, count: 3, spread: 25 },
    ],
  },

  random_spread: {
    id: 'random_spread', name: '무작위 확산', duration: 3000,
    waves: [
      { at: 0,    type: 'random', speed: 2.5, color: '#88aaff', size: 7,  count: 4 },
      { at: 800,  type: 'random', speed: 2.8, color: '#88aaff', size: 7,  count: 4 },
      { at: 1600, type: 'random', speed: 3,   color: '#aabbff', size: 8,  count: 5 },
      { at: 2400, type: 'random', speed: 3,   color: '#aabbff', size: 8,  count: 5 },
    ],
  },

  linear_sweep: {
    id: 'linear_sweep', name: '수평 쓸기', duration: 4000,
    waves: [
      { at: 0,    type: 'linear', speed: 3.5, color: '#ffaa44', size: 9, rows: 3, gap: 65 },
      { at: 2000, type: 'linear', speed: 3.5, color: '#ffaa44', size: 9, rows: 3, gap: 65, fromRight: true },
    ],
  },

  spiral_light: {
    id: 'spiral_light', name: '나선 살포', duration: 4000,
    waves: [
      { at: 0,    type: 'radial', speed: 2.5, color: '#cc66ff', size: 7, count: 6 },
      { at: 600,  type: 'radial', speed: 2.5, color: '#dd88ff', size: 7, count: 6, angleOffset: 30 },
      { at: 1200, type: 'radial', speed: 2.5, color: '#cc66ff', size: 7, count: 6, angleOffset: 60 },
      { at: 1800, type: 'radial', speed: 2.5, color: '#dd88ff', size: 7, count: 6, angleOffset: 90 },
      { at: 2400, type: 'radial', speed: 3,   color: '#ee99ff', size: 8, count: 8 },
      { at: 3000, type: 'aimed',  speed: 4,   color: '#ff4488', size: 9, count: 3, spread: 20 },
    ],
  },

  slow_burst: {
    id: 'slow_burst', name: '느린 폭발', duration: 3500,
    waves: [
      { at: 500,  type: 'radial', speed: 1.8, color: '#ff8844', size: 12, count: 10 },
      { at: 1500, type: 'radial', speed: 1.8, color: '#ff6622', size: 12, count: 10, angleOffset: 18 },
      { at: 2500, type: 'aimed',  speed: 3.5, color: '#ffaa44', size: 9, count: 1 },
    ],
  },

  // ── Boss patterns ────────────────────────────────────────────────────

  boss_cross: {
    id: 'boss_cross', name: '십자 공격', duration: 5000,
    waves: [
      { at: 0,    type: 'linear', speed: 4,   color: '#ff3333', size: 10, rows: 3, gap: 70 },
      { at: 500,  type: 'linear', speed: 4,   color: '#ff3333', size: 10, rows: 3, gap: 70, fromRight: true },
      { at: 1500, type: 'aimed',  speed: 4.5, color: '#ff5555', size: 9, count: 3, spread: 20 },
      { at: 2500, type: 'radial', speed: 3,   color: '#ff4444', size: 8, count: 8 },
      { at: 3500, type: 'aimed',  speed: 5,   color: '#ffffff', size: 7, count: 5, spread: 35 },
      { at: 4200, type: 'linear', speed: 4.5, color: '#ff3333', size: 10, rows: 4, gap: 55 },
    ],
  },

  boss_spiral: {
    id: 'boss_spiral', name: '나선 폭풍', duration: 6000,
    waves: [
      { at: 0,    type: 'radial', speed: 3,   color: '#aa44ff', size: 9, count: 12 },
      { at: 400,  type: 'radial', speed: 3,   color: '#cc66ff', size: 9, count: 12, angleOffset: 15 },
      { at: 800,  type: 'radial', speed: 3,   color: '#aa44ff', size: 9, count: 12, angleOffset: 30 },
      { at: 1200, type: 'radial', speed: 3.5, color: '#ee88ff', size: 9, count: 12, angleOffset: 45 },
      { at: 2000, type: 'aimed',  speed: 5,   color: '#ff4488', size: 10, count: 3, spread: 25 },
      { at: 3000, type: 'radial', speed: 4,   color: '#ff44cc', size: 10, count: 16 },
      { at: 4000, type: 'aimed',  speed: 5,   color: '#ffffff', size: 8, count: 5, spread: 30 },
      { at: 5000, type: 'wall',   speed: 4,   color: '#ff4444', size: 11, count: 12, gapAt: 4, gapSize: 2 },
    ],
  },

  boss_wave: {
    id: 'boss_wave', name: '파동 공격', duration: 5500,
    waves: [
      { at: 0,    type: 'linear', speed: 3.5, color: '#4488ff', size: 9, rows: 4, gap: 55 },
      { at: 800,  type: 'linear', speed: 3.5, color: '#4488ff', size: 9, rows: 4, gap: 55, fromRight: true },
      { at: 1600, type: 'aimed',  speed: 4.5, color: '#66aaff', size: 9, count: 3, spread: 20 },
      { at: 2400, type: 'radial', speed: 2.8, color: '#2266dd', size: 11, count: 10, bounces: 1 },
      { at: 3500, type: 'aimed',  speed: 5,   color: '#aaccff', size: 8, count: 5, spread: 40 },
      { at: 4500, type: 'wall',   speed: 4,   color: '#4488ff', size: 10, count: 11, gapAt: 3, gapSize: 2 },
    ],
  },

  boss_chaos: {
    id: 'boss_chaos', name: '혼돈의 폭풍', duration: 7000,
    waves: [
      { at: 0,    type: 'radial', speed: 4,   color: '#ff2222', size: 10, count: 16 },
      { at: 300,  type: 'aimed',  speed: 6,   color: '#ffffff', size: 8,  count: 3, spread: 15 },
      { at: 600,  type: 'linear', speed: 5,   color: '#ff4444', size: 10, rows: 5, gap: 44 },
      { at: 1200, type: 'linear', speed: 5,   color: '#ff4444', size: 10, rows: 5, gap: 44, fromRight: true },
      { at: 1800, type: 'radial', speed: 3.5, color: '#ffaa00', size: 9,  count: 12 },
      { at: 2200, type: 'aimed',  speed: 6,   color: '#ffffff', size: 8,  count: 5, spread: 30 },
      { at: 3000, type: 'wall',   speed: 5,   color: '#ff2200', size: 11, count: 12, gapAt: 5, gapSize: 2 },
      { at: 4000, type: 'radial', speed: 4,   color: '#ff44ff', size: 9,  count: 20 },
      { at: 5000, type: 'aimed',  speed: 7,   color: '#ffffff', size: 7,  count: 7, spread: 50 },
      { at: 6000, type: 'wall',   speed: 5,   color: '#ff0000', size: 12, count: 14, gapAt: 6, gapSize: 2 },
    ],
  },
};

export function getPattern(id: string): BulletPatternDef {
  return PATTERNS[id] ?? PATTERNS['simple_aimed'];
}

export function registerPattern(def: BulletPatternDef): void {
  PATTERNS[def.id] = def;
}
