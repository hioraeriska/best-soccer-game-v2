# Harbour Lights Cup

[![Make the best soccer game](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![Rank](https://make.fun/badge/best-soccer-game-20261207-1600/hioraeriska/best-soccer-game-v2/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![Reward](https://make.fun/badge/best-soccer-game-20261207-1600/hioraeriska/best-soccer-game-v2/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

Five-a-side soccer under the floodlights at the harbour. Harbour Blues
(you) against Sunset Reds (AI) in a 2-minute match — most goals wins, and
the cup is decided under the lights. A make.fun entry: an original,
complete soccer game that plays offline in a desktop browser from its own
files, with no network request.

## How to play

Open `game/index.html` in a desktop browser, or serve the folder with any
static server. Press Enter or click to kick off.

| Control | Action |
| --- | --- |
| WASD / arrow keys | Move the active player |
| Space | Shoot at the opponent goal |
| X | Pass to a teammate ahead |
| Tab or click a teammate | Switch control to that player |
| R | Play again after full time |

The white ring marks your active player. The game auto-switches control
to the Blue nearest the ball when possession changes.

## The match

- 5 v 5 with a goalkeeper on each side, on a striped harbour pitch with
  floodlights, cranes, and a crowd behind the stands.
- A 2:00 clock counts down on the scoreboard. Goals trigger a banner,
  confetti, and a kick-off for the team that conceded.
- The whistle blows at 0:00 and the full-time screen shows the final
  score, every goal with its minute, and the result.
- Ball physics with friction, wall bounces, dribbling, tackles, and
  deflections; the keeper tracks the ball and dives at fast shots.
- The AI presses the carrier, holds a supporting shape, makes far-post
  runs, and shoots or passes out of trouble when pressed.
- Synthesized sound only (whistle, kick, goal cheer) via WebAudio — no
  audio files, no downloads.

## Screenshots

The four screenshots are real renders of this game's own code, taken in
headless Chromium at 1280×480 from fixed seeded states
(`?shot=start|play|goal|end&seed=7`): kick-off, live play, a goal
celebration, and full time.

## Structure

- `game/index.html` — the page; canvas plus module entry point.
- `game/src/config.js` — pitch, teams, physics, and AI tuning.
- `game/src/random.js` — seeded random for reproducible states.
- `game/src/world.js` — match state, kickoff, physics, goals, particles.
- `game/src/ai.js` — pressing, support runs, and goalkeeping.
- `game/src/input.js` — keyboard and mouse input.
- `game/src/audio.js` — synthesized WebAudio sounds.
- `game/src/render.js` — harbour backdrop, pitch, players, HUD, screens.
- `game/src/main.js` — game loop and the fixed screenshot states.
- `main.ts` — the make.fun entry program: copies `game/` and
  `screenshots/` to the output directory and writes `dossier.json`.

## License

MIT — see `LICENSE`.
