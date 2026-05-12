/**
 * All visual feedback for one character's DOM element.
 * Attach one instance per character sprite element.
 *
 * CSS animations are restarted cleanly via the "reflow trick":
 *   remove class → force reflow (offsetWidth read) → re-add class
 * This lets the same animation fire twice in a row without skipping.
 */
export class FeedbackHandler {
  constructor(private readonly el: HTMLElement) {}

  // ── Flash effects ────────────────────────────────────────────────────────

  triggerHitFlash(isCrit = false): void {
    this.replayClass(isCrit ? 'crit-flash' : 'hit-flash');
  }

  triggerHealFlash(): void {
    this.replayClass('heal-flash');
  }

  // ── Shake ────────────────────────────────────────────────────────────────

  triggerShake(): void {
    this.replayClass('shaking');
  }

  // ── Floating numbers ─────────────────────────────────────────────────────

  showDamageNumber(amount: number, isCrit: boolean): void {
    this.spawnFloater(isCrit ? `${amount}!!` : `${amount}`, isCrit ? 'crit' : 'damage');
  }

  showHealNumber(amount: number): void {
    this.spawnFloater(`+${amount}`, 'heal');
  }

  // ── Death effect (hook for future particle VFX) ──────────────────────────

  triggerDeathEffect(): void {
    this.el.style.opacity = '0.3';
    this.el.style.filter  = 'grayscale(1)';
  }

  // ── Helpers ──────────────────────────────────────────────────────────────

  private replayClass(cls: string): void {
    this.el.classList.remove(cls);
    void this.el.offsetWidth; // force reflow — restarts CSS animation
    this.el.classList.add(cls);
    this.el.addEventListener('animationend', () => this.el.classList.remove(cls), { once: true });
  }

  private spawnFloater(text: string, kind: 'damage' | 'crit' | 'heal'): void {
    const rect   = this.el.getBoundingClientRect();
    const floater = document.createElement('div');
    floater.className   = `num-floater ${kind}`;
    floater.textContent = text;
    floater.style.left  = `${rect.left + rect.width / 2}px`;
    floater.style.top   = `${rect.top + 10}px`;
    document.body.appendChild(floater);
    floater.addEventListener('animationend', () => floater.remove(), { once: true });
  }
}
