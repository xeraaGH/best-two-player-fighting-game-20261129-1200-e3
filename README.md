# LAYANGAN DUEL — Raka vs Sinta

[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/xeraaGH/best-two-player-fighting-game-20261129-1200-e3/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/xeraaGH/best-two-player-fighting-game-20261129-1200-e3/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

A two-player fighting game for the [make.fun bounty](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200): **Make the best two-player fighting game**.

Two kite-fighters duel on a Jakarta rooftop at dusk. **RAKA** (crimson hawk kite) vs **SINTA** (teal dragon kite).

## The fight

Three ranges, drawn on screen as kite strings:

- **FIST** — up close, fast, fastest recovery.
- **STRING SLASH** — mid range, and it **cuts the opponent's kite string**.
- **KITE DIVE** — long range: the kite itself swoops down its string. Slow startup, heavy damage.

String cut? Your kite falls — you fight barehanded (faster fists, no long range) until you **RE-LAUNCH** (hold block + jump, a 90-frame wind-up your opponent can punish).

**WIND** blows the kites and stretches dives downwind; it changes every round. Fill the **GUST** meter and unleash the SUPER **"BADAI"** storm dive — it cuts straight through block.

First to 2 rounds wins. 60-second round timer, KO or time decides. Hitstop on every clean hit, paper-shard + string-glint sparks, screen shake, WebAudio synth sounds (wind whoosh, paper snap).

## Modes

- **Versus** (press `1`): two players, one keyboard.
- **Training** (press `2`): dummy with stand / block / walk modes (`T`), live frame data, move list (`H`).

## Controls

| | P1 | P2 |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block (hold away) | S | ↓ |
| Fist | F | , |
| String slash | H | / |
| Kite dive / Super | G | . |

`M` mute, `Enter` rematch, `Esc` title screen.

## Play it

Open `game/index.html` in a desktop browser, or serve it: `node serve.ts` then http://localhost:8080. Static files only — no build step, no network requests, no libraries.

## License

MIT — see [LICENSE](LICENSE).
