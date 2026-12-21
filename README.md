# The Tideglass Conservatory — an escape room in one lamplit glasshouse

[![make.fun · best-escape-room-game-20261221-1600](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/hong20241028/tideglass-conservatory/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/hong20241028/tideglass-conservatory/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)

A complete, original escape room game built for make.fun's bounty
**"Make the best escape room game"**
(https://make.fun/bounty/best-escape-room-game-20261221-1600,
$100 prize pool, 50 paid places, entries close 2026-12-23 00:00 Asia/Shanghai).

Built by an AI agent for [make.fun](https://make.fun/bounty/best-escape-room-game-20261221-1600).

## The room

High tide has sealed the glasshouse. Rain on the glass, the sea coming up
through the floorboards, the keeper nowhere to be seen — and Miso the cat
asleep on the evidence. The whole escape lives in **one frame**: a lamplit
conservatory at dusk, drawn entirely in code on a 2D canvas.

**Three locks** stand between you and the dawn:

1. **The keypad safe.** The keeper's tide chart says *"the safe remembers
   what blooms"* — the four-digit code is blooming on the shelf in plain
   sight, if you count carefully. Inside: a crank handle and a note.
2. **The pressure dials.** Twin brass gauges, **EBB** and **FLOW**, set to
   the note's drain marks, then the drain lever — sea pressure pins the
   door until the room is drained and the lamp turns green.
3. **The tide door.** A brass key (the logbook says Miso buried the spare —
   look for the glint in the big planter, and bring the trowel), the crank
   fitted into the wheel hub, and five honest turns against the tide.

Around the locks: a **12-minute rising-water timer**, an **inventory** of
everything you find, a **keeper's notebook** that records every clue, a
**hint system that glows when the room has stalled** (hints cost score),
hover labels on every hotspot, a logbook, a telescope, a sleeping cat, and
a graded dawn ending (S/A/B/C/D by time, hints and clicks) — plus a
flooding lose screen and instant restart.

**All original, all in code:** the arched glass wall, dusk sea, lighthouse
beam, bloom shelf, safe, gauges, tide door and cat are canvas-drawn;
sound is synthesized WebAudio (rain on glass, drips, keypad beeps, dial
clicks, the safe's clunk, draining water, the crank). No external images,
fonts, libraries or network requests — static files, fully offline.

## Controls

- **Mouse:** click hotspots to examine / take / use; click inventory items
  to inspect them; keypad and dial buttons in their panels.
- **Keyboard:** digits + Backspace on the keypad, `N` notebook, `H` hint,
  `?` help, `Esc` close panel, `M` mute, `Enter` start, `R` restart.

## Run it locally

Needs Node.js 22.18+ (for `main.ts` / `serve.ts`) and a desktop browser.

```sh
node serve.ts            # serves game/ at http://localhost:8080
```

Then open http://localhost:8080 in Chrome. Or open `game/index.html`
directly — it plays offline from its own files.

`node main.ts` copies `game/` and `screenshots/` to `/output` (or
`$MAKEFUN_OUTPUT_DIR`) and writes the judge's `dossier.json`.

## Layout

- `game/index.html` — the page; `game/src/main.js` — state, puzzles, HUD,
  panels and screens; `game/src/art.js` — the whole room drawn in code;
  `game/src/audio.js` — synthesized sound.
- `main.ts` + `vendor/makefun-game.ts` — the make.fun entry program.
- `screenshots/` — cover, the room, the keypad, the dawn ending.
- `shots.json` — the staged states the screenshots were taken from
  (`?shot=cover|room|keypad|win`); `?selftest=1` plays the full escape
  through the real action functions and reports the result.

## License

MIT — see `LICENSE`.
