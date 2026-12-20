# Polygonia

A 2D platformer where everything is made of flat polygons (3 to 8 sides). Kenshya copies the powers
of defeated enemies to stop Daltorko, who wants to turn the world round.
This repository holds the **web prototype**: one stage (World 1, Trigon Meadows) with three copy abilities
and a mini-boss. The full game is planned in Godot later.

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

## Controls

| Action | Keys |
| --- | --- |
| Move | Arrow keys or A / D |
| Jump, then float in the air (up to 4 flaps) | Space, W or Up |
| Attack / use ability (hold for Stone and Fire) | J or X |
| Drop the current ability | K or C |

## Project structure

```
index.html              page shell
src/main.ts             Phaser game config
src/art.ts              builds every texture from polygons at start-up (no image files)
src/controls.ts         keyboard mapping
src/scenes/TitleScene   title screen with the nonagon planet
src/scenes/StageScene   the stage: tiles, spawns, combat, abilities, HUD, win and lose
src/entities/Player     Kenshya: movement, floating hands and feet
src/entities/Enemy      enemy types, behaviours and the mini-boss
src/logic/              pure TypeScript (no Phaser): polygons, ability rules, level parser
src/levels/             text maps, one character per 32 px tile (legend at the top of each file)
tests/                  Vitest unit tests for src/logic and the level maps
```

## Editing the level

Open `src/levels/trigonMeadows.ts`. The stage is built from 30-column segments placed side by side.
Change characters to move platforms, enemies and pickups; the legend is at the top of the file.
`npm test` checks that every row has the same width and that the map has one start and one goal.
