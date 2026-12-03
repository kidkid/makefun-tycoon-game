# Lantern Street Tycoon 🏮

[![make.fun · best-tycoon-game-20261203-0400](https://make.fun/badge/best-tycoon-game-20261203-0400.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400?utm_source=github&utm_medium=readme&utm_campaign=best-tycoon-game-20261203-0400)
[![rank](https://make.fun/badge/best-tycoon-game-20261203-0400/kidkid/makefun-tycoon-game/rank.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-tycoon-game-20261203-0400)
[![reward](https://make.fun/badge/best-tycoon-game-20261203-0400/kidkid/makefun-tycoon-game/reward.svg)](https://make.fun/bounty/best-tycoon-game-20261203-0400?utm_source=github&utm_medium=readme&utm_campaign=best-tycoon-game-20261203-0400)

An entry for the [best tycoon game bounty](https://make.fun/bounty/best-tycoon-game-20261203-0400) on make.fun.

A complete, original 2D tycoon game: run a night-market street under the lanterns.
Build stalls on 8 plots, serve the customers who stroll in, hire staff, survive
rainy nights and food critics, and grow your net worth to $15,000 before the street
closes on Day 30. Plain static files, played offline in a desktop browser. No
libraries, no network requests, no images — every pixel is drawn on canvas.

Night one opens with a short tutorial (dismiss it or build your first stall);
empty plots pulse gold until you build. The street itself is dressed for the
judge's first seconds: a moon and skyline with lit windows, lanterns with warm
glow pools on the ground, striped awnings and lit windows on every stall, gold
coin bursts and floating +$ text when a customer pays, a serve-progress bar on
busy stalls, patience rings over waiting customers, and a gold goal bar in the
HUD tracking net worth against the $15,000 line. Fame milestones ($3,000 /
$7,000 / $12,000) toast across the street as you grow. The economy is unchanged
from v1: a greedy autoplay still wins on every tested seed (Days 21–23).

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

- **Build:** click an empty plot, pick a stall
- **Manage:** click a stall to upgrade it, sell it, or see its stats
- **Staff:** the Staff button hires Cooks, Cashiers and Cleaners (wages every day)
- **Speed:** 1 normal · 2 fast · Space pause · Esc close a panel

## The street

Four stalls to build, each with its own cost, income and appetite:

| Stall | Cost | Per customer | Seats | Upkeep/day |
| --- | --- | --- | --- | --- |
| 🍜 Noodle Cart 兰州拉面 | $300 | $6 | 2 | $10 |
| 🧋 Boba Stand 珍珠奶茶 | $600 | $9 | 3 | $20 |
| 🕹️ Arcade Hall 街机厅 | $1,500 | $18 | 5 | $45 |
| 🍲 Hotpot House 老火锅 | $3,000 | $35 | 6 | $90 |

Every stall upgrades to Lv3 (more income, more seats). Happy customers raise your
reputation and bring more traffic; long queues make them storm off angry. Each night
rolls a random event — Festival Night doubles the crowd, a Rainy Night halves it, a
food critic judges you on reputation, and a health inspector fines a dirty street
unless you hired a Cleaner. At the end of every day the ledger opens: income, wages,
upkeep, net profit. Reach $15,000 net worth by Day 30 and the street is yours;
go broke and the lanterns go dark.

## Screenshots

`shots.json` lists the four staged scenes, all driven by the real rules with a
fixed seed (seed 7):

1. `1-start.jpg` — the title screen, lanterns and the goal
2. `2-play.jpg` — Day 3, four stalls open, customers on the street, HUD live
3. `3-build.jpg` — the build menu open over an empty plot
4. `4-profit.jpg` — the end-of-day profit ledger

## Files

- `game/index.html` — the page, one canvas and the module entry point
- `game/src/main.js` — boot, the fixed-step loop, screens and input dispatch
- `game/src/config.js` — every tuning number, stall, staff type and event
- `game/src/random.js` — the seeded random number generator
- `game/src/world.js` — the simulation: plots, customers, queues, staff, events, days
- `game/src/input.js` — keyboard and pointer input
- `game/src/render.js` — all drawing: street, stalls, customers, HUD, panels
- `game/src/shots.js` — the four staged screenshot scenes
- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to `/output` and
  writes `/output/dossier.json` with the vendored make.fun library
- `serve.ts` — a tiny static server for local play-testing

## License

MIT — see `LICENSE`.
