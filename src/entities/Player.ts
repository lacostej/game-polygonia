import Phaser from 'phaser';
import { AbilityState } from '../logic/abilities';
import type { StageScene } from '../scenes/StageScene';
import type { Controls } from '../controls';

export const PLAYER = {
  maxHp: 6,
  runSpeed: 220,
  jumpSpeed: 600,
  flapSpeed: 360,
  maxFlaps: 4,
  invulnMs: 1200,
  stompBounce: 380,
};

/**
 * Kenshya (Maxime's design): a yellow square with floating hands and feet (no limbs).
 * Movement lives here; attacks are created by the scene so they can hit enemies and tiles.
 */
export class Player extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;
  hp = PLAYER.maxHp;
  readonly abilities = new AbilityState();
  facing: 1 | -1 = 1;
  isStone = false;
  frozen = false;
  private flaps = 0;
  private invulnUntil = 0;
  private attackReadyAt = 0;
  private nextFlameAt = 0;
  private strikeUntil = 0;
  private readonly hands: Phaser.GameObjects.Image[];
  private readonly feet: Phaser.GameObjects.Image[];
  private readonly stage: StageScene;

  constructor(scene: StageScene, x: number, y: number) {
    super(scene, x, y, 'kenshya-none');
    this.stage = scene;
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setDepth(20);
    this.applyBody(false);
    this.setCollideWorldBounds(true);
    this.body.onWorldBounds = false;
    this.hands = [0, 1].map(() => scene.add.image(x, y, 'hand').setDepth(21));
    this.feet = [0, 1].map(() => scene.add.image(x, y, 'foot').setDepth(19));
  }

  get onGround(): boolean {
    return this.body.blocked.down || this.body.touching.down;
  }

  get invulnerable(): boolean {
    return this.isStone || this.scene.time.now < this.invulnUntil;
  }

  private applyBody(stone: boolean): void {
    if (stone) {
      this.setTexture('kenshya-stoneform');
      this.body.setSize(40, 42).setOffset(4, 5);
    } else {
      this.setTexture(`kenshya-${this.abilities.current}`);
      this.body.setSize(32, 34).setOffset(6, 12);
    }
  }

  refreshLook(): void {
    this.applyBody(this.isStone);
  }

  update(c: Controls, time: number): void {
    if (this.frozen) {
      this.syncLimbs(time);
      return;
    }
    const ability = this.abilities.current;
    const attackHeld = c.attack.isDown;
    const attackPressed = c.attackPressed();

    // Stone: invincible, cannot move, drops fast.
    const wantStone = ability === 'stone' && attackHeld;
    if (wantStone !== this.isStone) {
      this.isStone = wantStone;
      this.applyBody(wantStone);
      if (wantStone && !this.onGround) this.setVelocityY(Math.max(this.body.velocity.y, 200));
    }
    if (this.isStone) {
      this.setVelocityX(0);
      this.body.setMaxVelocityY(900);
      if (!this.onGround) this.setAccelerationY(1600);
      this.syncLimbs(time);
      return;
    }
    this.setAccelerationY(0);

    const breathing = ability === 'fire' && attackHeld;
    const dir = (c.right() ? 1 : 0) - (c.left() ? 1 : 0);
    if (dir !== 0) this.facing = dir as 1 | -1;
    const target = dir * PLAYER.runSpeed * (breathing ? 0.35 : 1);
    this.setVelocityX(Phaser.Math.Linear(this.body.velocity.x, target, 0.25));
    this.setFlipX(this.facing < 0);

    if (this.onGround) this.flaps = 0;
    if (c.jumpPressed()) {
      if (this.onGround) {
        this.setVelocityY(-PLAYER.jumpSpeed);
      } else if (this.flaps < PLAYER.maxFlaps) {
        this.flaps++;
        this.setVelocityY(-PLAYER.flapSpeed);
      }
    }
    // Short hop when jump is released early.
    if (!c.jumpHeld() && this.body.velocity.y < -300 && this.flaps === 0) this.setVelocityY(-300);

    if (c.dropPressed()) {
      const lost = this.abilities.drop();
      if (lost) {
        this.stage.spawnShard(lost, this.x, this.y - 10, this.facing * 220, -260, 900);
        this.refreshLook();
        this.stage.updateHud();
      }
    }

    if (breathing) {
      if (time >= this.nextFlameAt) {
        this.nextFlameAt = time + 70;
        this.stage.spawnFlame(this.x + this.facing * 20, this.y - 2, this.facing);
      }
    } else if (attackPressed && time >= this.attackReadyAt) {
      if (ability === 'warrior') {
        this.attackReadyAt = time + 250;
        this.stage.spawnStrike(this, 'sword', !this.onGround);
      } else if (ability === 'none') {
        this.attackReadyAt = time + 350;
        this.strikeUntil = time + 150;
        this.stage.spawnStrike(this, 'palm', false);
      }
    }

    this.setAlpha(time < this.invulnUntil && Math.floor(time / 80) % 2 === 0 ? 0.4 : 1);
    this.syncLimbs(time);
  }

  /** Floating hands and feet follow the body, Rayman style. */
  syncLimbs(time: number): void {
    const show = !this.isStone && this.visible;
    const bob = Math.sin(time / 180) * 2;
    const moving = Math.abs(this.body.velocity.x) > 20 && this.onGround;
    const step = moving ? Math.sin(time / 60) * 4 : 0;
    const striking = time < this.strikeUntil;
    const [back, front] = this.hands;
    front.setPosition(this.x + this.facing * (striking ? 34 : 24), this.y + 6 + bob);
    back.setPosition(this.x - this.facing * 24, this.y + 8 - bob);
    this.feet[0].setPosition(this.x - 10 + step, this.y + 25).setFlipX(this.facing < 0);
    this.feet[1].setPosition(this.x + 10 - step, this.y + 25).setFlipX(this.facing < 0);
    for (const limb of [...this.hands, ...this.feet]) limb.setVisible(show).setAlpha(this.alpha);
  }

  stompBounce(): void {
    this.flaps = 0;
    this.setVelocityY(-PLAYER.stompBounce);
  }

  hurt(fromX: number): void {
    if (this.invulnerable || this.frozen) return;
    this.hp--;
    this.invulnUntil = this.scene.time.now + PLAYER.invulnMs;
    const away = this.x < fromX ? -1 : 1;
    this.setVelocity(away * 260, -300);
    const lost = this.abilities.loseOnHit();
    if (lost) {
      this.stage.spawnShard(lost, this.x, this.y - 10, away * 160, -360, 800);
      this.refreshLook();
    }
    this.scene.cameras.main.shake(120, 0.006);
    this.stage.updateHud();
    if (this.hp <= 0) this.stage.playerDied();
  }

  heal(amount: number): void {
    this.hp = Math.min(PLAYER.maxHp, this.hp + amount);
  }

  destroy(fromScene?: boolean): void {
    for (const limb of [...(this.hands ?? []), ...(this.feet ?? [])]) limb.destroy();
    super.destroy(fromScene);
  }
}
