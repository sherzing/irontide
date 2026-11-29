# Pistol silencer: intent

status: accepted 2026-11-29 (answers D-40, D-41 in docs/product/decided.md) · bead irontide-ugr.7

## Problem

Every shot in the game gives its shooter away: it is heard across the level, it puts a mark on the other players'
compass, and bots within 32 m turn towards it. There is no way to act quietly, so the only way to play is the open
fight. The pistol has no role of its own either: it is a weaker carbine.

## Outcome

The pistol is the quiet weapon. A player who uses it can shoot without telling the level where they are, and pays
for that with a weapon that is weaker than the carbine and reaches less far than the pistol did.

## Guardrails

- No new weapon and no new key: the silencer is always fitted.
- The other four weapons behave as before.
- Bots that carry a pistol are as quiet as a player who does.

## Out of scope

A silencer that comes off, silencers for other weapons, footsteps or other sounds that give a player away, and
changing what other players see in a soldier's hands (every soldier is drawn with the same rifle, whatever they
carry).

## What would make us stop

If playing shows that a quiet pistol makes matches a hunt for someone who cannot be found, the distances at which
it is heard are raised before anything else is added.
