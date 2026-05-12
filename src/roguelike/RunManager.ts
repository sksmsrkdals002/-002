import { type RunData, createRunData } from './RunData';

const SAVE_KEY = 'eternal_loop_run';

/**
 * Handles between-run persistence using localStorage.
 * No server needed — fully static site compatible.
 */
export class RunManager {
  private data: RunData;

  constructor() {
    this.data = this.load();
  }

  get current(): Readonly<RunData> { return this.data; }

  onRunEnded(victory: boolean): void {
    if (victory) {
      this.data.metaPoints += 25;
    } else {
      this.data.totalDeaths++;
      this.data.metaPoints += 5; // consolation reward
    }
    this.save();
  }

  startNewRun(): void {
    this.data.runNumber++;
    this.save();
  }

  /**
   * Spend meta-points to upgrade a stat for future runs.
   * Returns true if the upgrade was purchased.
   */
  upgrade(stat: 'hp' | 'atk' | 'def', cost = 10): boolean {
    if (this.data.metaPoints < cost) return false;
    this.data.metaPoints -= cost;
    if (stat === 'hp')  this.data.bonusMaxHp   += 10;
    if (stat === 'atk') this.data.bonusAttack  += 2;
    if (stat === 'def') this.data.bonusDefense += 2;
    this.save();
    return true;
  }

  private save(): void {
    localStorage.setItem(SAVE_KEY, JSON.stringify(this.data));
  }

  private load(): RunData {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      return raw ? (JSON.parse(raw) as RunData) : createRunData();
    } catch {
      return createRunData();
    }
  }
}
