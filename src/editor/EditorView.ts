import { COPYABLE, copyGameLevel } from '../levels/custom';
import { ORIGINAL_WORLDS, REPLACED } from '../levels/index';
import { publishAddress, slotProblem } from '../levels/published';
import type { ThemeId } from '../levels/types';
import {
  blankLevel, type CustomLevel, deleteLevel, type Drawing, fillBox, findProblems, fromShareCode, History, isTerrain, loadLevels,
  MAX_COLS, MAX_NAME, MIN_COLS, newId, paintLine, place, resize, saveLevel, startNear, THEME_IDS,
} from '../logic/customLevel';
import type { Cell } from '../logic/level';
import { button, el, STYLE } from './dom';
import { drawMap, drawOverview, type ImageSource } from './drawMap';
import { ERASER, PALETTE, type PaletteItem } from './palette';
import { shareLink } from './sharedLink';

const THEME_NAMES: Record<ThemeId, string> = {
  sunrise: 'Sunrise (world 1)', graveyard: 'Graveyard (world 2)', sunset: 'Sunset (world 3)', dark: 'Dark (world 4)', village: 'Village',
};
const ON_GITHUB = 'GitHub opens with everything filled in: press "Commit changes" there. The game changes a few minutes later. '
  + 'Only people who can change the game\'s repository can do it; for others, GitHub sends it as a proposal.';
const MAX_CELL = 64;
/** Cells smaller than this are hard to hit with a finger, so small screens scroll up and down instead. */
const MIN_COMFORT_CELL = 22;
const LENGTH_STEP = 10;

interface Host {
  image: ImageSource;
  play(level: CustomLevel): void;
  quit(): void;
}

type Tool = 'brush' | 'box' | 'move';

/** What the finger or mouse is doing on the map. */
type Gesture =
  | { kind: 'draw'; pointer: number; base: string[]; from: Cell; last: Cell; item: PaletteItem }
  | { kind: 'pan'; x: number; y: number };

/** The level editor's two screens: the list of my levels, and the drawing screen. */
export class EditorView {
  private readonly root = el('div', { id: 'editor', hidden: true });
  private readonly home = el('div', { className: 'home' });
  private readonly work = el('div', { hidden: true });

  private level: CustomLevel = blankLevel('');
  private history = new History<Drawing>(this.level);
  /** The drawing on screen: ahead of the history while a stroke is being drawn. */
  private drawing: Drawing = this.level;
  private saved = true;

  private tool: Tool = 'brush';
  private item: PaletteItem = PALETTE[0].items[0];
  private cell = 32;
  private scrollX = 0;
  private scrollY = 0;
  private gesture: Gesture | null = null;
  private readonly pointers = new Map<number, { x: number; y: number }>();
  private hover: Cell | null = null;
  private drawQueued = false;

  private readonly canvas = el('canvas');
  private readonly stage = el('div', { className: 'stage' });
  private readonly notes = el('div', { className: 'notes' });
  private readonly overview = el('canvas');
  private readonly overviewWindow = el('div');
  private readonly nameField = el('input', { maxLength: MAX_NAME, placeholder: 'Level name' });
  private readonly palette = el('div', { className: 'palette' });
  private readonly themeField = el('select');
  private readonly lengthText = el('span');
  private readonly panel = el('div', { className: 'panel', hidden: true });
  private readonly toolButtons = new Map<Tool, HTMLButtonElement>();
  private readonly undoButton = button('↶', () => this.undo(), '', 'Undo');
  private readonly redoButton = button('↷', () => this.redo(), '', 'Redo');
  private readonly shorter = button('−', () => this.changeLength(-LENGTH_STEP), '', 'Shorter');
  private readonly longer = button('+', () => this.changeLength(LENGTH_STEP), '', 'Longer');

  constructor(private readonly host: Host) {
    document.head.append(el('style', { textContent: STYLE }));
    Object.assign(this.work.style, { flex: '1', minHeight: '0', display: 'flex', flexDirection: 'column' });
    this.root.append(this.home, this.work);
    document.body.append(this.root);
    this.buildWork();
    this.root.addEventListener('contextmenu', (e) => {
      if (!(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) e.preventDefault();
    });
    window.addEventListener('keydown', (e) => this.onKey(e));
    new ResizeObserver(() => this.redraw()).observe(this.stage);
  }

  show(): void {
    this.root.hidden = false;
    if (this.work.hidden) this.openHome();
    else this.redraw();
  }

  hide(): void {
    this.pointers.clear();
    this.root.hidden = true;
    this.cancelGesture();
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }

  /** Adds a level that came in a link (null if the link could not be read). */
  addShared(level: CustomLevel | null): void {
    if (!level) {
      this.openHome('This link does not hold a level that can be read. Was it copied whole?', true);
      return;
    }
    const content = (l: CustomLevel) => JSON.stringify([l.name, l.theme, l.boss, l.map]);
    if (loadLevels(globalThis.localStorage).some((l) => content(l) === content(level))) {
      this.openHome(`You already have "${level.name}".`);
    } else if (saveLevel(globalThis.localStorage, level)) {
      this.openHome(`"${level.name}" was added to your levels.`);
    } else {
      // It cannot be kept, but it can still be tried.
      this.openLevel(level, false);
    }
  }

  // ---------- My levels ----------

  private openHome(message = '', bad = false): void {
    this.work.hidden = true;
    this.home.hidden = false;
    const levels = loadLevels(globalThis.localStorage);
    const copy = el('select', { ariaLabel: 'Copy a game level' }, el('option', { value: '', textContent: 'Copy a game level…' }));
    for (const c of COPYABLE) copy.append(el('option', { value: c.key, textContent: `${c.key}  ${c.level.name}` }));
    copy.onchange = () => {
      const level = copyGameLevel(copy.value);
      if (level) this.openLevel(level);
    };
    this.home.replaceChildren(
      el('div', { className: 'row' }, el('h1', { textContent: 'My levels' }), button('Back to the title', () => this.host.quit())),
      ...(message ? [el('div', { className: `message${bad ? ' bad' : ''}`, textContent: message })] : []),
      el(
        'div',
        { className: 'row' },
        button('+ New level', () => this.openLevel(blankLevel(`Level ${levels.length + 1}`)), 'main'),
        copy,
        button('Add from a link', () => this.askForLink()),
      ),
      ...levels.map((l) => this.card(l)),
      ...(levels.length ? [] : [el('p', { textContent: 'No levels yet. Make a new one, or start from a copy of a game level.' })]),
      ...this.replacedLevels(),
    );
    this.home.scrollTop = 0;
  }

  private card(level: CustomLevel): HTMLElement {
    const picture = el('canvas');
    drawOverview(picture, level);
    const hedgehogs = level.map.join('').split('h').length - 1;
    const ready = !findProblems(level.map).some((p) => p.blocking);
    const play = button('▶ Play', () => this.host.play(level));
    play.disabled = !ready;
    const remove = button('Delete', () => {
      if (remove.classList.contains('danger')) {
        const ok = deleteLevel(globalThis.localStorage, level.id);
        this.openHome(ok ? `"${level.name}" was deleted.` : 'The browser did not let the game delete it.', !ok);
        return;
      }
      remove.className = 'danger';
      remove.textContent = 'Delete for good?';
      setTimeout(() => {
        remove.className = '';
        remove.textContent = 'Delete';
      }, 4000);
    });
    const facts = [`${level.map[0].length} long`, `${hedgehogs} hedgehog${hedgehogs === 1 ? '' : 's'}`, THEME_NAMES[level.theme]];
    if (level.basedOn) facts.push(`copied from ${level.basedOn}`);
    if (!ready) facts.push('not finished');
    return el(
      'div',
      { className: 'card' },
      el('h2', { textContent: level.name || 'No name' }),
      el('p', { textContent: facts.join(' · ') }),
      picture,
      el(
        'div',
        { className: 'row' },
        button('Edit', () => this.openLevel(level), 'main'),
        play,
        button('Share', () => this.showLink(level)),
        button('Put in the game', () => this.askForPlace(level)),
        button('Copy', () => {
          const twin = { ...level, id: newId(), name: `${level.name} (copy)`.slice(0, MAX_NAME) };
          const ok = saveLevel(globalThis.localStorage, twin);
          this.openHome(ok ? `"${twin.name}" was added.` : 'The browser did not let the game save the copy.', !ok);
        }),
        remove,
      ),
    );
  }

  private dialog(...children: (Node | null)[]): () => void {
    const shade = el('div', { className: 'dialog' }, el('div', {}, ...children));
    shade.onclick = (e) => {
      if (e.target === shade) shade.remove();
    };
    this.root.append(shade);
    return () => shade.remove();
  }

  private showLink(level: CustomLevel): void {
    const link = shareLink(level);
    const box = el('textarea', { readOnly: true, value: link, ariaLabel: 'Link to the level' });
    const copy = button('Copy the link', () => {
      const done = () => (copy.textContent = 'Copied!');
      const byHand = () => {
        box.select();
        copy.textContent = 'Select the text and copy it';
      };
      if (navigator.clipboard) navigator.clipboard.writeText(link).then(done, byHand);
      else byHand();
    }, 'main');
    const close = this.dialog(
      el('p', { textContent: `Anyone who opens this link gets their own copy of "${level.name}". Later changes need a new link.` }),
      box,
      el('div', { className: 'row' }, copy, button('Close', () => close())),
    );
  }

  /** The game levels that were replaced, each with a way back. */
  private replacedLevels(): HTMLElement[] {
    if (!REPLACED.length) return [];
    return [
      el('h2', { textContent: 'Replaced in the game' }),
      ...REPLACED.map((key) =>
        el(
          'div',
          { className: 'row' },
          el('span', { textContent: `${key}  ${COPYABLE.find((c) => c.key === key)?.level.name ?? ''}` }),
          button('Bring the original back', () => {
            const close = this.dialog(
              el('p', { textContent: `Everyone who plays will get the original ${key} again. ${ON_GITHUB}` }),
              el('div', { className: 'row' }, this.githubLink(publishAddress(key, 'original')!, () => close()), button('Cancel', () => close())),
            );
          }),
        ),
      ),
    ];
  }

  private githubLink(href: string, onclick?: () => void): HTMLAnchorElement {
    return el('a', { href, target: '_blank', rel: 'noopener', className: 'main', textContent: 'Continue on GitHub', onclick: onclick ?? null });
  }

  /** Chooses which game level this one replaces, for everyone who plays. */
  private askForPlace(level: CustomLevel): void {
    const places = ORIGINAL_WORLDS.flatMap((w, wi) => w.levels.map((target, li) => ({ key: `${wi + 1}-${li + 1}`, target })));
    const choice = el('select', { ariaLabel: 'Game level to replace' });
    for (const { key, target } of places) choice.append(el('option', { value: key, textContent: `${key}  ${target.name}` }));
    if (places.some((p) => p.key === level.basedOn)) choice.value = level.basedOn!;
    const note = el('p');
    const go = el('span');
    const refresh = () => {
      const { key, target } = places.find((p) => p.key === choice.value)!;
      const address = publishAddress(key, level);
      const problem = slotProblem(level, target) ?? (address ? null : 'This level is too big to send this way. Make it shorter or simpler.');
      note.textContent = problem ?? `"${level.name}" will replace ${key} for everyone who plays. ${ON_GITHUB}`;
      go.replaceChildren(...(problem ? [] : [this.githubLink(address!, () => close())]));
    };
    choice.onchange = refresh;
    const close = this.dialog(
      el('p', { textContent: 'Which level of the game should it replace?' }),
      el('div', { className: 'row' }, choice),
      note,
      el('div', { className: 'row' }, go, button('Cancel', () => close())),
    );
    refresh();
  }

  private askForLink(): void {
    const box = el('textarea', { placeholder: 'Paste the link here', ariaLabel: 'Link to a level' });
    const close = this.dialog(
      el('p', { textContent: 'Paste a level link that someone shared with you.' }),
      box,
      el(
        'div',
        { className: 'row' },
        button('Add the level', () => {
          close();
          this.addShared(fromShareCode(box.value));
        }, 'main'),
        button('Cancel', () => close()),
      ),
    );
    box.focus();
  }

  // ---------- Drawing screen ----------

  private buildWork(): void {
    const tool = (id: Tool, label: string, hint: string) => {
      const b = button(label, () => {
        this.tool = id;
        this.refreshTools();
      }, '', hint);
      this.toolButtons.set(id, b);
      return b;
    };
    this.nameField.setAttribute('aria-label', 'Level name');
    this.nameField.oninput = () => {
      this.level = { ...this.level, name: this.nameField.value.trim() };
      this.save();
    };
    const tools = el(
      'div',
      { className: 'tools' },
      button('← My levels', () => this.openHome()),
      this.nameField,
      el('div', { className: 'group' }, this.undoButton, this.redoButton),
      el(
        'div',
        { className: 'group' },
        tool('brush', 'Draw', 'Draw with a finger or the mouse'),
        tool('box', 'Box', 'Fill a rectangle'),
        tool('move', 'Move', 'Drag the map around (or use two fingers)'),
      ),
      el('div', { className: 'group' }, button('−', () => this.zoom(1 / 1.25), '', 'Zoom out'), button('+', () => this.zoom(1.25), '', 'Zoom in')),
      button('Look, length', () => (this.panel.hidden = !this.panel.hidden)),
    );
    const bar = el(
      'div',
      { className: 'bar' },
      tools,
      button('▶ From here', () => this.play(true), '', 'Play from the part of the level on screen'),
      button('▶ Play', () => this.play(false), 'main'),
    );

    for (const id of THEME_IDS) this.themeField.append(el('option', { value: id, textContent: THEME_NAMES[id] }));
    this.themeField.onchange = () => this.commit({ ...this.drawing, theme: this.themeField.value as ThemeId });
    this.panel.append(
      el('label', { textContent: 'Look' }),
      this.themeField,
      el('span', { textContent: 'Length' }),
      el('div', { className: 'group' }, this.shorter, this.lengthText, this.longer),
    );

    this.stage.append(this.canvas, this.notes, this.panel);
    const strip = el('div', { className: 'overview' }, this.overview, this.overviewWindow);
    this.work.append(bar, this.stage, strip, this.palette);

    this.canvas.addEventListener('pointerdown', (e) => this.onDown(e));
    // Otherwise the browser reads a quick stroke as a fling, and ignores the next tap on a button.
    this.canvas.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
    this.canvas.addEventListener('pointermove', (e) => this.onMove(e));
    this.canvas.addEventListener('pointerup', (e) => this.onUp(e));
    this.canvas.addEventListener('pointercancel', (e) => {
      this.pointers.delete(e.pointerId);
      this.cancelGesture();
    });
    this.canvas.addEventListener('pointerleave', () => {
      this.hover = null;
      this.redraw();
    });
    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      if (e.ctrlKey) this.zoom(e.deltaY < 0 ? 1.1 : 1 / 1.1);
      else this.scrollBy(e.deltaX || e.deltaY, 0);
    }, { passive: false });

    const jump = (e: PointerEvent) => {
      const r = strip.getBoundingClientRect();
      const at = ((e.clientX - r.left) / r.width) * this.drawing.map[0].length * this.cell;
      this.scrollX = at - this.stage.clientWidth / 2;
      this.redraw();
    };
    strip.onpointerdown = (e) => {
      strip.setPointerCapture(e.pointerId);
      jump(e);
    };
    strip.onpointermove = (e) => {
      if (strip.hasPointerCapture(e.pointerId)) jump(e);
    };
  }

  /** Opens a level for editing. It is saved at once, unless saving is known not to work. */
  private openLevel(level: CustomLevel, save = true): void {
    this.level = level;
    this.drawing = { map: level.map, theme: level.theme, boss: level.boss };
    this.history = new History(this.drawing);
    this.home.hidden = true;
    this.work.hidden = false;
    this.panel.hidden = true;
    this.tool = 'brush';
    this.item = PALETTE[0].items[0];
    this.nameField.value = level.name;
    if (save) this.save();
    else this.saved = false;
    this.scrollX = 0;
    this.scrollY = Infinity;
    this.refresh();
    // Measured last: the palette has to be in place to know how much room the map gets.
    this.cell = Math.min(MAX_CELL, Math.max(MIN_COMFORT_CELL, this.stage.clientHeight / level.map.length));
    this.refreshTools();
  }

  private save(): void {
    this.saved = saveLevel(globalThis.localStorage, { ...this.level, ...this.history.current });
    this.refreshNotes();
  }

  private commit(next: Drawing): void {
    this.history.push(next);
    this.drawing = next;
    this.save();
    this.refresh();
  }

  private undo(): void {
    this.cancelGesture();
    this.history.undo();
    this.afterTimeTravel();
  }

  private redo(): void {
    this.cancelGesture();
    this.history.redo();
    this.afterTimeTravel();
  }

  private afterTimeTravel(): void {
    this.drawing = this.history.current;
    this.save();
    this.refresh();
  }

  private changeLength(by: number): void {
    this.commit({ ...this.drawing, map: resize(this.drawing.map, this.drawing.map[0].length + by) });
    this.scrollX = Infinity;
    this.redraw();
  }

  private play(fromHere: boolean): void {
    const level = { ...this.level, ...this.history.current };
    if (findProblems(level.map).some((p) => p.blocking)) return;
    const middle = Math.floor((this.scrollX + Math.min(this.stage.clientWidth, level.map[0].length * this.cell) / 2) / this.cell);
    this.host.play(fromHere ? { ...level, map: startNear(level.map, middle) } : level);
  }

  // ---------- Finger and mouse ----------

  private cellAt(e: PointerEvent): Cell {
    const r = this.canvas.getBoundingClientRect();
    return { col: Math.floor((e.clientX - r.left + this.scrollX) / this.cell), row: Math.floor((e.clientY - r.top + this.scrollY) / this.cell) };
  }

  /** The middle of every finger on the map, so two fingers pan together. */
  private pointersCentre(): { x: number; y: number } {
    const all = [...this.pointers.values()];
    return { x: all.reduce((s, p) => s + p.x, 0) / all.length, y: all.reduce((s, p) => s + p.y, 0) / all.length };
  }

  private onDown(e: PointerEvent): void {
    e.preventDefault();
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    this.panel.hidden = true;
    this.canvas.setPointerCapture(e.pointerId);
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (this.tool === 'move' || e.button === 1 || this.pointers.size > 1) {
      this.cancelGesture();
      this.gesture = { kind: 'pan', ...this.pointersCentre() };
      return;
    }
    const at = this.cellAt(e);
    // The right mouse button erases, whatever is picked.
    const item = e.button === 2 ? ERASER : this.item;
    this.gesture = { kind: 'draw', pointer: e.pointerId, base: this.drawing.map, from: at, last: at, item };
    this.drawTo(at);
  }

  private onMove(e: PointerEvent): void {
    if (this.pointers.has(e.pointerId)) this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = this.gesture;
    if (g?.kind === 'pan') {
      const c = this.pointersCentre();
      this.scrollBy(g.x - c.x, g.y - c.y);
      this.gesture = { kind: 'pan', ...c };
      return;
    }
    const at = this.cellAt(e);
    if (g?.kind === 'draw' && g.pointer === e.pointerId) this.drawTo(at);
    if (e.pointerType === 'mouse' && (at.col !== this.hover?.col || at.row !== this.hover?.row)) {
      this.hover = at;
      this.redraw();
    }
  }

  private onUp(e: PointerEvent): void {
    this.pointers.delete(e.pointerId);
    const g = this.gesture;
    if (g?.kind === 'pan') {
      // Lifting one of two fingers keeps panning with the other, without a jump.
      this.gesture = this.pointers.size ? { kind: 'pan', ...this.pointersCentre() } : null;
      return;
    }
    this.gesture = null;
    const before = this.history.current;
    if (this.drawing.boss !== before.boss || this.drawing.map.some((l, i) => l !== before.map[i])) this.commit(this.drawing);
  }

  /** A second finger or a lost pointer: the stroke never happened. */
  private cancelGesture(): void {
    this.gesture = null;
    this.drawing = this.history.current;
    this.redraw();
  }

  private drawTo(at: Cell): void {
    const g = this.gesture;
    if (g?.kind !== 'draw') return;
    let map: string[];
    if (!isTerrain(g.item.ch)) map = place(g.base, at.col, at.row, g.item.ch);
    else if (this.tool === 'box') map = fillBox(g.base, g.from, at, g.item.ch);
    else map = paintLine(this.drawing.map, g.last, at, g.item.ch);
    g.last = at;
    this.drawing = { ...this.drawing, map, boss: g.item.boss ?? this.drawing.boss };
    this.redraw();
  }

  private onKey(e: KeyboardEvent): void {
    if (this.root.hidden || this.work.hidden) return;
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
    const key = e.key.toLowerCase();
    if (e.ctrlKey || e.metaKey) {
      if (key === 'z' && !e.shiftKey) this.undo();
      else if (key === 'y' || key === 'z') this.redo();
      else return;
      e.preventDefault();
      return;
    }
    const step = this.cell * 4;
    if (key === 'arrowleft') this.scrollBy(-step, 0);
    else if (key === 'arrowright') this.scrollBy(step, 0);
    else if (key === 'arrowup') this.scrollBy(0, -step);
    else if (key === 'arrowdown') this.scrollBy(0, step);
    else return;
    e.preventDefault();
  }

  // ---------- Showing things ----------

  private scrollBy(dx: number, dy: number): void {
    this.scrollX += dx;
    this.scrollY += dy;
    this.redraw();
  }

  /** Zooms around the middle of the screen. */
  private zoom(factor: number): void {
    const { clientWidth: w, clientHeight: h } = this.stage;
    const smallest = Math.min(MIN_COMFORT_CELL, h / this.drawing.map.length);
    const next = Math.max(smallest, Math.min(MAX_CELL, this.cell * factor));
    const f = next / this.cell;
    this.scrollX = (this.scrollX + w / 2) * f - w / 2;
    this.scrollY = (this.scrollY + h / 2) * f - h / 2;
    this.cell = next;
    this.redraw();
  }

  /** Everything that follows from the drawing, after it changed for good. */
  private refresh(): void {
    const cols = this.drawing.map[0].length;
    this.undoButton.disabled = !this.history.canUndo;
    this.redoButton.disabled = !this.history.canRedo;
    this.shorter.disabled = cols <= MIN_COLS;
    this.longer.disabled = cols >= MAX_COLS;
    this.lengthText.textContent = String(cols);
    this.themeField.value = this.drawing.theme;
    drawOverview(this.overview, this.drawing);
    this.refreshNotes();
    this.buildPalette();
    this.redraw();
  }

  private refreshNotes(): void {
    const notes = findProblems(this.history.current.map).map((p) =>
      button(p.text, () => {
        if (!p.at) return;
        this.scrollX = p.at.col * this.cell - this.stage.clientWidth / 2;
        this.scrollY = p.at.row * this.cell - this.stage.clientHeight / 2;
        this.redraw();
      }, p.blocking ? 'blocking' : ''),
    );
    if (!this.saved) {
      notes.unshift(button('Not saved: this browser refused to store the level. Tap here for a link that keeps it.', () => this.showLink({ ...this.level, ...this.history.current }), 'blocking'));
    }
    this.notes.replaceChildren(...notes);
  }

  private refreshTools(): void {
    for (const [id, b] of this.toolButtons) {
      b.className = id === this.tool ? 'on' : '';
      b.setAttribute('aria-pressed', String(id === this.tool));
    }
    this.canvas.className = this.tool === 'move' ? 'move' : '';
  }

  private buildPalette(): void {
    const scroll = this.palette.scrollLeft;
    const make = (item: PaletteItem) => {
      const icon = el('canvas', { width: 64, height: 64 });
      const ctx = icon.getContext('2d')!;
      if (item.texture) {
        const img = this.host.image(item.texture.replace('{theme}', this.drawing.theme));
        const s = Math.min(64 / img.width, 64 / img.height, 2);
        ctx.drawImage(img, 32 - (img.width * s) / 2, 32 - (img.height * s) / 2, img.width * s, img.height * s);
      } else {
        ctx.strokeStyle = '#ff8a80';
        ctx.lineWidth = 9;
        ctx.beginPath();
        for (const [x0, y0, x1, y1] of [[14, 14, 50, 50], [50, 14, 14, 50]]) {
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
        }
        ctx.stroke();
      }
      const b = button('', () => {
        this.item = item;
        if (this.tool === 'move') this.tool = 'brush';
        this.refreshTools();
        this.buildPalette();
      }, item === this.item ? 'on' : '');
      b.setAttribute('aria-pressed', String(item === this.item));
      b.append(icon, item.label);
      return b;
    };
    this.palette.replaceChildren(
      ...[{ title: 'Remove', items: [ERASER] }, ...PALETTE].map((g) =>
        el('section', {}, el('h2', { textContent: g.title }), el('div', { className: 'items' }, ...g.items.map(make))),
      ),
    );
    this.palette.scrollLeft = scroll;
  }

  private redraw(): void {
    if (this.drawQueued) return;
    this.drawQueued = true;
    requestAnimationFrame(() => {
      this.drawQueued = false;
      if (!this.root.hidden && !this.work.hidden) this.paint();
    });
  }

  private paint(): void {
    const { clientWidth: width, clientHeight: height } = this.stage;
    const { map } = this.drawing;
    const mapW = map[0].length * this.cell;
    const mapH = map.length * this.cell;
    const clamp = (v: number, max: number) => Math.max(0, Math.min(Math.max(0, max), v));
    this.scrollX = clamp(this.scrollX, mapW - width);
    this.scrollY = clamp(this.scrollY, mapH - height);

    const dpr = window.devicePixelRatio || 1;
    const [w, h] = [Math.round(width * dpr), Math.round(height * dpr)];
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    const ctx = this.canvas.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawMap(ctx, this.host.image, this.drawing, { width, height, cell: this.cell, scrollX: this.scrollX, scrollY: this.scrollY });
    if (this.hover && this.tool !== 'move' && !this.gesture) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.strokeRect(this.hover.col * this.cell - this.scrollX, this.hover.row * this.cell - this.scrollY, this.cell, this.cell);
    }
    this.overviewWindow.style.left = `${(this.scrollX / mapW) * 100}%`;
    this.overviewWindow.style.width = `${Math.min(1, width / mapW) * 100}%`;
  }
}
