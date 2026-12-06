# Dangerous goods: spec

status: accepted 2026-12-03: the owner answered the grill's seven points (D-116) · built 2026-12-05 (D-151 to
D-156) · shipped 2026-12-06: the owner played it and said "ship" (D-160), with the blast about 40% wider than first
built (D-161) · bead irontide-gii

## Words

- **Dangerous goods** — a match option, off or on. Not a mode: it goes with any of them.
- **Hazard** — one thing that goes off when the option is on. **Strength** — how much damage it takes first.
- **Hiss** — the time between the hit that breaks a hazard and its blast: a jet of flame and a rising whistle.
- **Blast** — damage to everyone near a point, less with distance, none behind cover.

## What changes

1. **The option.** The menu gets a checkbox "Dangerous goods" where a match is set up: with a quick match's
   options (a row "Option"), and in multiplayer with what a new room is opened with (a second "If new" row, under
   the level; not shown for a co-op room, D-155). It is unticked until the
   player ticks it and is kept with the player's other menu choices. In a room the first player decides, as with
   the level and the mode; the room list marks such a room, and who joins gets the room's setting. `&goods=1`
   sets it for `?auto=`. Campaign, training and coach sessions never have it.
2. **What is a hazard.** Gas cylinders (`propane_tank`, `small_lpg_tank`), welding carts, fuel cans
   (`metal_jerrycan`, `metal_jerrycan_green`), and the **fuel drum**: the red barrel with the yellow warning mark
   that every level had already (`Barrel_01`), not a new barrel with a white diamond (D-153). The blue barrels
   (`barrel_03`, `Barrel_02`) are cover and never go off.
3. **Where.** Drydock had 5 hazards, Breakers 21, Crosswind 4, Ropewalk 2. Each match level gets
   at least 10 in at least four places (hazards within 8 m of one another are one place): the red barrels that
   stood there count now, and Drydock got two more; Breakers keeps its gas store of ten, the level's landmark
   and a chain. None stands within 6 m of a spawn point or a flag stand: a red barrel that did is a blue one now.
   As built: Drydock 11 in 4 places, Breakers 25 in 10, Crosswind 20 in 13, Ropewalk 10 in 9 (D-154), Highrise 13
   in 4 (D-156). On a level of several floors the 6 m are measured on a hazard's own floor. And whoever starts is
   not killed where they stand: all the hazards that reach a spawn point, gone off together, do less than 100 to a
   soldier on it (D-161; the most on any level is 92).
4. **Setting one off.** A hazard has a strength of 40: two rounds of the carbine, the machine gun or the
   pistol, one of the marksman's rifle, three pellets of the shotgun, at any distance the weapon reaches (a round
   does its weapon's full damage to a hazard, D-151). Damage adds up and stays. When it is used
   up the hazard hisses for 0.7 s, then blasts. Nothing that happens during the hiss changes it.
5. **The blast.** From the hazard's middle: 100 damage within 3.5 m, falling in a straight line to
   nothing at 9.8 m; a fuel can 2.1 m and 5.6 m (first built as 2.5 and 7 m, the can 1.5 and 4 m; the owner after
   playing: "the blast radius could be a bit bigger, maybe 40%", D-161). A solid between the middle and a soldier's chest and head stops it
   wholly. It hurts everyone it reaches: the other side, the own side, the one who shot. An enemy killed counts
   for whoever broke the hazard, shown as "blast" in the kill feed; a death of one's own side or oneself counts
   for nobody. A hazard the blast reaches takes its damage too, and one broken that way hisses 0.25 s: a row
   goes off as a ripple, all of it to the first shooter's account. A solid between two hazards stops that; the
   hazards of a row are no cover to one another (D-151).
6. **After.** The hazard is gone: not drawn, nothing to hit or to stand behind, a scorch mark on the
   ground. It stands there again 90 s later, or as soon after as nobody is within 12 m, and its mark goes with
   that (D-152). A new match starts with all of them.
7. **Who decides.** The sim. A player's browser names the hazard its shot hit, with the shot, as it names a
   soldier; the sim checks it as it checks a hit (`humanFire`: the weapon's range, a clear line from the
   shooter's eye, the weapon's rate) and keeps the strength. A bot's bullet that ends on a hazard counts. The sim
   tells everyone of a hiss, of a blast with who is hurt, and of a hazard back; who joins is told the state of
   each *(`hi`)*. A fuel can is no solid; in a match with the option it stops a bullet, so that a shot can end
   on it (D-151).
8. **What one sees and hears.** The hiss: a flame from the valve and a whistle heard to 25 m. The blast: a flash,
   a ball of fire for under half a second, smoke for 3 s, a scorch mark, a shake within 17 m, and a bang louder
   than any gun, heard across the level. A soldier it kills is thrown away from it.
9. **Bots.** Their bullets count like a player's. They do not aim at a hazard and do not keep away from
   one; a blast alerts them as a hit does. The grid they walk on is not rebuilt: where a hazard stood stays a
   place they walk round.
10. **The trace.** A shot that lands on a hazard says so in the shot record, and a death by a blast names what
    went off and who broke it.

Code: a new `shared/goods.js` (strength, hiss, blast, coming back), hooked into `shared/sim.js` as `shared/ctf.js`
is; the blast is a function others can call (the charge of [plant and defuse](../plant-and-defuse/spec.md) needs
one). `shared/props.js` (which props are hazards), `shared/collision.js` (a box switched off and on),
`client/src/game.js` and `levelbuild.js` (naming the hazard hit, hiding and showing one), `client/src/fx.js`,
`audio.js`, `ragdoll.js`, the menu and `rooms.js`, `server/index.js` (the room's option, `/status`).

## Stages

1. The rules in the sim with their checks, no looks. 2. The looks and the sound. 3. The hazards placed on the
levels, the checkbox in the menu, the room list.

## Acceptance

1. **`node scripts/sim-test.mjs` exits 0**, with these added:
   - *Off is off.* 50 rounds into a cylinder: no hiss, no blast, strength untouched.
   - *Strength.* One carbine round does not break a cylinder, the second does; one marksman round does.
   - *Once.* After the breaking hit: the blast comes 0.7 s later, give or take a tick, and once. More hits during
     the hiss, a second blast reaching it, and two shooters in the same tick change nothing; the first has it.
   - *The numbers.* Soldiers in the open at 1, 3.5, 6.65, 9.8 and 10.5 m take 100, 100, 50, 0 and 0.
   - *Spawn points.* On every match level, all the hazards in reach of a spawn point together do under 100 there (printed).
   - *Cover.* At 2 m behind a container: nothing. Crouched behind a crate 1 m high: nothing. Standing there: hurt.
   - *Everyone.* A teammate and the shooter inside the reach are hurt; the scores move only for an enemy killed.
   - *A chain.* Five cylinders 0.75 m apart: each blasts once, the last within 1.2 s of the hit that broke the first.
   - *Gone and back.* After the blast a shot passes through the place and a soldier can stand in it. With someone
     within 12 m it is still gone after 120 s; it is back within a second of their leaving, and at a restart.
   - *Refused.* A hit claimed on a hazard beyond the weapon's range, behind a wall from the shooter's eye, already
     gone, or sooner than the weapon fires: nothing changes, and the server's log has an odd line.
   - *Joining.* Who joins while one is gone and one hisses is told so, and sees the blast when the others do.
   - *Placement.* Every match level: at least 10 hazards (printed), none within 6 m of a spawn point or a stand.
   - *A bot match* of ten minutes a level with the option on, seeded: no hazard blasts twice without having come
     back, nobody is hurt through cover, the bots still score. `node scripts/floor-test.mjs` ends with `floor ok`.
2. **`node scripts/net-test.mjs`**: in a room opened with the option, one client breaks a cylinder and a second,
   3 m from it, is told of the blast and its damage; `/status` names the option; a third who asks for it off joins
   the room as it is.
3. **The browser.** `play-test` with `&goods=1` on each level: `errors: 0`, and pictures of a hiss, a blast and a
   scorch mark, opened. `ui-shot` shows the checkbox in both places and the mark in the room list.
4. **Frame rate.** On the PC with the UHD Graphics 770: a blast in view every 5 s, and each level holds its bar.
5. **The owner plays** a match with it on, on Breakers and on one more level.

## Not in this slice

Grenades. Fire that stays, smoke that hides. Things that break without a blast. The fuel bowser and the tank
farm. Bots that use hazards or avoid them. Damage to a hazard from a fall or a collision.
