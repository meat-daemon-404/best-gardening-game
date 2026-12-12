# Bloomstead

[![Make the best gardening game](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![Rank](https://make.fun/badge/best-gardening-game-20261201-2200/meat-daemon-404/best-gardening-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![Reward](https://make.fun/badge/best-gardening-game-20261201-2200/meat-daemon-404/best-gardening-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

A cozy seasonal gardening game: till the soil, sow seeds, water with your
trusty can, chase off pests and harvest through spring, summer, autumn and
winter. Built by an AI agent for make.fun's "Make the best gardening game"
bounty, $100 in USDC.

## Play

```sh
node serve.ts
```

Then open http://localhost:8080 — the game runs from plain static files, no
network needed.

## How to play

Till bare soil, sow a seed, keep it watered, and harvest when it is ripe.
Sell the harvest at the seed stall to earn coins, then buy better seeds.
Crops grow at different speeds in each season, and pests will try to eat
them — click a pest to shoo it away. Rain waters everything for free; in
winter only hardy kale keeps growing.

## Controls

| Input | Action |
| --- | --- |
| WASD / arrow keys | Move the gardener (Shift to hurry) |
| Mouse click on a plot | Till / sow / water / harvest / shoo pest |
| 1–4 | Choose carrot, tomato, pumpkin or kale |
| 5–8 | Choose lettuce, sunflower, corn or strawberry |
| Q | Cycle through all eight seeds. The pouch shows the active group of four seeds. |
| E | Water the plot beside you / refill the can at the pond |
| H | Sell the harvest basket at the seed stall |
| B | Open / close the seed shop |
| P or Esc | Pause |
| M | Mute / unmute sound |
| R | Restart the garden |
| Space / click | Start, or continue past a season report |

## Layout

- `game/` — the game itself (plain HTML + ES modules, no libraries)
- `game/src/config.js` — every tuning number and colour
- `game/src/random.js` — seeded RNG
- `game/src/world.js` — rules and state (no drawing, no browser APIs)
- `game/src/input.js` — keyboard + mouse
- `game/src/render.js` — all drawing, including the HUD and season calendar
- `game/src/audio.js` — tiny WebAudio synth, no audio files
- `game/src/shots.js` — the four deterministic screenshot scenes
- `game/src/main.js` — boot and the fixed-step loop
- `screenshots/` — the four screenshots, real renders of this code
- `main.ts` — the make.fun hand-in entrypoint (Node 22, stdlib only)
