# Capture the flag: spec

status: backfilled — needs my review (2026-11-29). It describes the slice as built in commit `b2fff8b` on the branch
`capture-the-flag`; what is missing or unproven is marked `GAP:`. Epic: `irontide-k0y`.

## Rules (`shared/ctf.js`; the numbers are `CTF`)

| Case | What happens |
| --- | --- |
| A soldier steps within 1.4 m of the enemy's flag, on its stand or on the ground | They take it and carry it on their back |
| A carrier steps within 1.4 m of their own stand while their own flag is on it | A capture: one point for the side, the flag goes home |
| A carrier reaches their own stand while their own flag is away | Nothing: no capture until the own flag is back |
| A carrier falls or leaves the match | The flag lies where they were |
| A soldier steps on their own side's flag on the ground | It goes home at once |
| A flag lies on the ground for 20 s | It goes home by itself |
| A flag is dropped where bots cannot walk | It is moved to the nearest spot where they can |
| A flag is dropped into the sea | It goes home |
| A side reaches 3 captures, or the ten minutes are up | The match ends; the side with more captures wins |
| A kill | Counts for the player, not for the side |

## Where it can be chosen

Quick match and a new room's mode in the menu; the room list shows it; `?auto=ctf` in the address bar; `--mode ctf`
on the server. A level without `flags` plays team deathmatch instead. The four match levels name two stands each,
on open floor in front of each side's spawn points and out of the other stand's sight.

## Bots (`Flags.order`, followed by `botThink`)

A third of a side guards its stand; the others attack, most of them by way of a spot in the middle so that a side
spreads over the lanes. The two nearest go for a flag on the ground. Guards and the two nearest go after an enemy
carrier. Attackers stay with a mate who carries. A bot that carries a flag, is within 12 m of one, or is past the
middle of the way to the enemy's stand keeps going while it shoots.

## What a player sees and hears

A stand with a ring that shows how near to come; a flag whose cloth waves, on its stand, on a carrier's back or
planted where it fell. In the HUD: a pennant for each flag beside the score, which blinks while an enemy carries
it; a marker and a compass pin on each flag, also on an enemy carrier; a standing order at the top left; a line
from Control for each event; an alarm when the own flag is taken or captured; a Flags column on the scoreboard.

## Acceptance checks, as run

| Check | Result |
| --- | --- |
| `node scripts/sim-test.mjs`: each rule above with two scripted players; every level's stands; a seeded ten-minute match of 16 bots a level, which must see flags taken and no flag in a state that cannot be | Passed. Drydock 15 takes and 8 captures, Breakers 9 and 4, Crosswind 5 and 1, Ropewalk 15 and 4 |
| `node scripts/net-test.mjs`: through a server, one player takes and captures, the other is told both, `/status` shows 1:0 | Passed |
| Scripted matches in the browser in `ctf` on the four levels, and in `dm`, `tdm`, the campaign and the range | `errors: 0`, every picture opened |
| A scripted flag run in the browser: take, carry, capture, a bot carrier, a dropped flag | Every picture opened |
| A browser on a second machine joins a flag room, takes the flag and captures it | Score 0:1, one flag on the board |
| Server cost of a full match: 64 bots on Crosswind | 0.30 ms a tick, team deathmatch 0.29 |
| `load-test`, `sound-test`, `ballistics` | Passed; no new shader program |

## Gaps

- GAP: nobody has played it. The owner's play on the preview port is the missing check (`irontide-k0y.2`).
- GAP: the numbers in `CTF` and the places of the stands are first guesses.
- GAP: no run on a Mac, in Safari or in Firefox.
- GAP: with bots alone a large level sees few flags move: none in three minutes of 64 bots on Crosswind, where the
  stands are 210 m apart.
- GAP: bots do not pass the flag on and do not wait for an escort.
- GAP: not pushed, not merged, not deployed.
