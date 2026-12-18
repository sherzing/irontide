# A body of its own for each crew: intent

status: accepted by the owner 2026-12-18 (D-220) and frozen · written 2026-12-17 from the owner's words and
four answers of that day (D-217) · bead irontide-t2u

## Problem

The four crews are one man in four paints. Every soldier wears the body the game's first soldier came with: an
armoured suit with shoulder plates, chest bars and a helmet. A crew is that body repainted part by part, with
kit hung on it and, for the Freight, a head of its own in place of the helmet
([factions](../factions/spec.md)).

That carried the first version: the owner called the four "a good v1" (D-214). It also shows where paint
ends. The Freight are to wear their own clothes, and what they wear is armour painted as a jacket and jeans:
the plates stand out under the colour, and by his outline a Hill Man is a Boarding Team man without a helmet.
Past the distance at which a head can be read, a side is told by colour alone, which is what the factions
slice set out to stop relying on.

The owner on 2026-12-17: "Could you develop a full body model for each group? it's a one off effort, but would
this impact rendering performance on the client / server?" Asked which soldiers: all four crews. Asked how:
modelled in code, on the skeleton a soldier has today. Asked what it may cost: more than today, for a better
look. Asked how it is judged: on a sheet first, and we stop after three rounds.

## Outcome

1. **Each crew has a body of its own.** Its shape, not only its paint, says who he is: a jacket hangs, a vest
   is a vest, trousers are cloth, a uniform is a uniform.
2. **A faction is told by outline** at a distance where a head is a few pixels: the Watch's two bodies share
   one cut of uniform and one helmet, the Freight's two share neither.
3. **A soldier does everything as today.** He walks, aims, leans, is hit and falls exactly as now.
4. **The price is known before it is paid.** What a soldier costs to draw is stated, held under a bound and
   measured on the machines people play on before a body goes into a match.
5. **The server does not notice.**
6. **Nothing goes in that looks worse than today.** A body is judged beside today's soldier first.

## Guardrails

- The skeleton and its clips, what a shot hits, a soldier's height and where his eyes are do not change.
- Close by, a soldier costs at most twice today's to draw; far off, no more than today's.
- No match stutters because a body is being made.
- The factions' rules of dress hold: the Watch in one dark paint with a helmet, the Freight in a top and
  trousers of two colours and bare-headed.
- Looks are invented: no real unit's uniform, badge or flag, and nothing of another game's characters.
- Today's body stays in the game until a crew's new one is accepted.

## Not in this slice

The arms and hands the player sees in first person. New clips of movement. People of different height or
build: one skeleton, one set of shapes to hit. Cloth that swings by itself. More crews, or other names for the
four.

## What would make us stop

- **The first body does not get there.** If three rounds on the sheet pass without the owner saying it looks
  at least as good as today's soldier, the slice stops and the repainted body stays.
- **It only looks right standing.** A body that is good in a still picture and creases at the shoulder, the
  hip or the knee when he runs, crouches or falls is not good; it is judged moving.
- **The bound cannot be held** without losing what made the body look better.
