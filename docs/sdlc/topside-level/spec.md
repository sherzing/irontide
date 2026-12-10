# Topside: spec

status: done 2026-12-10 (D-187) · accepted 2026-12-07 (D-171): the owner's word to build it; the place and its size were the owner's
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
3. **Ways.** At least five between the cellar and the main floor: two stair towers 1.6 m wide between plate
   walls (a rail's solid left the bots' grid too little of the width: D-176), a ramp, a hatch that is a way down
   only, and an open stair along the outside at each end that is quick and in everyone's sight. Two up to the
   helideck.
4. **Openings.** At least four: a well through the middle of both floors, the hatch, and the edges. And
   grating, which holds a soldier and stops neither a look nor a bullet (as the railings do today), for players
   and bots alike: a gallery along the main floor's south edge and four bays of the main floor over the cellar
   floor's lanes. The bays came with the build: without them the two large floors hardly fought each other
   (D-176).
5. **Falling.** Off the platform is into the water and counts as a fall does today: down, and nobody's point.
   From one floor to the next costs nothing. The rim has a rail 1.1 m high, which stops a walk and not a jump:
   who jumps over it is in the water.
6. **Capture the flag** (D-125). One base on the cellar floor, one on the main floor, at opposite ends;
   the sides swap bases with every new match. Deathmatch and team deathmatch start soldiers on both large
   floors.
7. **Sabotage.** Two sites, A and B, placed by `node scripts/sites.mjs topside` and its rules: A on the cellar
   floor in the corner by the boat landing, B on the main floor between the cabins and the mud logger's unit,
   26 m apart (D-176). A level without sites would play team deathmatch in a Sabotage room and not say so.
8. **Dangerous goods.** What a drilling platform keeps that goes off when shot: gas cylinders, drums of fuel.
   Placed by the rules of `node scripts/hazards.mjs topside`.

9. **The looks** (stage 3, built 2026-12-09, D-181). She is the *Kestrel Deep*, a platform on four columns over
   two pontoons, in the yard's fitting-out basin: the quay with its cranes, sheds and a ship in for repair to the
   north and west, breakwaters and open water to the south and east, where the morning sun stands. The looks
   fill the blocks the plan was played with and move none. Each floor is known by its ground: chequer plate in
   the cellar, a dull green-grey coat on the main floor, the helideck green with its ring and H. Yellow is what a
   hand holds or a foot may trip on: rails, toe boards, step edges, door frames. The blocks are houses of sheet
   with their names (mud pits, pump rooms, switchboards, drawworks, the driller's cabin, the mud logger's unit),
   the racks hold pipe, the derrick stands over the well with the riser and its stack through both floors, and
   the crane's boom lies out over the west rack. Nothing drawn comes within a stride of a rail at a floor's
   height.

Code: a new `shared/levels/topside.js` with its dressing (`client/src/dressing-rig.js`);
`shared/levels/index.js` and wherever levels are listed.

## Stages

1. The blockout with all checks of the sim. 2. The owner plays it. 3. The looks, and with them `look-test` and
`rate-test` of the acceptance: a blockout has no look to keep, and its frame rate is not the level's.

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
   prints `look ok`. Every picture opened. *The looks move no solid:* `node scripts/solids.mjs topside
   vs=<the blockout>` prints `same`.
4. **Frame rate.** On the PC with the UHD Graphics 770, `rate-test` on the level holds 58 frames a second.
   (Measured dressed: 59.0, drawn at 73 to 81% of its size, as Highrise is; the blockout held 90 to 100%.)
5. **The owner plays** the blockout with bots and says whether the plan stands; then the finished level.

## Not in this slice

Ladders, lifts, ropes, slopes. Damage from a fall. Water one can swim in.
