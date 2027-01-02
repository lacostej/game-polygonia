import Phaser from 'phaser';
import { START_CALM_MS } from '../logic/difficulty';
import { isTouchScreen, setGameButtonsVisible } from '../touch';
import { drawBackground } from '../art';
import { music } from '../audio/music';
import { Controls } from '../controls';
import { BossBase, Daltorko, Enemy, type EnemyKind, Pentragon, Skelocto, Tokiro, Triangulo } from '../entities/Enemy';
import { PLAYER, Player } from '../entities/Player';
import { ABILITIES, type AbilityId } from '../logic/abilities';
import { starPolygon } from '../logic/polygon';
import { BUBBLES, parseLevel, type ParsedLevel, type SpawnKind, TILE, type TileKind } from '../logic/level';
import { countedFreed, HEDGEHOGS_IN_GAME, WORLDS } from '../levels/index';
import type { SongId } from '../audio/songs';
import type { BossKind, LevelDef, ThemeId, WorldDef } from '../levels/types';
import { VILLAGE_WORLD } from '../levels/village';
import { customWorld } from '../levels/custom';
import type { CustomLevel } from '../logic/customLevel';
import type { Cell, SpawnKind as Kind } from '../logic/level';
import { type Beaten, finalBoss, type Freed, levelKey, loadBeaten, loadFreed, recordBeaten, recordFreed, saveBeaten, saveFreed, totalFreed } from '../logic/progress';

type Tile = Phaser.Physics.Arcade.Image & { kind: TileKind; col: number; row: number };
type Shard = Phaser.Physics.Arcade.Image & { ability: AbilityId; pickupAt: number; expireAt: number };

interface Strike {
  rect: Phaser.Geom.Rectangle;
  damage: number;
  until: number;
  hit: Set<Enemy>;
  offsetX: number;
  offsetY: number;
  image?: Phaser.GameObjects.Image;
}

const ENEMY_SPAWNS: Partial<Record<SpawnKind, { kind: EnemyKind; corrupted: boolean }>> = {
  wobbit: { kind: 'wobbit', corrupted: false },
  flapgon: { kind: 'flapgon', corrupted: false },
  bing: { kind: 'bing', corrupted: false },
  roc: { kind: 'roc', corrupted: false },
  braise: { kind: 'braise', corrupted: false },
  spikey: { kind: 'spikey', corrupted: false },
  corruptBing: { kind: 'bing', corrupted: true },
  corruptRoc: { kind: 'roc', corrupted: true },
  yata: { kind: 'yata', corrupted: false },
  foudre: { kind: 'foudre', corrupted: false },
  aero: { kind: 'aero', corrupted: false },
  feuillou: { kind: 'feuillou', corrupted: false },
};

const SHARD_LIFETIME_MS = 6000;
/** A power bubble comes back after this long, so nobody gets stuck at a wooden wall or cracked floor. */
const BUBBLE_RETURN_MS = 8000;

/** What a stage starts with: which level, and the ability carried over from the last one. */
export interface StageData {
  /** Kenshya's village, the training ground. */
  training?: boolean;
  /** Health carried over from the level before (Jerome); a level entered from the level select starts full. */
  hp?: number;
  /** From the secret level select: which final boss to fight, whatever the hedgehogs. */
  finalBoss?: 'daltorko' | 'tokiro';
  /** A level from the level editor. Nothing is recorded, and leaving it goes back to the editor. */
  custom?: CustomLevel;
  world?: number;
  level?: number;
  ability?: AbilityId;
}

/** One playable stage: builds the map, runs the copy-ability rules and the HUD. */
export class StageScene extends Phaser.Scene {
  private level!: ParsedLevel;
  private controls!: Controls;
  private player!: Player;
  private boss: BossBase | null = null;
  private darkness: Phaser.GameObjects.Image | null = null;
  private savedTokiro = false;
  private solids!: Phaser.Physics.Arcade.StaticGroup;
  private grid = new Map<string, Tile>();
  private enemies!: Phaser.Physics.Arcade.Group;
  private shards!: Phaser.Physics.Arcade.Group;
  private playerShots!: Phaser.Physics.Arcade.Group;
  private enemyShots!: Phaser.Physics.Arcade.Group;
  private pickups!: Phaser.Physics.Arcade.StaticGroup;
  private strikes: Strike[] = [];
  private particles!: Phaser.GameObjects.Particles.ParticleEmitter;
  private sparkField!: Phaser.GameObjects.Graphics;
  private sparkTickAt = 0;
  private door!: Phaser.Physics.Arcade.Image;
  private goalOpen = false;
  private hedgehogsFreed = 0;
  private hedgehogsTotal = 0;
  private finished = false;
  private pauseMenu: Phaser.GameObjects.Container | null = null;
  private hud!: {
    hp: Phaser.GameObjects.Image[];
    ability: Phaser.GameObjects.Text;
    hint: Phaser.GameObjects.Text;
    hedgehogs: Phaser.GameObjects.Text;
    bossBar: Phaser.GameObjects.Rectangle;
    bossBack: Phaser.GameObjects.Rectangle;
    bossLabel: Phaser.GameObjects.Text;
  };

  private worldIndex = 0;
  private training = false;
  private custom: CustomLevel | undefined;
  private customWorld: WorldDef | null = null;
  private startHp: number | undefined;
  /**
   * Real time (performance.now) until which monsters wait at the start, set on the first frame: building the
   * stage can take a while, and the scene clock jumps when a scene starts.
   */
  calmUntil = 0;
  get calm(): boolean {
    return this.calmUntil === 0 || performance.now() < this.calmUntil;
  }
  /** Set by a tap on the level clear screen (phones have no Space key). */
  private tappedToGoOn = false;
  private forcedFinalBoss: 'daltorko' | 'tokiro' | undefined;
  /** Last place Kenshya stood, to put him back after a fall when invincible. */
  private lastSafe = { x: 0, y: 0 };
  private water = new Set<string>();
  private fishCaught = 0;
  private fishing: {
    biteAt: number;
    until: number;
    bobber: Phaser.GameObjects.Image;
    line: Phaser.GameObjects.Graphics;
    alert?: Phaser.GameObjects.Text;
  } | null = null;
  private levelIndex = 0;
  private startAbility: AbilityId = 'none';

  constructor() {
    super('stage');
  }

  init(data: StageData): void {
    this.training = !!data.training;
    this.custom = data.custom;
    this.customWorld = data.custom ? customWorld(data.custom) : null;
    this.forcedFinalBoss = data.finalBoss;
    this.worldIndex = Phaser.Math.Clamp(data.world ?? 0, 0, WORLDS.length - 1);
    this.levelIndex = Phaser.Math.Clamp(data.level ?? 0, 0, this.world.levels.length - 1);
    this.startAbility = data.ability ?? 'none';
    this.startHp = data.hp;
  }

  private get world(): WorldDef {
    if (this.customWorld) return this.customWorld;
    return this.training ? VILLAGE_WORLD : WORLDS[this.worldIndex];
  }

  private get levelDef(): LevelDef {
    return this.world.levels[this.levelIndex];
  }

  private get theme(): ThemeId {
    return this.levelDef.theme ?? this.world.theme;
  }

  private get song(): SongId {
    return this.levelDef.song ?? this.world.song;
  }

  private get freed(): Freed {
    return (this.registry.get('freed') as Freed | undefined) ?? loadFreed(globalThis.localStorage);
  }

  create(): void {
    this.grid.clear();
    this.darkness = null;
    this.water.clear();
    this.fishing = null;
    this.fishCaught = 0;
    this.savedTokiro = false;
    this.strikes = [];
    this.boss = null;
    this.goalOpen = false;
    this.finished = false;
    this.pauseMenu = null;
    this.hedgehogsFreed = 0;
    this.calmUntil = 0;

    this.level = parseLevel(this.levelDef.map);
    this.hedgehogsTotal = this.level.spawns.filter((x) => x.kind === 'hedgehog').length;
    const worldW = this.level.cols * TILE;
    const worldH = this.level.rows * TILE;
    this.physics.world.setBounds(0, 0, worldW, worldH + 200);
    // The top is closed too, so nobody flies over a tunnel's roof; the bottom stays open for falls.
    this.physics.world.setBoundsCollision(true, true, true, false);
    drawBackground(this, worldW, worldH, this.theme);

    this.controls = new Controls(this);
    this.solids = this.physics.add.staticGroup();
    this.pickups = this.physics.add.staticGroup();
    // The group applies its own defaults to bodies on add, so world-bounds collision is set here.
    this.enemies = this.physics.add.group({ runChildUpdate: false, collideWorldBounds: true });
    this.shards = this.physics.add.group();
    this.playerShots = this.physics.add.group({ allowGravity: false });
    this.enemyShots = this.physics.add.group({ allowGravity: false });
    this.particles = this.add.particles(0, 0, 'bit', {
      speed: { min: 80, max: 240 },
      lifespan: 500,
      scale: { start: 1.4, end: 0 },
      rotate: { min: 0, max: 360 },
      emitting: false,
    });
    this.particles.setDepth(30);
    this.sparkField = this.add.graphics().setDepth(26);

    this.buildTiles();
    this.buildSpawns();
    this.buildColliders();
    this.buildHud();

    const cam = this.cameras.main;
    cam.setBounds(0, 0, worldW, worldH);
    cam.startFollow(this.player, true, 0.12, 0.12, 0, 40);
    cam.fadeIn(300);
    if (this.theme === 'dark') {
      this.darkness = this.add.image(0, 0, 'darkness').setScrollFactor(0).setDepth(90);
      // In the dark, the boss and the shots glow so they can still be seen.
      (this.boss as BossBase | null)?.glowInDark(95);
    }
    music.play(this.song);
    this.input.keyboard?.on('keydown-M', () => music.toggleMute());
    // Esc opens a menu to resume or quit; while it is open, Enter or Q quits to the title.
    this.input.keyboard?.on('keydown-ESC', () => this.togglePause());
    this.input.keyboard?.on('keydown-Q', () => this.quitFromPause());
    this.input.keyboard?.on('keydown-ENTER', () => this.quitFromPause());
    // If the browser kept audio locked, the next key press or click unlocks it.
    this.input.keyboard?.once('keydown', () => music.unlock());
    this.input.once('pointerdown', () => music.unlock());
    this.banner(this.training || this.custom ? this.levelDef.name : `${this.worldIndex + 1}-${this.levelIndex + 1}  ${this.levelDef.name}`, 0xffffff);
  }

  // ---------- Building the stage ----------

  private buildTiles(): void {
    const ground = new Set(this.level.tiles.filter((t) => t.kind === 'ground').map((t) => `${t.col},${t.row}`));
    const isGround = (c: number, r: number) => ground.has(`${c},${r}`);
    for (const t of this.level.tiles) {
      const x = t.col * TILE + TILE / 2;
      if (t.kind === 'water') {
        // Water is not solid: it is drawn over Kenshya, who can wade in it.
        this.add.image(x, t.row * TILE + TILE / 2, 'tile-water').setDepth(20);
        this.water.add(`${t.col},${t.row}`);
        continue;
      }
      let key: string;
      const theme = this.theme;
      if (t.kind === 'ground') key = isGround(t.col, t.row - 1) ? `tile-dirt-${theme}` : `tile-grass-${theme}`;
      else if (t.kind === 'platform') key = `tile-platform-${theme}`;
      else key = `tile-${t.kind}`;
      const y = t.kind === 'platform' ? t.row * TILE + 7 : t.row * TILE + TILE / 2;
      const tile = this.solids.create(x, y, key) as Tile;
      tile.kind = t.kind;
      tile.col = t.col;
      tile.row = t.row;
      if (t.kind === 'platform') {
        // One-way platform: jump up through it, land on top.
        tile.body!.checkCollision.down = false;
        tile.body!.checkCollision.left = false;
        tile.body!.checkCollision.right = false;
      }
      this.grid.set(`${t.col},${t.row}`, tile);
    }
  }

  private buildSpawns(): void {
    const { start, goal } = this.level;
    this.player = new Player(this, start.col * TILE + TILE / 2, (start.row + 1) * TILE - 22);
    if (this.startHp !== undefined) this.player.hp = Phaser.Math.Clamp(this.startHp, 1, PLAYER.maxHp);

    // The door is open unless the level has a boss to beat first.
    this.goalOpen = !this.level.spawns.some((s) => s.kind === 'boss');
    const doorKey = this.goalOpen ? 'door-open' : 'door-locked';
    this.door = this.physics.add.staticImage(goal.col * TILE + TILE / 2, (goal.row + 1) * TILE - 32, doorKey);
    this.door.setDepth(4);
    if (this.player.abilities.absorb(this.startAbility)) this.player.refreshLook();

    for (const s of this.level.spawns) {
      const cx = s.col * TILE + TILE / 2;
      const bottom = (s.row + 1) * TILE;
      const bubble = BUBBLES[s.kind];
      if (ENEMY_SPAWNS[s.kind]) {
        this.spawnEnemy(s);
      } else if (bubble) {
        const b = this.pickups.create(cx, bottom - 22, `bubble-${bubble}`) as Phaser.Physics.Arcade.Image;
        b.setData('kind', 'bubble').setData('ability', bubble).setDepth(7);
        this.tweens.add({ targets: b, y: b.y - 6, yoyo: true, repeat: -1, duration: 900, ease: 'Sine.InOut' });
      } else if (s.kind === 'sanoit') {
        // Friendly villagers stroll back and forth.
        const v = this.add.image(cx, bottom - 23, 'sanoit').setDepth(5);
        this.tweens.add({ targets: v, x: cx + 70, yoyo: true, repeat: -1, duration: 2200, ease: 'Sine.InOut', onYoyo: () => v.setFlipX(true), onRepeat: () => v.setFlipX(false) });
      } else if (s.kind === 'boss') {
        this.boss = this.makeBoss(this.levelDef.boss ?? 'triangulo', cx, bottom);
        this.enemies.add(this.boss);
        this.boss.afterAdd();
      } else if (s.kind === 'food') {
        const f = this.pickups.create(cx, bottom - 16, 'food') as Phaser.Physics.Arcade.Image;
        f.setData('kind', 'food').setDepth(5);
        this.tweens.add({ targets: f, y: f.y - 4, yoyo: true, repeat: -1, duration: 600 });
      } else if (s.kind === 'hedgehog') {
        const h = this.pickups.create(cx, bottom - 20, 'cage') as Phaser.Physics.Arcade.Image;
        h.setData('kind', 'hedgehog').setDepth(6);
        this.add.image(cx, bottom - 16, 'hedgehog').setDepth(5).setName(`hedgehog-${s.col}`);
        h.setData('hog', `hedgehog-${s.col}`);
      }
    }
  }

  private spawnEnemy(s: Cell & { kind: Kind }): void {
    const spec = ENEMY_SPAWNS[s.kind]!;
    const e = new Enemy(this, s.col * TILE + TILE / 2, (s.row + 1) * TILE - 20, spec.kind, spec.corrupted);
    e.setData('spawn', s);
    this.enemies.add(e);
    if (spec.kind === 'flapgon' || spec.kind === 'spikey') e.body.setAllowGravity(false);
  }

  /** The final level's boss depends on the hedgehogs: all freed means Tokiro, otherwise Daltorko. */
  private makeBoss(kind: BossKind, cx: number, bottom: number): BossBase {
    switch (kind) {
      case 'skelocto':
        return new Skelocto(this, cx, bottom - 50);
      case 'pentragon':
        return new Pentragon(this, cx, bottom - 30);
      case 'final':
        return (this.forcedFinalBoss ?? this.levelDef.finalBoss ?? finalBoss(countedFreed(this.freed), HEDGEHOGS_IN_GAME)) === 'tokiro'
          ? new Tokiro(this, cx, bottom + 60)
          : new Daltorko(this, cx, bottom - 20);
      default:
        return new Triangulo(this, cx, bottom - 60);
    }
  }

  private buildColliders(): void {
    const p = this.player;
    this.physics.add.collider(p, this.solids, (_pl, tileObj) => {
      const tile = tileObj as Tile;
      if (p.isStone && tile.kind === 'cracked' && tile.y > p.y) this.breakCracked(tile);
    });
    this.physics.add.collider(this.enemies, this.solids);
    this.physics.add.collider(this.shards, this.solids);

    this.physics.add.overlap(p, this.enemies, (_pl, enemyObj) => this.onTouchEnemy(enemyObj as Enemy));
    this.physics.add.overlap(this.playerShots, this.enemies, (shotObj, enemyObj) => {
      const shot = shotObj as Phaser.Physics.Arcade.Image;
      const e = enemyObj as Enemy;
      if (e.kicked) return;
      if (shot.getData('kind') === 'ice') e.freeze();
      else e.hurt(1, shot.x);
      shot.destroy();
    });
    // A kicked ice block knocks out every enemy it slides into.
    this.physics.add.overlap(this.enemies, this.enemies, (aObj, bObj) => {
      const [a, b] = [aObj as Enemy, bObj as Enemy];
      const [block, target] = a.kicked ? [a, b] : b.kicked ? [b, a] : [null, null];
      if (!block || !target || target.dead || target.kicked) return;
      target.hurt(3, block.x);
      block.hurt(block.hp, target.x);
    });
    this.physics.add.overlap(this.playerShots, this.solids, (flame, tileObj) => {
      const tile = tileObj as Tile;
      if (tile.kind === 'wood' && (flame as Phaser.GameObjects.Image).getData('kind') === 'fire') this.burnWood(tile);
      if (tile.kind !== 'platform') flame.destroy();
    });
    this.physics.add.overlap(this.enemyShots, this.solids, (shot, tileObj) => {
      if ((tileObj as Tile).kind !== 'platform' && (shot as Phaser.GameObjects.Image).getData('solid')) shot.destroy();
    });
    this.physics.add.overlap(p, this.enemyShots, (_pl, shot) => {
      if (p.invulnerable) return;
      p.hurt((shot as Phaser.GameObjects.Image).x);
      shot.destroy();
    });
    this.physics.add.overlap(p, this.shards, (_pl, shardObj) => this.tryAbsorb(shardObj as Shard));
    this.physics.add.overlap(p, this.pickups, (_pl, obj) => this.onPickup(obj as Phaser.Physics.Arcade.Image));
    this.physics.add.overlap(p, this.door, () => {
      if (this.goalOpen && !this.finished) this.stageClear();
    });
  }

  // ---------- Per-frame ----------

  get paused(): boolean {
    return this.pauseMenu !== null;
  }

  private togglePause(): void {
    if (this.finished) return;
    if (this.pauseMenu) {
      this.pauseMenu.destroy();
      this.pauseMenu = null;
      setGameButtonsVisible(true);
      this.physics.resume();
      this.tweens.resumeAll();
      this.time.paused = false;
      return;
    }
    this.physics.pause();
    this.tweens.pauseAll();
    this.time.paused = true;
    // The joystick and A B X Y do nothing in the menu; hiding them leaves only its buttons to tap.
    setGameButtonsVisible(false);
    const { width, height } = this.scale;
    const font = 'Arial Black, Arial, sans-serif';
    this.pauseMenu = this.add
      .container(0, 0, [
        this.add.rectangle(0, 0, width, height, 0x1d1b33, 0.75).setOrigin(0),
        this.add.text(width / 2, height / 2 - 90, 'Paused', { fontFamily: font, fontSize: '48px', color: '#ffca28' }).setOrigin(0.5),
        // Tappable buttons, so the menu also works on a phone (no Q or Enter key there).
        this.menuButton(width / 2, height / 2, isTouchScreen() ? 'Resume' : 'Resume  (Esc)', () => this.togglePause()),
        this.menuButton(width / 2, height / 2 + 70, `${this.custom ? 'Back to the editor' : 'Back to the level select'}${isTouchScreen() ? '' : '  (Q)'}`, () => this.quitFromPause()),
      ])
      .setScrollFactor(0)
      .setDepth(130);
  }

  private menuButton(x: number, y: number, label: string, onTap: () => void): Phaser.GameObjects.Text {
    return this.add
      .text(x, y, label, {
        fontFamily: 'Arial, sans-serif', fontSize: '24px', color: '#1d1b33', backgroundColor: '#ffca28',
        padding: { x: 16, y: 10 }, fixedWidth: 300, align: 'center',
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', onTap);
  }

  private quitFromPause(): void {
    if (!this.pauseMenu) return;
    this.time.paused = false;
    setGameButtonsVisible(true);
    if (this.custom) {
      this.scene.start('editor');
      return;
    }
    // Back to the level select, in this world's room (the village goes to the main room).
    this.scene.start('hub', this.training ? { room: 'hub', at: 0 } : { room: this.worldIndex, at: this.levelIndex + 1 });
  }

  update(time: number): void {
    if (this.pauseMenu) return;
    if (this.calmUntil === 0) this.calmUntil = performance.now() + START_CALM_MS;
    if (this.finished) {
      if (this.controls.jumpPressed() || this.tappedToGoOn) {
        this.tappedToGoOn = false;
        if (this.custom) {
          this.scene.start('editor');
          return;
        }
        const ability = this.player.abilities.current;
        const next = this.levelIndex + 1;
        // The next level keeps Kenshya's health and ability; after a world's boss, back to the level select
        // in front of the next world's door (the village is door 0).
        if (next < this.world.levels.length) this.scene.restart({ world: this.worldIndex, level: next, ability, hp: this.player.hp });
        else if (this.worldIndex + 1 < WORLDS.length) this.scene.start('hub', { room: 'hub', at: this.worldIndex + 2 });
        else this.scene.start('intro', { ending: this.savedTokiro ? 'tokiro' : 'daltorko', freed: totalFreed(countedFreed(this.freed)) });
      }
      return;
    }
    if (this.darkness) {
      const cam = this.cameras.main;
      this.darkness.setPosition(this.player.x - cam.scrollX, this.player.y - cam.scrollY);
    }
    if (this.updateFishing(time)) return;
    this.player.update(this.controls, time);
    const fallLimit = this.level.rows * TILE + 100;
    for (const e of this.enemies.getChildren() as Enemy[]) {
      if (e.y > fallLimit) {
        if (e instanceof BossBase) e.returnToStart();
        else e.destroy();
        continue;
      }
      e.update(time, this.player);
    }
    this.updateStrikes(time);
    this.updateSpark(time);
    this.updateShards(time);
    for (const f of this.playerShots.getChildren() as Phaser.Physics.Arcade.Image[]) {
      if (time > (f.getData('dieAt') as number)) f.destroy();
    }
    for (const s of this.enemyShots.getChildren() as Phaser.Physics.Arcade.Image[]) {
      if (time > (s.getData('dieAt') as number)) s.destroy();
    }
    if (this.player.onGround) this.lastSafe = { x: this.player.x, y: this.player.y - 4 };
    if (this.player.y > this.level.rows * TILE + 60 && !this.player.frozen) {
      // Invincible (secret level select): a fall puts Kenshya back where he last stood.
      if (this.registry.get('invincible')) this.player.body.reset(this.lastSafe.x, this.lastSafe.y);
      else this.playerDied();
    }
  }

  // ---------- Fishing (training village) ----------

  private waterNear(): { x: number; y: number } | null {
    const p = this.player;
    const col = Math.floor(p.x / TILE);
    const row = Math.floor((p.body.bottom + 2) / TILE);
    for (let k = 0; k <= 2; k++) {
      const c = col + p.facing * k;
      if (this.water.has(`${c},${row}`)) return { x: c * TILE + TILE / 2 + p.facing * 20, y: row * TILE + 2 };
    }
    return null;
  }

  /** Down + attack near water casts a line; attack again when the bobber dips. Returns true while fishing. */
  private updateFishing(time: number): boolean {
    const p = this.player;
    const c = this.controls;
    if (!this.fishing) {
      if (!this.water.size || !p.onGround || !c.down()) return false;
      const spot = this.waterNear();
      if (!spot || !c.attackPressed()) return false;
      p.setVelocityX(0);
      const line = this.add.graphics().setDepth(21);
      const bobber = this.add.image(spot.x, spot.y, 'bobber').setDepth(22);
      this.fishing = { biteAt: time + Phaser.Math.Between(1500, 4000), until: 0, bobber, line };
      return true;
    }
    const f = this.fishing;
    p.setVelocityX(0);
    p.syncLimbs(time);
    const tipX = p.x + p.facing * 36;
    const tipY = p.y - 40;
    f.line.clear();
    f.line.lineStyle(4, 0x8d6e63).lineBetween(p.x + p.facing * 12, p.y - 2, tipX, tipY);
    f.line.lineStyle(1, 0xffffff).lineBetween(tipX, tipY, f.bobber.x, f.bobber.y);
    const biting = time > f.biteAt;
    f.bobber.y = (f.bobber.getData('y0') ?? f.bobber.setData('y0', f.bobber.y).y) + (biting ? 6 : Math.sin(time / 300) * 2);
    if (biting && !f.alert) {
      f.alert = this.add.text(p.x, p.y - 70, '!', { fontFamily: 'Arial Black', fontSize: '40px', color: '#ffca28', stroke: '#1d1b33', strokeThickness: 6 }).setOrigin(0.5).setDepth(30);
      f.until = time + 900;
    }
    const pressed = c.attackPressed();
    if (biting && pressed) {
      this.fishCaught++;
      const fish = this.add.image(f.bobber.x, f.bobber.y, 'fish').setDepth(23).setTint(Phaser.Display.Color.HSVToRGB(Math.random(), 0.5, 1).color);
      this.tweens.add({ targets: fish, x: p.x, y: p.y - 50, angle: 360, duration: 600, ease: 'Quad.Out', onComplete: () => this.tweens.add({ targets: fish, alpha: 0, delay: 600, duration: 300, onComplete: () => fish.destroy() }) });
      this.banner(`Fish caught! (${this.fishCaught})`, 0x4fc3f7);
      this.stopFishing();
    } else if (biting && time > f.until) {
      this.banner('It got away...', 0xffffff);
      this.stopFishing();
    } else if (pressed || c.jumpPressed() || c.left() || c.right()) {
      this.stopFishing();
    }
    this.updateHud();
    return true;
  }

  private stopFishing(): void {
    if (!this.fishing) return;
    this.fishing.bobber.destroy();
    this.fishing.line.destroy();
    this.fishing.alert?.destroy();
    this.fishing = null;
  }

  private updateStrikes(time: number): void {
    this.strikes = this.strikes.filter((s) => {
      if (time > s.until) {
        s.image?.destroy();
        return false;
      }
      s.rect.x = this.player.x + s.offsetX;
      s.rect.y = this.player.y + s.offsetY;
      s.image?.setPosition(s.rect.centerX, s.rect.centerY);
      for (const e of this.enemies.getChildren() as Enemy[]) {
        if (s.hit.has(e) || e.dead) continue;
        if (Phaser.Geom.Intersects.RectangleToRectangle(s.rect, e.getBounds())) {
          s.hit.add(e);
          e.hurt(s.damage, this.player.x);
        }
      }
      return true;
    });
  }

  /** Spark: a zigzag shield around Kenshya that hurts enemies close by. */
  private updateSpark(time: number): void {
    const g = this.sparkField;
    g.clear();
    if (!this.player.sparking) return;
    const rot = time / 60;
    g.lineStyle(3, 0xffee58, 0.9);
    g.strokePoints(starPolygon(10, 56, 42, this.player.x, this.player.y, rot) as unknown as Phaser.Math.Vector2[], true);
    g.lineStyle(2, 0xffffff, 0.7);
    g.strokePoints(starPolygon(10, 46, 36, this.player.x, this.player.y, -rot) as unknown as Phaser.Math.Vector2[], true);
    if (time < this.sparkTickAt) return;
    this.sparkTickAt = time + 150;
    for (const e of this.enemies.getChildren() as Enemy[]) {
      if (!e.dead && Phaser.Math.Distance.Between(e.x, e.y, this.player.x, this.player.y) < 64) e.hurt(1, this.player.x);
    }
  }

  private updateShards(time: number): void {
    for (const s of this.shards.getChildren() as Shard[]) {
      s.angle += 4;
      if (time > s.expireAt) {
        this.burst(s.x, s.y, 6, ABILITIES[s.ability].color);
        s.destroy();
      } else if (s.expireAt - time < 2000) {
        s.setAlpha(Math.floor(time / 100) % 2 ? 0.3 : 1);
      }
    }
  }

  // ---------- Combat ----------

  private onTouchEnemy(e: Enemy): void {
    const p = this.player;
    if (e.dead || p.frozen) return;
    if (e.frozen) {
      e.kick(e.x >= p.x ? 1 : -1);
      return;
    }
    if (e.shielded) {
      // Tokiro rolled up: nothing hurts the shell, and it hurts Kenshya.
      if (!p.invulnerable) p.hurt(e.x);
      return;
    }
    if (p.crushing) {
      e.hurt(p.isStone && p.body.velocity.y > 100 ? 4 : 2, p.x);
      return;
    }
    const falling = p.body.velocity.y > 50;
    const fromAbove = p.body.bottom < e.body.top + 14;
    if (falling && fromAbove && e.stompable) {
      e.hurt(1, p.x);
      p.stompBounce();
    } else {
      p.hurt(e.x);
    }
  }

  spawnStrike(p: Player, kind: 'palm' | 'sword', air: boolean): void {
    const f = p.facing;
    let w: number, h: number, offsetX: number, offsetY: number, damage: number;
    if (kind === 'palm') {
      w = 30; h = 26; damage = 1;
      offsetX = f > 0 ? 12 : -42; offsetY = -14;
    } else if (air) {
      // Up-slash covers above and in front.
      w = 56; h = 64; damage = 2;
      offsetX = f > 0 ? -8 : -48; offsetY = -60;
    } else {
      w = 56; h = 44; damage = 2;
      offsetX = f > 0 ? 8 : -64; offsetY = -24;
    }
    const strike: Strike = {
      rect: new Phaser.Geom.Rectangle(p.x + offsetX, p.y + offsetY, w, h),
      damage, offsetX, offsetY,
      until: this.time.now + (kind === 'palm' ? 150 : 180),
      hit: new Set(),
    };
    if (kind === 'sword') {
      strike.image = this.add.image(0, 0, 'slash').setDepth(25).setFlipX(f < 0).setAngle(air ? -f * 50 : 0);
    }
    this.strikes.push(strike);
  }

  /** Fire or Ice breath: short-lived puffs in front of Kenshya. */
  spawnBreath(kind: 'fire' | 'ice', x: number, y: number, dir: number): void {
    const texture = kind === 'fire' ? 'flame' : 'frost';
    const puff = this.playerShots.create(x, y + Phaser.Math.Between(-6, 6), texture) as Phaser.Physics.Arcade.Image;
    puff.setFlipX(dir < 0).setDepth(24).setVelocityX(dir * 420 + this.player.body.velocity.x);
    puff.setData('dieAt', this.time.now + 280).setData('kind', kind);
    this.tweens.add({ targets: puff, scale: 1.6, alpha: 0.4, duration: 280 });
  }

  /** Leaf: one thrown leaf; `angleDeg` spreads the three leaves of a throw. */
  spawnLeaf(x: number, y: number, dir: number, angleDeg: number): void {
    const leaf = this.playerShots.create(x, y, 'leaf') as Phaser.Physics.Arcade.Image;
    const a = Phaser.Math.DegToRad(angleDeg);
    leaf.setVelocity(dir * 460 * Math.cos(a), 460 * Math.sin(a)).setDepth(24).setFlipX(dir < 0);
    leaf.setData('dieAt', this.time.now + 450).setData('kind', 'leaf');
    this.tweens.add({ targets: leaf, angle: dir * 360, duration: 450 });
  }

  /** An enemy's shot. Aimed shots (`solid`) stop at walls and spin. */
  spawnEnemyShot(texture: string, x: number, y: number, vx: number, lifeMs: number, vy = 0, solid = false): void {
    const shot = this.enemyShots.create(x, y, texture) as Phaser.Physics.Arcade.Image;
    shot.setVelocity(vx, vy).setFlipX(vx < 0).setDepth(this.darkness ? 95 : 15);
    shot.setData('dieAt', this.time.now + lifeMs).setData('solid', solid);
    if (solid) this.tweens.add({ targets: shot, angle: vx < 0 ? -360 : 360, duration: 800, repeat: -1 });
  }

  spawnShard(ability: AbilityId, x: number, y: number, vx: number, vy: number, pickupDelayMs: number): void {
    const s = this.shards.create(x, y, `shard-${ability}`) as Shard;
    s.ability = ability;
    s.pickupAt = this.time.now + pickupDelayMs;
    s.expireAt = this.time.now + SHARD_LIFETIME_MS;
    s.setVelocity(vx, vy).setBounce(0.5).setDragX(120).setDepth(18).setCollideWorldBounds(true);
    s.body!.setSize(22, 22);
  }

  private tryAbsorb(s: Shard): void {
    if (this.time.now >= s.pickupAt && this.takeAbility(s.ability, s.x, s.y)) s.destroy();
  }

  /** Gives Kenshya an ability found at a place. False if he already holds one. */
  private takeAbility(ability: AbilityId, x: number, y: number): boolean {
    if (!this.player.abilities.absorb(ability)) return false;
    const { name, color } = ABILITIES[ability];
    this.burst(x, y, 14, color);
    this.player.refreshLook();
    this.banner(`${name}!`, color);
    this.updateHud();
    return true;
  }

  /** The bubble pops when it gives its power, and comes back a little later. */
  private popBubble(b: Phaser.Physics.Arcade.Image): void {
    if (!this.takeAbility(b.getData('ability') as AbilityId, b.x, b.y)) return;
    b.disableBody(true, true);
    this.time.delayedCall(BUBBLE_RETURN_MS, () => {
      b.enableBody(false, 0, 0, true, true);
      b.setScale(0);
      this.tweens.add({ targets: b, scale: 1, duration: 300, ease: 'Back.Out' });
    });
  }

  onEnemyDefeated(e: Enemy): void {
    this.burst(e.x, e.y, 16, e.corrupted ? 0xd04bff : 0xffffff);
    if (e.ability !== 'none') this.spawnShard(e.ability, e.x, e.y - 10, 0, -320, 250);
    if (e === this.boss) this.onBossDefeated();
    // In the training village, beaten creatures come back.
    const spawn = e.getData('spawn') as (Cell & { kind: Kind }) | undefined;
    if (this.training && spawn) this.time.delayedCall(4000, () => this.spawnEnemy(spawn));
  }

  onBossAwake(boss: BossBase): void {
    music.play(this.levelDef.boss === 'final' ? 'final' : 'boss');
    this.banner(`${boss.displayName}!`, boss.color);
    this.hud.bossLabel.setText(boss.displayName);
    this.hud.bossBar.setFillStyle(boss.color);
    this.updateHud();
  }

  /** A boss changes form, like Daltorko losing his cloak. */
  onBossChange(text: string): void {
    this.cameras.main.shake(300, 0.012);
    this.banner(text, this.boss?.color ?? 0xffffff);
  }

  private onBossDefeated(): void {
    music.play(this.song);
    if (this.boss instanceof Tokiro) {
      // Beating Tokiro breaks Daltorko's spell: he is a hedgehog again.
      this.savedTokiro = true;
      const hog = this.add.image(this.boss.x, this.boss.y, 'hedgehog').setScale(2).setDepth(12);
      this.tweens.add({ targets: hog, y: hog.y - 30, yoyo: true, repeat: 3, duration: 300 });
      this.time.delayedCall(300, () => this.banner('Tokiro is a hedgehog again!', 0x8d6e63));
    }
    this.cameras.main.shake(400, 0.015);
    this.goalOpen = true;
    this.door.setTexture('door-open');
    this.burst(this.door.x, this.door.y, 20, 0xffca28);
    this.time.delayedCall(700, () => this.banner('The door is open!', 0xffca28));
    this.updateHud();
  }

  // ---------- Level objects ----------

  solidAt(col: number, row: number): boolean {
    return this.grid.has(`${col},${row}`);
  }

  private removeTile(tile: Tile): void {
    this.grid.delete(`${tile.col},${tile.row}`);
    tile.destroy();
  }

  /** Fire burns a wooden tile and every wooden tile connected to it. */
  private burnWood(tile: Tile): void {
    this.removeConnected(tile, 'wood', 0xff8a3d);
  }

  /** Stone breaks a cracked tile and every cracked tile connected to it. */
  private breakCracked(tile: Tile): void {
    this.removeConnected(tile, 'cracked', 0x9e9e9e);
    this.cameras.main.shake(100, 0.008);
  }

  private removeConnected(first: Tile, kind: TileKind, color: number): void {
    const queue = [first];
    while (queue.length) {
      const t = queue.pop()!;
      if (!t.active) continue;
      this.burst(t.x, t.y, 8, color);
      this.removeTile(t);
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n = this.grid.get(`${t.col + dc},${t.row + dr}`);
        if (n && n.kind === kind) queue.push(n);
      }
    }
  }

  private onPickup(obj: Phaser.Physics.Arcade.Image): void {
    const kind = obj.getData('kind') as string;
    if (kind === 'bubble') {
      this.popBubble(obj);
      return;
    }
    if (kind === 'food') {
      this.player.heal(2);
      this.burst(obj.x, obj.y, 8, 0xe53935);
      obj.destroy();
    } else if (kind === 'hedgehog') {
      this.hedgehogsFreed++;
      const hog = this.children.getByName(obj.getData('hog') as string) as Phaser.GameObjects.Image | null;
      this.burst(obj.x, obj.y, 14, 0xcfd8dc);
      obj.destroy();
      if (hog) this.tweens.add({ targets: hog, y: hog.y - 60, alpha: 0, angle: 360, duration: 900, onComplete: () => hog.destroy() });
      this.banner('Hedgehog freed!', 0x8d6e63);
    }
    this.updateHud();
  }

  // ---------- Effects, HUD and stage flow ----------

  burst(x: number, y: number, count: number, color: number): void {
    this.particles.setParticleTint(color);
    this.particles.explode(count, x, y);
  }

  private banner(text: string, color: number): void {
    const t = this.add
      .text(this.scale.width / 2, 120, text, {
        fontFamily: 'Arial Black, Arial, sans-serif',
        fontSize: '40px',
        color: `#${color.toString(16).padStart(6, '0')}`,
        stroke: '#1d1b33',
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(110)
      .setScale(0.5);
    this.tweens.add({ targets: t, scale: 1, duration: 180, ease: 'Back.Out' });
    this.tweens.add({ targets: t, alpha: 0, y: 90, delay: 900, duration: 400, onComplete: () => t.destroy() });
  }

  private buildHud(): void {
    const style = { fontFamily: 'Arial, sans-serif', fontSize: '18px', color: '#ffffff', stroke: '#1d1b33', strokeThickness: 5 };
    const hp = Array.from({ length: PLAYER.maxHp }, (_, i) =>
      this.add.image(24 + i * 22, 24, 'hp').setScrollFactor(0).setDepth(100),
    );
    const ability = this.add.text(16, 42, '', { ...style, fontSize: '22px' }).setScrollFactor(0).setDepth(100);
    const hint = this.add.text(16, 70, '', { ...style, fontSize: '14px' }).setScrollFactor(0).setDepth(100);
    const hedgehogs = this.add.text(this.scale.width - 16, 16, '', style).setOrigin(1, 0).setScrollFactor(0).setDepth(100);
    const bx = this.scale.width / 2 - 150;
    const by = this.scale.height - 34;
    const bossBack = this.add.rectangle(bx, by, 300, 14, 0x000000, 0.5).setOrigin(0, 0.5).setScrollFactor(0).setDepth(100);
    const bossBar = this.add.rectangle(bx, by, 300, 14, 0xe53935).setOrigin(0, 0.5).setScrollFactor(0).setDepth(101);
    const bossLabel = this.add.text(this.scale.width / 2, by - 22, '', { ...style, fontSize: '14px' })
      .setOrigin(0.5).setScrollFactor(0).setDepth(100);
    this.hud = { hp, ability, hint, hedgehogs, bossBar, bossBack, bossLabel };
    this.updateHud();
  }

  updateHud(): void {
    if (!this.hud) return;
    this.hud.hp.forEach((img, i) => img.setTexture(i < this.player.hp ? 'hp' : 'hp-empty'));
    const a = ABILITIES[this.player.abilities.current];
    this.hud.ability.setText(`Ability: ${a.name}`).setColor(`#${a.color.toString(16).padStart(6, '0')}`);
    const drop = (this.player.abilities.hasAbility ? `   |   ${isTouchScreen() ? 'Y' : 'K / C'}: drop` : '') + (this.registry.get('invincible') ? '   |   Invincible' : '');
    this.hud.hint.setText(`${isTouchScreen() ? 'B' : 'J / X'}: ${a.hint}${drop}`);
    this.hud.hedgehogs.setText(
      this.training ? `Fish caught: ${this.fishCaught}` : `Hedgehogs freed: ${this.hedgehogsFreed} / ${this.hedgehogsTotal}`,
    );
    const showBoss = !!this.boss && this.boss.awake && !this.boss.dead;
    for (const o of [this.hud.bossBar, this.hud.bossBack, this.hud.bossLabel]) o.setVisible(showBoss);
    if (this.boss && showBoss) this.hud.bossBar.width = 300 * Math.max(0, this.boss.hp / this.boss.maxHp);
  }

  playerDied(): void {
    if (this.player.frozen) return;
    this.player.frozen = true;
    this.player.setVelocity(0, -400);
    this.player.body.checkCollision.none = true;
    this.banner('Ouch! Try again', 0xffffff);
    this.time.delayedCall(1400, () =>
      this.scene.restart({ custom: this.custom, training: this.training, world: this.worldIndex, level: this.levelIndex, finalBoss: this.forcedFinalBoss }),
    );
  }

  private stageClear(): void {
    if (this.training) {
      // The village door goes back to the level select.
      this.finished = true;
      this.scene.start('hub', { room: 'hub', at: 0 });
      return;
    }
    this.finished = true;
    this.physics.pause();
    this.player.frozen = true;
    this.player.syncLimbs(this.time.now);
    const { width, height } = this.scale;
    this.add.rectangle(0, 0, width, height, 0x1d1b33, 0.75).setOrigin(0).setScrollFactor(0).setDepth(120);
    const style = { fontFamily: 'Arial Black, Arial, sans-serif', fontSize: '48px', color: '#ffca28', align: 'center' };
    let freed = this.freed;
    if (!this.custom) {
      freed = recordFreed(freed, levelKey(this.worldIndex, this.levelIndex), this.hedgehogsFreed);
      this.registry.set('freed', freed);
      saveFreed(globalThis.localStorage, freed);
      const beaten = recordBeaten(
        (this.registry.get('beaten') as Beaten | undefined) ?? loadBeaten(globalThis.localStorage, freed),
        levelKey(this.worldIndex, this.levelIndex),
      );
      this.registry.set('beaten', beaten);
      saveBeaten(globalThis.localStorage, beaten);
    }
    const lastLevel = !this.custom && this.levelIndex === this.world.levels.length - 1;
    const lastWorld = this.worldIndex === WORLDS.length - 1;
    let title = lastLevel ? `World ${this.worldIndex + 1} clear!` : 'Level clear!';
    let story = `Hedgehogs freed: ${this.hedgehogsFreed} / ${this.hedgehogsTotal}`;
    const press = isTouchScreen() ? 'Tap or press A' : 'Press Space';
    let next = lastLevel ? `${press} to go back to the level select` : `${press} for the next level`;
    if (this.custom) next = `${press} to go back to the editor`;
    if (lastLevel && lastWorld) {
      title = this.savedTokiro ? 'Tokiro is saved!' : 'Daltorko is beaten!';
      story = this.savedTokiro
        ? 'You freed every hedgehog and broke the spell on Tokiro.\nPolygonia is safe!'
        : `Daltorko is beaten, but Tokiro is still an armadillo...\nFree every hedgehog (${totalFreed(countedFreed(freed))} / ${HEDGEHOGS_IN_GAME}) to save him.`;
      next = `${press} for the ending`;
    }
    this.time.delayedCall(400, () => this.input.once('pointerdown', () => (this.tappedToGoOn = true)));
    this.add.text(width / 2, height / 2 - 70, title, style).setOrigin(0.5).setScrollFactor(0).setDepth(121);
    this.add
      .text(
        width / 2,
        height / 2 + 20,
        `${story}\n\n${next}`,
        { ...style, fontSize: '22px', color: '#ffffff', fontFamily: 'Arial, sans-serif' },
      )
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(121);
  }
}
