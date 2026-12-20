/** Copy-ability data and the rules for gaining and losing an ability. */

export type AbilityId = 'none' | 'blade' | 'stone' | 'fire';

export interface AbilityInfo {
  id: AbilityId;
  name: string;
  /** Main colour, also used to tint Kenshya. */
  color: number;
  /** Number of sides of the shard shape, matching the enemy that gives it. */
  sides: number;
  hint: string;
}

export const ABILITIES: Record<AbilityId, AbilityInfo> = {
  none: { id: 'none', name: 'Normal', color: 0x4fc3f7, sides: 6, hint: 'Palm strike' },
  blade: { id: 'blade', name: 'Blade', color: 0x9ccc65, sides: 3, hint: 'Slash, up-slash in the air' },
  stone: { id: 'stone', name: 'Stone', color: 0x9e9e9e, sides: 4, hint: 'Hold to turn to stone and crush' },
  fire: { id: 'fire', name: 'Fire', color: 0xff8a3d, sides: 5, hint: 'Hold to breathe fire, burns wood' },
};

/**
 * Tracks which ability Kenshya holds. Kept free of Phaser so it can be unit tested.
 */
export class AbilityState {
  private _current: AbilityId = 'none';

  get current(): AbilityId {
    return this._current;
  }

  get hasAbility(): boolean {
    return this._current !== 'none';
  }

  /** Take the ability from a shard. Returns false if Kenshya already holds one. */
  absorb(id: AbilityId): boolean {
    if (id === 'none' || this.hasAbility) return false;
    this._current = id;
    return true;
  }

  /** Taking a hit knocks the ability out. Returns the lost ability, or null. */
  loseOnHit(): AbilityId | null {
    return this.release();
  }

  /** The player chose to throw the ability away. Returns it, or null. */
  drop(): AbilityId | null {
    return this.release();
  }

  private release(): AbilityId | null {
    if (!this.hasAbility) return null;
    const lost = this._current;
    this._current = 'none';
    return lost;
  }
}
