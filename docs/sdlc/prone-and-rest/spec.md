# Lying down and resting a weapon: spec

status: split 2026-12-07 on the owner's word (D-172) into [resting a weapon](../rest-weapon/spec.md) and
[lying down](../lying-down/spec.md), never accepted as one; kept as history, and not edited again. Before the
split: a draft, the grill's first round answered (2026-12-02, D-108 to D-110), open in the second the numbers
(**Q11**) and the machine gun in a crouch (**Q12**) · beads irontide-t34, irontide-016

## Words

- **Lying**: flat on the front, the weapon forward. **Crawl**: moving while lying.
- **Body line**: the direction a lying body points, from the feet to the head.
- **Arc**: how far the view turns to either side before something else has to give.
- **A rest**: a surface a bipod can stand on. **Rested**: the bipod stands on one.

## What changes

1. **The trade in numbers** (**Q11**; `numbers.md` says what they do in rounds that land). Standing and crouched
   are as today *(`shared/collision.js`, `game.js`)*.

   | | Standing | Crouched | Lying | Rested |
   | --- | --- | --- | --- | --- |
   | Eye above the ground | 1.62 m | 1.05 m | 0.32 m | as the stance |
   | Height of the body | 1.8 m | 1.25 m | 0.45 m | as the stance |
   | Fastest move | 4.6 m/s, sprint 6.7 | 2.3 m/s | 0.9 m/s | none: a step lifts the bipod |
   | Spread times | 1 | 0.75 | 0.55 | 0.4 |
   | Kick times | 1 | 0.85 | 0.6 | 0.4 |
   | The view turns freely | all round | all round | 45° to each side | 30° to each side |
   | Look up, look down | 86°, 86° | 86°, 86° | 40°, 15° | 25°, 20° |
   | Getting there | | at once | 0.7 s down, 1.0 s up | 0.3 s standing still |

   Rested takes the place of the stance's two factors, it does not multiply them. These are where the tuning
   starts; a number that moves is noted in `decided.md`.
2. **Lying down** is an action of its own, "Lie down". Z and X are its two keys by default: either does the
   same, and Controls moves it to any key or mouse button. One press goes down, the next gets up; nothing is
   held. Resting has no key at all (point 9). Lying, Crouch rises to a crouch and Jump stands up. No shot, no sights and
   no new reload during the 0.7 s down or the 1.0 s up; a reload already running goes on. It is refused in the
   air, in a slide and above walking speed: there is no dive.
3. **Room.** A lying body is 1.8 m long and 0.6 m wide, along the view at the moment of the press. It
   needs ground of one height under all of it, to within 15 cm: not stairs, not across a kerb. Where it does not
   fit, the player stays up and a line says "No room to lie down here". Under something lower than a crouch,
   getting up is refused, as standing up from a crouch is today.
4. **Crawling** is 0.9 m/s in every direction. A crawl that would push any part of the body into a solid, or
   onto ground more than 15 cm higher or lower, stops there. No sprint, jump, lean or slide.
5. **Turning.** The view moves freely up to 45° to either side of the body line. Pushed further, the
   body turns after it at 90° a second at most, and the view waits for it: a half turn takes 1.5 s. A turn that
   would swing the legs into a solid stops, and the view with it.
6. **Hits.** What a shot hits follows the lying body: the head at the front, 0.3 m up, the trunk behind it, the
   legs along the body line. This holds for a player's shots and for a bot's. Cover 0.45 m high hides the body
   from the front.
7. **What others see**: the soldier bent into a lying pose by code, the weapon forward, going down and
   getting up in the times of point 1. A crawl moves the arms and legs a little; it is not a film. The name
   stands 0.8 m over him. A soldier killed lying falls from that pose.
8. **Bots** see a lying player by the head and the trunk where they are, and aim there. They do not lie down.
9. **Resting**, for the machine gun and the marksman's rifle. No key and nothing to hold: the bipod sets itself
   when the player has the sights up, has not moved for 0.3 s, and a rest is there. The rifle is exact from any
   stance, so a rest shows on it and changes nothing a script can measure. Lying, the ground is the rest.
   Crouched or standing, it is the top of a solid 5 to 35 cm below the eye and within 0.8 m in front. Rested
   shows: the bipod's legs stand on the surface, and a mark by the round count says so. A step, or turning past
   the arc, lifts the bipod at once; it sets again after 0.3 s of standing still.
10. **The machine gun** (**Q12**). The owner: "if it can be supported crouched then it would keep the bonus (that
    is what the bipod is for)". So its steadiness belongs to the bipod standing on something. From stage 1,
    crouched or standing behind cover with the bipod on it is rested: the steadiest it gets. A crouch in the
    open keeps today's stand-in (spread and kick times 0.5 and 0.6) until lying is built, because only then
    has the bipod a place to stand in the open: the ground. From then a crouch gives the gun what it gives
    every weapon. If lying is never built, the stand-in stays.
11. **Online.** The stance, the body line and "rested" travel with a player's state, as the lean does. The
    server takes them as it takes a position, and judges a hit on a lying player by the lying body.
12. **Everything that lists the controls or the stances** names it: the Controls panel, the README, the shot
    record's line ("lying", "rested").

Code: `shared/collision.js` (the lying body, its room, hits on it, the flags); `shared/weapons.js` (the factors);
`shared/sim.js` and `shared/bots.js` (sight and aim at a lying player); `client/src/game.js` (the stance, the
arc, the crawl, finding a rest); `client/src/characters.js` (the pose, the hit capsules' reach);
`client/src/viewmodel.js` (the bipod's legs); `client/src/binds.js`; `client/src/hud.js`; a new
`scripts/stance-test.mjs`; `scripts/ballistics.mjs`, `scripts/aim-lab.mjs`, `scripts/sim-test.mjs`.

## Stages

- **Stage 1, resting on cover**: point 9 for a crouched or standing player, and the parts of 11 and 12 it
  needs. Then the owner judges it in a match and says whether stage 2 is built.
- **Stage 2, lying**: everything else.

## Acceptance

1. **`node scripts/ballistics.mjs` exits 0** and prints, for the carbine, the machine gun and the marksman's
   rifle, what 30 rounds in one pull land at 40 m and at 80 m in each stance. It fails unless: each stance lands
   at least as many as the one before it (standing, crouched, lying, rested); the machine gun rested lands at
   least 120 of 200 at 40 m; a weapon without a bipod prints the same rested as not.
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
   - *A rest on cover.* Crouched behind a barrier 0.83 m high with the machine gun: rested 0.3 s after the
     sights are up. One step, or a turn of 35°, and it is not. With the carbine: never. Behind a top 1.5 m
     high: not crouched, but standing.
   - *A rest on the ground.* Lying with the machine gun and the sights up: rested.
   - *Seen by others.* A second player's browser shows the first one lying, on the same body line.
4. **On the bench**, every picture opened: `aim-lab.mjs volumes` with lying and crawling added covers the drawn
   soldier as well as it does crouched, to within 5 points; a new `aim-lab.mjs prone out.jpg` fails when head
   and view are more than 6 cm apart or a joint is under the floor, also with the view 45° off the body line.
5. **How much of a level it reaches.** A new `node scripts/level-rests.mjs <level>` prints how many places
   offer a rest crouched and standing, and how many of them look down 40 m or more. It never fails; it is the
   number the owner's judgement starts from.
6. **Nothing else moved.** `net-test` passes; `keys-test` prints `keys ok` with the new action assigned and
   kept; `shot-test` prints `shots ok`; `play-test` prints `errors: 0` on Drydock and Ropewalk;
   `death-strip.mjs - trials=40` gives 0 odd deaths, now and then 1, and a death from lying comes to rest.
7. **By hand, the owner.** After stage 1, on Drydock: the machine gun rested on a barrier keeps a held belt on a
   doorway 40 m away; one step loses the rest; it never sets when it is not wanted. After stage 2: at the end
   of a long lane, hits at 60 to 80 m come more easily lying than crouched; a bot coming from the side wins
   before the view reaches it; dropping to the ground in a close fight loses; in a second window the lying
   soldier looks like a soldier lying down.

## Not in this slice

Bots that lie down or rest a weapon; a dive from a sprint, a roll, lying on the back; a rest against a wall's
side or for a weapon without a bipod; changes to the levels; a lesson in the training course.
