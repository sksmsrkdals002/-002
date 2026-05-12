import type { EmotionType } from '../types/GameTypes';

// ── Emotion metadata ──────────────────────────────────────────────────────
export interface EmotionInfo {
  label:        string;
  icon:         string;
  color:        string;
  description:  string;
  // Stat modifiers (multipliers)
  attackMod:    number;
  defenseMod:   number;
  healMod:      number;       // 0 = cannot heal
  critTakenMod: number;       // >1 = more likely to receive crits
  skillMod:     number;
  regenRatio:   number;       // HP regen per turn as ratio of maxHp (0 = none)
  deathNegation:boolean;      // survive one lethal hit
}

export const EMOTION_INFO: Record<EmotionType, EmotionInfo> = {
  neutral: {
    label: '평온', icon: '😐', color: '#888899',
    description: '안정된 상태. 특별한 효과 없음.',
    attackMod: 1.0, defenseMod: 1.0, healMod: 1.0,
    critTakenMod: 1.0, skillMod: 1.0, regenRatio: 0, deathNegation: false,
  },
  fear: {
    label: '공포', icon: '😨', color: '#6688ff',
    description: '공격력 -20% | 크리티컬 피격 확률 +30%',
    attackMod: 0.8, defenseMod: 0.95, healMod: 1.0,
    critTakenMod: 1.3, skillMod: 0.85, regenRatio: 0, deathNegation: false,
  },
  rage: {
    label: '분노', icon: '😡', color: '#ff4433',
    description: '공격력 +30% | 방어력 -20% | 회복 불가 | 아이템 사용 불가',
    attackMod: 1.3, defenseMod: 0.8, healMod: 0,
    critTakenMod: 1.0, skillMod: 1.1, regenRatio: 0, deathNegation: false,
  },
  despair: {
    label: '절망', icon: '💀', color: '#556677',
    description: '회복 불가 | 단 1회 사망 방지',
    attackMod: 0.9, defenseMod: 1.0, healMod: 0,
    critTakenMod: 1.0, skillMod: 0.9, regenRatio: 0, deathNegation: true,
  },
  hope: {
    label: '희망', icon: '✨', color: '#ffdd44',
    description: '모든 스탯 +10% | 매 턴 HP 2% 자동 회복',
    attackMod: 1.1, defenseMod: 1.1, healMod: 1.3,
    critTakenMod: 0.9, skillMod: 1.1, regenRatio: 0.02, deathNegation: false,
  },
  focus: {
    label: '집중', icon: '🎯', color: '#44ddff',
    description: '스킬 데미지 +25% | 피해 감소 10%',
    attackMod: 1.0, defenseMod: 1.1, healMod: 1.0,
    critTakenMod: 0.85, skillMod: 1.25, regenRatio: 0, deathNegation: false,
  },
};

// ── Runtime state ─────────────────────────────────────────────────────────
export class EmotionSystem {
  private _type: EmotionType = 'neutral';
  private _intensity = 50;          // 0–100 display only
  private _deathNegationUsed = false;

  get type(): EmotionType    { return this._type; }
  get intensity(): number    { return this._intensity; }
  get info(): EmotionInfo    { return EMOTION_INFO[this._type]; }

  setEmotion(type: EmotionType, intensity = 70): void {
    this._type = type;
    this._intensity = Math.min(100, Math.max(0, intensity));
  }

  /** Called when player takes damage — may trigger emotion shifts */
  onDamageReceived(damageRatio: number /* damage / maxHp */): void {
    if (damageRatio > 0.25) {
      // Big hit → fear or, if already fearful, despair
      this.shiftToward(this._type === 'fear' ? 'despair' : 'fear', 60 + damageRatio * 80);
    } else if (damageRatio > 0.12) {
      this.shiftToward('fear', 40);
    }
  }

  /** Called when HP drops critically low */
  onCriticalHp(): void {
    if (this._type === 'neutral' || this._type === 'fear') {
      this.shiftToward('despair', 80);
    }
  }

  /** Returns true if death should be negated (one-time) */
  tryNegotiateDeath(): boolean {
    if (this._type === 'despair' && !this._deathNegationUsed) {
      this._deathNegationUsed = true;
      this.setEmotion('neutral', 20);
      return true;
    }
    return false;
  }

  resetDeathNegation(): void { this._deathNegationUsed = false; }

  private shiftToward(target: EmotionType, intensity: number): void {
    // Don't overwrite rage with fear (rage is "louder")
    if (this._type === 'rage' && target === 'fear') return;
    this.setEmotion(target, intensity);
  }
}
