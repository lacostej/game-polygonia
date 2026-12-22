/**
 * On-screen buttons for phones and tablets. Each button presses a real game key (it sends the same
 * keyboard events), so every scene, the pause menu and the intro work without touch-specific code.
 * Shown on touch screens, or with ?touch=1 in the address for testing.
 */

interface ButtonDef {
  label: string;
  key: string;
  code: string;
  keyCode: number;
  /** CSS position of the button. */
  style: Partial<CSSStyleDeclaration>;
  size: number;
}

const BUTTONS: ButtonDef[] = [
  { label: '◀', key: 'ArrowLeft', code: 'ArrowLeft', keyCode: 37, style: { left: '12px', bottom: '28px' }, size: 72 },
  { label: '▼', key: 'ArrowDown', code: 'ArrowDown', keyCode: 40, style: { left: '92px', bottom: '8px' }, size: 64 },
  { label: '▶', key: 'ArrowRight', code: 'ArrowRight', keyCode: 39, style: { left: '164px', bottom: '28px' }, size: 72 },
  { label: 'Attack', key: 'j', code: 'KeyJ', keyCode: 74, style: { right: '104px', bottom: '16px' }, size: 80 },
  { label: 'Jump', key: ' ', code: 'Space', keyCode: 32, style: { right: '12px', bottom: '72px' }, size: 88 },
  { label: 'Drop', key: 'k', code: 'KeyK', keyCode: 75, style: { right: '72px', top: '64px' }, size: 52 },
  { label: '❚❚', key: 'Escape', code: 'Escape', keyCode: 27, style: { right: '12px', top: '64px' }, size: 52 },
];

function sendKey(type: 'keydown' | 'keyup', b: ButtonDef): void {
  const e = new KeyboardEvent(type, { key: b.key, code: b.code, bubbles: true, cancelable: true });
  // Phaser reads keyCode, which a KeyboardEvent constructor cannot set.
  Object.defineProperty(e, 'keyCode', { get: () => b.keyCode });
  Object.defineProperty(e, 'which', { get: () => b.keyCode });
  window.dispatchEvent(e);
}

export function isTouchScreen(): boolean {
  if (new URLSearchParams(window.location.search).has('touch')) return true;
  return navigator.maxTouchPoints > 0 || window.matchMedia('(pointer: coarse)').matches;
}

export function installTouchControls(): void {
  if (!isTouchScreen()) return;
  document.body.style.touchAction = 'none';
  const pad = document.createElement('div');
  pad.id = 'touch-pad';
  Object.assign(pad.style, { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: '10', userSelect: 'none' });
  for (const b of BUTTONS) {
    const el = document.createElement('div');
    el.textContent = b.label;
    el.dataset.key = b.code;
    Object.assign(el.style, {
      position: 'absolute',
      width: `${b.size}px`,
      height: `${b.size}px`,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      font: `bold ${b.size > 60 ? 18 : 15}px Arial, sans-serif`,
      color: '#ffffff',
      background: 'rgba(255,255,255,0.25)',
      // Hexagon buttons: Polygonia has no circles.
      clipPath: 'polygon(25% 3%, 75% 3%, 100% 50%, 75% 97%, 25% 97%, 0% 50%)',
      pointerEvents: 'auto',
      touchAction: 'none',
      webkitUserSelect: 'none',
      ...b.style,
    } as Partial<CSSStyleDeclaration>);
    let down = false;
    const press = (ev: PointerEvent) => {
      ev.preventDefault();
      el.setPointerCapture?.(ev.pointerId);
      if (down) return;
      down = true;
      el.style.background = 'rgba(255,202,40,0.6)';
      sendKey('keydown', b);
    };
    const release = () => {
      if (!down) return;
      down = false;
      el.style.background = 'rgba(255,255,255,0.25)';
      sendKey('keyup', b);
    };
    el.addEventListener('pointerdown', press);
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
    el.addEventListener('lostpointercapture', release);
    el.addEventListener('contextmenu', (ev) => ev.preventDefault());
    pad.appendChild(el);
  }
  document.body.appendChild(pad);
}
