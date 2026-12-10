# Lying down: intent

status: draft 2026-12-07, split from [lying down and resting a weapon](../prone-and-rest/intent.md) on the owner's
word (D-172). What that slice's first round settled stands here (D-108). Open: the numbers of lying (**Q1**), and
whether it is built at all, which the owner says after judging [resting a weapon](../rest-weapon/intent.md) in a
match. Frozen once the owner accepts it · bead irontide-016

## Problem

A player fights from two heights, standing and crouched. A crouch makes every weapon a quarter steadier and
halves the walking speed. Nothing lets a player give up more movement for a steadier weapon, and nobody can be a
lower target than a crouch, which is 1.25 m high.

The levels would reward it. The longest clear line is 81 m on Drydock and on Ropewalk, and both are full of
cover a hand to a knee high. *(Counted from the level files.)*

The owner: "Create another intent for a laying positions (crouch already exists). Define what laying has a upside
(accuracy) and as downside (mobillity, turn radius etc). it would be interesting to see if that makes sense."

## Outcome

**A player can lie down**, "to increase accuracy over long distance, plus being harder to hit" (the owner). Lying
flat, a weapon is steadier than in a crouch and the body is a low target that knee-high cover hides.

**It has its price.** The first is time: going down and getting up each take a moment in which no shot can be
fired. The others: a crawl in place of a walk, no sprint, jump or lean, and a view that turns freely only in an
arc in front of the body; beyond it the whole body has to turn, and that is slow. Lying is for holding a long
lane. Whoever drops to the ground in front of an enemy loses that fight.

**Whether it makes sense** is part of the outcome, because the owner asked. A script prints the trade: what each
stance lands at 40 and at 80 m, and how long a lying player needs to turn to somebody at their side or back.
A first count ([numbers.md](../prone-and-rest/numbers.md), **Q1**): one aimed shot at a body lands from any
stance; lying pays at the head and in bursts. Of 100 carbine rounds at a head 80 m away 55 land standing, 81
crouched, 90 lying.

## Guardrails

- Standing and crouching keep their numbers.
- A lying player can be hit along the whole body, by players and by bots, and the head is where the view is.
- What can be seen of a lying soldier is what can be hit. No legs reach through a wall.
- Going down takes a time in which no shot can be fired, so dropping in a close fight loses.
- The new action has two slots and can be given any key or mouse button (D-22, slice `mouse-buttons`).
- Bots see and hit a lying player. They do not lie down themselves, as they do not lean.

## Out of scope

- Bots that lie down; diving to the ground from a sprint, rolling, lying on the back.
- A crawl animated like a film: the soldier's model has clips for standing, walking and running only.
- Changing the levels to make places to lie, and teaching it in the training course.

## What would make us stop

- **The soldier others see.** A lying pose has to be bent by code, as the slide is. If it reads as a dummy laid
  on the floor, lying stops.
- **The body's shape.** The game moves every soldier as an upright cylinder 0.76 m across; a lying body is
  1.8 m long. If a long body cannot be kept out of walls without breaking movement elsewhere, lying stops.
- **The play.** If the owner's matches show that lying wins close fights, or that a lying player cannot be
  moved, the numbers change. If no numbers mend it, lying stops.
- **Resting is enough.** If the owner, having played with a rested weapon, does not want it, it is not built.
