# Resting a weapon: spec

status: draft 2026-12-07, split from [lying down and resting a weapon](../prone-and-rest/spec.md) (D-172). Settled
in that slice's first round: no key, the two weapons with a bipod, built before lying (D-108, D-109). Open: the
numbers (**Q1**) and the machine gun crouched in the open (**Q2**) · bead irontide-t34 · the [intent](intent.md)

## Words

- **A rest**: the top of a solid a bipod can stand on. **Rested**: the bipod stands on one.
- **Arc**: how far the view turns to either side before the bipod lifts.

## What changes

1. **Who rests.** The machine gun and the marksman's rifle. The rifle is exact from any stance, so on it a rest
   shows and changes nothing a script can measure.
2. **When.** No key and nothing to hold. The bipod sets itself when the player has the sights up, has not moved
   for 0.3 s, and a rest is there: the top of a solid within 0.8 m in front, 0.70 to 1.57 m over the floor,
   crouched or standing alike. **The weapon goes onto the top and the view with it**, 0.28 m over the top and
   never over a standing soldier's eye: a crouched soldier comes up to it, a standing one comes down. So a
   level shot clears the rest. (D-182. The rule before had a stretch of heights for each stance and left the
   view where the stance had it: knelt behind a hide of 1.1 m the owner saw no rest and shot into the hide, and
   standing the bipod stood on nothing half a metre under the view. D-180 for the rule before that.)
3. **The numbers** (**Q1**; [numbers.md](../prone-and-rest/numbers.md) says what they do in rounds that land).

   | | Standing | Crouched | Rested |
   | --- | --- | --- | --- |
   | Spread times | 1 | 0.75 | 0.4 |
   | Kick times | 1 | 0.85 | 0.4 |
   | The view turns freely | all round | all round | 30° to each side |
   | Look up, look down | 86°, 86° | 86°, 86° | 25°, 20° |
   | Getting there | | at once | 0.3 s standing still |

   Rested takes the place of the stance's two factors, it does not multiply them. A held belt of 200 at 40 m
   lands 24 standing, 68 from today's crouch and 122 rested. These are where the tuning starts; a number that
   moves is noted in `decided.md`.
4. **Losing it.** A step, or turning past the arc, lifts the bipod at once. It sets again after 0.3 s of standing
   still.
5. **It shows.** The view settles onto the top with a dip and a click; the bipod's legs come down and spread,
   their ends in sight at both sides of the weapon; a badge under the sight says "bipod set", and a mark by
   the round count "rested". (With the sights up the weapon's own body hides most of a leg: the badge is what
   the eye finds first.)
6. **The machine gun in a crouch** (**Q2**). Crouched or standing behind cover with the bipod on it is rested:
   the steadiest the gun gets. A crouch in the open keeps today's stand-in (spread times 0.5, kick times 0.6),
   for good unless lying down is built: only then has the bipod a place to stand in the open.
7. **Online.** "Rested" travels with a player's state, as the lean does. The server takes it as it takes a
   position.
8. **Everything that lists the stances** names it: the README, the shot record's line ("rested").

Code: `shared/weapons.js` (the factors); `client/src/game.js` (finding a rest, the arc);
`client/src/viewmodel.js` (the bipod's legs); `client/src/hud.js`; `shared/collision.js` (the flag); a new
`scripts/rest-test.mjs` and `scripts/level-rests.mjs`; `scripts/ballistics.mjs`.

## Acceptance

1. **`node scripts/ballistics.mjs` exits 0** and prints, for the machine gun and the marksman's rifle, what 30
   rounds in one pull land at 40 m and at 80 m standing, crouched and rested. It fails unless: rested lands at
   least as many as crouched; the machine gun rested lands at least 120 of 200 at 40 m; a weapon without a
   bipod prints the same rested as not.
2. **`node scripts/rest-test.mjs` prints `rest ok`**, with real key presses in a browser:
   - *On cover.* Crouched behind a barrier 0.83 m high with the machine gun: rested 0.3 s after the sights are
     up. One step, or a turn of 35°, and it is not; 0.3 s still, and it is again.
   - *Not wanted.* Without the sights up: never. Walking past the barrier with the sights up: never.
   - *No bipod.* With the carbine: never.
   - *Height.* Behind a hide 1.1 m high, crouched: before the sights are up a shot would hit the hide; rested,
     the view is 0.28 m over it and nothing is in a shot's way. Standing behind it: rested, the view at the
     same height. Standing behind the barrier: rested, the view down at the weapon. The sights down: the view
     back at the stance's. Behind a top over the eye: never.
   - *Half-way.* Changing weapon or reloading lifts the bipod; the pause screen leaves it; a rested player who
     is killed falls as any other.
   - *Seen by others.* A second player's browser gets "rested" with the first one's state.
3. **How much of a level it reaches.** `node scripts/level-rests.mjs <level>` prints how many places offer a rest
   crouched and standing, and how many of them look down 40 m or more. It never fails; it is the number the
   owner's judgement starts from.
4. **Nothing else moved.** `sim-test` passes, and holds the rule to its heights: one stretch for either stance
   with nothing left out, the view over the top at every height of it, and a level shot that clears the rest. `net-
   test` passes; `shot-test` prints `shots ok`; `play-test` prints `errors: 0` on Drydock and Ropewalk; the machine
   gun crouched in the open prints today's numbers.
5. **By hand, the owner.** On Drydock: the machine gun rested on a barrier keeps a held belt on a doorway 40 m
   away; one step loses the rest; it never sets when it is not wanted. Then the owner says whether
   [lying down](../lying-down/intent.md) is built.

## Open, found in the prototype

- **Q3: what the others see.** A rested soldier's view is between a crouched one's and a standing one's. The
  others are shown the nearer of the two poses (crouched under 1.33 m), so his head is up to 0.3 m off where
  his view is. A pose of its own, bent to the rest, would close that; the lean has one (`LEAN_POSE`).
- **Q4: without the sights.** The rest needs the sights up, and with them up the weapon hides its legs. Should a
  rested weapon stay rested when the sights go down, so that it is seen standing there?

## Not in this slice

Lying down, and the ground as a rest. Bots that rest a weapon. A rest against a wall's side or for a weapon
without a bipod. Changes to the levels. A lesson in the training course.
