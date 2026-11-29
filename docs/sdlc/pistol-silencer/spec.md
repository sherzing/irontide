# Pistol silencer: spec

Bead irontide-ugr.7. The numbers are first guesses and live in `shared/weapons.js`: `quiet` in the pistol's entry,
`HEARD` and `CARRY`.

## What changes

- **Bots.** A player's shot makes hostile bots within 32 m (`HEARD`) take notice. A silenced shot does so only
  within 8 m (the weapon's `quiet`). A bot that is hit notices in any case.
- **Other players.** A silenced shot is heard only within 20 m (`quiet` times `CARRY`), as a soft cough and the
  slide working. It puts no mark on the compass, and they see no muzzle flash and no tracer.
- **The shooter.** No muzzle flash and no flash of light. Their own tracer stays, so that they see where the shot
  went.
- **Firepower.** Damage as before (30). Full damage reaches 11 m instead of 15, half damage starts at 34 m instead
  of 45, and the shot ends at 55 m instead of 70.
- **Looks and name.** A silencer on a threaded barrel in the player's hands; it stays in place while the slide
  runs. The weapon is called P-9 Silenced.

## Acceptance

1. `node scripts/sim-test.mjs` passes with its section "Silenced pistol": a bot 20 m away notices a carbine shot
   and not a pistol shot; a bot 6 m away notices the pistol shot; no other weapon is silenced.
2. `node scripts/quiet-test.mjs <url>` (two browsers in one room on a server): from 6 m and from 40 m a carbine
   shot arrives, marks the compass and is heard; a pistol shot arrives, marks nothing, is heard from 6 m and not
   from 40 m.
3. `node scripts/ballistics.mjs` and `node scripts/sound-test.mjs <url>` pass.
4. A scripted match with the pistol prints `errors: 0` on each level, and the pictures show the silencer and no
   flash.
5. A shot that is refused by the server gives nothing away either: the check counts the shots that arrived, so
   "not heard" cannot be passed by a shot that never happened.
