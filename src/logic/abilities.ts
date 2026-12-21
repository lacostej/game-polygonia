/** Copy-ability data and the rules for gaining and losing an ability. */

export type AbilityId = 'none' | 'warrior' | 'stone' | 'fire' | 'ice' | 'spark' | 'tornado' | 'leaf';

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
  // Abilities come from Maxime's creatures: Bing (Warrior), Roc (Stone), Braise (Fire),
  // Yata (Ice), Foudre (Spark), Aero (Tornado), Feuillou (Leaf).
  none: { id: 'none', name: 'Normal', color: 0xffd740, sides: 4, hint: 'Palm strike' },
  warrior: { id: 'warrior', name: 'Warrior', color: 0x90a4ae, sides: 8, hint: 'Sword slash, up-slash in the air' },
  stone: { id: 'stone', name: 'Stone', color: 0x9e9e9e, sides: 6, hint: 'Hold to turn to rock and crush' },
  fire: { id: 'fire', name: 'Fire', color: 0xff6e40, sides: 3, hint: 'Hold to breathe fire, burns wood' },
  ice: { id: 'ice', name: 'Ice', color: 0x80d8ff, sides: 6, hint: 'Hold to freeze enemies, then touch them to kick' },
  spark: { id: 'spark', name: 'Spark', color: 0xffee58, sides: 5, hint: 'Hold for an electric shield' },
  tornado: { id: 'tornado', name: 'Tornado', color: 0xb0bec5, sides: 4, hint: 'Spin into a tornado' },
  leaf: { id: 'leaf', name: 'Leaf', color: 0x66bb6a, sides: 5, hint: 'Throw leaves; hold jump to fall slowly' },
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
