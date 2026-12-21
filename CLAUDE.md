# CLAUDE.md

## Architecture decisions

- **Phaser 4 + TypeScript + Vite** for the web prototype (Jerome approved Phaser; 4.x is the current
  major version and keeps the Phaser 3 Arcade API this game uses). The full game will move to Godot,
  so keep game rules in `src/logic/` (pure TS, no Phaser) where they are easy to port.
- **No image files.** `src/art.ts` draws every texture onto canvases at start-up. Art rule from the design:
  healthy things use 3 to 8 sided polygons only; circles appear only on corrupted things
  (`corruptionCircle`). Eyes are rectangles. Creatures have no limbs: hands and feet are separate images.
- **Maxime's drawings are the reference** for characters (Kenshya yellow square, Trissos, Bing, Roc, Braise,
  Triangulo...). Photos and polygon adaptations are in the design doc; keep his names.
- **Levels are text maps** joined from fixed-height segments (`joinSegments`), so Maxime can edit them.
- **Melee hits** use rectangle checks in `StageScene.updateStrikes`, not physics bodies. Projectiles
  (flames, enemy shots) and shards are Arcade physics groups.
- **Music is generated, not recorded:** `src/audio/songs.ts` holds notes as data (tested), `music.ts` plays
  them with Tone.js synths. Jerome asked for no 8-bit sound and a faster song for boss fights. Browsers need a
  key press before audio starts, so the title screen calls `music.unlock()`.
- One scene runs the stage and its HUD (`StageScene`); the title scene builds the textures once.

## Conventions

- Strict TypeScript; `npm run build` type-checks first.
- Unit tests in `tests/` cover `src/logic/` and validate every level map.
- `window.polygonia` and `window.polygoniaMusic` expose the game and music for automated browser play tests.

## Dependencies

| Package | Why |
| --- | --- |
| phaser ^4.3 | game framework (rendering, Arcade physics, input) |
| vite | dev server and bundler |
| typescript | type checking |
| vitest | unit tests |
| tone 15.1 | music: synths, drums and reverb played from note data (`src/audio/`) |

## Known issues and technical debt

- No sound effects, no touch controls, no save.
- Enemies only act within about 520 px of Kenshya.
- Enemy shots pass through walls.
- Bundle is about 1.85 MB (Phaser and Tone.js); fine for a prototype.
