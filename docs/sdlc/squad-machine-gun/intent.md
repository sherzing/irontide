# Squad machine gun: intent

status: done 2026-12-02 (D-104: the owner found it good in a match) · accepted 2026-12-01 (D-92), with the owner's
two changes worked in (D-91: a belt of 200, a sight like the carbine's); frozen · bead irontide-3ej

## Problem

All five weapons fight in short bursts from small magazines: 5 to 30 rounds, then a reload of 1.5 to 3.1 seconds.
None can keep a lane under fire. After 30 rounds at the most the fire stops, so nobody can hold a doorway or the
flag's room while the rest of the side moves. That is the job of a squad's machine gun, and the game has none.

The submachine gun is the weapon that is least missed. It is an automatic weapon like the carbine, with 620
rounds a minute against 720 and 25 rounds against 30. *(Numbers from `shared/weapons.js`.)*

The owner: "Create a squad machine gun like the US M249 that is used with the army rangers. make this replace the
submachine gun for now". And on the draft: "give is a 200 round belt and a 200 round spare", "give it a sight like
the carbine, which can be used to incrase accuracy on shorter bursts".

## Outcome

A player can take a belt-fed light machine gun where the submachine gun was, on key 2. It fires two hundred
rounds without a reload, at the rate of its class. It has the price of a machine gun: slow to bring up, wide from
the hip and on the move, and a long reload in which the player cannot shoot.

It carries a sight like the carbine's. With the sight up, a short burst goes where the sight points, about as
the carbine's does; a held trigger opens up, further than the carbine's ever does. Crouched with the sight up it
is the steadiest automatic weapon in the game. It looks and sounds like its class and is nobody's product: an
original gun under a made-up name.

It is judged three ways. By numbers a script prints: what bursts and a held trigger land on a target, crouched
and on the move, next to the carbine. By pictures from the weapon bench. And by the owner in a match: one belt
holds a corridor, bursts through the sight hit at range, the reload feels long, and running with it from the hip
loses to the carbine at close range.

## Guardrails

- The gun is an original design under a fictional name, as every weapon of the game is (AGENTS.md, Names). The
  M249 names the class and the numbers to start from, not a thing to copy.
- The carbine, the shotgun, the marksman's rifle and the sidearm keep their numbers.
- It is not the best weapon at everything: close up and on the move the carbine and the shotgun win.
- The submachine gun is put aside, not deleted: its numbers, model and sound stay in the code.
- Bots use it by the rules they use every weapon by: bursts, never a held trigger for a whole belt.

## Out of scope

- A choice of weapons before a match, which would let a player have both the submachine gun and the machine gun.
- A bipod that is set down, lying prone, resting the gun on cover: slice `prone-and-rest`.
- A barrel that overheats, tracer rounds in the belt, bullets that go through walls, fire that blurs or shakes
  the screen of whoever it passes.
- Walking slower with a heavy weapon.

## What would make us stop

Two things, neither found yet. The hands of the weapon view are posed for guns fed by a magazine. If laying a
belt needs hand poses the skeleton cannot make, the reload falls back to changing the box alone. And if no set
of numbers makes the gun both worth taking and beatable, measured by the script and by bots against bots, it
does not replace the submachine gun.
