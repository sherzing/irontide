# Shot comparison: intent

status: draft 2026-12-02, written before the grill's first round: every point marked **Q1** to **Q5** is my
recommendation and waits for the owner's answer; frozen once the owner accepts it · bead irontide-f3j

## Problem

The shot record (slice `shot-trace`) writes every shot of a player into the server's log as the player's browser
saw it. Two things are missing.

**The server's side.** In multiplayer the browser decides whether a shot hits, and the server refuses only what
cannot be: too far, no clear line, faster than the weapon fires. Of a shot it accepts, and of every miss, it
writes nothing. A browser draws the other soldiers a tenth of a second behind the server, and the server learns
of the shooter's own place twenty times a second. How far apart the two views are at a shot, nobody can say.
That is the distance behind "that should have hit" and behind "I was already in cover".

**Numbers to tune by.** `ballistics.mjs` says what a weapon's table does to a standing target under a perfect
aim. What the weapons do in play was counted once, by hand: of the 1,142 shots of the owner's two matches 338
hit, and of the 464 that passed an enemy 378 were the aim, 59 the spread and 27 cover (D-95). Nothing repeats
that count for the next match, and nothing puts it beside what the table promises.

The owner: "how does the server get this data back to compare it what the server got and to compare
deviations?", and on building it: "yes, it would be good to have this to refine the balistics model".

## Outcome

1. **Each traced shot has two lines in the log of a multiplayer server**: the browser's, as today, and the
   server's own beside it. The server's line says how far its place for the shooter is from the browser's, where
   it had the target when the browser drew him, and how far the target has moved since. A line every 10 s sums
   the gaps up (**Q2**, **Q3**).
2. **One command turns a log into a report for each weapon**: shots and hits by distance and stance, the misses by
   their reason, and beside each the share the weapon's table lets a well-aimed round land. It reads the logs of
   quick matches too, so it needs no party (**Q1**, **Q4**).

Whether a number of a weapon changes is decided from the report, each time as a decision of its own.

## Guardrails

- The browser keeps deciding hits and the server keeps refusing only what cannot be. This slice measures.
- With the trace off nothing changes: no message grows by a byte and no line is written.
- A line holds what the trace holds already: places, a weapon, a name in the match. No address.

## Out of scope

- A server that decides hits itself from where it had everybody (lag compensation).
- Changing a weapon's numbers, a hit volume or the spread.
- Charts, a page in the menu, keeping logs anywhere but the server's log.

## What would make us stop

- **The gaps are small.** If a party's log shows the views a few centimetres apart, the network is not what
  misses, and the server's part stays as a check that needs no more work.
- **The report says "the aim".** If the misses stay the aim's, as in the two matches counted, no table mends
  them. The report is then a training aid for the coach and no tuning tool (**Q5**).
