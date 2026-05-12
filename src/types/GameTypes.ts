// ── Shared type definitions ───────────────────────────────────────────────
// No game-logic imports here — keeps this file importable everywhere safely.

export type GameScreen = 'shop' | 'wave-announce' | 'battle' | 'result';
export type ActionCategory = 'attack' | 'action' | 'item';
export type EmotionType = 'neutral' | 'fear' | 'rage' | 'despair' | 'hope' | 'focus';

// ── Body parts (boss only) ────────────────────────────────────────────────
export interface BodyPartDef {
  id:             string;
  name:           string;
  hpRatio:        number;   // fraction of boss total HP this part has
  attackDebuff:   number;   // % attack reduction when destroyed (0–1)
  defenseDebuff:  number;   // % defense reduction when destroyed (0–1)
}

export interface BodyPartState extends BodyPartDef {
  maxHp:     number;
  currentHp: number;
  destroyed: boolean;
}

// ── Monster / Boss configs (from data files) ─────────────────────────────
export interface MonsterConfig {
  id:           string;
  name:         string;
  sprite:       string;
  maxHp:        number;
  attack:       number;
  defense:      number;
  goldReward:   number;
  isBoss:       false;
  patternId:    string;   // bullet pattern ID
}

export interface BossConfig {
  id:           string;
  name:         string;
  sprite:       string;
  totalHp:      number;
  baseAttack:   number;
  baseDefense:  number;
  goldReward:   number;
  isBoss:       true;
  bodyParts:    BodyPartDef[];
  patterns:     { phase0: string; phase1: string; phase2: string };
}

export type EnemyConfig = MonsterConfig | BossConfig;

// ── Shop ─────────────────────────────────────────────────────────────────
export interface ShopItemDef {
  id:          string;
  name:        string;
  description: string;
  price:       number;
  icon:        string;
  maxStock:    number;   // per run
}

// ── Wave structure ────────────────────────────────────────────────────────
export interface WaveDef {
  waveNumber: number;
  isBoss:     boolean;
  enemies:    EnemyConfig[];   // 1–3 for normal, 1 for boss
}

// ── Inventory item instance ───────────────────────────────────────────────
export interface InventoryItem {
  def:      ShopItemDef;
  quantity: number;
}
