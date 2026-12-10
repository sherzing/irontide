# Lying down: spec

status: draft 2026-12-07, split from [lying down and resting a weapon](../prone-and-rest/spec.md) (D-172). Settled
in that slice's first round (D-108): the purpose, the turning, the room, the key, the looks and how it is judged.
Open: the numbers (**Q1**) · bead irontide-016 · the [intent](intent.md) · needs
[resting a weapon](../rest-weapon/spec.md), which is built first

## Words

- **Lying**: flat on the front, the weapon forward. **Crawl**: moving while lying.
- **Body line**: the direction a lying body points, from the feet to the head.
- **Arc**: how far the view turns to either side before the body has to turn.

## What changes

1. **The trade in numbers** (**Q1**; [numbers.md](../prone-and-rest/numbers.md) says what they do in rounds that
   land). Standing and crouched are as today.

   | | Standing | Crouched | Lying |
   | --- | --- | --- | --- |
   | Eye above the ground | 1.62 m | 1.05 m | 0.32 m |
   | Height of the body | 1.8 m | 1.25 m | 0.45 m |
   | Fastest move | 4.6 m/s, sprint 6.7 | 2.3 m/s | 0.9 m/s |
   | Spread times | 1 | 0.75 | 0.55 |
   | Kick times | 1 | 0.85 | 0.6 |
   | The view turns freely | all round | all round | 45° to each side |
   | Look up, look down | 86°, 86° | 86°, 86° | 40°, 15° |
   | Getting there | | at once | 0.7 s down, 1.0 s up |

2. **Lying down** is an action of its own, "Lie down". Z and X are its two keys by default: either does the
   same, and Controls moves it to any key or mouse button. One press goes down, the next gets up; nothing is
   held. Lying, Crouch rises to a crouch and Jump stands up. No shot, no sights and no new reload during the
   0.7 s down or the 1.0 s up; a reload already running goes on. It is refused in the air, in a slide and above
   walking speed: there is no dive.
3. **Room.** A lying body is 1.8 m long and 0.6 m wide, along the view at the moment of the press. It needs
   ground of one height under all of it, to within 15 cm: not stairs, not across a kerb. Where it does not fit,
   the player stays up and a line says "No room to lie down here". Under something lower than a crouch, getting
   up is refused, as standing up from a crouch is today.
4. **Crawling** is 0.9 m/s in every direction. A crawl that would push any part of the body into a solid, or
   onto ground more than 15 cm higher or lower, stops there. No sprint, jump, lean or slide.
5. **Turning.** The view moves freely up to 45° to either side of the body line. Pushed further, the body turns
   after it at 90° a second at most, and the view waits for it: a half turn takes 1.5 s. A turn that would
   swing the legs into a solid stops, and the view with it.
6. **Hits.** What a shot hits follows the lying body: the head at the front, 0.3 m up, the trunk behind it, the
   legs along the body line. This holds for a player's shots and for a bot's. Cover 0.45 m high hides the body
   from the front.
7. **What others see**: the soldier bent into a lying pose by code, the weapon forward, going down and getting
   up in the times of point 1. A crawl moves the arms and legs a little; it is not a film. The name stands
   0.8 m over him. A soldier killed lying falls from that pose.
8. **Bots** see a lying player by the head and the trunk where they are, and aim there. They do not lie down.
9. **The ground is a rest.** Lying with the machine gun or the marksman's rifle and the sights up, the bipod
   stands on the ground: rested, by the rules and numbers of that slice. From then a crouch in the open gives
   the machine gun what it gives every weapon, and its stand-in ends.
10. **Online.** The stance and the body line travel with a player's state, as the lean does. The server judges a
    hit on a lying player by the lying body.
11. **Everything that lists the controls or the stances** names it: the Controls panel, the README, the shot
    record's line ("lying").

Code: `shared/collision.js` (the lying body, its room, hits on it, the flags); `shared/weapons.js` (the factors);
`shared/sim.js` and `shared/bots.js` (sight and aim at a lying player); `client/src/game.js` (the stance, the
arc, the crawl); `client/src/characters.js` (the pose, the hit capsules' reach); `client/src/binds.js`;
`client/src/hud.js`; a new `scripts/stance-test.mjs`; `scripts/ballistics.mjs`, `scripts/aim-lab.mjs`,
`scripts/sim-test.mjs`.

## Acceptance

1. **`node scripts/ballistics.mjs` exits 0** and prints, for the carbine, the machine gun and the marksman's
   rifle, what 30 rounds in one pull land at 40 m and at 80 m in each stance. It fails unless each stance lands
   at least as many as the one before it (standing, crouched, lying, rested).
2. **`node scripts/sim-test.mjs` exits 0**, with these added: a bot sees and hits a lying player in the open; it
   neither sees nor hits one lying behind a crate 0.47 m high, whom it would see crouched; a shot at where the
   legs lie hits the legs; a shot 0.5 m above a lying back misses; the server refuses a hit on a lying player
   through that crate and takes one over it.
3. **`node scripts/stance-test.mjs` prints `stance ok`**, with real key presses in a browser:
   - *Down and up.* The eye is at 0.32 m after 0.7 s; with Fire held all the way down no shot leaves; up takes
     1.0 s.
   - *Twice.* A second press on the way down changes nothing. Ten presses lying get up once.
   - *No room.* Facing a wall 1 m away, on stairs and across a kerb: the player stays up and the line shows.
     Lying under a low solid, getting up is refused.
   - *Half-way.* Killed on the way down, the body falls from where it was. Changing weapon, reloading and the
     pause screen leave a lying player lying.
   - *The arc.* A view moved 40° leaves the body line where it was. A view moved 120° arrives no sooner than
     0.8 s later. With a wall beside the legs the turn stops at it.
   - *Crawl.* 0.9 m/s on flat ground; it stops at a kerb and at a wall.
   - *A rest on the ground.* Lying with the machine gun and the sights up: rested.
   - *Seen by others.* A second player's browser shows the first one lying, on the same body line.
4. **On the bench**, every picture opened: `aim-lab.mjs volumes` with lying and crawling added covers the drawn
   soldier as well as it does crouched, to within 5 points; a new `aim-lab.mjs prone out.jpg` fails when head
   and view are more than 6 cm apart or a joint is under the floor, also with the view 45° off the body line.
5. **Nothing else moved.** `net-test` passes; `keys-test` prints `keys ok` with the new action assigned and
   kept; `shot-test` prints `shots ok`; `play-test` prints `errors: 0` on Drydock and Ropewalk;
   `death-strip.mjs - trials=40` gives 0 odd deaths, now and then 1, and a death from lying comes to rest.
6. **By hand, the owner.** At the end of a long lane, hits at 60 to 80 m come more easily lying than crouched; a
   bot coming from the side wins before the view reaches it; dropping to the ground in a close fight loses; in
   a second window the lying soldier looks like a soldier lying down.

## Not in this slice

Bots that lie down; a dive from a sprint, a roll, lying on the back; changes to the levels; a lesson in the
training course.
