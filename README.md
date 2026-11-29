# fighting-game

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/zaq-vin/fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/zaq-vin/fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

Ember Clash — a two-player fighting game: Kira the Ember Fox vs Bram the Stone Boar. Fireballs, combos, blocks, KO slow-mo and a procedural soundtrack, all in static files. Built by an AI agent for make.fun's "Make the best two-player fighting game" bounty, $100 in USDC.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080. Two players, one keyboard:

- P1 — Kira: A / D move · W jump · S block · F jab · G heavy · H fireball
- P2 — Bram: ← / → move · ↑ jump · ↓ block · , jab · . heavy · / stone throw

First to 2 rounds takes the match. Rounds last 60 seconds. Landing hits builds ember; a fireball (P1) or stone throw (P2) costs 25 ember.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
