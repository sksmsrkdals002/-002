import type { BulletPatternDef, SpawnWave, WaveType } from '../bullet/BasicPatterns';

export interface HitboxShape {
  type: 'circle' | 'rect';
  x: number; y: number;
  r?: number;           // circle
  w?: number; h?: number; // rect
}

export interface EditorState {
  pattern: BulletPatternDef;
  selectedWaveIdx: number | null;
  hitboxShapes: HitboxShape[];
  bgImage: HTMLImageElement | null;
}

export function defaultPattern(): BulletPatternDef {
  return {
    id: 'my_pattern',
    name: '새 패턴',
    duration: 4000,
    waves: [],
  };
}

export function defaultWave(): SpawnWave {
  return { at: 500, type: 'aimed', speed: 3.5, color: '#ff4444', size: 8, count: 1 };
}

export const WAVE_TYPE_OPTIONS: WaveType[] = ['aimed', 'radial', 'linear', 'wall', 'random'];

export function cloneState(s: EditorState): EditorState {
  return {
    ...s,
    pattern: JSON.parse(JSON.stringify(s.pattern)),
    hitboxShapes: [...s.hitboxShapes],
  };
}
