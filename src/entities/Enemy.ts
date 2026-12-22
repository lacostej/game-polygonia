import Phaser from 'phaser';
import type { AbilityId } from '../logic/abilities';
import { BOSS_TUNING, pick } from '../logic/bosses';
import { TILE } from '../logic/level';
import type { StageScene } from '../scenes/StageScene';
import type { Player } from './Player';

/** Bing, Roc, Braise, Yata, Foudre, Aero and Feuillou are Maxime's designs; the rest are placeholders. */
export type EnemyKind =
  | 'wobbit' | 'flapgon' | 'spikey'
  | 'bing' | 'roc' | 'braise' | 'yata' | 'foudre' | 'aero' | 'feuillou';
type Move = 'walk' | 'fly' | 'lunge' | 'hop' | 'static';

interface EnemyType {
  hp: number;
  speed: number;
  ability: AbilityId;
  move: Move;
  /** Hitbox size in pixels. */
  w: number;
  h: number;
  /** Can Kenshya stomp it from above? */
  stompable: boolean;
  /** Texture of what a hopping enemy throws. */
  shot?: string;
}

export const ENEMY_TYPES: Record<EnemyKind, EnemyType> = {
  wobbit: { hp: 1, speed: 50, ability: 'none', move: 'walk', w: 26, h: 26, stompable: true },
  flapgon: { hp: 1, speed: 60, ability: 'none', move: 'fly', w: 26, h: 26, stompable: true },
  bing: { hp: 2, speed: 40, ability: 'warrior', move: 'lunge', w: 30, h: 30, stompable: true },
  roc: { hp: 3, speed: 30, ability: 'stone', move: 'walk', w: 34, h: 24, stompable: true },
  braise: { hp: 2, speed: 0, ability: 'fire', move: 'hop', w: 30, h: 32, stompable: true, shot: 'enemy-flame' },
  yata: { hp: 2, speed: 70, ability: 'ice', move: 'walk', w: 30, h: 28, stompable: true },
  foudre: { hp: 2, speed: 50, ability: 'spark', move: 'fly', w: 24, h: 36, stompable: true },
  aero: { hp: 2, speed: 95, ability: 'tornado', move: 'walk', w: 30, h: 34, stompable: true },
  feuillou: { hp: 2, speed: 0, ability: 'leaf', move: 'hop', w: 26, h: 34, stompable: true, shot: 'enemy-leaf' },
  spikey: { hp: 2, speed: 0, ability: 'none', move: 'static', w: 26, h: 26, stompable: false },
};

const HIT_INVULN_MS = 180;

export class Enemy extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;
  readonly spec: EnemyType;
  readonly ability: AbilityId;
  readonly corrupted: boolean;
  hp: number;
  dead = false;
  protected readonly stage: StageScene;
  protected dir: 1 | -1 = -1;
  private invulnUntil = 0;
  protected hitInvulnMs = HIT_INVULN_MS;
  private actionAt = 0;
  private lungeUntil = 0;
  private hopNext = true;
  /** Frozen by Ice: harmless until it thaws; touching it kicks it. */
  frozen = false;
  private frozenUntil = 0;
  /** Direction a kicked ice block slides in, or 0. */
  kicked = 0;
  protected readonly baseY: number;
  protected readonly baseX: number;

  constructor(scene: StageScene, x: number, y: number, kind: EnemyKind, corrupted: boolean, texture?: string) {
    super(scene, x, y, texture ?? `enemy-${kind}${corrupted ? '-corrupt' : ''}`);
    this.stage = scene;
    this.spec = ENEMY_TYPES[kind];
    this.ability = this.spec.ability;
    this.corrupted = corrupted;
    // Corruption makes enemies tougher and faster.
    this.hp = this.spec.hp + (corrupted ? 1 : 0);
    this.baseX = x;
    this.baseY = y;
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(10);
    this.body.setSize(this.spec.w, this.spec.h);
    if (this.spec.move === 'fly') this.body.setAllowGravity(false);
    if (this.spec.move === 'static') this.body.setImmovable(true);
  }

  get speed(): number {
    return this.spec.speed * (this.corrupted ? 1.3 : 1);
  }

  get stompable(): boolean {
    return this.spec.stompable;
  }

  get onGround(): boolean {
    return this.body.blocked.down;
  }

  update(time: number, player: Player): void {
    if (this.dead) return;
    if (this.frozen) {
      this.updateFrozen(time);
      return;
    }
    // Right after a level starts, monsters wait, so Kenshya is never hit at once.
    if ((this.scene as unknown as { calm?: boolean }).calm) {
      this.setVelocityX(0);
      if (this.spec.move === 'fly') this.setVelocityY(0);
      return;
    }
    const dx = player.x - this.x;
    const near = Math.abs(dx) < 520;
    if (!near && this.spec.move !== 'fly') {
      this.setVelocityX(0);
      return;
    }
    switch (this.spec.move) {
      case 'walk':
        this.walk();
        break;
      case 'fly': {
        this.setVelocityX(this.dir * this.speed);
        // Sine-wave flight: velocity is the derivative of baseY + 40 * sin(t / 400).
        const targetY = this.baseY + 40 * Math.sin(time / 400);
        this.setVelocityY(100 * Math.cos(time / 400) + (targetY - this.y) * 2);
        if (Math.abs(this.x - this.baseX) > 160) this.dir = this.x > this.baseX ? -1 : 1;
        break;
      }
      case 'lunge': {
        if (time < this.lungeUntil) break;
        const facingPlayer = Math.abs(dx) < 200 && Math.abs(player.y - this.y) < 50;
        if (facingPlayer && time > this.actionAt && this.onGround) {
          this.dir = dx > 0 ? 1 : -1;
          this.setVelocityX(this.dir * 380);
          this.lungeUntil = time + 350;
          this.actionAt = time + 1400;
        } else {
          this.walk();
        }
        break;
      }
      case 'hop': {
        this.dir = dx > 0 ? 1 : -1;
        if (this.onGround) this.setVelocityX(0);
        if (time > this.actionAt && this.onGround && Math.abs(dx) < 450) {
          this.actionAt = time + 1500;
          if (this.hopNext) this.setVelocityY(-380);
          else this.stage.spawnEnemyShot(this.spec.shot ?? 'enemy-flame', this.x + this.dir * 16, this.y, this.dir * 260, 1400);
          this.hopNext = !this.hopNext;
        }
        break;
      }
      case 'static':
        this.setVelocity(0, 0);
        break;
    }
    this.setFlipX(this.dir > 0);
  }

  /** Walk and turn around at walls and ledges. */
  protected walk(): void {
    if (this.body.blocked.left) this.dir = 1;
    else if (this.body.blocked.right) this.dir = -1;
    else if (this.onGround) {
      const aheadX = this.x + this.dir * (this.spec.w / 2 + 4);
      const belowRow = Math.floor((this.body.bottom + 4) / TILE);
      if (!this.stage.solidAt(Math.floor(aheadX / TILE), belowRow)) this.dir = -this.dir as 1 | -1;
    }
    this.setVelocityX(this.dir * this.speed);
  }

  /** True while nothing can hurt it (Tokiro rolled into his shell). Touching it then hurts Kenshya. */
  get shielded(): boolean {
    return false;
  }

  hurt(damage: number, fromX: number): void {
    const now = this.scene.time.now;
    if (this.dead || this.shielded || now < this.invulnUntil) return;
    this.invulnUntil = now + this.hitInvulnMs;
    this.hp -= damage;
    this.stage.burst(this.x, this.y, 6, 0xffffff);
    if (this.hp <= 0) {
      this.die();
      return;
    }
    this.scene.tweens.add({ targets: this, alpha: 0.3, yoyo: true, duration: 60, repeat: 1 });
    if (this.spec.move !== 'static' && this.spec.move !== 'fly') {
      this.setVelocity((this.x < fromX ? -1 : 1) * 150, -150);
    }
  }

  /** Ice turns the enemy into a block for a few seconds. */
  freeze(): void {
    if (this.dead || this.frozen) return;
    this.frozen = true;
    this.frozenUntil = this.scene.time.now + 3000;
    this.setVelocity(0, 0);
    this.setTint(0x80d8ff);
  }

  /** Touching a frozen enemy sends it sliding; it breaks on the next wall. */
  kick(dir: number): void {
    if (!this.frozen || this.kicked) return;
    this.kicked = dir;
    // A kicked block breaks on a wall, or after 1.5 seconds of sliding.
    this.frozenUntil = this.scene.time.now + 1500;
  }

  private updateFrozen(time: number): void {
    if (this.kicked) {
      this.setVelocityX(this.kicked * 480);
      if (this.body.blocked.left || this.body.blocked.right || time > this.frozenUntil) this.die();
      return;
    }
    this.setVelocityX(0);
    if (this.spec.move === 'fly') this.setVelocityY(0);
    if (time > this.frozenUntil) {
      this.frozen = false;
      this.clearTint();
    }
  }

  protected die(): void {
    this.dead = true;
    this.stage.onEnemyDefeated(this);
    this.destroy();
  }
}

/** What every boss shares: a health bar, waking up when Kenshya comes close, no knock-back, no freezing. */
export abstract class BossBase extends Enemy {
  abstract readonly displayName: string;
  /** Colour of the name and health bar. */
  abstract readonly color: number;
  readonly maxHp: number;
  awake = false;
  protected readonly limbs: Phaser.GameObjects.Image[] = [];

  constructor(scene: StageScene, x: number, y: number, texture: string, maxHp: number) {
    super(scene, x, y, 'wobbit', false, texture);
    this.maxHp = maxHp;
    this.hp = maxHp;
    this.hitInvulnMs = 350;
    this.setDepth(11);
  }

  /** Draws the boss and its limbs above the dark world's shadow. */
  glowInDark(depth: number): void {
    this.setDepth(depth + 1);
    for (const l of this.limbs) l.setDepth(depth);
  }

  /** Called once the boss is in the enemy group, which resets body settings on add. */
  afterAdd(): void {}

  override get stompable(): boolean {
    return true;
  }

  get angry(): boolean {
    return this.hp <= this.maxHp / 2;
  }

  override freeze(): void {
    // Too big to freeze: ice just hurts it.
    this.hurt(1, this.x);
  }

  override update(time: number, player: Player): void {
    if (this.dead) return;
    if (!this.awake) {
      if (Math.abs(player.x - this.x) < 480) {
        this.awake = true;
        this.onWake(time);
        this.stage.onBossAwake(this);
      }
      this.syncLimbs(time);
      return;
    }
    this.act(time, player);
    this.syncLimbs(time);
  }

  protected onWake(_time: number): void {}
  protected abstract act(time: number, player: Player): void;
  protected syncLimbs(_time: number): void {}

  /** Safety net: if the boss ever falls out of the stage, put it back where it started. */
  returnToStart(): void {
    this.body.reset(this.baseX, this.baseY);
  }

  override hurt(damage: number, fromX: number): void {
    // Bosses do not get knocked back; keep the velocity.
    const vx = this.body.velocity.x;
    const vy = this.body.velocity.y;
    super.hurt(damage, fromX);
    if (!this.dead) this.setVelocity(vx, vy);
    this.stage.updateHud();
  }

  protected override die(): void {
    for (const l of this.limbs) l.destroy();
    super.die();
  }
}

/** World 1 boss Triangulo (Maxime's design): hops at Kenshya and sends shockwaves. */
export class Triangulo extends BossBase {
  readonly displayName = 'Triangulo';
  readonly color = 0xe53935;
  private nextHopAt = 0;
  private hops = 0;
  private wasAirborne = false;

  constructor(scene: StageScene, x: number, y: number) {
    super(scene, x, y, 'triangulo', BOSS_TUNING.triangulo.hp);
    this.body.setSize(76, 96).setOffset(22, 16);
  }

  protected override onWake(time: number): void {
    this.nextHopAt = time + BOSS_TUNING.triangulo.firstAttackMs;
  }

  protected act(time: number, player: Player): void {
    const dx = player.x - this.x;
    if (this.onGround) {
      if (this.wasAirborne) {
        this.setVelocityX(0);
        this.scene.cameras.main.shake(150, 0.01);
        if (this.hops % 3 === 0) {
          const y = this.body.bottom - 13;
          const v = BOSS_TUNING.triangulo.shotSpeed;
          this.stage.spawnEnemyShot('shockwave', this.x - 50, y, -v, 2500);
          this.stage.spawnEnemyShot('shockwave', this.x + 50, y, v, 2500);
        }
      }
      if (time > this.nextHopAt) {
        this.hops++;
        this.setVelocity(Math.sign(dx) * 130, -560);
        this.nextHopAt = time + pick(BOSS_TUNING.triangulo.attackEveryMs, this.angry);
      }
    }
    this.wasAirborne = !this.onGround;
    this.setFlipX(dx > 0);
  }
}

/** Aims a shot from (x, y) at the player with the given speed; returns the velocity. */
function aim(x: number, y: number, player: Player, speed: number, spreadRad = 0): { vx: number; vy: number } {
  const a = Math.atan2(player.y - y, player.x - x) + spreadRad;
  return { vx: Math.cos(a) * speed, vy: Math.sin(a) * speed };
}

/** World 2 boss Skelocto (Maxime): a skull in a dark cloud. Floats over Kenshya, throws bones, swoops down. */
export class Skelocto extends BossBase {
  readonly displayName = 'Skelocto';
  readonly color = 0x9575cd;
  private nextAttackAt = 0;
  private attacks = 0;
  private swoopUntil = 0;

  constructor(scene: StageScene, x: number, y: number) {
    super(scene, x, y, 'skelocto', BOSS_TUNING.skelocto.hp);
    this.body.setSize(100, 84).setOffset(20, 14);
    for (let i = 0; i < 2; i++) this.limbs.push(scene.add.image(x, y, 'skelocto-hand').setDepth(12));
  }

  override afterAdd(): void {
    this.body.setAllowGravity(false);
  }

  protected override onWake(time: number): void {
    this.nextAttackAt = time + BOSS_TUNING.skelocto.firstAttackMs;
  }

  protected act(time: number, player: Player): void {
    const hoverY = this.baseY - 20 + Math.sin(time / 500) * 16;
    if (time < this.swoopUntil) {
      // Swooping down at Kenshya; then back up.
      if (this.y > player.y - 10 || this.body.blocked.down) this.swoopUntil = 0;
      return;
    }
    const targetX = Phaser.Math.Clamp(player.x, this.baseX - 400, this.baseX + 300);
    this.setVelocity(Phaser.Math.Clamp((targetX - this.x) * 1.5, -160, 160), (hoverY - this.y) * 3);
    if (time > this.nextAttackAt) {
      this.attacks++;
      this.nextAttackAt = time + pick(BOSS_TUNING.skelocto.attackEveryMs, this.angry);
      if (this.attacks % 3 === 0) {
        const v = aim(this.x, this.y, player, this.angry ? 360 : 300);
        this.setVelocity(v.vx, v.vy);
        this.swoopUntil = time + 900;
      } else {
        const n = pick(BOSS_TUNING.skelocto.shots, this.angry);
        for (let i = 0; i < n; i++) {
          const v = aim(this.x, this.y + 20, player, BOSS_TUNING.skelocto.shotSpeed, (i - (n - 1) / 2) * 0.28);
          this.stage.spawnEnemyShot('bone', this.x, this.y + 20, v.vx, 3000, v.vy, true);
        }
      }
    }
    this.setFlipX(player.x > this.x);
  }

  protected override syncLimbs(time: number): void {
    const [l, r] = this.limbs;
    const bob = Math.sin(time / 250) * 6;
    l.setPosition(this.x - 78, this.y + 18 + bob);
    r.setPosition(this.x + 78, this.y + 18 - bob);
  }
}

/** World 3 boss Pentragon (Maxime): a crowned dragon, a head and a chain of pentagons. Flies in a figure eight, breathes fireballs. */
export class Pentragon extends BossBase {
  readonly displayName = 'Pentragon';
  readonly color = 0x7cb342;
  private nextFireAt = 0;
  private trail: { x: number; y: number }[] = [];
  private phase = 0;

  constructor(scene: StageScene, x: number, y: number) {
    super(scene, x, y, 'pentragon-head', BOSS_TUNING.pentragon.hp);
    this.body.setSize(64, 46).setOffset(8, 12);
    this.setDepth(13);
    for (let i = 0; i < 8; i++) {
      const seg = scene.add.image(x, y, 'pentragon-seg').setDepth(12 - i * 0.01).setScale(1 - i * 0.08);
      this.limbs.push(seg);
    }
    this.limbs.push(scene.add.image(x, y, 'pentragon-claw').setDepth(13), scene.add.image(x, y, 'pentragon-claw').setDepth(13));
  }

  override afterAdd(): void {
    this.body.setAllowGravity(false);
  }

  protected override onWake(time: number): void {
    this.nextFireAt = time + BOSS_TUNING.pentragon.firstAttackMs;
  }

  protected act(time: number, player: Player): void {
    this.phase += (this.angry ? 1.3 : 1) * (this.scene.game.loop.delta / 1000) * 0.9;
    const tx = this.baseX - 150 + Math.sin(this.phase) * 300;
    const ty = this.baseY + Math.sin(this.phase * 2) * 90;
    this.setVelocity((tx - this.x) * 4, (ty - this.y) * 4);
    this.setFlipX(this.body.velocity.x > 0);
    if (time > this.nextFireAt) {
      this.nextFireAt = time + pick(BOSS_TUNING.pentragon.attackEveryMs, this.angry);
      const mouthX = this.x + (this.flipX ? 34 : -34);
      const n = pick(BOSS_TUNING.pentragon.shots, this.angry);
      for (let i = 0; i < n; i++) {
        const v = aim(mouthX, this.y + 6, player, BOSS_TUNING.pentragon.shotSpeed, (i - (n - 1) / 2) * 0.22);
        this.stage.spawnEnemyShot('fireball', mouthX, this.y + 6, v.vx, 3000, v.vy, true);
      }
    }
  }

  protected override syncLimbs(): void {
    this.trail.unshift({ x: this.x, y: this.y });
    if (this.trail.length > 80) this.trail.pop();
    const segs = this.limbs.slice(0, 8);
    segs.forEach((seg, i) => {
      const p = this.trail[Math.min(this.trail.length - 1, (i + 1) * 7)];
      seg.setPosition(p.x, p.y + 6);
    });
    const body = segs[1];
    this.limbs[8].setPosition(body.x - 14, body.y + 26);
    this.limbs[9].setPosition(body.x + 14, body.y + 26);
  }
}

/** Final boss Daltorko (Maxime): cloaked, he teleports and throws corruption orbs. At half health the cloak comes off. */
export class Daltorko extends BossBase {
  readonly displayName = 'Daltorko';
  readonly color = 0xd04bff;
  private nextMoveAt = 0;
  private unmasked = false;
  private spots: { x: number; y: number }[];

  constructor(scene: StageScene, x: number, y: number) {
    super(scene, x, y, 'daltorko-cloaked', BOSS_TUNING.daltorko.hp);
    this.body.setSize(70, 96).setOffset(13, 12);
    for (let i = 0; i < 2; i++) this.limbs.push(scene.add.image(x, y, 'daltorko-hand').setDepth(12));
    this.spots = [
      { x: x - 280, y }, { x, y }, { x: x + 260, y },
      { x: x - 140, y: y + 50 }, { x: x + 140, y: y + 50 }, { x, y: y - 90 },
    ];
  }

  override afterAdd(): void {
    this.body.setAllowGravity(false);
  }

  protected override onWake(time: number): void {
    this.nextMoveAt = time + BOSS_TUNING.daltorko.firstAttackMs;
  }

  protected act(time: number, player: Player): void {
    this.setVelocity(0, Math.sin(time / 300) * 20);
    this.setFlipX(player.x > this.x);
    if (!this.unmasked && this.angry) {
      this.unmasked = true;
      this.setTexture('daltorko');
      this.stage.onBossChange('The cloak is off: Daltorko!');
    }
    if (time < this.nextMoveAt) return;
    this.nextMoveAt = time + pick(BOSS_TUNING.daltorko.attackEveryMs, this.unmasked);
    // Throw orbs at Kenshya, then vanish and reappear somewhere else.
    const n = pick(BOSS_TUNING.daltorko.shots, this.unmasked);
    for (let i = 0; i < n; i++) {
      const v = aim(this.x, this.y, player, BOSS_TUNING.daltorko.shotSpeed + (this.unmasked ? 30 : 0), (i - (n - 1) / 2) * 0.3);
      this.stage.spawnEnemyShot('orb', this.x, this.y, v.vx, 3500, v.vy, true);
    }
    this.scene.time.delayedCall(700, () => {
      if (this.dead) return;
      const spot = Phaser.Utils.Array.GetRandom(this.spots.filter((s) => Math.abs(s.x - this.x) > 50));
      this.stage.burst(this.x, this.y, 12, 0xd04bff);
      this.body.reset(spot.x, spot.y);
      this.stage.burst(this.x, this.y, 12, 0xd04bff);
    });
  }

  protected override syncLimbs(time: number): void {
    const [l, r] = this.limbs;
    const bob = Math.sin(time / 200) * 5;
    l.setPosition(this.x - 58, this.y + 20 + bob);
    r.setPosition(this.x + 58, this.y + 20 - bob);
  }
}

/**
 * Final boss when every hedgehog was freed: Tokiro, turned into an armadillo by Daltorko.
 * He walks (he can be hit), then curls into a round shell that rolls and bounces (nothing hurts him), then uncurls.
 */
export class Tokiro extends BossBase {
  readonly displayName = 'Tokiro the armadillo';
  readonly color = 0x8d4a2a;
  private rolling = false;
  private switchAt = 0;
  private rollDir = 1;

  constructor(scene: StageScene, x: number, y: number) {
    super(scene, x, y, 'tokiro-armadillo', BOSS_TUNING.tokiro.hp);
    this.walkBody();
  }

  override get shielded(): boolean {
    return this.rolling;
  }

  override get stompable(): boolean {
    return !this.rolling;
  }

  private walkBody(): void {
    this.setTexture('tokiro-armadillo');
    this.body.setSize(84, 52).setOffset(8, 10);
  }

  protected override onWake(time: number): void {
    this.switchAt = time + BOSS_TUNING.tokiro.firstAttackMs;
  }

  protected act(time: number, player: Player): void {
    const dx = player.x - this.x;
    if (time > this.switchAt) {
      this.rolling = !this.rolling;
      if (this.rolling) {
        this.setTexture('tokiro-ball');
        this.body.setSize(56, 56).setOffset(4, 4);
        this.rollDir = dx > 0 ? 1 : -1;
        this.setVelocityY(-300);
        this.switchAt = time + (this.angry ? 3000 : 2600);
      } else {
        this.setAngle(0);
        this.walkBody();
        this.switchAt = time + pick(BOSS_TUNING.tokiro.attackEveryMs, this.angry);
      }
    }
    if (this.rolling) {
      if (this.body.blocked.left) this.rollDir = 1;
      if (this.body.blocked.right) this.rollDir = -1;
      this.setVelocityX(this.rollDir * (BOSS_TUNING.tokiro.shotSpeed + (this.angry ? 50 : 0)));
      if (this.onGround && Phaser.Math.Between(0, 90) === 0) this.setVelocityY(-460);
      this.angle += this.rollDir * 12;
    } else {
      this.setVelocityX(Math.sign(dx) * (this.angry ? 110 : 80));
      this.setFlipX(dx > 0);
    }
  }
}
