# Bullet flight: intent

status: done 2026-12-02 (D-113: the owner keeps bullets instant for now and wants flight time later, the date left
open; that is [flight-time](../flight-time/intent.md)) · an analysis, nothing was built · bead irontide-9p3

## Problem

A bullet in IRONTIDE is instant and straight. It leaves the middle of the screen along the view of the frame it is
fired in, inside the weapon's spread cone, and what it meets on that line is hit in the same frame. It has no
flight time and it does not drop. Distance changes three things only: the cone is wider further out, a target is
smaller on the screen, and the damage falls off.

The owner asked whether that is right: "can you make an investigation if other games consider bullet flight
time and drop? It would be interesting to know. I think on short distance a near instant hit is ok, but I wonder
if that should be modeled".

Nobody has looked at what other shooters do, what it would change at this game's distances (most fights at 15 to
60 m, the longest lines under 120 m, a marksman's rifle that reaches 250 m), or what it would cost here, where
the shooter's browser decides a hit and the server only refuses what cannot be.

## Outcome

1. **A sourced answer** ([analysis.md](analysis.md)): which well-known shooters use instant hits and which fly
   their bullets, at what speeds and with what drop, and how they settle a hit between players.
2. **What it would mean here**, in this game's own numbers: how long a bullet would be in the air at 25, 60 and
   120 m, how far it would drop, and how far a walking soldier moves in that time.
3. **A decision by the owner**: keep instant bullets, or open a slice that builds flight time, drop, or both, for
   all weapons or for some.

## Guardrails

- This slice changes no code and no weapon.
- A claim in the analysis names its source; what could not be sourced is marked so.

## Out of scope

- Building bullets that fly. That is a slice of its own if the decision asks for it.
- Wind, bullets that pass through walls, ricochets.

## What would make us stop

- **The numbers are too small to feel.** If at this game's distances a real bullet's flight is a frame or two and
  its drop a few centimetres, modelling it adds cost and no play.
- **The owner's own misses are not about it.** The shot record of 2026-12-02 puts most misses on the aim and the
  recoil. A longer way for a bullet makes a moving soldier harder to hit, not easier.
