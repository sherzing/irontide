# Lying down and resting a weapon: intent

status: split 2026-12-07 on the owner's word (D-172) into [resting a weapon](../rest-weapon/intent.md) and
[lying down](../lying-down/intent.md), never accepted as one; kept as history with its `numbers.md`, and not
edited again. Before the split: a draft, the grill's first round answered (2026-12-02, D-108 to D-110), open in
the second the numbers (**Q11**) and the machine gun in a crouch (**Q12**) · beads irontide-t34, irontide-016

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

**Lie down**, "to increase accuracy over long distance, plus being harder to hit" (the owner). Lying flat, a
weapon is steadier than in a crouch and the body is a low target that knee-high cover hides. The first price is
time: going down and getting up each take a moment in which no shot can be fired. The others: a crawl in place
of a walk, no sprint, jump or lean, and a view that turns freely only in an arc in front of the body; beyond it
the whole body has to turn, and that is slow. Lying is for holding a long lane. Whoever drops to the ground in
front of an enemy loses that fight.

**Rest the weapon.** A weapon with a bipod is at its steadiest when the bipod stands on something: the ground
when the player lies, or the top of cover when they crouch or stand behind it. Rested, a held trigger stays near
the point of aim. The price: the view turns only in a narrow arc around the bipod, and any step lifts it. The
machine gun's steadiness belongs to its bipod standing on something: "that is what the bipod is for" (**Q12**).

**Whether this makes sense** is part of the outcome, because the owner asked. It is answered in two stages with
a judgement between them. Resting comes first: it is small, and the levels are full of cover of the right
height. Lying comes second: it is the largest change to the soldier since the lean, and its use is narrower. A
script prints the trade: what each stance lands at 40 and at 80 m, how long a lying player needs to turn to
somebody at their side or back, and how many places of a level offer a rest.

A first count with the game's own firing maths (`numbers.md`, **Q11**): one aimed shot at a body lands from any
stance, since the game has no swaying hands. Lying pays at the head and in bursts: of 100 carbine rounds at a
head 80 m away 55 land standing, 81 crouched, 90 lying. The marksman's rifle is exact from any stance.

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
