/** Small helpers to build the editor's page elements. Text is always set as text, never as HTML. */

type Child = Node | string | null;

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<HTMLElementTagNameMap[K]> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children.filter((c) => c !== null));
  return node;
}

/** A button. `hint` explains it on hover and to screen readers when the label is only a symbol. */
export function button(label: string, onclick: () => void, className = '', hint = ''): HTMLButtonElement {
  const b = el('button', { type: 'button', textContent: label, className, onclick, title: hint });
  if (hint) b.setAttribute('aria-label', hint);
  return b;
}

export const STYLE = `
#editor { position: fixed; inset: 0; z-index: 15; display: flex; flex-direction: column; background: #1d1b33; color: #fff;
  font: 15px Arial, sans-serif; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none;
  padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left); }
#editor[hidden], #editor [hidden] { display: none !important; }
#editor button, #editor select, #editor input, #editor textarea { font: inherit; border: 0; box-sizing: border-box; }
#editor button, #editor select { min-height: 38px; padding: 6px 12px; background: #4a4674; color: #fff; cursor: pointer; white-space: nowrap; }
#editor a.main { display: inline-flex; align-items: center; min-height: 38px; padding: 6px 12px; box-sizing: border-box; background: #ffca28; color: #1d1b33; font-weight: bold; text-decoration: none; }
#editor button:hover { background: #5d5891; }
#editor button:disabled { opacity: 0.35; cursor: default; }
#editor button:focus-visible, #editor select:focus-visible, #editor input:focus-visible { outline: 3px solid #4fc3f7; outline-offset: -1px; }
#editor button.main { background: #ffca28; color: #1d1b33; font-weight: bold; }
#editor button.main:hover { background: #ffd95e; }
#editor button.danger { background: #c62828; }
#editor button.on { background: #fff; color: #1d1b33; }
#editor input, #editor textarea { min-height: 38px; padding: 6px 10px; background: #fff; color: #1d1b33; user-select: text; -webkit-user-select: text; font-size: 16px; }
#editor .bar { display: flex; gap: 6px; padding: 6px; align-items: center; flex: none; }
#editor .tools { display: flex; gap: 6px; align-items: center; overflow-x: auto; flex: 1; min-width: 0; scrollbar-width: none; }
#editor .tools > * { flex: none; }
#editor .tools input { width: 190px; }
#editor .group { display: flex; gap: 2px; }
#editor .stage { position: relative; flex: 1; min-height: 0; overflow: hidden; }
#editor .stage canvas { position: absolute; inset: 0; width: 100%; height: 100%; touch-action: none; cursor: crosshair; }
#editor .stage canvas.move { cursor: grab; }
#editor .notes { position: absolute; left: 8px; top: 8px; display: flex; flex-direction: column; gap: 4px; align-items: flex-start; pointer-events: none; }
#editor .notes button { pointer-events: auto; min-height: 30px; padding: 4px 10px; font-size: 13px; background: rgba(29,27,51,0.85); white-space: normal; text-align: left; }
#editor .notes button.blocking { background: #c62828; }
#editor .overview { position: relative; height: 26px; flex: none; margin: 4px 6px 0; touch-action: none; cursor: pointer; }
#editor .overview canvas { width: 100%; height: 100%; display: block; image-rendering: pixelated; }
#editor .overview div { position: absolute; top: -2px; bottom: -2px; border: 2px solid #fff; box-sizing: border-box; pointer-events: none; }
#editor .palette { display: flex; gap: 14px; padding: 6px; overflow-x: auto; flex: none; }
#editor .palette section { flex: none; }
#editor .palette h2 { margin: 0 0 3px; font-size: 12px; font-weight: normal; color: #b9b5dc; }
#editor .palette .items { display: flex; gap: 3px; }
#editor .palette button { width: 62px; padding: 4px 2px; display: flex; flex-direction: column; align-items: center; gap: 2px; font-size: 11px; }
#editor .palette canvas { width: 32px; height: 32px; }
#editor .panel { position: absolute; right: 8px; top: 8px; background: #2b2850; padding: 12px; display: grid; grid-template-columns: auto auto; gap: 10px 12px; align-items: center; }
#editor .panel .group { align-items: center; gap: 8px; }
#editor .home { flex: 1; overflow-y: auto; padding: 14px; }
#editor .home > * { max-width: 900px; margin-left: auto; margin-right: auto; }
#editor .home h1 { font: 28px 'Arial Black', Arial, sans-serif; color: #ffca28; margin: 0; flex: 1; }
#editor .row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-bottom: 14px; }
#editor .card { background: #2b2850; padding: 12px; margin-bottom: 12px; }
#editor .card h2 { margin: 0; font-size: 18px; overflow-wrap: anywhere; }
#editor .card p { margin: 4px 0 8px; color: #b9b5dc; }
#editor .card canvas { display: block; max-width: 100%; max-height: 68px; margin-bottom: 10px; image-rendering: pixelated; }
#editor .card .row { margin: 0; }
#editor .message { background: #4fc3f7; color: #1d1b33; padding: 10px 14px; margin-bottom: 14px; }
#editor .message.bad { background: #c62828; color: #fff; }
#editor .dialog { position: absolute; inset: 0; background: rgba(29,27,51,0.8); display: flex; align-items: center; justify-content: center; }
#editor .dialog > div { background: #2b2850; padding: 18px; width: min(520px, 90%); }
#editor .dialog p { margin: 0 0 12px; }
#editor .dialog textarea { width: 100%; height: 76px; resize: none; margin-bottom: 12px; font-size: 13px; }
@media (max-width: 950px) {
  #editor .bar { gap: 4px; }
  #editor .tools { gap: 4px; }
  #editor .tools input { width: 96px; }
  #editor .bar button { padding: 6px 8px; font-size: 13px; }
}
@media (max-height: 480px) {
  #editor .bar { padding: 4px; }
  #editor .overview { height: 16px; }
  #editor .palette { padding: 4px; }
  #editor .palette h2 { display: none; }
  #editor .palette button { width: 52px; font-size: 10px; padding: 3px 1px; }
  #editor .palette canvas { width: 26px; height: 26px; }
}
`;
