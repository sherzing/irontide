# Weapons model: intent

status: accepted 2026-12-14 with its spec ("the spec is ok, please build stage 1", D-202) and frozen · both
rounds of the grill are answered (D-196, D-198) · what was measured: [research.md](research.md) · bead
irontide-ugr.8

## Problem

A weapon in the game is a row of numbers set by feel, one after a complaint at a time: the carbine's burst, the
machine gun's cone twice in one week. Nothing says what a weapon is *for*, so nothing says when a number is wrong.

What a weapon knows today of how it is held: sights up or down, a crouch that is the same for every weapon but one,
and a rest for the two that carry a bipod. Its weight plays no part. A run is no worse than a walk. A bullet
arrives at once at any range.

The owner, 2026-11-29: an accurate weapons model, range, accuracy and recoil in action; a submachine gun has
little recoil and stays accurate at a run, a carbine does not. And 2026-12-14, asked what the next slice should
mend:

> I would like to develop characteristics for each weapon. e.g. a carabin HK 416 is different form a LMG, which
> is different from a sub machine gun using .45 ACP or a sniper rifle. define what are the pro / con for each,
> what are they good for, the weight, the effective range, how they shoot standing, kneeling, supported on
> something and how this affects accuracy on range

## Outcome

1. **Each weapon has a character, written down**: what it is for, what it is good at and bad at, its weight and its
   effective range. The numbers come from what real weapons of its class measure, each with its source.
2. **How a weapon is held decides how it shoots**: standing, kneeling, supported on something. What each position
   gives is the weapon's own, and follows the measurements.
3. **Accuracy over range follows from both**: for each weapon, position and range, how many rounds of a pull land
   on a man. That table is what the weapons are held to, and what a change to a number is judged by.
4. **Weight is felt**, in the hands and in the legs; the sights do not stand still; and a bullet takes its time
   and drops on its way.
5. **What the weapons do in play can be read from a server's log**, weapon beside weapon, next to what the table
   promises (the report of the shot comparison, bead irontide-f3j).

## Guardrails

- Real weapons are the measure, not the content: the game's weapons keep their invented names and their looks.
- Real measurements come first. Where one makes a weapon useless or unbeatable at the distances the levels have
  (most fights are within 80 m), that is said and decided, not quietly bent.
- The browser keeps deciding hits; the server keeps refusing only what cannot be.
- Nothing here changes what a hit does to a soldier: damage stays as it is.

## Not in this slice

New weapons beyond the six rows the table has: the submachine gun, put aside on 2026-12-01, comes back as the
sixth; a knife and a tomahawk, which the owner also asked for, are a slice of their own (`docs/sdlc/melee/`).
Lying down (its own draft); bullets going through cover; armour; parts fitted to a weapon; hitting a man up close,
where most rounds miss by the aim and not by the weapon (D-193): that stays an open lead on the bead.

## What would make us stop

- **The real numbers do not tell the weapons apart at 5 to 80 m.** If a carbine and a machine gun measure the same
  where the game is played, the character has to come from elsewhere, and that is a new decision.
- **Play gets worse.** If the owner, after a match with each weapon, finds hitting harder to read than today, the
  stage that brought it is taken back.
- **The report still says "the aim".** If most misses stay the hand's, a truer weapon is not what play lacks.
