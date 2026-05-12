import type { BattleAction } from '../actions/BattleAction';

type SubmitFn = (action: BattleAction) => void;

/**
 * Wires HTML buttons to BattleAction instances.
 * Call setActions() once per battle with the current player's action list.
 * Call setSubmitHandler() to route button clicks to BattleManager.
 */
export class ActionMenu {
  private submitFn?: SubmitFn;
  private actions: BattleAction[] = [];

  private readonly ids = ['btn-attack', 'btn-power-strike', 'btn-healing-wave'];

  constructor() {
    for (const id of this.ids) {
      document.getElementById(id)!.addEventListener('click', () => {
        const idx = this.ids.indexOf(id);
        if (this.submitFn && this.actions[idx]) {
          this.submitFn(this.actions[idx]);
        }
      });
    }
  }

  setActions(actions: BattleAction[]): void {
    this.actions = actions;
  }

  setSubmitHandler(fn: SubmitFn): void {
    this.submitFn = fn;
  }
}
