[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Albertard/makefun-arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Albertard/makefun-arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

# Starshard Salvage — an arcade game

You pilot a salvage ship through a shard field. Blast the geometric
shards before they ram you, vacuum up the starshards they drop, and chain
kills into a combo multiplier — up to x5. Each wave throws more shards at
you, faster, with new kinds: chasers that hunt you, splitters that break
in two, dashers that telegraph and lunge. Grab power-ups: a shield that
eats one hit, rapid fire, or a rare extra life. Three lives. One rule to
learn in ten seconds, a hundred waves to master.

## How to play

- **WASD / arrow keys** — fly the ship
- **Mouse** — aim
- **Hold click / Space / Z** — fire
- **Esc / P** — pause
- **R** — restart instantly
- **M** — mute the synthesized sounds

Scoring: a kill pays 100–200 points times your combo multiplier; a
starshard pays 25 times the multiplier; clearing a wave pays a bonus.
Kills chained within 3 seconds raise the multiplier (x2 … x5); taking a
hit resets it. Starshards drift toward your ship when you fly close.

## Files

| File | What it does |
|---|---|
| `game/index.html` | Page shell: the canvas and the script list |
| `game/src/config.js` | Every tuning number: speeds, waves, scoring |
| `game/src/random.js` | Seeded random numbers (deterministic shots) |
| `game/src/input.js` | Keyboard, mouse and one-frame key edges |
| `game/src/audio.js` | Synthesized WebAudio sounds, no audio files |
| `game/src/enemies.js` | Enemy kinds, spawning and movement |
| `game/src/combat.js` | Bullets, collisions, combos, pickups, damage |
| `game/src/world.js` | Game state, waves, player, particles |
| `game/src/render.js` | All canvas drawing: ship, shards, HUD, screens |
| `game/src/shots.js` | Deterministic screenshot scenes (`?shot=`) |
| `game/src/main.js` | Frame loop and menu keys |
| `main.ts` | Hands the entry in: copies game/ + screenshots/, writes dossier.json |
| `serve.ts` | Local dev server (`node serve.ts`, then open http://localhost:8080) |
| `vendor/makefun-game.ts` | make.fun dossier library, copied from the kit unchanged |

## Run it locally

```sh
node serve.ts
# open http://localhost:8080 in a desktop browser
```

No build step, no network request: every script is a file under `game/`,
and the sounds are synthesized in the browser.
