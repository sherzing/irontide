# The high-rise: intent

status: accepted 2026-12-03: the owner answered the grill's three points (D-126) · bead irontide-r6g

Changed by the owner 2026-12-05, after playing the blockout (D-147): the edge is not there to fall from. A net
hangs round every floor, as on a building site, and nobody falls off the map. And between the floors there are
wide ramps to fight on, besides the stairs.

Added by the owner 2026-12-05, after playing it with the net (D-149): "There is a lot of clutter. CS1.6
de_vertigo has a bit more open spaces, which makes it a bit more playable." So the floors are open plates. Cover
is the frame itself (columns, the core, the ramps) and a few big things, each standing where it is somebody's
cover; not many small things everywhere. The reference is taken for that principle, as before, not for its plan.
The text below stands as it was accepted. The level is named Highrise (the owner, 2026-12-05, D-157).

## Problem

No level is built in floors. With [floors](../floors/intent.md) the game can have them, and bots can walk them,
but the levels there are have one ground and a gallery each. And no level is made for a match of 16 to 20: the
two that suit such a number, Breakers and Crosswind, are wide yards where twenty soldiers rarely meet.

The owner, on 2026-12-03, of the reference: "think of fighting over 2 or 3 floors in a highrise. connected
staircases (some open, some with rails) to allow fights for high ground". And: "Could you also build on around
a high rise in construction, maybe a bigger map for 16 to 20 people".

The reference measures play, as every reference does (`docs/product/overview.md`): floors that all matter, the
stairs between them as fights of their own, an edge to fall from. A tower's frame under construction is a
setting many games share. The plan, the name and the look of this one are the game's own.

## Outcome

1. **A new level of three floors in a tower's bare frame**, on which a fight is as often between floors as on
   one.
2. **It suits 16 to 20 players**, bots or friends, and holds its frame rate with all of them in sight.
3. **Its stairs are places to fight for**: some open to every side, some with rails, each with a head that
   overlooks its foot.
4. **The three match modes play on it.** In capture the flag each side starts on a floor of its own.
   (Added 2026-12-05, D-149:) **Its floors are open**: on each a soldier has a clear line of 8 m or more ahead on
   average, where the first plan had 6 to 9.
5. **It is played as plain blocks first**, and gets its looks once the owner has found the plan good.

## Guardrails

- Nothing of the reference's level is taken: not its plan, its name, its look or its sound.
- The level holds 58 frames a second on the PC with the UHD Graphics 770, with twenty soldiers in the match.
- A first visit to it downloads no more than the heaviest level does today (57 MB), and less once
  [load time](../load-time/intent.md) is done.
- No side wins capture the flag by its base alone: over seeded bot matches each base takes 40 to 60% of the
  captures.

## Out of scope

- Ladders, lifts, a hoist that moves, ropes. Damage from a fall between floors.
- Sites for [plant and defuse](../plant-and-defuse/intent.md): they come with that slice.
- Floors, walls and glass that break.

## What would make us stop

- **Twenty soldiers cannot be drawn** at the frame rate on the UHD Graphics 770, and neither joining a
  soldier's parts into one piece nor a smaller plan brings it there.
- **The plan does not hold in plain blocks**: the owner finds that fights stay on one floor, or that the top
  floor wins.
- **It comes out as a copy.** If the plain-block plan reads as the reference's level to someone who knows it,
  the plan is drawn again before any looks are made.
