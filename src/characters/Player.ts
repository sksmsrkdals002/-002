import { Character } from './Character';
import { createStats, applyRunBonuses, heal } from '../core/CharacterStats';
import { battleEvents } from '../core/BattleEvents';
import { EmotionSystem } from '../systems/EmotionSystem';
import { AttackAction } from '../actions/AttackAction';
import { PowerStrikeSkill } from '../actions/skills/PowerStrikeSkill';
import { HealingWaveSkill } from '../actions/skills/HealingWaveSkill';
import type { BattleAction } from '../actions/BattleAction';
import type { SkillAction } from '../actions/SkillAction';
import type { InventoryItem, ShopItemDef } from '../types/GameTypes';
import type { RunData } from '../roguelike/RunData';

export class Player extends Character {
  readonly emotion = new EmotionSystem();
  readonly attackActions: BattleAction[];
  readonly skills: SkillAction[];
  readonly inventory: InventoryItem[] = [];

  // Passive item effects (set by shop items)
  soulBarrierLevel = 0;    // reduces bullet hitbox
  ghostStepBonus   = 0;    // bullet movement speed bonus
  rageBonusAtk     = 0;    // extra rage attack%
  berserkerBlood   = false;// auto-buff below 30% hp
  focusGemActive   = false;// start battle in focus
  deathNegUsed     = false;

  private _gold = 0;

  constructor(spriteEl: HTMLElement) {
    super('영웅', createStats(100, 18, 8), spriteEl);
    const ps = new PowerStrikeSkill();
    const hw = new HealingWaveSkill();
    this.skills = [ps, hw];
    this.attackActions = [new AttackAction(), ps, hw];
  }

  get gold(): number { return this._gold; }

  earnGold(amount: number): void {
    this._gold += amount;
    battleEvents.emit('goldEarned', { amount, total: this._gold });
  }

  spendGold(amount: number): boolean {
    if (this._gold < amount) return false;
    this._gold -= amount;
    return true;
  }

  applyRunData(data: RunData): void {
    applyRunBonuses(this.stats, data.bonusMaxHp, data.bonusAttack, data.bonusDefense);
  }

  addToInventory(def: ShopItemDef): void {
    const existing = this.inventory.find(i => i.def.id === def.id);
    if (existing) { existing.quantity++; }
    else          { this.inventory.push({ def, quantity: 1 }); }
    this.applyPassiveEffect(def);
  }

  useItem(defId: string): boolean {
    const slot = this.inventory.find(i => i.def.id === defId && i.quantity > 0);
    if (!slot) return false;
    const consumed = this.applyActiveEffect(slot.def);
    if (consumed) {
      slot.quantity--;
      if (slot.quantity === 0) this.inventory.splice(this.inventory.indexOf(slot), 1);
    }
    return consumed;
  }

  onTurnStart(): void {
    for (const s of this.skills) s.tickCooldown();

    // Hope regen
    if (this.emotion.type === 'hope' && this.emotion.info.regenRatio > 0) {
      const regen = Math.round(this.stats.maxHp * this.emotion.info.regenRatio);
      heal(this.stats, regen);
      battleEvents.emit('log', { message: `희망의 기운으로 ${regen} HP 회복!`, type: 'heal' });
    }

    battleEvents.emit('playerTurnStarted', {
      skills: [
        { buttonId: 'btn-power-strike', cdLabelId: 'cd-power-strike',
          cooldown: this.skills[0].currentCooldown, maxCooldown: this.skills[0].maxCooldown },
        { buttonId: 'btn-healing-wave', cdLabelId: 'cd-healing-wave',
          cooldown: this.skills[1].currentCooldown, maxCooldown: this.skills[1].maxCooldown },
      ],
    });
  }

  // Called from Character.receiveDamage override path via BattleManager
  reactToDamage(amount: number): void {
    const ratio = amount / this.stats.maxHp;
    this.emotion.onDamageReceived(ratio);
    if (this.hpPercent < 0.25) this.emotion.onCriticalHp();
    battleEvents.emit('emotionChanged', { emotion: this.emotion.type, intensity: this.emotion.intensity });
  }

  private applyPassiveEffect(def: ShopItemDef): void {
    switch (def.id) {
      case 'iron_will':      this.stats.maxHp += 20; this.stats.currentHp += 20; break;
      case 'soul_barrier':   this.soulBarrierLevel++; this.stats.defense += 3; break;
      case 'rage_charm':     this.rageBonusAtk += 0.15; break;
      case 'ghost_step':     this.ghostStepBonus += 0.3; break;
      case 'focus_gem':      this.focusGemActive = true; break;
      case 'berserker_blood':this.berserkerBlood = true; break;
    }
  }

  private applyActiveEffect(def: ShopItemDef): boolean {
    switch (def.id) {
      case 'hp_potion':
        if (this.emotion.info.healMod === 0) {
          battleEvents.emit('log', { message: '현재 상태에서는 회복할 수 없다!', type: 'system' });
          return false;
        }
        heal(this.stats, Math.round(40 * this.emotion.info.healMod));
        battleEvents.emit('log', { message: '회복 물약을 마셨다. HP 40 회복!', type: 'heal' });
        return true;
      case 'calm_tea':
        this.emotion.setEmotion('neutral', 50);
        battleEvents.emit('emotionChanged', { emotion: 'neutral', intensity: 50 });
        battleEvents.emit('log', { message: '평온의 차를 마셨다. 마음이 안정된다.', type: 'emotion' });
        return true;
    }
    return false;
  }
}
