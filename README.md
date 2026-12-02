# Starfall Defender

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/ruofanliu2027-cyber/makefun-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/ruofanliu2027-cyber/makefun-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original arcade shooter built for make.fun's [Make the best arcade game](https://make.fun/bounty/best-arcade-game-20261201-2000) bounty.

Pilot the last defender ship beneath a meteor storm: blast falling meteors,
dodge or destroy the drones that hunt you from wave 2, and sweep up the star
shards the wrecks leave behind — every ten shards earns an extra life. Each
wave falls faster than the last. Three lives, one sky: how long can you hold
the line?

## How to play

Open `game/index.html` in a desktop browser (it runs fully offline), or serve
the folder with any static file server.

- **Move:** arrow keys, WASD, or the mouse
- **Fire:** hold Space or the mouse button
- **Pause:** P (Esc also works) · **Sound on/off:** M · **Restart:** Enter

The HUD keeps the score across the top, your remaining ships in the top-left
corner and the current wave in the top-right. Survive a wave to bank a bonus
and face the next, faster one; the game-over screen shows your final score,
the wave you reached and the shards you gathered.

## Layout

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the
  output folder and writes `dossier.json` with the vendored make.fun library
  (`vendor/makefun-game.ts`). Run it with
  `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.
- `game/` — the game itself: plain HTML/CSS/JS, no dependencies, no network.
- `screenshots/` — the title, action and game-over screens.
- `shots.json` — the staged `?shot=` scenes the screenshots were taken from.

Licensed under the MIT License.
