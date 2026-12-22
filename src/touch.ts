/**
 * On-screen controls for phones and tablets: a round joystick on the left, and on the right an A B X Y diamond:
 * A jumps, B attacks, Y drops the ability, X is free for later. Small buttons at the top: pause and full screen. Each control presses a real game key (it sends the same keyboard events),
 * so every scene, the pause menu and the intro work without touch-specific code.
 * Shown on touch screens, or with ?touch=1 in the address for testing.
 */

import { joystickKeys } from './logic/joystick';

interface KeyDef {
  key: string;
  code: string;
  keyCode: number;
}

const KEYS = {
  left: { key: 'ArrowLeft', code: 'ArrowLeft', keyCode: 37 },
  right: { key: 'ArrowRight', code: 'ArrowRight', keyCode: 39 },
  up: { key: 'ArrowUp', code: 'ArrowUp', keyCode: 38 },
  down: { key: 'ArrowDown', code: 'ArrowDown', keyCode: 40 },
  jump: { key: ' ', code: 'Space', keyCode: 32 },
  attack: { key: 'j', code: 'KeyJ', keyCode: 74 },
  drop: { key: 'k', code: 'KeyK', keyCode: 75 },
  pause: { key: 'Escape', code: 'Escape', keyCode: 27 },
} satisfies Record<string, KeyDef>;

function sendKey(type: 'keydown' | 'keyup', k: KeyDef): void {
  const e = new KeyboardEvent(type, { key: k.key, code: k.code, bubbles: true, cancelable: true });
  // Phaser reads keyCode, which a KeyboardEvent constructor cannot set.
  Object.defineProperty(e, 'keyCode', { get: () => k.keyCode });
  Object.defineProperty(e, 'which', { get: () => k.keyCode });
  window.dispatchEvent(e);
}

export function isTouchScreen(): boolean {
  if (new URLSearchParams(window.location.search).has('touch')) return true;
  return navigator.maxTouchPoints > 0 || window.matchMedia('(pointer: coarse)').matches;
}

const BASE = 'rgba(255,255,255,0.22)';
const PRESSED = 'rgba(255,202,40,0.6)';

function el(parent: HTMLElement, style: Partial<CSSStyleDeclaration>, text = ''): HTMLDivElement {
  const d = document.createElement('div');
  d.textContent = text;
  Object.assign(d.style, {
    position: 'absolute',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#ffffff',
    font: 'bold 16px Arial, sans-serif',
    pointerEvents: 'auto',
    touchAction: 'none',
    userSelect: 'none',
    webkitUserSelect: 'none',
    ...style,
  } as Partial<CSSStyleDeclaration>);
  d.addEventListener('contextmenu', (ev) => ev.preventDefault());
  parent.appendChild(d);
  return d;
}

/** A button that holds its key down while touched. */
function keyButton(parent: HTMLElement, k: KeyDef, style: Partial<CSSStyleDeclaration>, text: string): HTMLDivElement {
  const b = el(parent, { background: BASE, ...style }, text);
  b.dataset.key = k.code;
  let down = false;
  b.addEventListener('pointerdown', (ev) => {
    ev.preventDefault();
    b.setPointerCapture?.(ev.pointerId);
    if (down) return;
    down = true;
    b.style.background = PRESSED;
    sendKey('keydown', k);
  });
  const release = () => {
    if (!down) return;
    down = false;
    b.style.background = BASE;
    sendKey('keyup', k);
  };
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(t, release);
  return b;
}

function joystick(parent: HTMLElement): void {
  const size = 110;
  const radius = 38;
  const base = el(parent, { left: '20px', bottom: '20px', width: `${size}px`, height: `${size}px`, borderRadius: '50%', background: BASE, border: '2px solid rgba(255,255,255,0.4)' });
  base.id = 'joystick';
  const knob = el(base, { width: '46px', height: '46px', borderRadius: '50%', background: 'rgba(255,255,255,0.55)', pointerEvents: 'none', position: 'absolute', left: `${size / 2 - 23}px`, top: `${size / 2 - 23}px` });
  const held = { left: false, right: false, up: false, down: false };
  const apply = (next: typeof held) => {
    for (const dir of ['left', 'right', 'up', 'down'] as const) {
      if (next[dir] !== held[dir]) sendKey(next[dir] ? 'keydown' : 'keyup', KEYS[dir]);
      held[dir] = next[dir];
    }
  };
  const move = (ev: PointerEvent) => {
    const r = base.getBoundingClientRect();
    let dx = ev.clientX - (r.left + r.width / 2);
    let dy = ev.clientY - (r.top + r.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > radius) {
      dx = (dx / len) * radius;
      dy = (dy / len) * radius;
    }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    apply(joystickKeys(dx, dy, radius));
  };
  let active = false;
  base.addEventListener('pointerdown', (ev) => {
    ev.preventDefault();
    base.setPointerCapture?.(ev.pointerId);
    active = true;
    move(ev);
  });
  base.addEventListener('pointermove', (ev) => {
    if (active) move(ev);
  });
  const release = () => {
    active = false;
    knob.style.transform = '';
    apply({ left: false, right: false, up: false, down: false });
  };
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) base.addEventListener(t, release);
}

// ---------- Full screen ----------

type FsDoc = Document & { webkitFullscreenElement?: Element; webkitExitFullscreen?: () => void; webkitFullscreenEnabled?: boolean };
type FsEl = HTMLElement & { webkitRequestFullscreen?: () => void };

function fullscreenSupported(): boolean {
  const d = document as FsDoc;
  return !!(d.fullscreenEnabled || d.webkitFullscreenEnabled);
}

function isFullscreen(): boolean {
  const d = document as FsDoc;
  return !!(d.fullscreenElement || d.webkitFullscreenElement);
}

/** Opened from the home screen (iPhone "Add to Home Screen"): already full screen. */
function isStandalone(): boolean {
  return window.matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches
    || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

function toggleFullscreen(): void {
  const d = document as FsDoc;
  if (isFullscreen()) {
    if (d.exitFullscreen) void d.exitFullscreen().catch(() => undefined);
    else d.webkitExitFullscreen?.();
    return;
  }
  const root = document.documentElement as FsEl;
  const done = () => {
    // Android can keep the phone sideways once in full screen; other browsers just ignore this.
    const o = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
    o?.lock?.('landscape').catch(() => undefined);
  };
  if (root.requestFullscreen) root.requestFullscreen().then(done).catch(() => undefined);
  else root.webkitRequestFullscreen?.();
}

/** iPhone Safari cannot put a web page in full screen: explain the home screen way instead. */
function showHomeScreenHint(parent: HTMLElement): void {
  const box = el(parent, {
    left: '10%', right: '10%', top: '20%', padding: '20px', background: 'rgba(29,27,51,0.95)',
    border: '2px solid #ffca28', borderRadius: '12px', flexDirection: 'column', textAlign: 'center', font: '18px Arial, sans-serif', zIndex: '20',
  });
  box.innerHTML = 'On iPhone, Safari cannot show a page full screen.<br><br>Tap <b>Share</b>, then <b>Add to Home Screen</b>, '
    + 'and open Polygonia from its new icon: it fills the whole screen.<br><br><b>Tap to close</b>';
  box.addEventListener('pointerdown', () => box.remove());
}

export function installTouchControls(): void {
  if (!isTouchScreen()) return;
  document.body.style.touchAction = 'none';
  const pad = document.createElement('div');
  pad.id = 'touch-pad';
  Object.assign(pad.style, { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: '10', userSelect: 'none' });
  document.body.appendChild(pad);

  // The joystick and A B X Y sit in their own layer, so menus can hide them and keep pause and full screen.
  const buttons = document.createElement('div');
  buttons.id = 'game-buttons';
  Object.assign(buttons.style, { position: 'absolute', inset: '0', pointerEvents: 'none' });
  pad.appendChild(buttons);
  joystick(buttons);

  // A B X Y diamond, like a game controller: A (bottom) jumps, B (right) attacks, Y (top) drops the ability.
  // X (left) does nothing yet.
  const round = (size: number): Partial<CSSStyleDeclaration> => ({ width: `${size}px`, height: `${size}px`, borderRadius: '50%', border: '2px solid rgba(255,255,255,0.4)', flexDirection: 'column', font: 'bold 20px Arial, sans-serif' });
  const cx = 96; // distance of the diamond centre from the right edge
  const cy = 96; // and from the bottom edge
  const gap = 56;
  const size = 62;
  // dx: towards the right edge, dy: towards the bottom edge.
  const at = (dx: number, dy: number): Partial<CSSStyleDeclaration> => ({ ...round(size), right: `${cx - dx - size / 2}px`, bottom: `${cy - dy - size / 2}px` });
  const label = (b: HTMLElement, text: string) => b.insertAdjacentHTML('beforeend', `<span style="font-size:10px;font-weight:normal">${text}</span>`);
  label(keyButton(buttons, KEYS.jump, at(0, gap), 'A'), 'Jump');
  label(keyButton(buttons, KEYS.attack, at(gap, 0), 'B'), 'Attack');
  label(keyButton(buttons, KEYS.drop, at(0, -gap), 'Y'), 'Drop');
  const x = el(buttons, { ...at(-gap, 0), background: 'rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.45)' }, 'X');
  x.dataset.key = 'none';

  // Small buttons at the top centre, clear of the health and hedgehog counters: pause and full screen.
  const small: Partial<CSSStyleDeclaration> = { width: '46px', height: '46px', top: '8px', borderRadius: '10px', font: 'bold 14px Arial, sans-serif' };
  keyButton(pad, KEYS.pause, { ...small, left: 'calc(50% - 50px)' }, '❚❚');
  if (!isStandalone()) {
    const fs = el(pad, { ...small, left: 'calc(50% + 4px)', background: BASE, font: 'bold 22px Arial, sans-serif' }, '⛶');
    fs.id = 'fullscreen-button';
    fs.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      if (fullscreenSupported()) toggleFullscreen();
      else showHomeScreenHint(pad);
    });
    const refresh = () => (fs.textContent = isFullscreen() ? '✕' : '⛶');
    document.addEventListener('fullscreenchange', refresh);
    document.addEventListener('webkitfullscreenchange', refresh);
  }
}

/** Hides the on-screen controls on screens that are only tapped (the level select), and shows them again. */
export function setTouchControlsVisible(visible: boolean): void {
  const pad = document.getElementById('touch-pad');
  if (pad) pad.style.display = visible ? '' : 'none';
}

/** Hides the joystick and A B X Y (a held one is let go), keeping pause and full screen: used by the pause menu. */
export function setGameButtonsVisible(visible: boolean): void {
  const buttons = document.getElementById('game-buttons');
  if (buttons) buttons.style.display = visible ? '' : 'none';
}
