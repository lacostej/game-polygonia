# Polygonia

A 2D platformer where everything is made of flat polygons (3 to 8 sides). Kenshya copies the powers
of defeated enemies to stop Daltorko, who wants to turn the world round.
This repository holds the **web prototype**: four worlds of three short levels and a boss each, with seven
copy abilities (Warrior, Stone, Fire, Ice, Spark, Tornado, Leaf), a song per world, and 2 to 3 hedgehogs to
free per level. The full game is planned in Godot later.

| World | Look | Boss |
| --- | --- | --- |
| 1 Trigon Meadows | sunrise | Triangulo |
| 2 Bone Hollow | graveyard by day | Skelocto |
| 3 Dragon Dusk | sunset | Pentragon, the dragon |
| 4 Shadow Realm | very dark, light only around Kenshya | Daltorko, or Tokiro the armadillo if every hedgehog was freed |

Abilities come from beaten creatures or from **power bubbles** floating in every level: touch one to take its
power (drop the one you hold first). A popped bubble comes back after 8 seconds.

Hedgehog progress is saved in the browser (`localStorage`).

The title menu also opens **Kenshya's village**, a training ground: every ability creature comes back after
being beaten, and at the lake you can fish (stand on the shore, hold Down and press Attack, then Attack again
when the bobber dips).

On phones and tablets, on-screen controls appear: a round joystick on the left, A B X Y buttons on the right
(A jump, B attack, Y drop the ability, X not used yet), and Pause and Full screen at the top. Add `?touch=1` to the address to show them on a computer.
iPhone Safari cannot show a web page full screen: there, the full screen button explains how to add the game to
the home screen (`public/manifest.webmanifest`), which opens it full screen.

Design document: https://claude.ai/artifact/LFhmqKoK8HuQhG2WJb4qFr

## Requirements

- Node.js 20 or newer (tested with Node 22)
- A modern browser

## Setup and commands

```bash
npm install
npm run dev        # play at http://localhost:5173
npm test           # unit tests (Vitest)
npm run typecheck  # TypeScript check
npm run build      # production build into dist/
npm run preview    # serve dist/
```

## Play online

Every push to `main` builds the game and publishes it with GitHub Pages
(`.github/workflows/deploy.yml`): https://lacostej.github.io/game-polygonia/

## Controls

| Action | Keys |
| --- | --- |
| Move | Arrow keys or A / D |
| Jump, then jump again in the air (up to 2 times) | Space, W or Up |
| Credits (on the title screen) | C, or tap Credits |
| Level editor (on the title screen) | E, or tap Editor |
| Enter a door in the level select | Up, or tap the door |
| Attack / use ability (hold for Stone and Fire) | J or X |
| Drop the current ability | K or C |
| Music on/off | M |
| Fish (at the village lake) | hold Down (or S), press J / X |
| Pause menu (Esc again to resume, Enter or Q to quit to the title) | Esc |
| Next panel / skip the opening story | Space / Esc |
| Secret level select: on the title screen type `polygonia` or do the Konami code ↑ ↑ ↓ ↓ ← → ← → B A (also with the phone joystick and buttons); a ★ button appears (or press L). It picks any level or boss, either final boss, and invincibility | L, or tap ★ |

## Project structure

```
index.html              page shell
src/main.ts             Phaser game config
src/art.ts              builds every texture from polygons at start-up (no image files)
src/controls.ts         keyboard mapping
src/touch.ts            on-screen buttons for touch screens (they press the same keys)
src/scenes/BootScene    "click or press any key" screen, shown only while the browser blocks sound
src/scenes/TitleScene   title screen with the nonagon planet
src/scenes/LevelSelectScene  secret level select: any level or boss, both final bosses, invincibility
src/scenes/IntroScene   the opening story and the two endings, in animated panels (Space: next, Esc: skip)
src/scenes/CreditsScene scrolling credits with a link to this repository
src/scenes/HubScene     the level select rooms: village, worlds, levels (locked doors, hedgehog counts)
src/scenes/StageScene   the stage: tiles, spawns, combat, abilities, HUD, win and lose
src/scenes/EditorScene  opens the level editor (src/editor/: its screens, palette and map drawing)
src/entities/Player     Kenshya: movement, floating hands and feet
src/entities/Enemy      enemy types, behaviours and the five bosses
src/logic/              pure TypeScript (no Phaser): polygons, ability rules, level parser, hedgehog progress
src/audio/              songs as note data (songs.ts) and the Tone.js player (music.ts)
src/levels/             text maps (world1.ts to world4.ts, village.ts; legend in world1.ts); challenges.ts; index.ts lists the worlds
tests/                  Vitest unit tests for src/logic and the level maps
```

## Level editor

**Editor** on the title screen opens "My levels". Make a new level or start from a copy of a game level, then:

- pick something at the bottom and draw on the map (Draw follows the finger, Box fills a rectangle, the right
  mouse button erases; Move or two fingers drag the map; the strip below the map jumps along the level);
- **Play** tries the level from its start, **From here** from the part on screen; Pause leads back to the editor;
- Look, length picks the world's look and song, and how long the level is;
- notes at the top left point out problems, such as a missing door or a hedgehog that looks too far to reach.

Every change is saved in this browser (`localStorage`). **Share** makes a link that holds the whole level: whoever
opens it gets their own copy. Trying a level from the editor does not count for the game's progress.

**Put in the game** makes a level take the place of a game level, for everyone who plays. It opens GitHub's "new
file" page filled in; press "Commit changes" and the site updates a few minutes later. People who cannot write to this
repository can propose the file as a pull request instead. Boss levels need a boss. "Bring the original back", at the
bottom of My levels, undoes it the same way. The files are in `src/levels/published/`.

## Editing the game's levels

Open `src/levels/world1.ts` to `world4.ts`. Each level is built from 30-column segments placed side by side;
`WORLD_1` to `WORLD_4` list the levels in play order. Change characters to move platforms, enemies and
pickups; the legend is at the top of `world1.ts`.
Levels get longer and harder as the game goes on: `grow()` adds challenge segments from
`src/levels/challenges.ts` (4 tiers) between the hand-made ones; `src/logic/difficulty.ts` sets how many.
`npm test` checks every map: equal row widths, one start, one goal, 2 or 3 hedgehogs (none in the final
battle), the boss only in the last level, and a Braise before wood and a Roc before cracked floors.
