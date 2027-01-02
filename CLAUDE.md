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
- **Worlds** (`src/levels/index.ts`): each has a theme (tiles and background in `art.ts`, `THEMES`/`SKIES`),
  a song and 4 levels; the last one names its boss (`LevelDef.boss`). The dark world draws a `darkness`
  overlay with an octagon of light that follows Kenshya; bosses and enemy shots are drawn above it.
- **Boss difficulty** lives in `src/logic/bosses.ts` (`BOSS_TUNING`: hp, attack intervals, shots, speeds),
  rising from Triangulo (gentle, Jerome found him too hard) to the final fight; a test keeps the order.
- **Bosses** extend `BossBase` (wake within 480 px, health bar, no knock-back, no freezing). Floating limbs
  and Pentragon's pentagon chain are plain images synced each frame. Call `afterAdd()` after adding a boss to
  the enemy group (the group resets body settings).
- **Boot and intro:** `BootScene` asks for a click or key only if the browser still blocks audio, so the
  title music starts at once. A new game (Space on the title) plays `IntroScene`: story panels drawn per
  frame, each with its own mood song (`INTRO_SONGS` in `songs.ts`); Space goes on, Esc or Enter skips.
- **Title screen:** plays its own song (`title`, starts on the first key press if the browser locked audio).
  The secret ★ button (or L) appears once the cheat code `polygonia` is typed or the Konami code is entered
  (works with the phone joystick and A/B; `KonamiCode` skips stray joystick steps such as diagonals and starts over
  only after a 4 s pause. On touch screens A never starts the game on the title: tap Play or Village); it lasts until reload. It opens
  `LevelSelectScene`: any level or boss, Daltorko or Tokiro (`StageData.finalBoss`), and invincibility
  (registry `invincible`: `Player.hurt` ignores hits, falls put Kenshya back where he last stood). Jerome.
- **Touch controls** (`src/touch.ts`): a DOM joystick (rule in `src/logic/joystick.ts`) and A B X Y buttons
  (A jump, B attack, Y drop, X unused for now; Jerome) that dispatch real keyboard events (keyCode patched
  in), so scenes need no touch-specific code. Shown on touch screens or with `?touch=1`. Full screen uses the
  Fullscreen API; iPhone Safari has none for pages, so the button explains Add to Home Screen instead
  (`public/manifest.webmanifest`, apple-mobile-web-app meta tags).
  Every screen that waits for a key also takes a tap (pause menu buttons, intro Skip, level clear), and its
  text names the on-screen buttons on touch screens (`isTouchScreen`) instead of keyboard keys.
  The game config sets `input.activePointers: 4`: Phaser also tracks touches on the DOM pad, so with one pointer a
  thumb held on the joystick swallowed menu taps. The pause menu hides `#game-buttons` (joystick and A B X Y).
- **Playable level select** (`HubScene`, Jerome): rooms Kenshya walks in, one door per choice (Up or tap to
  enter). The main room has the Village and the 4 worlds; each world room has its levels and a Back door. Doors
  show freed / total hedgehogs, a check mark once beaten, and stay locked until the level before is beaten
  (`levelUnlocked` in `progress.ts`; beaten levels saved under `polygonia-beaten`, and old saves with hedgehog
  counts count as beaten). Play opens the intro the first time, then the hub. A clear goes to the next level
  keeping health (`StageData.hp`) and ability; after a world's boss, back to the hub at the next world's door.
  Entering from the hub or dying starts with full health. Pause and the village door go back to the hub.
- **Power bubbles** (Jerome: powers without a monster): eight-sided pickups (`BUBBLES` in `level.ts`, letters
  B K E Y Z A L) that give an ability on touch, next to the ability creatures, not instead of them. Like shards,
  they do nothing while Kenshya holds an ability. They come back after 8 s, so nobody gets stuck at wood or a
  cracked floor. Every level has one, with Fire before wood and Stone before cracked floors (a test checks).
- **Training village** (`src/levels/village.ts`, `StageScene` with `{ training: true }`): creatures respawn
  after 4 s, `~` water tiles are not solid and allow fishing (Down + attack near the shore), `S` Sanoit
  villagers are decoration. The door returns to the title.
- **Level editor** (`EditorScene`, `src/editor/`, rules in `src/logic/customLevel.ts`): page elements over the game,
  not Phaser objects, because it needs text fields, scrolling and the whole window. The view object outlives the
  scene, so undo and position survive a try. Custom levels use the game's text maps (17 rows, `basedOn` keeps the
  level they were copied from), so they can replace game levels. Trying one from the editor records no
  progress (`StageData.custom`). Saved under `polygonia-my-levels`; shared as `#level=` links, always checked by
  `readLevel`. A new tile or creature needs an entry in `src/editor/palette.ts` (a test checks).
- **Replaced levels** (Jerome: editor levels can replace the game's, for everyone): `src/levels/published.ts` puts the
  files of `src/levels/published/` in place of the originals at build time. The site has no server and no secrets, so the
  editor opens GitHub's filled-in "new file" page and a person with write access commits it. Newest file per level
  wins; names carry a time because GitHub's page cannot overwrite a file. `ORIGINAL_WORLDS` is the hand-made game (the
  design tests check that one), `WORLDS` is what is played. Saved hedgehog counts go through `countedFreed`.
- **Ending:** `src/logic/progress.ts` keeps the best hedgehog count per level (registry + localStorage).
  The final level spawns Tokiro the armadillo if every hedgehog before it was freed, else Daltorko.
  After the final clear, `IntroScene` tells one of two endings (`StoryData.ending`: Daltorko beaten, or Tokiro
  saved), then `CreditsScene` (Jerome's text word for word in `CREDITS`, and a link to the GitHub repo),
  which is also on the title (Credits button or C). Story panels time themselves from frame deltas (the scene
  clock can jump when a scene starts).
- **Level length and difficulty** (Jerome: gradually longer and harder): `src/logic/difficulty.ts` gives each
  level a length (1-1 keeps 7 segments, each next level +1, boss approaches +1 per world) and a challenge tier.
  `src/levels/challenges.ts` holds 4 tiers of challenge segments (no hedgehogs, wood or cracked floors), and
  `grow()` spreads them between a level's hand-made segments, never before the start or after the end.
  Every third extra segment from tier 2 on is a tunnel (`TUNNELS`): a roof up to the top of the map, which is
  closed (`setBoundsCollision` top), so monsters cannot be flown over. Kenshya has 2 air jumps
  (`PLAYER.maxFlaps`, was 4); a test checks every hedgehog and door is reachable (6 tiles up, 8 across).
- **Safe start** (Jerome): no monster within `SAFE_START_COLS` (10) of the start (a test checks), and monsters
  wait `START_CALM_MS` after the first frame (`StageScene.calm`, real time, since building a stage is slow).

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

- No sound effects. Only hedgehog progress is saved, not the current level.
- Enemies only act within about 520 px of Kenshya.
- Straight enemy shots (Braise, Feuillou, shockwaves) pass through walls; aimed boss shots stop at walls.
- Bosses' contact damage uses the main sprite only (Pentragon's body chain and boss hands are harmless).
- In the village, burnt wood and broken cracked floors do not come back until the village is re-entered.
- Bundle is about 1.85 MB (Phaser and Tone.js); fine for a prototype.
