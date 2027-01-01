import Phaser from 'phaser';
import { drawBackground } from '../art';
import { music } from '../audio/music';
import { countedFreed, hedgehogsIn, hedgehogsInWorld, WORLDS } from '../levels/index';
import type { ThemeId } from '../levels/types';
import { type Beaten, type Freed, levelKey, levelUnlocked, loadBeaten, loadFreed, worldFreed } from '../logic/progress';
import { isTouchScreen } from '../touch';

/**
 * The playable level select (Jerome): rooms Kenshya walks around in, with a door for each choice.
 * The hub room has the Village and the four worlds; each world's room has its levels and a door back.
 * Every door shows its hedgehogs (freed / total). Locked doors can be seen but not entered.
 * Enter a door with Up (the joystick up on a phone), or tap it.
 */
export interface HubData {
  /** 'hub' for the main room, or a world index for that world's room. */
  room?: 'hub' | number;
  /** Which door Kenshya stands at (index in the room's doors). */
  at?: number;
}

interface Door {
  label: string;
  /** Hedgehogs freed / total, or null for doors without hedgehogs. */
  count: [number, number] | null;
  beaten: boolean;
  locked: boolean;
  enter: () => void;
}

const W = 960;
const GROUND_Y = 448;
const DOOR_X = [110, 290, 470, 650, 830];
const SPEED = 220;

export class HubScene extends Phaser.Scene {
  private kenshya!: Phaser.Physics.Arcade.Sprite;
  private limbs: Phaser.GameObjects.Image[] = [];
  private doors: { door: Door; image: Phaser.GameObjects.Image }[] = [];
  private keys!: Record<'left' | 'right' | 'a' | 'd' | 'up' | 'w' | 'space', Phaser.Input.Keyboard.Key>;
  private leaving = false;
  private room: 'hub' | number = 'hub';
  private at = 1;

  constructor() {
    super('hub');
  }

  init(data: HubData): void {
    this.room = data?.room ?? 'hub';
    this.at = data?.at ?? (this.room === 'hub' ? 1 : 0);
    this.leaving = false;
    this.doors = [];
  }

  private get freed(): Freed {
    return (this.registry.get('freed') as Freed | undefined) ?? loadFreed(globalThis.localStorage);
  }

  private get beaten(): Beaten {
    return (this.registry.get('beaten') as Beaten | undefined) ?? loadBeaten(globalThis.localStorage, this.freed);
  }

  /** The doors of the current room, left to right. */
  private roomDoors(): Door[] {
    const freed = countedFreed(this.freed);
    const beaten = this.beaten;
    if (this.room === 'hub') {
      return [
        { label: 'Village\n(training)', count: null, beaten: false, locked: false, enter: () => this.go('stage', { training: true }) },
        ...WORLDS.map((w, wi) => {
          const n = w.levels.length;
          return {
            label: `World ${wi + 1}\n${w.name}`,
            count: [worldFreed(freed, wi, n), hedgehogsInWorld(wi)] as [number, number],
            beaten: beaten.includes(levelKey(wi, n - 1)),
            locked: !levelUnlocked(wi, 0, beaten, n),
            enter: () => this.go('hub', { room: wi, at: 0 }),
          };
        }),
      ];
    }
    const wi = this.room;
    const world = WORLDS[wi];
    return [
      { label: 'Back', count: null, beaten: false, locked: false, enter: () => this.go('hub', { room: 'hub', at: wi + 1 }) },
      ...world.levels.map((l, li) => ({
        label: l.boss ? `Boss\n${l.name}` : `${wi + 1}-${li + 1}\n${l.name}`,
        count: [freed[levelKey(wi, li)] ?? 0, hedgehogsIn(wi, li)] as [number, number],
        beaten: beaten.includes(levelKey(wi, li)),
        locked: !levelUnlocked(wi, li, beaten, world.levels.length),
        // Entering from the level select always starts with full health.
        enter: () => this.go('stage', { world: wi, level: li }),
      })),
    ];
  }

  create(): void {
    const theme: ThemeId = this.room === 'hub' ? 'village' : WORLDS[this.room].theme;
    drawBackground(this, W, 540, theme);
    const ground = this.physics.add.staticGroup();
    for (let x = 0; x < W; x += 32) {
      ground.create(x + 16, GROUND_Y + 16, `tile-grass-${theme}`);
      for (let y = GROUND_Y + 32; y < 540; y += 32) this.add.image(x + 16, y + 16, `tile-dirt-${theme}`);
    }
    const title = this.room === 'hub' ? 'Polygonia' : `World ${this.room + 1}: ${WORLDS[this.room].name}`;
    this.add
      .text(W / 2, 60, title, { fontFamily: 'Arial Black, Arial, sans-serif', fontSize: '34px', color: '#ffca28', stroke: '#1d1b33', strokeThickness: 6 })
      .setOrigin(0.5);
    const help = isTouchScreen()
      ? 'Walk to a door and push the joystick up, or tap a door'
      : 'Arrows: walk    Space: jump    Up: enter a door    Esc: title';
    this.add.text(W / 2, 100, help, { fontFamily: 'Arial, sans-serif', fontSize: '16px', color: '#ffffff', stroke: '#1d1b33', strokeThickness: 4 }).setOrigin(0.5);

    this.roomDoors().forEach((door, i) => this.addDoor(door, DOOR_X[i]));

    const startX = DOOR_X[Phaser.Math.Clamp(this.at, 0, DOOR_X.length - 1)];
    this.kenshya = this.physics.add.sprite(startX, GROUND_Y - 30, 'kenshya-none').setDepth(10);
    this.kenshya.setCollideWorldBounds(true);
    this.physics.add.collider(this.kenshya, ground);
    this.limbs = ['hand', 'hand', 'foot', 'foot'].map((t) => this.add.image(startX, GROUND_Y, t).setDepth(11));

    const K = Phaser.Input.Keyboard.KeyCodes;
    this.keys = this.input.keyboard!.addKeys({
      left: K.LEFT, right: K.RIGHT, a: K.A, d: K.D, up: K.UP, w: K.W, space: K.SPACE,
    }) as typeof this.keys;
    this.input.keyboard?.on('keydown-ESC', () => this.go('title'));
    this.input.keyboard?.on('keydown-M', () => music.toggleMute());
    this.input.keyboard?.once('keydown', () => music.unlock());
    music.play(this.room === 'hub' ? 'title' : WORLDS[this.room].song);
    this.cameras.main.fadeIn(250);
  }

  private addDoor(door: Door, x: number): void {
    const image = this.add.image(x, GROUND_Y - 32, door.locked ? 'door-locked' : 'door-open').setDepth(4);
    if (door.locked) image.setTint(0x777777);
    const color = door.locked ? '#9e9e9e' : '#ffffff';
    const lines = [door.label];
    if (door.locked) lines.push('Locked');
    this.add
      .text(x, GROUND_Y - 84, lines.join('\n'), {
        fontFamily: 'Arial, sans-serif', fontSize: '15px', color, align: 'center', stroke: '#1d1b33', strokeThickness: 4,
        wordWrap: { width: 170 },
      })
      .setOrigin(0.5, 1);
    if (door.count) {
      const [got, total] = door.count;
      this.add.image(x - 26, GROUND_Y + 22, 'hedgehog').setDepth(5);
      this.add
        .text(x + 2, GROUND_Y + 22, `${got} / ${total}`, {
          fontFamily: 'Arial Black, Arial, sans-serif', fontSize: '16px', color: got >= total ? '#ffca28' : '#ffffff', stroke: '#1d1b33', strokeThickness: 4,
        })
        .setOrigin(0, 0.5)
        .setDepth(5);
    }
    if (door.beaten) {
      this.add
        .text(x + 26, GROUND_Y - 62, '✓', { fontFamily: 'Arial Black, Arial, sans-serif', fontSize: '24px', color: '#66bb6a', stroke: '#1d1b33', strokeThickness: 4 })
        .setOrigin(0.5)
        .setDepth(6);
    }
    image.setInteractive({ useHandCursor: !door.locked }).on('pointerdown', () => this.tryEnter(door, image));
    this.doors.push({ door, image });
  }

  private tryEnter(door: Door, image: Phaser.GameObjects.Image): void {
    if (this.leaving) return;
    if (door.locked) {
      this.tweens.add({ targets: image, x: image.x + 5, yoyo: true, repeat: 2, duration: 50 });
      return;
    }
    music.unlock();
    door.enter();
  }

  private go(scene: string, data?: object): void {
    if (this.leaving) return;
    this.leaving = true;
    this.cameras.main.fadeOut(250);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start(scene, data));
  }

  update(time: number): void {
    if (this.leaving) return;
    const k = this.keys;
    const body = this.kenshya.body as Phaser.Physics.Arcade.Body;
    const dir = (k.right.isDown || k.d.isDown ? 1 : 0) - (k.left.isDown || k.a.isDown ? 1 : 0);
    this.kenshya.setVelocityX(dir * SPEED);
    if (dir) this.kenshya.setFlipX(dir < 0);
    const onGround = body.blocked.down || body.touching.down;
    if ((Phaser.Input.Keyboard.JustDown(k.space) || Phaser.Input.Keyboard.JustDown(k.w)) && onGround) this.kenshya.setVelocityY(-560);
    if (Phaser.Input.Keyboard.JustDown(k.up)) {
      const near = this.doors.find((d) => Math.abs(d.image.x - this.kenshya.x) < 40);
      if (near) this.tryEnter(near.door, near.image);
    }
    // Floating hands and feet, like in the stages.
    const x = this.kenshya.x;
    const y = this.kenshya.y;
    const step = dir && onGround ? Math.sin(time / 70) * 5 : 0;
    const bob = Math.sin(time / 300) * 2;
    this.limbs[0].setPosition(x - 26, y + 4 + bob);
    this.limbs[1].setPosition(x + 26, y + 4 - bob);
    this.limbs[2].setPosition(x - 10 + step, y + 25);
    this.limbs[3].setPosition(x + 10 - step, y + 25);
  }
}
