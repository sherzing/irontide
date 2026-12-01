# Squad machine gun: spec

status: accepted 2026-12-01 (D-92), with the owner's two changes worked in (D-91: a belt of 200 with 200 spare,
a sight like the carbine's; D-93 says how the sight is read) · bead irontide-3ej

## Words

- **The machine gun**: the new weapon, "Capstan 556", id `lmg` in the code.
- **Braced**: crouched. For this gun a crouch stands in for the bipod, until slice `prone-and-rest` gives the
  bipod a place to stand.
- **Put aside**: in the code, in no player's or bot's hands, and on no key.
- **A burst**: up to five rounds, then the trigger rests for a third of a second or more.

## What changes

1. **The gun's numbers**, next to the two weapons it sits between. The reference is the M249: 775 rounds a
   minute, the carbine's cartridge, fed by a belt of 200 from a box *(the rate is from the maker's page)*.

   | | Capstan 556 | VK-7 Carbine | Halyard 45 |
   | --- | --- | --- | --- |
   | Rounds a minute | 775 | 720 | 620 |
   | Damage a round, on the body | 24 | 24 | 20 |
   | Rounds before a reload | 200 | 30 | 25 |
   | Spare rounds | 200 | 150 | 125 |
   | Reload | 6.5 s | 2.1 s | 2.0 s |
   | Sights up in | 0.38 s | 0.2 s | 0.15 s |
   | In the hands in | 0.8 s | 0.45 s | 0.36 s |
   | Spread from the hip | 2.8° | 1.5° | 1.9° |
   | Spread, sights up, standing still, first round | 0.15° | 0.12° | 0.3° |
   | Spread a held trigger adds: a round, at most | 0.2°, 3.6° | 0.22°, 1.6° | 0.2°, 1.8° |
   | Spread added at walking speed | 2.4° | 1.2° | 0.8° |
   | Crouched: spread and kick times | 0.5 and 0.6 | 0.75 and 0.85 | 0.75 and 0.85 |
   | Full damage to, least damage from | 30 m, 80 m | 25 m, 70 m | 12 m, 40 m |

   With the sights up a quarter of what a held trigger adds counts, for every weapon. These are where the tuning
   started, and they held. The kick, which the table leaves out, was tuned to Acceptance 1: 0.56° a round and a
   climb of 1.3° at the most, against the carbine's 0.5° and 2.4° (D-97).
2. **It takes the submachine gun's place**: second in the weapon bar, key 2 by default. Bots that carried a
   submachine gun, about one in five, carry it. The submachine gun is put aside.
3. **The sight** is like the carbine's: the same kind of sight with a lit mark, the same view through it. It sits
   on the feed cover. With it up, a burst lands about as the carbine's does; each further round of a held
   trigger opens the cone, and after eighteen it is twice as wide as the carbine's ever gets.
4. **The look**: an original belt-fed gun, built in code on the weapon skeleton like the other five. What makes
   the class: an ammunition box under the receiver with the belt running up into the feed; a feed cover on top
   that opens for the reload and carries the sight; a heavy barrel under a pierced guard; a bipod folded under
   it; a carry handle; a fixed stock. While it fires, the belt moves on by a round a shot and cases leave to the
   right.
5. **The reload** takes 6.5 s in six steps, each seen and heard: cover up, box off, box on, belt laid, cover shut,
   charged. The rounds are in the gun when the last step ends, as with every weapon. A change of weapon ends a
   reload and leaves the belt as it was.
6. **The sound** is its own: a deeper thump with a longer tail than the carbine's. Others hear it, and bots take
   notice of it, as far as any loud weapon.
7. **The readout** shows two hundred rounds. The row of marks, one a round for the other weapons, holds them
   without running out of its place: 40 marks of five rounds, each lit while one of its rounds is left (D-98).
8. **Bots** fire it in the bursts of their skill, never a belt in one pull, keep about 20 m from their target,
   take the full 6.5 s to reload, and bring it onto a target 0.18 s later than another weapon (D-96).
9. **Everything that lists the weapons** names it: the README's table, the training course's line for key 2, the
   bench scripts, the push a killing shot gives a body. A key a player had given the submachine gun is the
   machine gun's (slice `mouse-buttons`).

Code: `shared/weapons.js` (the entry, the order, a weapon's own crouch factors in `spreadOf` and `kick`);
`shared/sim.js` and `shared/bots.js` (who carries it, the distance); a new `client/src/vmlmg.js` and its entry in
`client/src/viewmodel.js` (placement, grips, the sight, the reload); `client/src/audio.js`; `client/src/hud.js`
and `ui.css` (the readout); `client/src/ragdoll.js`; `client/src/binds.js`; `shared/levels/range.js`; the bench
scripts; `scripts/ballistics.mjs` (the checks below).

## Acceptance

1. **`node scripts/ballistics.mjs` exits 0**, and prints these as checks that fail it when they do not hold.
   Each is fired at a standing target, aimed at the chest, nobody correcting the aim:
   - *Bursts through the sight.* Standing, sights up, 40 m, thirty rounds as six bursts: they land at least 1.3
     times what thirty rounds in one pull land, and within 10% of the carbine fired the same way.
   - *Braced it holds.* Crouched, sights up, 30 rounds in one pull at 40 m: it lands at least as many as the
     carbine does standing with sights up.
   - *A belt holds a lane.* Crouched, sights up, 200 rounds in one pull at 25 m: at least 120 land.
   - *On the move it sprays.* From the hip at walking speed, 30 rounds at 15 m: it lands fewer than the carbine.
   - *No faster killer.* Sights up at 10 m, the time from the first shot to 100 damage is within 15% of the
     carbine's.
   - *It is slow to bring up.* Sights up and drawn each take at least 1.7 times the carbine's time.
   - *The view comes back* after 200 rounds, as the script already asks of every weapon.
   - *The other four weapons* print the numbers they print today.
2. **`node scripts/sim-test.mjs` exits 0**, with these added: some bots carry the machine gun and none the
   submachine gun; no bot fires more rounds in a burst than its skill allows; a bot with an empty belt does not
   fire for 6.5 s; the course's line for key 2 names the machine gun.
3. **On the bench** (`npx vite --port 5177`), every picture opened: `vm-lab.mjs out.jpg views lmg` shows the
   parts of point 4, the sight on the feed cover and both hands on the gun; `strip lmg reload` shows the six
   steps with no hand passing through the gun and the sight lifting with the cover; `aim-lab.mjs sights` has
   its sight on the screen's centre, and what `lag` prints does not grow as the view turns faster.
4. **In a match**, by script: with the gun in hand `play-test` prints `errors: 0` on Drydock and on Ropewalk, and
   the picture shows the readout of 200 inside its place. `node scripts/reload-test.mjs <url> lmg` prints
   `reload ok`: the measured reload is 6.5 s and its six steps sound in order. A reload ended at 3 s by changing
   weapon leaves the count as it was, and the next reload takes the full 6.5 s. With an empty belt and no spare
   rounds the trigger clicks and no reload starts. Pressing reload on a full belt, or again during a reload,
   does nothing.
5. **Nothing else moved.** `net-test` passes (the server knows the gun's rate and refuses more); `shot-test`
   prints `shots ok`; `keys-test` prints `keys ok`; `death-strip.mjs - trials=40` gives 0 odd deaths, now and
   then 1.
6. **By hand, the owner**, one match on the Mac: from a crouch one belt keeps a corridor of Drydock shut; with
   the sight up, bursts of three to five hit a soldier at 40 m about as the carbine does; the reload feels long
   enough to want cover first; running with it from the hip at close range loses to a bot's carbine more often
   than not; it looks and sounds like a machine gun and like no other weapon here.

## Not in this slice

A choice of weapons before a match; a bipod that is set down, lying prone, resting on cover (slice
`prone-and-rest`); an overheating barrel; tracer rounds; bullets through walls; an effect on the screen of
whoever is fired at; walking slower with a heavy weapon; a third-person model of its own for the soldier who
carries it.
