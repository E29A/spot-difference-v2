# Lantern Row — Spot the Difference

[![make.fun bounty](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/E29A/spot-difference-v2/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/E29A/spot-difference-v2/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)

A night market painted twice. Six crowded stalls — Lantern Noodle Stall,
Spice & Tea Cart, Kites & Wonders, Orchard & Bloom, The Moon Reader's tent,
and the Sugar Moon Bakery under its ferris wheel — each drawn side by side
with its mischievous twin. The twin quietly changes 8–10 things per stall:
a lantern turns jade, dragon soup costs more, the cat loses its scarf, the
parrot changes feathers, the crystal ball shows a star instead of a moon,
the bakery stays open an hour later.

Click either picture to mark a difference; gold rings with green checks mark
finds on both pictures and the counter shows how many remain. Two minutes
per stall, three hints (pulsing ring, −200), three mistakes lose the stall
(−100 each), combo-scaled points per find, time-and-hint clear bonus, star
rating per stall, and a magnifier lens for the stubborn ones. Keys: H hint,
R restart, L lens, M sound, 1–6 stalls, arrow keys + Enter to mark without
the mouse. Every scene is hand-drawn canvas code — no images, no fonts, no
network; sound is synthesized.

## Run it

```sh
node serve.ts          # then open http://localhost:8080
# or simply open game/index.html in a desktop browser
```

Hand in: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` copies
`game/` and `screenshots/` and writes `dossier.json`.
Self-test: open `game/index.html?test=1` — it plays itself and reports
PASS/FAIL on screen.

Entered on [make.fun](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
for the "Make the best spot the difference game" bounty. MIT licensed.
