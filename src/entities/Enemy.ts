import Phaser from 'phaser';
import type { AbilityId } from '../logic/abilities';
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

  hurt(damage: number, fromX: number): void {
    const now = this.scene.time.now;
    if (this.dead || now < this.invulnUntil) return;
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

/** World 1 boss Triangulo (Maxime's design): hops at Kenshya and sends shockwaves. */
export class Boss extends Enemy {
  static readonly MAX_HP = 12;
  private nextHopAt = 0;
  private hops = 0;
  private wasAirborne = false;
  awake = false;

  constructor(scene: StageScene, x: number, y: number) {
    super(scene, x, y, 'wobbit', false, 'triangulo');
    this.hp = Boss.MAX_HP;
    this.hitInvulnMs = 450;
    this.body.setSize(76, 96).setOffset(22, 16);
    this.setDepth(11);
  }

  override get stompable(): boolean {
    return true;
  }

  override freeze(): void {
    // Too big to freeze: ice just hurts it.
    this.hurt(1, this.x);
  }

  override update(time: number, player: Player): void {
    if (this.dead) return;
    const dx = player.x - this.x;
    if (!this.awake) {
      if (Math.abs(dx) < 480) {
        this.awake = true;
        this.nextHopAt = time + 800;
        this.stage.onBossAwake();
      }
      return;
    }
    if (this.onGround) {
      if (this.wasAirborne) {
        this.setVelocityX(0);
        this.scene.cameras.main.shake(150, 0.01);
        if (this.hops % 2 === 0) {
          const y = this.body.bottom - 13;
          this.stage.spawnEnemyShot('shockwave', this.x - 50, y, -240, 2500);
          this.stage.spawnEnemyShot('shockwave', this.x + 50, y, 240, 2500);
        }
      }
      if (time > this.nextHopAt) {
        this.hops++;
        this.setVelocity(Math.sign(dx) * 170, -620);
        const angry = this.hp <= Boss.MAX_HP / 2;
        this.nextHopAt = time + (angry ? 750 : 1150);
      }
    }
    this.wasAirborne = !this.onGround;
    this.setFlipX(dx > 0);
  }

  /** Safety net: if the boss ever falls out of the stage, put it back where it started. */
  returnToStart(): void {
    this.body.reset(this.baseX, this.baseY);
  }

  override hurt(damage: number, fromX: number): void {
    // The boss does not get knocked back; keep its velocity.
    const vx = this.body.velocity.x;
    const vy = this.body.velocity.y;
    super.hurt(damage, fromX);
    if (!this.dead) this.setVelocity(vx, vy);
    this.stage.updateHud();
  }
}
