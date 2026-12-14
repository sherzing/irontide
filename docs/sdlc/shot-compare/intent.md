# Shot report: intent

status: draft 2026-12-14, cut down to the report on the owner's answer (D-196: "The report only"); the draft of
2026-12-02 also had the server's own view of each shot, which is parked. Waits for the owner's word; frozen once
accepted · bead irontide-f3j

## Problem

The shot record writes every shot of a player into the server's log: the weapon, how it was held, who was aimed at,
and why a round missed. A match leaves a thousand such lines. What they add up to nobody can read off them.

It was counted by hand three times, each time on the owner's question and each time with a script written for
that day: the two quick matches of 2026-12-01 (D-95), the marksman's rifle against the carbine on 2026-12-02, and
the machine gun up close on 2026-12-11 (D-193). No two of them cut the shots the same way, so no two can be laid
side by side. The owner's last question, how a machine gun compares with a carbine in accuracy, could only be
answered from the table and not from play.

The weapons model (bead irontide-ugr.8) sets its numbers from real measurements and promises, for each weapon, how
many rounds land at each range. Whether play keeps that promise is what this report says.

## Outcome

1. **One command turns a server's log into a report for each weapon**: rounds, hits and misses by distance, by how
   the weapon was held, by whether the man stood or ran, and by the round of a pull; the misses by their reason.
2. **Weapons stand side by side** in the same rows, so a machine gun is read against a carbine.
3. **Beside each row stands what the weapon's table lets a well-aimed round do there**, so a miss of the hand and a
   miss of the weapon are told apart.
4. **The same log gives the same report**, today and after the next change to the game, and the report says what
   it could not read.

Whether a number of a weapon changes is decided from the report, each time as a decision of its own.

## Guardrails

- The game does not change: no message, no line of the log, nothing a player sees.
- A report holds what the log holds: places in a level, a weapon, a name in the match. No address.
- Logs stay out of git, as they are today.

## Not in this slice

- The server's own view of a shot (how far its place for the shooter and the target is from the browser's).
  Parked: the server refused none of 2,600 traced shots, and quick matches, which have no network, miss the same
  way. It comes back if a match with people shows hits refused or "I was in cover already".
- Changing a weapon's numbers. Charts. A page in the menu. The coach reading the report.

## What would make us stop

- **The report says "the aim".** It has said so each time it was made by hand. If it keeps saying so once the weapons model is
  in, the report is a training aid and no tuning tool, and the next slice is hitting a moving man, not weapons.
- **The lines change under it.** If the report breaks with every change to a shot line's wording, the lines get a
  form a program reads, and that is a slice of its own.
