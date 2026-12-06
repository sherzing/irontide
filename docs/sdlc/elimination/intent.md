# Elimination: intent

status: draft 2026-12-04, changed 2026-12-05: one life is a setting of team deathmatch, not a mode of its own
(D-142); the grill's first round is answered (D-144) and its second is put. The marks **Q1** to **Q7** below are
the first draft's and no longer open as written · bead irontide-doj

## Problem

In team deathmatch a soldier who goes down is back 3 s later. No fight is the last one, a side is never worn
down, and being careful pays no more than running in.

The owner, on 2026-12-04: "on team deathmatch, in theory there should be a mode that sets if you are dead you
stay dead until next round." And on 2026-12-05: "The one life mode, can this be a setting for team deathmatch to
see what people play most? similar to dangerous goods is a setting."

[Plant and defuse](../plant-and-defuse/intent.md) has rounds with one life, and with them a job to do at a
place; they are built. This is the plain form: two sides, one life each, and the side that still stands wins
the round.

## Outcome

1. **Team deathmatch in rounds.** Who goes down stays down until the next round. The side with soldiers left
   wins the round, and rounds won decide the match (**Q1**, **Q2**, **Q3**).
2. **A round always ends, and soon.** The clock ends it, and the last soldiers cannot hide it out (**Q4**).
3. **Who is down watches their own side**, as in plant and defuse.
4. **It is a setting of team deathmatch**, off or on, as [dangerous goods](../dangerous-goods/intent.md) is one
   of a match: chosen for a quick match and for a new room, on every match level (**Q5**).
5. **Bots play it**: a match against bots alone sees rounds won by each side, by the last soldier standing
   and by the clock.
6. **The owner sees which of the two is played more**: team deathmatch with lives that come back, and with one
   life a round (**Q7**).

## Guardrails

- The rounds are those of plant and defuse, built once: the clock, the start, watching, coming and going,
  evening the sides.
- With the setting off, team deathmatch is as it is today, and its checks print what they print.
- The sim decides a round, never a player's browser. No new key.

## Out of scope

- One life a round with everyone against everyone (**Q6**).
- Money and buying. A play area that shrinks. Helping a fallen friend up.

## What would make us stop

- **One life a round does not suit how the group plays**: whoever falls first watches too long. Then this
  mode goes, and plant and defuse gets its lives back.
- **Rounds end by the clock.** On the large levels with few soldiers the sides do not find each other, and
  showing the last soldiers on the compass (**Q4**) does not cure it.
