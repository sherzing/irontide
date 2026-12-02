# A level with decks: intent

status: draft 2026-12-02, written before the grill's first round: every point marked **Q1** to **Q8** is my
recommendation and waits for the owner's answer · bead irontide-7r5

## Problem

Every level is one ground. There are raised places, a catwalk on Drydock, a gallery on Breakers, one on
Crosswind and one on Ropewalk, a roof on Crosswind, but each is a perch of a few metres, and bots never come up:
"a raised floor is a place for players, not bots" (README). So no fight is fought between above and below.
Nobody has to ask which storey an enemy is on, no way leads under another, and the stairs are never the place
that decides a match.

The owner, on 2026-12-02: "I would like to have a map with vertical levels like counterstrikes vertigo."

The reference measures play here, as every reference does (`docs/product/overview.md`): storeys that both
matter, the ways between them as fights of their own, a small footprint, an edge to fall from (**Q1**). The
plan, the name and the look are the game's own.

## Outcome

1. **A new level built in decks above each other**, on which a fight is as often between decks as on one
   (**Q4**, **Q5**).
2. **Bots walk every deck and every way between them.** They follow a soldier up and down, so a quick match and
   a coach session work there as on any level (**Q2**).
3. **The same on the levels there are:** where a stair leads to a gallery or a roof, bots use it (**Q3**).
4. **A player can tell above from below**: what the screen points at says whether it is up or down.
5. **The three match modes play on it.**
6. **It is played as plain blocks first**, and gets its looks once the owner has found the plan good (**Q8**).

## Guardrails

- The level holds the frame rate the others hold on the PC with the UHD Graphics 770.
- On the levels there are, every check passes as today: `sim-test`, `floor-test`, the seeded flag matches.
- On the UHD 770 setting a lamp lights the deck it hangs over and not the one above or below.
- Nothing of the reference's plan, name, art or sound is taken.

## Out of scope

- Ladders, lifts, ropes and sloping floors. A ramp is drawn smooth and walked as fine steps.
- Damage from a fall between decks (**Q6**). Hearing other soldiers' footsteps, which no level has today.
- Sites for [plant and defuse](../plant-and-defuse/intent.md): they come with that slice.
- Floors that break.

## What would make us stop

- **Bots on decks cannot be made dependable.** If after the first stage they still stand at the foot of a
  stair, or `floor-test` cannot be brought to `floor ok`, the level would be for players only, and that is not
  the game the owner plays most.
- **Two decks cost too much to draw** on the UHD Graphics 770, and the plan cannot be cut to fit.
