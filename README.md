[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/bupznguyen/makefun-soccer-game/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/bupznguyen/makefun-soccer-game/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

# Sunny Strikers — a bright little soccer game

A complete 5-a-side soccer game that plays offline in a desktop browser:
Red Strikers vs Blue Waves on a striped daylight pitch, with a ball that
bounces, lifts on shots and trails at speed, a scoreboard and a match clock,
passing, pressing, shooting and sprint stamina, a goalkeeper that dives, a
cheering crowd, goal celebrations with confetti, and a match that ends —
two minutes, or first to three goals — with a full-time screen and restart.

Bounty: [Make the best soccer game on make.fun](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

## How to run

Serve `game/` with any static server and open `game/index.html`:

```sh
cd game
python3 -m http.server 8080
# open http://localhost:8080 in desktop Chrome
```

No build step, no network requests, no libraries: plain HTML, CSS and
JavaScript modules under `game/`.

## How to play

- **WASD / arrow keys** — move the highlighted red player (control switches
  automatically to the red player nearest the ball)
- **Space** — shoot at goal (aim bends slightly toward the mouse)
- **X** — pass to a teammate
- **Shift** — sprint (drains stamina; the bar sits bottom-left)
- **Click** — aim a pass or shot at that spot, or set a run target
- **R** — restart after full time (or click the full-time panel)

## Handing in

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `/output` and writes `/output/dossier.json`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see [LICENSE](LICENSE).
