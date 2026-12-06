# The high-rise: spec

status: accepted 2026-12-03: the owner answered the grill's three points (D-126) · changed 2026-12-05 with the
build of the blockout (D-143): the scaffolds, the upper floor's rooms, where the upper stand is, and three of the
bots' measures · changed 2026-12-05 by the owner after playing it (D-147): a net round every floor, nobody falls
off the map; a wide ramp between each two floors to fight on · changed 2026-12-05 by the owner (D-149): open
floors, with few things standing about · stage 3, the looks, built 2026-12-05 (D-150) · named Highrise 2026-12-05 (D-157) · the owner played the finished level 2026-12-06: "highrise is good, ship it" (D-162); stage 4, the
frame rate with twenty soldiers, is still to do · bead irontide-r6g · needs
[floors](../floors/spec.md)

## Words

- **Highrise** — the level's name (the owner's choice, D-157). It was built under the working name Slipform: a
  slipform is the moving mould a tower's concrete core is cast in, and the one on its deck keeps that word.
- **Floor**, **way** — as in the floors slice. **Opening** — a place where one floor sees another: a hole in a
  slab, a stair's well, an edge.
- **Blockout** — the level in plain blocks, with everything that can be touched and nothing that is only looks.

## What changes

1. **The place.** The port authority's new tower on the quay, built up to its twelfth floor: a concrete
   frame of slabs and columns with no outer walls yet, a core with two stair shafts, a tower crane's mast
   through a hole in every slab, a builder's hoist that stands still, scaffolding on two faces. The level is
   three floors high up in it, and the working deck above them where the next slab is being made. The harbour
   and the other levels' yards lie far below.
2. **The size.** Each floor about 44 by 30 m, 4 m above the one below. The working deck covers a third
   of the plan and is the high ground: formwork, bundles of steel, the slipform itself. It suits 12 to 20
   players and is made for 16 to 20.
3. **The floors differ, and all are open** (the owner, D-149: "There is a lot of clutter ... a bit more open
   spaces, which makes it a bit more playable"). The lowest is furthest along: at each end a hall of built walls,
   the base's, open to the floor at its two inner corners and by a door in each side; round the halls the floor
   is one space from end to end. The middle one is one slab: columns, long lines across it, and the two wide ramps
   (one comes up through it, one stands on it). The upper one has the lowest one's plan again, as formwork 2.4 m
   high and open above, with the working deck over its middle: the two bases are left and reached the same way.
   A hoarding stands across each end of every floor. What stands about is little, twelve stacks in all where the
   first plan had 33, and each is somebody's cover: in the halls, and by the heads and feet of the wide ramps.
4. **Ways.** Between each two floors at least five:
   - a ramp 5 m wide and 10 m long beside the core, to fight on: a whole side goes up it abreast and is seen
     along it, two formwork panels stand across it as cover, and the floor above looks down on its upper part
     over a rail. The reference for it is the wide ramp of a well-known tower map, taken for what it does, not
     for its plan: a way that is a fight's ground, flanked by narrow ways and overlooked from above;
   - the two stair shafts in the core, 1.4 m wide, between walls, each flight a whole floor long: safe from the
     sides, a trap from above;
   - an open stair of steel on the slab's edge, the net on its outer side;
   - a narrow ramp of planks through a hole in the slab, walked as fine steps;
   - on the two scaffolded faces, the scaffold's own stairs outside the frame, in sight of half the level.

   Two ways lead up to the working deck. What joins the lowest and the middle floor at one place joins the
   middle and the upper one at the place half way round the plan: each side has the same ways to the middle.
5. **Openings.** At least six: the crane's hole through every slab, a wide well in the middle floor that the
   upper floor looks down into, the stairs' wells and the wide ramps' holes. Where someone can drop, the floor below
   is clear for four metres or what stands there reaches the slab: a top to land on would hold them for good.
6. **The edge.** A net hangs round every floor and round the working deck, 2.8 m high above the floor it guards:
   nobody leaves the map, by walking or by a jump (the owner, D-147: "a net to make it look like a construction
   side, but you can't really fall outside of the map"). Looks, daylight and bullets pass it. On the two
   scaffolded faces it hangs outside the scaffold, whose decks lie level with each floor. Inside, a drop from
   one floor to the next costs nothing. The net is drawn as a debris net, green and see-through, hemmed and tied
   at every slab.
7. **Capture the flag** (D-125). BLUE's base is on the lowest floor, RED's on the upper one, at
   opposite ends of the plan; the middle floor is where they meet. The sides swap bases with every new match.
   The upper stand is 1.5 m nearer the middle than the lower one: whoever holds the upper floor is down
   through a hole in seconds, and the other side climbs.
8. **Deathmatch and team deathmatch.** Soldiers start on all three floors; in team deathmatch each side has
   places on every floor, apart from the other's.
9. **Twenty soldiers.** If the frame rate needs it, a soldier's parts (body, visor, kit, weapon: six to seven
   pieces today) are joined into fewer pieces.

Code: a new `shared/levels/highrise.js` with its dressing; `shared/levels/index.js` and wherever levels are
listed; `shared/sim.js` (a level may start a mode with bases elsewhere than team deathmatch: `base1`, `base2`);
`shared/bots.js` (a bot shoots at a head when only the head shows, and goes round when the floor ends before
it); `scripts/storeys.mjs`; `client/src/characters.js` and `crewkit.js` only if point 9 is needed.

10. **The looks** (stage 3, D-150). What stops a soldier is unchanged; what is drawn is new.
    - *The view.* Sixty metres down lie the quay, container yards, four ship-to-shore cranes, two ships at the
      quay and one at anchor, breakwaters and the harbour to the north, the town with three towers to the south.
      The haze lies on the port; up here the air is clear.
    - *The frame.* Slabs with board-marked undersides; the core's walls and stairs in concrete; the halls on the
      lowest floor in blockwork; formwork panels in steel frames on the upper floor, the ramps and the deck; ply
      on the wide ramps, their steps edged in yellow.
    - *The site.* A lattice tower crane through the middle, its jib eighteen metres over the deck with a load on
      the hook; a builder's hoist on the north face; scaffold tubes on the two short faces; guard rails as tubes
      with a toe board and a mesh panel; starter bars on the column stubs; the slipform's yokes and the wall's
      steel on the deck, with reinforcement laid out on two quarters of it; strings of site lamps under the
      slabs, which glow and are not lights.
    - *Finding one's way.* A hoarding's band is green at the west end and yellow at the east end (not a side's
      colour: the sides change ends), and each hoarding and the core say the floor: 12, 13, 14.
    - *The light.* A sun at 33° from the south-west, low enough to reach across the slabs; a floor under a slab
      does not take the blue of the sky overhead.
    - *The sound.* Wind in gusts, and the sea far off.

## Stages

1. The blockout: floors, ways, openings, bases, spawn points; all checks of the sim. 2. The owner plays it.
3. The looks, the light, the sound of height. 4. Frame rate with twenty soldiers.

## Acceptance

1. **`node scripts/sim-test.mjs` exits 0**, with these added for the level:
   - *The plan* (`node scripts/storeys.mjs`). At least five ways between each two floors and six openings
     (printed); each of the three floors has at least 25% of the walkable area; no spawn point within 2 m of a
     fall that kills or in sight of the other side's; no place where a soldier fits and no bot finds a way.
   - *Open floors.* The mean free line along each of the three floors at chest height, from places 2 m apart
     and eight ways, is 8 m at the least (printed; the first plan had 6.4, 8.8 and 7.4 m, this one 8.6, 9.6
     and 9.6).
   - *The stairs.* From the head of every stair its foot is in sight, and from its foot the head. Between each
     two of the three floors one way is at least 3.5 m wide as bots walk it (a ramp built 5 m wide).
   - *The bots.* A seeded deathmatch of ten minutes with 18: more kills than players; bots spend at least 15% of
     their time on each floor; at least 1 kill in 10 is between floors (the two half a storey apart or more; it
     was 1 in 8 until the floors were opened, D-149: more kills since, and the more are on one floor);
     no bot stands for 10 s with nobody in sight; some kills have the shooter or the one hit on a wide way
     (17 of 378 in the seeded match).
   - *The edge.* From every face of every floor and of the deck a soldier runs outwards for 3 s, jumping all the
     way (74 runs): afterwards he is alive and stands no lower than the lowest floor.
   - *The bases.* Eighty seeded capture-the-flag matches with 18: each base takes 40 to 60% of all captures
     (printed), and every match sees a take. Eighty, since twenty tell too little: on one and the same plan four
     twenties gave the lower base 58, 62, 40 and 49% (D-159).
   - *Walks.* On foot, each side needs the same time to the middle floor's middle, give or take 2 s (printed).
2. **`node scripts/floor-test.mjs`** ends with `floor ok` with the level included, and its perch list is empty.
3. **`node scripts/level-lines.mjs highrise`**: no line from one base to the other.
4. **The browser.** `play-test` with `?auto=dm&bots=17&level=highrise`: `errors: 0`. `level-map highrise`: one
   plan a floor. `look-test` prints `look ok` for the levels that have a reference; the tower gets its own once
   the owner has accepted its sheet (UHD 770 beside High). Every picture opened.
5. **Frame rate.** On the PC with the UHD Graphics 770, `rate-test` on the level with twenty soldiers holds 58
   frames a second; the number of soldiers in view and the draw calls are printed with it.
6. **Size.** `load-test` on the level stays under its bar.
7. **The owner plays** the blockout with bots and says whether the plan stands; then the finished level, alone
   and with friends.

## Not in this slice

Ladders, lifts, a moving hoist or crane. Damage from a fall. Things that break. Sites for plant and defuse.
Weather that differs by floor.
