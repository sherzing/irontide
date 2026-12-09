# One life: spec

status: built 2026-12-07; played by the owner and kept as built 2026-12-09 (D-178). Written from the grill's
answers (D-142, D-144, D-175); the owner has said to build it (D-174) and has not read this page yet; what the
build settled is D-177 · bead irontide-doj · the [intent](intent.md) · stands on
[Sabotage](../plant-and-defuse/spec.md), whose rounds it uses

## Words

- **One life**: the setting. **Round**, **freeze**, **watching**: as in Sabotage.
- **Drawn round**: a round that counts for neither side.

## What changes

1. **The setting.** Team deathmatch has a setting, One life, off unless chosen. A quick match and a new room
   have a checkbox for it, shown when the game type is team deathmatch; a scripted start and a room's address
   say `onelife=1`; the first player of a room decides, as with dangerous goods. In every other mode it is
   ignored: Sabotage is one life always, without a switch.
2. **A round** is Sabotage's without the charge: both sides start at their bases with full health and a freeze
   of 3 s; the sides are evened before it; nobody is hurt before it runs or after it is decided; who goes down
   stays down and watches their own side; who joins while it runs waits for the next.
3. **How a round ends**, the first that holds:
   - one side has nobody up: the round is the other side's;
   - both sides' last soldiers go down in the same moment: a drawn round;
   - the time is up: the side with more soldiers up has it; equal numbers is a drawn round.
   Five seconds later the next round begins. The banner says who has the round and why, with the numbers.
4. **The time.** 3:00 unless set: 3:00, 4:00, 5:00 or 6:00 in the menus, 180 to 360 s by `round=`.
5. **The last 30 s.** Every soldier still up shows on everyone's compass, own side and other, in their side's
   colour with the distance, and the HUD says so once. Bots go for the nearest soldier of the other side; before
   that they have no orders and fight as in team deathmatch.
6. **The match.** The first side to win six rounds has it. The sides swap bases after the fifth round. After
   the eleventh round the side with more rounds has the match, and equal rounds is a drawn match.
7. **The score.** The match's score is rounds won. A soldier's kills and deaths count on their own line as
   always.
8. **Bots** fight as in team deathmatch, start each round at their base, and follow point 5.
9. **Named apart.** The room list says "Team deathmatch · One life", `/status` carries `oneLife: true` with the
   round and the rounds won, and the server's log names the setting when a room opens. The statistics, when
   built, take it from there ([server statistics](../server-stats/spec.md)).
10. **Everything that lists the settings** names it: the README, `docs/configuration.md`.

Code: a new `shared/rounds.js` (the rounds, taken out of `shared/sabotage.js`, which keeps the charge, the sites
and its bots' orders) and `shared/onelife.js`; `shared/sim.js`; `shared/bots.js` (point 5); `server/index.js`;
`client/src/game.js`, `hud.js`, `main.js`, `rooms.js`, `index.html`; `scripts/sim-test.mjs`.

## Acceptance

1. **`node scripts/sim-test.mjs` exits 0**, with a section "One life" that checks, in a match the script steers:
   - *Off is off.* Team deathmatch without the setting prints the lines it printed before, and so does Sabotage
     (its ten matches a level, its kills held).
   - *A life.* A soldier who goes down is not back 10 s later, and is back with full health at their base when
     the next round begins.
   - *Ends.* One side all down: the other side's round. Both last soldiers down in one tick: nobody's. Time up
     with 3 against 1: the 3's. Time up with 2 against 2: nobody's. Each prints its reason.
   - *The match.* Six rounds won end it. The bases swap after the fifth round. Eleven rounds with five each and
     one drawn end it as a draw.
   - *The last 30 s.* From 30 s before the end the state says everyone is shown; before, it does not.
   - *Coming and going.* A player who joins while a round runs is down until the next. When the last soldier of
     a side leaves, the round ends.
   - *Bots alone,* five seeded matches on each match level with the fewest players the level suits, where the
     sides are the hardest to find: both sides win rounds, each at least 30% of those that are won; the share that the clock ends is printed, and is at most 1 in 4
     on every level (if a level misses it, the number and what was done go into `decided.md`).
2. **`node scripts/net-test.mjs`** passes, and a room opened with `onelife=1` says so in `/status`.
3. **The browser.** `play-test` with `?auto=tdm&onelife=1` on Drydock and on Topside: `errors: 0`.
   `ui-shot ... onelife` on both (`LEVEL=<id>`): the menu with the checkbox and the round's time, a round's start,
   its last seconds with everyone on the compass, the watching view, the banners of a round won and of a drawn
   round, the match's end at six; `ui-shot ... rooms`: the room list with a room that has it. Every picture opened.
4. **By hand, the owner.** A match with bots: going down means watching until the round ends; a round that runs
   to the clock shows everyone in its last 30 s; the match ends at six. Then: keep, change or drop.

## Not in this slice

Everyone against everyone with one life. Helping a fallen friend up. Buying. A play area that shrinks. A
switch for Sabotage. The statistics themselves.
