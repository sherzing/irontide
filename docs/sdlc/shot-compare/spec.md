# Shot comparison: spec

status: draft 2026-12-02, written before the grill's first round: every point marked **Q1** to **Q5** is my
recommendation and waits for the owner's answer · bead irontide-f3j

## Words

- **Tick**: one step of the rules, a twentieth of a second. A snapshot carries its tick's number.
- **Drawn place**: where a browser drew a soldier at a moment. It lies between two snapshots, about 110 ms
  behind the server.
- **Gap**: the distance in metres between two places for the same soldier.

## As built

*(Read from the code on 2026-12-02.)* A `fire` message goes out for every pull of the trigger, a miss too:
the weapon, the eye's place, where each bullet ended, and the hits the browser claims (`client/src/game.js`).
A player's own place reaches the server every 50 ms, with no time on it. The server keeps where everybody is
now and nothing of before (`shared/sim.js`). A snapshot carries the tick's number, which the browser does not
read. A trace post carries a random id and no room or player (`client/src/trace.js`), and of a shot only its
text.

## What changes

1. **A browser with the trace on says so in its match**: one message with its trace id when a multiplayer
   match starts and when the option changes. The server's lines carry that id, so both sides of a shot stand
   together in the log.
2. **A traced shot says what the browser drew** (**Q2**). Its `fire` message gains, while the trace is on: the
   soldier nearest the aim, his drawn place, and the tick that place was drawn from, with its fraction. For
   that the browser keeps each snapshot's tick number.
3. **The server remembers one second**: every soldier's place for the last 20 ticks.
4. **The server writes one line a traced shot** (**Q3**):
   `[trace <id>] server: <weapon> | shooter <gap> m from where the server has them | target <name>: drawn
   <ms> ms behind; the server had him <gap> m from there at that tick, and he has moved <m> m since | <the
   hits: taken, or refused and why>`.
   - *The shooter's gap*: what the server does not know yet of the shooter's own steps.
   - *The drawing's gap*: the browser's drawn place against the server's place at the same tick. It should be
     a few centimetres. More is a fault in the drawing, not in the network.
   - *Moved since*: how far the target went between what the shooter saw and the server's present. This is
     what a target feels as "I was in cover already".
   At most 20 lines a second for a player; more are counted and not written.
5. **Every 10 s, a line a traced player**: shots, and for each of the three numbers the middle value and the
   largest.
6. **`node scripts/shot-report.mjs <log>`** (**Q1**, **Q4**) reads the trace lines of a log, a file or what
   `journalctl` prints, and prints for each weapon:
   - shots, hits and the share that hit, by distance (to 15 m, 30 m, 60 m, beyond) and by stance (sights up or
     hip, still or moving, crouched);
   - the misses that passed an enemy by reason, with the middle distance of the aim from him in cm and in
     drawn pixels;
   - beside each row, the share of well-aimed rounds the weapon's table lets land there, from the functions
     `ballistics.mjs` uses;
   - for a multiplayer log, the three gaps of point 4.
   A line it cannot read is counted and named at the end, never dropped in silence.

Code: `client/src/game.js` and `client/src/characters.js` (the tick kept, the drawn place sent);
`client/src/net.js`; `shared/sim.js` (the second of places, the comparison); `server/index.js` (the lines, the
sum); a new `scripts/shot-report.mjs`; `scripts/shot-test.mjs`.

## Acceptance

1. **`node scripts/shot-test.mjs <port>` prints `shots ok`**, with these added, each through a socket client
   that says its trace is on:
   - *A known gap.* It reports its own place 0.5 m from where its state messages put it: the line says 0.5 m,
     to within 5 cm.
   - *A known drawing.* It names a target's place exactly as the server had it three ticks ago: the drawing's
     gap is under 2 cm, and "moved since" is what the target walked in those ticks.
   - *Too old.* It names a tick two seconds back: the line says the server no longer has that tick, and gives
     no number.
   - *Gone.* It names a soldier who has left: the line says so.
   - *Off.* The same shots with the trace off: no line, and the message is byte for byte what it is today.
   - *On half-way.* The trace turned on in the middle of a match: lines from the next shot on.
   - *Many.* 40 shots in a second: 20 lines and a count of the rest.
2. **`node scripts/net-test.mjs` passes** as before, and the server holds 64 players with every one of them
   traced and firing: 20 snapshots a second still.
3. **`node scripts/shot-report.mjs reports/trace-2026-12-01-quick-matches.log`** (the owner's two matches, kept
   on this machine and out of git) prints 1,142 shots, 338 hits,
   and of the 464 that passed an enemy 378 the aim, 59 the spread and 27 cover: the count made by hand. Run
   twice it prints the same. On an empty file it says so and exits 0; on a log with other lines between, the
   numbers do not change.
4. **`sim-test`, `ballistics`, `trace ok`, `keys ok`** as before; `play-test` prints `errors: 0` in
   multiplayer with the trace on.
5. **By hand, the owner**: after the next match with people, the report for that evening's log. Good is: it
   names the weapon and the distance where well-aimed rounds are lost, or says plainly that none are.

## Not in this slice

A server that decides hits; changing a weapon; charts; a report inside the game; the coach reading the
report.
