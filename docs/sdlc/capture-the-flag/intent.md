# Capture the flag: intent

status: done 2026-11-29 (merged as pull request #6, deployed to the live port). Written after the fact from the code
and the commit `b2fff8b`. Epic: `irontide-k0y`.

## Problem

Every match was won by kills. There was no mode in which two sides have something to do other than shoot each
other: nothing to defend, nothing to bring home, no reason to move as a team.

## Outcome

A mode in which BLUE and RED each have a flag, and a side wins by bringing the other's flag home. A player can
choose it wherever a mode is chosen, alone against bots or in a room with friends, on every match level. Bots play
it well enough that a match against them alone sees flags taken and captured.

## Who asked, and when

The owner, on 2026-11-26: "in game modes, it would be cool to create a capture the flag mode". It came last in the
agreed order of work: sound fixes, the slide, bots, then capture the flag (D-21 in `docs/product/decided.md`).

## Not in this slice

- More than two sides, or more than one flag a side.
- Bots that pass the flag on or wait for an escort before they attack.
- A level made for the mode: the four match levels each get two stands.

## What would make us stop

The owner plays it and finds the mode not worth keeping; then the branch is dropped and nothing on `main` changes.
