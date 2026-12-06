# One check command and guard tests: spec

status: accepted 2026-12-06 (D-166): the owner read it and found it good, which confirms the seams and the cases
named in it (the owner's rule of 2026-12-06). The points **O1** to **O3** go as recommended: the owner had them
with the recommendations and named no change · bead irontide-phq · [intent](intent.md)

## What the game has, and what guards it

Read on `main` 7edfa72. Needs: **N** Node only · **S** a running server · **B** a build, a server and a headless
browser · **G** also a graphics chip. "Verdict" says whether the script ends with a non-zero exit code on a fault
(read from the scripts; only the five N checks were run).

| Row | Feature, worst break first | Guard today | Needs | Verdict today |
| --- | --- | --- | --- | --- |
| G-1 | A match starts and plays in the browser | `play-test` | B | none: prints `errors: N`, exit 0 |
| G-2 | Joining a room: 64 get in, the 65th is refused, 20 snapshots a second | `net-test` | S | none: always exit 0 |
| G-3 | Matches end (deathmatch, team deathmatch); a room's status | `sim-test` | N | yes |
| G-4 | Levels: spawn points, pickups, flag stands on open floor; a full room's starts | `sim-test` | N | yes, numbers differ per run |
| G-5 | The campaign finishes; the training course reaches free practice | `sim-test` | N | yes |
| G-6 | Capture the flag: the rules, and a bot match on every level | `sim-test` | N | yes |
| G-7 | Weapons: spread, kick, recovery; the pistol's silence; the machine gun | `ballistics`, `sim-test` | N | yes, numbers differ per run |
| G-8 | The server passes on fair shots, refuses floods and the impossible | `sim-test` | N | yes |
| G-9 | Bots: paces, sight of a leaning player, skill levels | `sim-test` | N | yes |
| G-10 | Coach: what a record means | `coach-test rules` | N | yes |
| G-11 | No boat hull a player's eye can end inside | `scenery-fit` | N, after `npm ci` | yes |
| G-12 | Coach in play, profiles, controls, reload, shot log, trace, sound, first load, who hears the pistol | nine `*-test` scripts | B | yes |
| G-13 | Graphics settings, the look, video memory | `look-test`, `pick-test`, `vram-test` | G | yes, four minutes each |
| G-14 | A packed release installs and starts | `npm run package`, `install.sh` | B | yes |
| G-15 | Player movement: walk, sprint, jump, crouch, slide, lean | none (`aim-lab` checks the pose) | | **GAP** |
| G-16 | The HUD, the compass, the menus, the room list | none (`ui-shot` saves pictures) | | **GAP** |
| | Deaths, crews, weapon models, frame cost on built-in graphics | benches, pictures, a second machine | | stay with the playtest |

## Seams

| Seam | Where a test looks | Catches | Misses |
| --- | --- | --- | --- |
| S1 | `GameSim` in Node, ticked by the test, read through its `send` and `broadcast` | rules, bots, levels | all the client does |
| S2 | A WebSocket client and `GET /status` against a running `server/index.js` | joining, caps, rates | the browser |
| S3 | The built page in headless Chromium: `?auto=`, `window.__irontide`, `game.debugInput`, and clicks for the menu | start, movement, input, storage | look and feel |
| S4 | The functions of `shared/weapons.js`, called directly | what a weapon table does | the shot in a match |
| S5 | A packed release, installed into a new folder with `--service none` | packing, installing | a real service |
| S6 | The check command's exit code and last line, run on stand-in checks | the command itself | the real checks |

## Acceptance

**The command**
- **AC-1** `npm run check` runs the fast level (every N check) and on `main` ends with exit code 0 and the last
  line `check: pass (<n> checks, <s> s, seed <n>)`.
- **AC-2** When a check finds a fault, the checks after it still run, the exit code is 1, and the last line is
  `check: FAIL` with the names of the failed checks.
- **AC-3** A check that cannot run (no `node_modules`, no build, no Chromium, no graphics chip) is never a pass
  and never left out silently: its line says what is missing and the command that provides it, and the exit
  code is 2 when nothing else failed.
- **AC-4** `npm run check:full` runs the fast level, then builds, starts its own server on a free port, runs the
  S, B and G checks against it and stops the server.
- **AC-5** Running either level twice in a row gives the same verdict. Afterwards `git status` shows no change
  and no server it started is left, also after an interrupted run.
- **AC-6** The fast level prints its seconds and stays under ten minutes. The five N checks take about 10 s today.
- **AC-7** The checks are listed in one file, one line each: name, command, level, the row it guards. A branch
  adds a check by adding a line.

**The same commit, the same answer**
- **AC-8** Under the check command every check runs with the game's dice loaded from one fixed seed. No line of
  `shared/`, `client/` or `server/` changes for it, and a played game stays random. `SEED=<n>` picks another seed.
- **AC-9** Two runs of the fast level on one commit print the same lines, apart from times (`built in`, `ms per
  tick`, seconds). For the full level the verdicts agree.

**Checks that could not fail**
- **AC-10** `net-test` ends with exit code 1 when a player cannot join, when the room holds more or fewer than the
  cap, when the 65th is not refused, when snapshots are outside 19 to 21 a second, when a capture is not told to
  the other player and scored, or when the room is not gone after all have left. Without an address it starts
  its own server.
- **AC-11** `play-test` ends with exit code 1 when the page reports an error, when the player is not alive 30 s
  after the start, or when no frame was drawn. Cases: each of the four levels and the range by `?auto=`; each
  mode on the default level; a quick match started **from the menu by clicks**; a second match after leaving
  the first. The screenshots stay for the playtest; the gate needs no reader.

**Guard tests**
- **AC-12** At the end of the slice every row of the table has a guard test that names it, or an open bead
  titled `GAP:`. Rows G-3 to G-14 keep their scripts; the check command is what makes them guards.
- **AC-13** G-15 gets a guard test at seam S3 (**O2**), with the README's numbers as the expected values. Main
  path: walking covers ground, a sprint more, a jump leaves the floor and lands, a crouch lowers the eye, a slide
  runs 0.8 s and 4.5 m and ends crouched, a lean moves the view 40 cm. Corner cases: a wall stops the player,
  the keys do not steer a slide, a jump ends it, the next slide waits a second.
- **AC-14** A guard test may be green from its first run. Its expected values come from the README, this spec or
  a worked example, never from calling the code it checks.

**The rule**
- **AC-15** The Green section of `AGENTS.md` starts with the check command and the four rules under "How it is
  built". `CLAUDE.md` stays the one line that reads `AGENTS.md`, with the kit's block.

## The architecture the code is held to

From [architecture.md](../../product/architecture.md), which still waits for the owner's review:

1. `shared/` is the game and runs in the page and on the server: no DOM, no Node-only module, no `three`.
2. The client draws and plays sound and holds no rules. Known exception: player movement is in
   `client/src/game.js`.
3. Levels and weapons are data, one table each, read by the client, the bots and the server.
4. The server refuses only what cannot be; it decides nothing a second time.
5. A check is a script in `scripts/` that looks through a seam above, ends non-zero on a fault, and lets no
   random number and no clock time into its verdict.
6. Plain ES modules and no new dependency: the check command is a Node script. *(assumed)*

## How it is built

- A fresh agent that sees only this spec writes the acceptance checks for AC-1 to AC-15 first. The builder makes
  them pass one by one, may add tests, and may not weaken those.
- The fixed seed (AC-8, AC-9) is the first task.
- The code is tidied after each green test and once more before the hand-back, against the six points above.
- The slice changes only `scripts/`, `package.json`, `AGENTS.md` and docs, so the waiting branches take it in
  without a conflict in the game's code.

## Open, and settled with the acceptance: all three as recommended (D-166)

- **O1** Where it lands: branch `check-command` from `main`, merged into `main` first, then taken into the stack
  of waiting branches. *Recommended, because every later branch then starts with it.*
- **O2** Which gap gets a guard test in this slice: movement (G-15). The HUD, menus and room list (G-16) become
  `GAP:` beads. *Recommended: movement is in every match, and its numbers are written down.*
- **O3** The G checks (about twelve minutes) are part of the full level on this machine. On a machine whose test
  browser has no graphics chip they count as "cannot run" (AC-3). *Recommended.*
