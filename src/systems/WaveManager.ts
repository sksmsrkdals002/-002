import { getRandomMonsters, getBossForWave } from '../data/monsters';
import type { WaveDef } from '../types/GameTypes';

/**
 * Generates wave definitions.
 * Waves 1, 2, 3 → 1–3 normal monsters (random count).
 * Wave 4, 8, 12, … → Boss.
 */
export class WaveManager {
  private _currentWave = 0;

  get currentWave(): number  { return this._currentWave; }
  get isBossWave():  boolean { return this._currentWave % 4 === 0; }

  advance(): WaveDef {
    this._currentWave++;
    if (this._currentWave % 4 === 0) {
      return {
        waveNumber: this._currentWave,
        isBoss:     true,
        enemies:    [getBossForWave(this._currentWave)],
      };
    }

    const count = this.randomCount();
    return {
      waveNumber: this._currentWave,
      isBoss:     false,
      enemies:    getRandomMonsters(count),
    };
  }

  reset(): void { this._currentWave = 0; }

  private randomCount(): 1 | 2 | 3 {
    const r = Math.random();
    if (r < 0.4) return 1;
    if (r < 0.75) return 2;
    return 3;
  }
}
