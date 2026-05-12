import { type CharacterStats, isAlive, hpPercent, takeDamage, heal } from '../core/CharacterStats';
import { FeedbackHandler } from '../feedback/FeedbackHandler';
import { battleEvents } from '../core/BattleEvents';

export abstract class Character {
  readonly feedback: FeedbackHandler;

  constructor(
    readonly name: string,
    readonly stats: CharacterStats,
    spriteEl: HTMLElement,
  ) {
    this.feedback = new FeedbackHandler(spriteEl);
  }

  get isAlive():   boolean { return isAlive(this.stats); }
  get hpPercent(): number  { return hpPercent(this.stats); }

  receiveDamage(amount: number, isCrit = false, partName?: string): void {
    takeDamage(this.stats, amount);
    this.feedback.triggerHitFlash(isCrit);
    this.feedback.triggerShake();
    this.feedback.showDamageNumber(amount, isCrit);
    battleEvents.emit('damageDealt', { targetName: this.name, amount, isCrit, partName });

    if (!this.isAlive) {
      this.onDeath();
      battleEvents.emit('characterDied', { name: this.name });
    }
  }

  receiveHealing(amount: number): void {
    heal(this.stats, amount);
    this.feedback.triggerHealFlash();
    this.feedback.showHealNumber(amount);
    battleEvents.emit('healReceived', { targetName: this.name, amount });
  }

  protected onDeath(): void {
    this.feedback.triggerDeathEffect();
  }
}
