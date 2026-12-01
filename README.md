[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/bal-mond/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/bal-mond/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

# Starlight Salvage

An original arcade game for the make.fun bounty
`best-arcade-game-20261201-2000`. Pilot a salvage skiff through a falling
meteor shower: catch glowing star-shards, dodge tumbling rocks, and shatter
the ones you cannot dodge with a short-range pulse.

## How it plays

- **Move:** mouse or the ← → arrow keys (the skiff answers in the same frame).
- **Pulse:** Space or click — a shockwave that shatters nearby rocks (+10 each).
- **Score:** shards pay 25 × your combo (up to x8 while you keep catching
  within 2.2 s); golden comets pay 150. The score sits at the top, the wave
  at the top left, lives (hearts) at the top right.
- **Waves:** every 22 seconds the wave rises — faster falls, denser rocks,
  comets from wave 2, double rocks from wave 3.
- **Lives:** 3 hearts. A rock hit costs one, breaks your combo, and grants
  brief invulnerability with screen shake and a red flash so every death
  has a clear reason.
- **Pause:** P or Esc. **Restart:** R (instant). **Mute:** M.

Everything is drawn in canvas (vector ship, shards, rocks, parallax
starfield, nebulae) and every sound is synthesized with WebAudio — no
images, no audio files, no network requests, no build step. Open
`game/index.html` in a desktop browser and play.

## Deterministic screenshots

`?shot=start|play|end&seed=N` stages a fixed scene from a seeded RNG, so
the same seed always renders the same frame (see `shots.json`):
`1-play.jpg` is a busy mid-game frame, `2-start.jpg` the title screen,
`3-end.jpg` the game-over screen with the final score.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `/output` and writes `/output/dossier.json` with the
vendored `vendor/makefun-game.ts`. Serve locally with `node serve.ts`
and open http://127.0.0.1:8080.

## Licence

MIT — see `LICENSE`.
