# Floors: intent

status: draft 2026-12-03, after the grill's first round (D-117 to D-120). The points marked **Q1** and **Q2** are
my recommendations and wait for the second round · bead irontide-7r5

## Problem

Every level is one ground. There are raised places, a catwalk on Drydock, a gallery on Breakers, one on
Crosswind and one on Ropewalk, a roof on Crosswind, but each is a perch of a few metres, and bots never come up:
"a raised floor is a place for players, not bots" (README). A player who climbs a stair is out of every bot's
reach, and no fight is fought between above and below.

The owner, on 2026-12-02: "I would like to have a map with vertical levels like counterstrikes vertigo." On
2026-12-03, of what that means: "think of fighting over 2 or 3 floors in a highrise. connected staircases (some
open, some with rails) to allow fights for high ground". And of the levels there are: "it would be good that
bots also go up. There should be no safe perches in this game to make the game more realistic".

This slice makes the game able to have floors. The levels built on it are slices of their own:
[the high-rise](../highrise-level/intent.md) and [Topside](../topside-level/intent.md).

## Outcome

1. **Bots walk every floor and every stair between them.** They follow a soldier up and down, in a quick match,
   in a room and in a coach session.
2. **No safe perches.** On the levels there are, a bot comes to every place a stair leads to. What a player can
   reach only by a jump is listed by a check, level by level (**Q2**).
3. **A level can put anything on any floor**: where soldiers start, pick-ups, flag stands. In capture the flag
   each side can start on a floor of its own; in deathmatch soldiers start on all of them (**Q1**).
4. **A player can tell above from below**: what the screen points at says whether it is up or down.
5. **The owner sees it on a level there is**, before a level with floors exists: bots come up the stairs.

## Guardrails

- On the levels there are, every check passes as today: `sim-test`, `floor-test`, the seeded flag matches. Bots
  score as many kills a match as before, give or take a tenth.
- A tick of the sim with 64 bots stays under 1 ms (0.30 ms on Crosswind today).
- The levels hold the frame rate they hold on the PC with the UHD Graphics 770.
- On the UHD 770 setting a lamp lights the floor it hangs over and not the one above or below.

## Out of scope

- The levels with floors themselves.
- Ladders, lifts, ropes and sloping floors. A ramp is drawn smooth and walked as fine steps.
- Bots that jump onto things (**Q2**). Damage from a fall. Hearing other soldiers' footsteps.

## What would make us stop

- **Bots on floors cannot be made dependable.** If they still stand at the foot of a stair, or `floor-test`
  cannot be brought to `floor ok`, a level with floors would be for players only, and that is not the game the
  owner plays most.
- **The levels there are get worse.** If bots that climb make Drydock or Ropewalk play worse in the owner's
  judgement, the climbing is kept for the new levels and the old galleries stay as they are.
