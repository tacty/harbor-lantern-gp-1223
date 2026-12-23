# Harbor Lantern Grand Prix — Kart Racer

[![make.fun · best-kart-racer-game-20261222-1600](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/tacty/harbor-lantern-gp-1223/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/tacty/harbor-lantern-gp-1223/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

An original kart racer for the make.fun bounty
[Make the best kart racer game](https://make.fun/bounty/best-kart-racer-game-20261222-1600).
Referral code: `kwg9khhh`.

Eight karts, three laps around a lantern-lit harbor at dusk. The
circuit runs along the south quay under the finish gantry, around the
lighthouse hairpin, through the fish-market S-bends and home past the
festival tents and grandstand. You start 5th on the grid; glowing
item crates hand out nitro boosts, a bubble shield, slippery melon
rinds and a magnet that yanks you toward the kart ahead. Trailing
racers draw stronger items, the grass slows you down, and the live
sidebar shows lap, position, race order, speed and a minimap.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any
static server). No network requests, no build step.

- **↑ / W** accelerate, **↓ / S** brake and reverse
- **← → / A D** steer
- **SPACE** use the item in your slot
- **R** restart the race
- Finish **3 laps** ahead of the other seven karts to take the Lantern Cup

## Structure

- `game/js/config.js` — racers, items, palette, helpers
- `game/js/track.js` — Catmull-Rom circuit, item crates, scenery scatter
- `game/js/karts.js` — kart physics, rival AI, items, laps and ranking
- `game/js/render.js` — canvas harbor, road, karts, banners, minimap
- `game/js/audio.js` — WebAudio synth engine, beeps, chimes, fanfare
- `game/js/main.js` — input, main loop, HUD, title/finish overlays
