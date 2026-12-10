# Resting a weapon: intent

status: live as an experiment since 2026-12-10 (D-188), not yet accepted: feedback from play decides what it
becomes. Before: draft 2026-12-07, split from [lying down and resting a weapon](../prone-and-rest/intent.md) on the owner's
word (D-172). What that slice's first round settled stands here (D-108, D-109). Open: the numbers when rested
(**Q1**) and the machine gun crouched in the open (**Q2**). Frozen once the owner accepts it · bead irontide-t34

## Problem

Two weapons carry a bipod that is drawn and never used: the machine gun and the marksman's rifle. The machine
gun's spec lets a crouch stand in for the bipod, because the bipod has nowhere to stand.

The levels are full of places for one. Drydock has 94 solids with a top between 0.3 and 1.5 m, Ropewalk 164:
barriers at 0.83 and 0.88 m, crates at 0.41 to 0.47 m, window sills at 1.0 m. Today they are only something to
hide behind. *(Counted from the level files.)*

The owner: "it would also be good to know if crouching behind and obstackle allows to support a weapon (if it has
a tripod) to increase accuracy."

## Outcome

1. **A weapon with a bipod is at its steadiest when the bipod stands on something**: the top of cover the player
   crouches or stands behind. Rested, a held trigger stays near the point of aim (**Q1**).
2. **It has a price.** The view turns only in a narrow arc round the bipod, and any step lifts it.
3. **It has no key.** The bipod sets itself when the player aims and stands still at a rest, and it shows.
4. **The machine gun's steadiness belongs to its bipod**: "that is what the bipod is for" (the owner, D-109). What
   a crouch in the open gives the gun is **Q2**.
5. **Whether it makes sense is part of the outcome**, because the owner asked. A script prints what a rest lands
   and how many places of a level offer one; the owner judges it in a match.

## Guardrails

- Standing and crouching keep their numbers. A weapon without a bipod gains nothing from a rest.
- It never sets when it is not wanted: only with the sights up, standing still.
- Bots do not rest a weapon, as they do not lean.

## Out of scope

- [Lying down](../lying-down/intent.md), where the ground is the rest. It is a slice of its own and comes after.
- Resting a weapon against the side of a wall, and any rest for a weapon without a bipod.
- Changing the levels to make rests, and teaching it in the training course.

## What would make us stop

- **A lane nobody crosses.** If the owner's matches show that a rested machine gun closes a lane for good, the
  numbers change. If no numbers mend it, resting stops.
- **It cannot be trusted.** If the bipod sets when it is not wanted, or does not where a player expects it, and no
  plain rule for "a rest is here" mends that, resting stops.
