# The high-rise: spec

status: draft 2026-12-03, written before this slice's first grill round: the points marked **Q1** to **Q3** are
my recommendations and wait for the owner's answer · bead irontide-r6g · needs [floors](../floors/spec.md)

## Words

- **Slipform** — the level's working name (**Q1**): the moving mould a tower's concrete core is cast in.
- **Floor**, **way** — as in the floors slice. **Opening** — a place where one floor sees another: a hole in a
  slab, a stair's well, an edge.
- **Blockout** — the level in plain blocks, with everything that can be touched and nothing that is only looks.

## What changes

1. **The place** (**Q1**). The port authority's new tower on the quay, built up to its twelfth floor: a concrete
   frame of slabs and columns with no outer walls yet, a core with two stair shafts, a tower crane's mast
   through a hole in every slab, a builder's hoist that stands still, scaffolding on two faces. The level is
   three floors high up in it, and the working deck above them where the next slab is being made. The harbour
   and the other levels' yards lie far below.
2. **The size** (**Q2**). Each floor about 44 by 30 m, 4 m above the one below. The working deck covers a third
   of the plan and is the high ground: formwork, bundles of steel, the slipform itself. It suits 12 to 20
   players and is made for 16 to 20.
3. **The floors differ.** The lowest is furthest along: partition walls, rooms, long corridors, short lines.
   The middle one is open: columns, pallets, a site office, long lines across the slab. The upper one is half
   closed in by formwork and props, with the working deck over part of it.
4. **Ways.** Between each two floors at least five:
   - the two stair shafts in the core, 1.4 m wide, with rails and walls: safe from the sides, a trap from above;
   - an open stair of steel on the slab's edge, with no rail on its outer side;
   - a ramp of planks through a hole in the slab, walked as fine steps;
   - a hole to drop through, a way down only;
   - on the two scaffolded faces, the scaffold's own stairs outside the frame, in sight of half the level.

   Two ways lead up to the working deck.
5. **Openings.** At least six: the crane's hole through every slab, a wide well in the middle floor that the
   upper floor looks down into, the stairs' wells, and the open edges.
6. **The edge.** Two faces are open: off them is a fall to the ground and counts as a fall does today, down and
   nobody's point. On the two scaffolded faces a soldier lands on the scaffold one floor down. Inside, a drop
   from one floor to the next costs nothing.
7. **Capture the flag** (floors' **Q1**). BLUE's base is on the lowest floor, RED's on the upper one, at
   opposite ends of the plan; the middle floor is where they meet. The sides swap bases with every new match.
8. **Deathmatch and team deathmatch.** Soldiers start on all three floors; in team deathmatch each side has
   places on every floor, apart from the other's.
9. **Twenty soldiers.** If the frame rate needs it, a soldier's parts (body, visor, kit, weapon: six to seven
   pieces today) are joined into fewer pieces.

Code: a new `shared/levels/slipform.js` with its dressing; `shared/levels/index.js` and wherever levels are
listed; `client/src/characters.js` and `crewkit.js` only if point 9 is needed.

## Stages

1. The blockout: floors, ways, openings, bases, spawn points; all checks of the sim. 2. The owner plays it.
3. The looks, the light, the sound of height. 4. Frame rate with twenty soldiers.

## Acceptance

1. **`node scripts/sim-test.mjs` exits 0**, with these added for the level:
   - *The plan.* At least five ways between each two floors and six openings (printed); each of the three
     floors has at least 25% of the walkable area; no spawn point within 2 m of an open edge or in sight of the
     other side's base.
   - *The stairs.* From the head of every stair its foot is in sight, and from its foot the head.
   - *The bots.* A seeded deathmatch of ten minutes with 18: more kills than players; bots spend at least 20% of
     their time on each floor; at least 1 kill in 8 is between floors; nobody stands still for 10 s.
   - *The edge.* A soldier who walks off an open face is down by a fall and nobody's score moves; one who walks
     off a scaffolded face stands on the scaffold below.
   - *The bases.* Twenty seeded capture-the-flag matches with 18: each base takes 40 to 60% of all captures
     (printed), and every match sees a take.
   - *Walks.* On foot, each side needs the same time to the middle floor's middle, give or take 2 s (printed).
2. **`node scripts/floor-test.mjs`** ends with `floor ok` with the level included, and its perch list is empty.
3. **`node scripts/level-lines.mjs slipform`**: no line from one base to the other.
4. **The browser.** `play-test` with `?auto=dm&bots=17&level=slipform`: `errors: 0`. `level-map slipform`: one
   plan a floor. `look-test` prints `look ok`. Every picture opened.
5. **Frame rate.** On the PC with the UHD Graphics 770, `rate-test` on the level with twenty soldiers holds 58
   frames a second; the number of soldiers in view and the draw calls are printed with it.
6. **Size.** `load-test` on the level stays under its bar.
7. **The owner plays** the blockout with bots and says whether the plan stands; then the finished level, alone
   and with friends.

## Not in this slice

Ladders, lifts, a moving hoist or crane. Damage from a fall. Things that break. Sites for plant and defuse.
Weather that differs by floor.
