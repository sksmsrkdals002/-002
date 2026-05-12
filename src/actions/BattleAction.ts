import type { Character } from '../characters/Character';

/**
 * Command pattern base for every action.
 * execute() returns false if the action fizzled (e.g. already dead target).
 */
export abstract class BattleAction {
  abstract readonly name: string;
  abstract readonly description: string;

  abstract execute(user: Character, target: Character): boolean;

  canUse(_user: Character): boolean { return true; }

  /** Short tooltip shown under button */
  previewText(_user: Character, _target: Character): string {
    return this.description;
  }
}
