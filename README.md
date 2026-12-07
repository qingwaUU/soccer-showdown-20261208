# Soccer Showdown

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/qingwaUU/soccer-showdown-20261208/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/qingwaUU/soccer-showdown-20261208/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

A complete 2D top-down soccer game that runs in a desktop browser from static
files — no network requests, no build step. Built for the [make.fun "Make the
best soccer game" bounty](https://make.fun/bounty/best-soccer-game-20261207-1600).

**Ember Foxes vs Cobalt Wolves**, 5-a-side, a 2-minute match with a scoreboard
and a clock, a match that can end, and a full-time result screen.

## Play

Serve `game/` with any static server and open `index.html`:

```sh
node serve.ts
# then open http://localhost:8080
```

| Key | Action |
| --- | --- |
| WASD / Arrows | Move the controlled player |
| Shift | Sprint (drains stamina) |
| Space or click the pitch | Shoot (toward the goal, or toward the click) |
| X or click a teammate | Pass |
| Q / Tab | Switch to the nearest teammate |
| P | Pause |
| R | Restart from the full-time screen |
| M | Mute |

## What is in the game

- **Passing, pressing, shooting and stamina** — passes lead the receiver,
  tackles have a cooldown, shots rise off the ground, and sprinting costs
  stamina that shapes when you can chase.
- **Goalkeeper AI** that tracks the ball across the mouth and dives at shots,
  opponent AI that presses, marks and shoots, and teammates that offer
  support runs.
- **Feel and polish** — a kickoff after every goal, a goal celebration with
  confetti and a crowd that jumps and cheers, a full-time whistle and a
  result screen.
- **Sound, synthesised live** — kick thumps, whistles and crowd noise from
  WebAudio oscillators and filtered noise. No audio files.
- **Original everything** — our own teams, names, art and sounds.

## Layout

```
game/
  index.html        the page (classic scripts, no modules, no network)
  src/config.js     every tuning number in one place
  src/audio.js      synthesised sound effects
  src/input.js      keyboard + mouse
  src/ball.js       ball physics: roll, rise, bounce, goals
  src/players.js    teams, movement, stamina, pass / shoot / tackle
  src/ai.js         support runs, pressing, attacking, goalkeepers
  src/match.js      state machine, clock, score, kickoff, full-time
  src/render.js     pitch, crowd, players, ball, HUD, overlays
  src/main.js       game loop and boot
main.ts             hands the entry in (copies game/ + screenshots/, writes dossier.json)
vendor/makefun-game.ts  the kit's dossier library, unchanged
screenshots/       real renders of the game in a browser
```

## License

MIT — see [LICENSE](LICENSE).
