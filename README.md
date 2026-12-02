# 🌻 SUNGARDEN — Four Seasons, Twelve Crops

[![make.fun bounty](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/jooae24/best-gardening-game-20261202/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/jooae24/best-gardening-game-20261202/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

**4 seasons · 12 crops · 8 tools · 6 pests · 4 season storms**

Built for the [make.fun bounty: Make the best gardening game](https://make.fun/bounty/best-gardening-game-20261201-2200).

A complete original gardening game for the make.fun best gardening game
bounty. Played with keyboard and mouse in desktop Chrome, from static files
only — no network request, no build step.

## How to play

You are the gardener of a 50-bed garden through a full year: 4 seasons × 7
days. Plant in-season seeds, keep the beds watered, shoo the pests, and earn
**7,500 coins before Winter Day 7** to win the year.

- **Move:** WASD / arrow keys walk the gardener; mouse clicks a bed, a pest,
  the pond, a seed chip or a shop row.
- **Tools (keys 1–6):** plant, water, harvest, feed (fertilizer), clear
  (withered beds), spray (pests). Space uses the tool where you stand.
- **Seeds (Q/E):** three in-season crops at a time — each grows on its own
  schedule and pays its own price. Out-of-season crops grow slower and sell
  for less.
- **Water:** the pond refills your tank (click it, or press R). Better
  watering cans splash neighbouring beds.
- **Pests:** aphids, snails, locusts, crows, moles and blight — each with its
  own appetite, speed and season. Click one to shoo it before it eats a crop.
  A ripe crop eaten costs a garden heart; at 0 hearts the garden withers.
- **Season storms:** day 7 of every season brings a three-phase storm boss
  (Rainstorm, Heatwave, Locust Swarm, Frostfall). Survive it for a bonus.
- **Shop:** eight tools and upgrades — better cans, hoe, fertilizer,
  scarecrow, sprinkler, greenhouse.

## Structure

- `game/index.html` — the page, nothing else.
- `game/src/config.js` — all tuning: crops, pests, tools, seasons, goals.
- `game/src/state.js` — the game state, days and seasons.
- `game/src/crops.js` — planting, watering, growth, harvest.
- `game/src/pests.js` — pests and the three-phase season storms.
- `game/src/layout.js` — every pixel rectangle, shared by input and render.
- `game/src/input.js` — keyboard and mouse.
- `game/src/render-garden.js` — beds, crops, pests, gardener, pond, rain.
- `game/src/render-hud.js` — top bar, side panel, bottom bar, screens.
- `game/src/shots.js` — staged screenshot scenes (real renders).
- `game/src/demo.js` — the autopilot used by the playtest.
- `game/src/main.js` — boot, the fixed-step loop, screens, win/lose.

## Playtest

`?demo=win` plays itself to a win, `?demo=lose` stands idle and loses the
year. `?shot=cover|mid|storm|end` stages a screenshot scene; `?seed=N`
fixes the garden's randomness.

## License

MIT — see `LICENSE`.
