# Training coach: spec

Slice of epic irontide-sfa. The plan is the epic's child beads. Thresholds below are first guesses; they live in one
table (`RULES` in `client/src/coachrules.js`) and change there.

## In the menu

Changed 2026-11-29 (D-49): the coach was hidden behind `?coach=1`; it is now a normal mode for everyone.

- The menu's Mode row has a fifth entry, **Coach**: level, a line that says where the session starts,
  **Start training**, and **Reports** (earlier sessions). The menu remembers it as the last mode like any other.
- `?coach=1` opens the menu on Coach; `?auto=coach` starts a session without the menu (for scripts).

## A coach session

- A deathmatch against 5 bots on the chosen level, 8 minutes, no kill limit.
- Bot skill is one number, the **coach level**, 1.0 to 10.0. 3 is Recruit, 5 Regular, 7 Veteran as they are today;
  values between are interpolated, 1 is below Recruit and 10 above Veteran (`skillAt` in `shared/bots.js`).
- The first session starts at 3.0, later ones 0.5 below where the last one ended.
- A kill by the player raises the level, a death by a bot lowers it by the same step. The step starts at 0.5 and
  shrinks by 7 % with each change to no less than 0.2, so a session settles where kills and deaths balance. A fall
  or a kill by oneself changes nothing. The new level applies to every bot at once.
- The level shows top left while the session runs.
- After each death the death screen carries one extra line that names what decided the fight (see Rules).
- The session ends when its time is up or when the player leaves it. A session shorter than 60 s with fewer than 3
  contacts is dropped without a report.

## What is recorded

Ten times a second, for the player: place, speed, view, stance, weapon state; for each enemy: whether it is on
screen and in line of sight. Every shot of the player with what it hit, and every hit taken with where it came
from. From these:

- A **contact** is one enemy from the moment it is on screen and in sight (or first hits the player) until one of
  the two is down or 3 s pass without sight or fire.
- **Reaction**: enemy in sight to the player's first shot at it.
- **Aim**: hits per shot, the angle between the view and the enemy's chest at each shot (up or down, ahead of or
  behind a moving enemy), how far the view had to turn when the enemy appeared, where the view rests with nobody in
  sight.
- **Movement**: share of fight time at under 1 m/s; fights begun in a sprint.
- **Awareness**: deaths by an enemy that was never on screen in the 3 s before; enemies with sight of the player at
  death.
- **Weapon handling**: deaths while reloading, burst length with an automatic weapon beyond 15 m, shots from the hip
  beyond 20 m.

## Rules

Each rule has a measure, a value that is good and one that is bad, and a minimum number of samples below which it
stays silent. Its weight is how far the measure is from good towards bad. The report shows the three heaviest with
what was measured and one thing to do; the death line uses the same rules on that one life, in a fixed order of
precedence (never seen, reloading, fired late, stood still, missed, outnumbered, otherwise a fair fight).

## The report

Opens when a coach session ends, and when the player returns to the menu from any recorded match. Shows: where and
how long, level at start and end, kills and deaths, the three things to work on, one thing that went well, a table
of every measure with this session, the average of the five before and the good value, and one line per death.
**Reports** steps through the last 30. The record is `irontide.coach` in the browser's local storage.

## Matches with other people, and ordinary quick matches

Recorded only for a player who has finished a coach session (the stored record has a level), the same way, one
record per round. A player who has never trained gets nothing recorded and no report. Nothing is shown and bot skill is untouched while the match runs. The
campaign and the training range are not recorded.

## Acceptance

1. `node scripts/coach-test.mjs plain <url>`: without any parameter the menu has five modes and keeps Coach after
   a reload; a player who has never trained plays a 70 s quick match and `localStorage` gets no `irontide.coach`
   and no report opens; after a finished coach session the same match is stored and its report opens.
2. `node scripts/sim-test.mjs` passes, and in seeded duels a bot at level 7 beats a bot at level 3 more often than
   not; `skillAt(3)`, `skillAt(5)` and `skillAt(7)` equal Recruit, Regular and Veteran.
3. `node scripts/coach-test.mjs rules` (no browser): hand-made records give the expected measures and the expected
   first finding, an empty record gives no finding and no error, and too few samples keep a rule silent.
4. `node scripts/coach-test.mjs play <url>`: scripted players with one flaw each are named by the matching rule
   first: one that never moves (stood still), one that fires 0.9 s late (reaction, measured within 0.15 s of 0.9),
   one that aims 3° low (aim low, measured within 1° of 3), one that never turns (never seen). A player that aims
   well and moves ends above the level it started at; one that never fires ends below it.
5. A stored record that is broken or from another version is ignored and overwritten, never an error.
6. A trained player's match through a server: no line on the death screen, no level badge, and the report opens on
   return to the menu.
7. Leaving a session twice, or reloading the page mid-session, stores at most one record of it.
