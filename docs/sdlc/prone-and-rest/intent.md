# Lying down and resting a weapon: intent

status: draft 2026-12-01, written before the grill's first round: every point marked **Q1** to **Q10** is my
recommendation and waits for the owner's answer; frozen once the owner accepts it · bead irontide-016

## Problem

A player fights from two heights, standing and crouched. A crouch makes every weapon a quarter steadier and
halves the walking speed. Nothing lets a player give up more movement for a steadier weapon, and nobody can be a
lower target than a crouch, which is 1.25 m high.

The levels would reward both. The longest clear line is 81 m on Drydock and on Ropewalk. Drydock has 94 solids
with a top between 0.3 and 1.5 m, Ropewalk 164: barriers at 0.83 and 0.88 m, crates at 0.41 to 0.47 m, window
sills at 1.0 m. Today they are only something to hide behind. *(Counted from the level files.)*

Two weapons carry a bipod that is drawn and never used: the marksman's rifle, and the machine gun to come, whose
spec lets a crouch stand in for the bipod because it has nowhere to stand.

The owner: "Create another intent for a laying positions (crouch already exists). Define what laying has a upside
(accuracy) and as downside (mobillity, turn radius etc). it would be interesting to see if that makes sense. it
would also be good to know if crouching behind and obstackle allows to support a weapon (if it has a tripod) to
increase accuracy."

## Outcome

Two things a player can do, each with its price.

**Lie down.** Lying flat, a weapon is steadier than in a crouch and the body is a low target that knee-high cover
hides. The price is being nearly fixed to the spot: a crawl, a slow way down and a slower way up, no sprint, jump
or lean. The view turns freely only in an arc in front of the body; beyond it the whole body has to turn, and
that is slow. Lying down is for holding a long lane. It is not a dodge: whoever drops to the ground in front of
an enemy loses that fight (**Q1** to **Q4**).

**Rest the weapon.** A weapon with a bipod is at its steadiest when the bipod stands on something: the ground
when the player lies, or the top of cover when they crouch or stand behind it. Rested, a held trigger stays near
the point of aim. The price: the view turns only in a narrow arc around the bipod, and any step lifts it
(**Q5**, **Q6**).

**Whether this makes sense** is part of the outcome, because the owner asked. It is answered in two stages with
a judgement between them (**Q8**). Resting comes first: it is small, and the levels are full of cover of the
right height. Lying comes second: it is the largest change to the soldier since the lean, and its use is
narrower. A script prints the trade: what each stance lands at 40 and at 80 m, how long a lying player needs to
turn to somebody at their side or back, and how many places of a level offer a rest (**Q10**).

## Guardrails

- Standing and crouching keep their numbers. A weapon without a bipod gains nothing from a rest.
- A lying player can be hit along the whole body, by players and by bots, and the head is where the view is.
- What can be seen of a lying soldier is what can be hit. No legs reach through a wall.
- Going down takes a time in which no shot can be fired, so dropping in a close fight loses.
- The new action has two slots and can be given any key or mouse button (D-22, slice `mouse-buttons`).
- Bots see and hit a lying player. They do not lie down or rest a weapon themselves, as they do not lean.

## Out of scope

- Bots that lie down or rest a weapon; diving to the ground from a sprint, rolling, lying on the back.
- A crawl animated like a film: the soldier's model has clips for standing, walking and running only.
- Resting a weapon against the side of a wall, and any rest for a weapon without a bipod.
- Changing the levels to make places to lie, and teaching it in the training course.

## What would make us stop

Three things, none found yet. Each stops lying only; resting stays.

- **The soldier others see.** A lying pose has to be bent by code, as the slide is. If it reads as a dummy laid
  on the floor, lying stops.
- **The body's shape.** The game moves every soldier as an upright cylinder 0.76 m across; a lying body is
  1.8 m long. If a long body cannot be kept out of walls without breaking movement elsewhere, lying stops.
- **The play.** If the owner's matches show that lying wins close fights, or that a lying player cannot be
  moved, the numbers change. If no numbers mend it, lying stops.
