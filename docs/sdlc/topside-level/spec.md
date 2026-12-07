# Topside: spec

status: accepted 2026-12-07 (D-171): the owner's word to build it; the place and its size were the owner's
already (D-117). Worked in with the acceptance, assumed: points 7 and 8, Sabotage and dangerous goods, which
shipped since the draft · bead irontide-ctv · the [intent](intent.md) · stands on [floors](../floors/spec.md)

## Words

**Floor**, **way** as in the floors slice; **opening**, **blockout** as in the high-rise's spec.

## What changes

1. **The place.** Topside: a drilling platform in the yard's basin for a refit, three floors over the water.
   The **cellar floor**: pumps and pipes, low and close. The **main floor**: pipe racks, a crane's foot, cabins,
   long lines. The **helideck** on the cabins' roof: small, and the high ground.
2. **The size.** About 50 by 36 m on the plan, the main floor 3.6 m above the cellar floor and the helideck
   3.4 m above that. It suits 4 to 12 players.
3. **Ways.** At least five between the cellar and the main floor: two stair towers 1.6 m wide with rails, a
   ramp, a hatch that is a way down only, and an open stair along the outside that is quick and in everyone's
   sight. Two up to the helideck.
4. **Openings.** At least four: a well through the middle of both floors, a walkway of grating that holds a
   soldier and stops neither a look nor a bullet (as the railings do today), the hatch, and the edges.
5. **Falling.** Off the platform is into the water and counts as a fall does today: down, and nobody's point.
   From one floor to the next costs nothing.
6. **Capture the flag** (D-125). One base on the cellar floor, one on the main floor, at opposite ends;
   the sides swap bases with every new match. Deathmatch and team deathmatch start soldiers on both large
   floors.
7. **Sabotage.** Two sites, A and B, placed by `node scripts/sites.mjs topside` and its rules. A level
   without sites would play team deathmatch in a Sabotage room and not say so.
8. **Dangerous goods.** What a drilling platform keeps that goes off when shot: gas cylinders, drums of fuel.
   Placed by the rules of `node scripts/hazards.mjs topside`.

Code: a new `shared/levels/topside.js` with its dressing; `shared/levels/index.js` and wherever levels are
listed.

## Stages

1. The blockout with all checks of the sim. 2. The owner plays it. 3. The looks.

## Acceptance

1. **`node scripts/sim-test.mjs` exits 0**, with these added for the level:
   - *The plan.* At least five ways and four openings (printed); the cellar floor has at least 30% of the
     walkable area and the main floor at least 40%; no spawn point within 2 m of an edge.
   - *The bots.* A seeded deathmatch of ten minutes with 10: more kills than players; bots spend at least 20% of
     their time on each of the two large floors and some on the helideck; at least 1 kill in 10 is between
     floors.
   - *The edge.* A soldier who walks off the platform is down by a fall, and nobody's score moves.
   - *The bases.* Eighty seeded capture-the-flag matches with 10 (twenty tell too little, as the high-rise
     showed): each base takes 40 to 60% of all captures (printed), and every match sees a take.
   - *Sabotage and dangerous goods.* The level's two sites keep the rules sim-test holds every level's sites
     to, and ten seeded bot matches keep its marks; `hazards.mjs topside` exits 0.
2. **`node scripts/floor-test.mjs`** ends with `floor ok` with the level included, and its perch list is empty.
3. **The browser.** `play-test` on the level: `errors: 0`. `level-map topside`: one plan a floor. `look-test`
   prints `look ok`. Every picture opened.
4. **Frame rate.** On the PC with the UHD Graphics 770, `rate-test` on the level holds 58 frames a second.
5. **The owner plays** the blockout with bots and says whether the plan stands; then the finished level.

## Not in this slice

Ladders, lifts, ropes, slopes. Damage from a fall. Water one can swim in.
