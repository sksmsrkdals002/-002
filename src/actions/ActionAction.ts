import { BattleAction } from './BattleAction';
import { battleEvents } from '../core/BattleEvents';
import type { Character } from '../characters/Character';
import type { Player } from '../characters/Player';
import type { EmotionType } from '../types/GameTypes';

/** "행동" tab actions — affect emotion, observe enemies, defend, etc. */

abstract class ActionBase extends BattleAction {
  readonly category = 'action' as const;
}

// ── 명상 ──────────────────────────────────────────────────────────────────
export class MeditateAction extends ActionBase {
  readonly name = '명상';
  readonly description = '마음을 가라앉혀 집중 또는 평온 상태에 진입한다.';

  execute(user: Character, _target: Character): boolean {
    const p = user as Player;
    const cur = p.emotion.type;
    const next: EmotionType = (cur === 'neutral' || cur === 'hope') ? 'focus' : 'neutral';
    p.emotion.setEmotion(next, 75);
    battleEvents.emit('emotionChanged', { emotion: next, intensity: 75 });
    battleEvents.emit('log', {
      message: next === 'focus'
        ? '명상으로 정신을 집중시켰다. 집중 상태!  '
        : '명상으로 마음이 안정됐다. 평온 상태!',
      type: 'emotion',
    });
    return true;
  }
}

// ── 도발 ──────────────────────────────────────────────────────────────────
export class ProvokeAction extends ActionBase {
  readonly name = '도발';
  readonly description = '분노 상태에 진입. 공격력 +30%지만 방어력 -20%.';

  execute(user: Character, _target: Character): boolean {
    const p = user as Player;
    p.emotion.setEmotion('rage', 90);
    battleEvents.emit('emotionChanged', { emotion: 'rage', intensity: 90 });
    battleEvents.emit('log', {
      message: '분노가 타오른다! 공격력이 크게 오르지만 위험해진다.',
      type: 'emotion',
    });
    return true;
  }
}

// ── 기도 ──────────────────────────────────────────────────────────────────
export class PrayAction extends ActionBase {
  readonly name = '기도';
  readonly description = '희망 상태에 진입. 모든 스탯 +10%, 매 턴 HP 소량 회복.';

  execute(user: Character, _target: Character): boolean {
    const p = user as Player;
    p.emotion.setEmotion('hope', 70);
    battleEvents.emit('emotionChanged', { emotion: 'hope', intensity: 70 });
    battleEvents.emit('log', {
      message: '희망의 빛이 피어난다! 조금씩 회복될 것 같다.',
      type: 'emotion',
    });
    return true;
  }
}

// ── 관찰 ──────────────────────────────────────────────────────────────────
export class ObserveAction extends ActionBase {
  readonly name = '관찰';
  readonly description = '적을 관찰한다. 다음 공격 데미지 +60%.';
  private _buffActive = false;

  get buffActive(): boolean { return this._buffActive; }
  consumeBuff(): void       { this._buffActive = false; }

  execute(_user: Character, target: Character): boolean {
    this._buffActive = true;
    battleEvents.emit('log', {
      message: `${target.name}의 약점을 간파했다. 다음 공격 위력이 크게 오른다!`,
      type: 'system',
    });
    return true;
  }
}

// ── 방어 자세 ─────────────────────────────────────────────────────────────
export class DefendAction extends ActionBase {
  readonly name = '방어 자세';
  readonly description = '이번 적 턴에 받는 피해를 50% 감소시킨다.';
  private _active = false;

  get active(): boolean { return this._active; }
  consume(): void       { this._active = false; }

  execute(_user: Character, _target: Character): boolean {
    this._active = true;
    battleEvents.emit('log', {
      message: '방어 자세를 취했다. 이번 적 공격 피해가 줄어든다.',
      type: 'system',
    });
    return true;
  }
}
