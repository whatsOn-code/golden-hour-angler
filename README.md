# Golden Hour Angler

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/whatsOn-code/golden-hour-angler/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/whatsOn-code/golden-hour-angler/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

Entered in the [make.fun best fishing game bounty](https://make.fun/bounty/best-fishing-game-20261213-1200).

A complete, original fishing game that plays offline in a desktop browser
from static files (`game/index.html`, no dependencies, no network requests).
One dock, one rod, and the last light of the day: cast far for deep water,
strike the instant the bobber plunges, then hold and release to keep the
tension needle in the green while a fish thrashes on the line.

## How to play

1. **Cast** — press Cast (or Space), then press again to lock the power
   meter. Farther casts reach deeper water, where rarer fish live.
2. **Strike** — when the bobber plunges and **!** flashes, press instantly.
   Too soon scares it off; too late and it spits the hook.
3. **Reel** — hold to reel, release to ease off. Keep the needle inside
   the green zone until the reel-in fills. Max tension snaps the line;
   zero tension lets the fish shake free.
4. **Sell at dusk** — the creel turns into coins, and the tackle shop
   turns coins into a longer rod, braided line, honey bait and a smoother
   reel. Then a new day dawns, one level harder.

## Features

- Full loop: power cast → circling fish → timed strike → tension reeling
  minigame → catch counted in the log → creel sold at dusk → shop upgrades.
- 8 species across 5 rarity tiers (Sun Minnow → Legendary Golden Koi),
  gated by cast distance, each with its own weight range, coin value per
  kilo and fight strength.
- Catch log with per-species counts and best weights, recent-catch list,
  score with a combo multiplier up to x5, creel value always on screen.
- Levels: every 4 catches the strike window shrinks, the green zone
  narrows, fish fight harder and the power meter sweeps faster — shop
  gear pushes back on every one of those.
- Hand-drawn canvas scene: golden-hour sky, sun glitter on the water,
  layered hills, homeward birds, dock and angler with a bending rod,
  ambient fish, cattails, splash rings.
- Mouse, touch and keyboard (Space) controls; seeded lakes via `?seed=N`.

## Source layout

- `game/index.html` — page, HUD, log and shop cards
- `game/src/config.js` — species, rarities, shop shelves, tuning, RNG
- `game/src/world.js` — the rules: cast/strike/reel state machine, economy
- `game/src/render.js` — the canvas painting of the lake at dusk
- `game/src/main.js` — input wiring, DOM sync, screenshot staging

## Hand-in

`node main.ts` (Node 22.18+) copies `game/` + `screenshots/` to the output
directory and writes `dossier.json` via `vendor/makefun-game.ts`.
Locally: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

MIT licensed. All art is original canvas drawing; all names and fish are
invented for this entry.
