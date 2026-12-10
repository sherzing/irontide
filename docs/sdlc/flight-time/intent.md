# Flight time: intent

status: draft 2026-12-02, written on the owner's word (D-113) and not yet accepted · not scheduled: the owner left
open when it is taken up · bead irontide-2kg

## Problem

A bullet in IRONTIDE hits in the frame it is fired, at 5 m and at 250 m alike. A long shot therefore asks nothing
a short one does not: a soldier who runs across the line at 120 m is aimed at as one at 10 m, in his middle. The
marksman's rifle, the weapon a player takes to shoot far, has no skill of its own in leading a runner.

Shooters with long lines let a bullet take time to arrive, and some of them keep the near fight instant
([what others do](../bullet-flight/analysis.md)). The owner sees it the same way, "I think on short distance a
near instant hit is ok, but I wonder if that should be modeled", and decided on 2026-12-02: "keep instant bullets
for now, but write an intent to have flight time for later, leave the date when it should be covered open".

What a real rifle bullet (900 m/s) would take here, and how far a soldier walking at 3 m/s gets meanwhile:

| Distance | In the air | He walks |
| --- | --- | --- |
| 25 m | 28 ms | 8 cm |
| 60 m | 67 ms | 20 cm |
| 120 m, the longest line a level has today | 133 ms | 40 cm |
| 250 m, as far as the marksman's rifle reaches | 278 ms | 83 cm |

## Outcome

1. **A far shot takes time to arrive.** What it hits, it hits later than it was fired, by the distance and the
   weapon's speed. A soldier who crosses the line has to be led.
2. **A near shot is as it is today.** It hits in the frame it is fired, and what `node scripts/ballistics.mjs`
   prints for those distances does not change.
3. **A player can learn the lead.** Where a far shot went can be seen, and the shot record says by how much it
   arrived ahead of a soldier or behind him.
4. **Both sides play by one rule.** A bot's bullet takes the same time as a player's. Between players a far hit
   depends no more on the connection than a near one does today.

## Guardrails

- The levels hold the frame rates they hold today on the PC with the UHD Graphics 770.
- The server goes on refusing what cannot be, now also for a hit that arrives later than its shot.
- A miss stays explained: the shot record gives a reason for every far shot that passed an enemy.

## Out of scope

- **Drop.** The owner asked for flight time. On today's longest line a real bullet drops under 9 cm; drop is a
  decision of its own when a level has longer lines.
- Wind, bullets that pass through walls, ricochets.
- A server that decides the hits and moves soldiers back in time to do it.

## Open until it is taken up

Asked in a grill then, not settled here: which weapons (all, or the marksman's rifle only), from what distance a
shot stops being instant, at what speeds (a real bullet's, or slower ones as some games choose), and what shows a
bullet on its way.

## What would make us stop

- **It cannot be felt.** On the lines of that day's levels the time may be too short to tell from the delay a
  screen already adds. If in a trial a player cannot tell a far shot from today's, it adds cost and no play.
- **It only makes far shots harder.** The shot record of 2026-12-02 puts most misses at moving soldiers on the
  aim. If in a trial far shots are missed more and nobody finds the leading worth it, the game stays instant.
- **It is not fair between players** without a server that moves soldiers back in time.
