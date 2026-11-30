# Emberwild — a survival game

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/Naonweh22/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/Naonweh22/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

An entry for the [best survival game bounty](https://make.fun/bounty/best-survival-game-20261130-2200) on make.fun.

**Emberwild** is an original 2D survival game that runs entirely offline in a desktop
browser. You wake in a forest clearing with an axe, a few berries and a torch. By day you
chop pines for wood, mine rocks for stone and pick berries from the bushes. Before dusk you
build: a campfire for light, warmth and healing, and wooden walls for shelter. When night
falls the wolves come out of the treeline — your axe, your fire and your walls are all that
stand between you and the dark. Eat berries to keep hunger up; a fed fire heals you. How
many nights can you last?

## How to play

- **WASD / Arrow keys** — move
- **Click / E** — chop, mine, pick, fight (at whatever is under the cursor)
- **B** — open the craft menu, then **1** campfire, **2** wooden wall, **3** torch
- **F** — eat a berry
- **1–5** — select a hotbar slot
- **P / Esc** — pause

## Play it

```sh
node serve.ts
```

Then open <http://localhost:8080> in desktop Chrome. No build step, no network requests:
every script, sound and pixel is a file under `game/` (sounds are synthesised with WebAudio).

## Layout

- `game/index.html` — the page, canvas and HUD shell
- `game/src/config.js` — every tuning number and colour
- `game/src/random.js` — the deterministic seed (mulberry32)
- `game/src/world.js` — day/night clock, gathering, crafting, wolves, hunger and health
- `game/src/input.js` — keyboard and mouse
- `game/src/render.js` — the clearing, the night, the HUD
- `game/src/audio.js` — synthesised WebAudio sounds
- `game/src/shots.js` — the four screenshot scenes (`?shot=day|night|build|dawn&seed=N`)
- `game/src/main.js` — boot and the fixed-step loop
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to `/output` and writes
  `/output/dossier.json` with the vendored make.fun library
- `screenshots/` — four real renders of the game (the first is the cover)

## License

MIT — see [LICENSE](LICENSE).
