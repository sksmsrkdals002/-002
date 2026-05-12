import { EventEmitter } from './EventEmitter';
import type { EmotionType } from '../types/GameTypes';

export enum BattleState {
  NotStarted  = 'NotStarted',
  PlayerTurn  = 'PlayerTurn',
  BulletPhase = 'BulletPhase',
  EnemyTurn   = 'EnemyTurn',
  Victory     = 'Victory',
  Defeat      = 'Defeat',
}

export type LogType = 'normal' | 'damage' | 'crit' | 'heal' | 'system' | 'phase' | 'emotion' | 'gold';

export type BattleEventMap = {
  damageDealt:       { targetName: string; amount: number; isCrit: boolean; partName?: string };
  healReceived:      { targetName: string; amount: number };
  characterDied:     { name: string };
  bodyPartDestroyed: { partName: string };
  stateChanged:      { state: BattleState };
  playerTurnStarted: { skills: SkillStatus[] };
  emotionChanged:    { emotion: EmotionType; intensity: number };
  goldEarned:        { amount: number; total: number };
  log:               { message: string; type: LogType };
};

export interface SkillStatus {
  buttonId:    string;
  cdLabelId:   string;
  cooldown:    number;
  maxCooldown: number;
}

export const battleEvents = new EventEmitter<BattleEventMap>();
