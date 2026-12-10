# Floors: spec

status: accepted 2026-12-03: the owner answered both rounds of the grill (D-117 to D-120, D-125) · bead
irontide-7r5

## Words

- **Floor** — a storey of a level one can walk on, at its own height; the lowest is the ground floor (D-118).
  What the frame-rate governor may not go below is the **smallest size**, no longer "the floor".
- **Way** — what joins two floors: a stair, a ramp of fine steps, a hole to drop through.
- **Perch** — a place a player can stand on and a bot cannot come to.

## What changes

1. **The grid in layers.** The grid bots walk on is built from a level's solids, as today, but a place on the
   plan may hold several cells above each other: one wherever a soldier can stand with room for his height.
   Cells beside each other join when a soldier walks from one to the other and back, asked of the game's own
   movement: a stair joins two floors by itself when its steps are ones a soldier takes (D-137: the stairs
   there are rise 0.36 m on a run of 0.3 m, more than a step from one cell to the next). The ground before a
   stair's first steps gets a cell of its own. A hole or an edge without a rail joins downwards only, to the
   nearest cell a soldier reaches from where he lands. Asking the grid for
   open floor, the nearest cell, a clear line or a route takes a height and gives one. The largest joined part
   is kept, as today.
2. **Bots.** A route may lead over stairs and down a drop. Where a bot saw or heard someone is kept with its
   height, so it goes to that floor and not to the spot under it. A bot that falls off an edge goes on from the
   floor it lands on. Gunfire is heard by the distance through the air, not on the plan.
3. **Placing.** A spawn point, a pick-up and a flag stand may be on any floor and are placed and checked on it.
   A dropped flag lies on the floor its carrier fell on.
4. **Sides on floors of their own** (D-119, D-125). A level may put each side's base, and with it its flag, on a
   floor of its own: one flag a floor.
   Such a level says that its sides swap bases with every new match, because the upper base has the high
   ground. Deathmatch uses the spawn points of every floor.
5. **The levels there are** (D-117). Their raised floors that a stair reaches become part of the grid: the
   catwalk on Drydock (2.7 m up), the gallery in Breakers' hold (2.8 m), the gallery in Crosswind's hangar
   (3.2 m) and the roof of its operations block (4.3 m), the net loft on Ropewalk (2.8 m). Bots go there on
   their rounds and after a soldier they saw there.
6. **The perch list.** A check lists, for each level, every place of 1 m² or more that a soldier can
   stand on, that is not on the bots' grid, and that a jump (1.1 m up) reaches from the grid, also over other
   such places. This slice does not close them. A level's perches become one bead, with the command that
   lists them (D-138: there are 157, most the top of a crate): close it off, or give it a way up.
7. **The fall.** The height below which a fall kills becomes the level's own; it is one number for every level
   today.
8. **The screen.** A marker or a compass pin for something more than 2 m above or below shows an arrow up or
   down beside its distance.
9. **The looks.** On the UHD 770 setting the map of a level's lamps is kept for each floor. Wet ground mirrors on
   the lowest floor only. A spent casing lands on the floor under it.
10. **The tools.** `level-map` draws one plan a floor; `level-lines` counts the lines on each floor and between
    floors; `places` and `bench` can stand on any floor.

Code: `shared/nav.js` (layers), `shared/bots.js` and `shared/ctf.js` (heights wherever a place is kept),
`shared/sim.js` (spawn placing, bases that swap, what is heard), `shared/collision.js` (the fall height),
`client/src/hud.js` and `game.js` (the arrows), `client/src/levelbuild.js` and `materials.js` (lamp maps),
`client/src/fx.js`, the scripts named above, `scripts/floor.mjs`.

## Stages

1. The grid in layers and bots on it, on the levels there are. 2. Placing, sides that swap, the fall, the perch
list. 3. The screen, and a casing's floor. 4. The tools, with the blockout of the first level that has floors
above each other; the lamp maps and the wet ground with its looks (D-139). Steps 1 to 3 are built.

## Acceptance

1. **`node scripts/sim-test.mjs` exits 0**, with these added:
   - *The same twice.* A level's grid built twice is the same grid.
   - *Raised floors.* On each level the floors of point 5 are in the grid (cells printed) and a route leads
     there from the ground and back.
   - *Up after him.* A bot on the ground that saw a soldier on the gallery, who then steps out of sight, stands
     on the gallery within 20 s; the same from the gallery down.
   - *Under him.* A bot that saw a soldier on the gallery does not stop on the spot under it.
   - *Off the edge.* A bot pushed off a gallery is down within 2 s, and within 6 s more it is on the grid of the
     floor below and walking on (it may land on a crate beside the edge, and steps off it).
   - *Placing.* A full match on every level: nobody inside a solid, on a floor other than their spawn point's,
     or closer than 0.6 m to another.
   - *Flags.* A stand given a height is on that floor; a flag dropped on a gallery lies on the gallery; one
     dropped while falling lies where its carrier last stood.
   - *Sides that swap.* On a test level that says so: after a match the sides start at each other's base; after
     the next they are back. On a level that does not say so, nothing swaps.
   - *The perch list* is printed for every level and is the same on a second run.
   - *The old numbers.* Five seeded bot matches a level have, on average, as many kills as the same five had
     before this slice, give or take a tenth (one match alone swings by a sixth). A tick with 64 bots on
     Crosswind stays under 1 ms, and its grid is built in under 0.5 s.
2. **`node scripts/floor-test.mjs`** ends with `floor ok` on every level: a bot counts as on the floor when it
   is on the grid of the floor it stands on.
3. **Capture the flag** as today: the seeded matches on every level see their takes.
4. **The browser.** `play-test` on every level: `errors: 0`, and a picture of a bot on a gallery. `level-map`
   draws one plan a floor for Drydock. On the UHD 770 setting a picture from under Drydock's catwalk shows no
   light from the lamps above it, and `look-test` prints `look ok`. Every picture opened.
5. **Frame rate.** `rate-test` on the PC with the UHD Graphics 770 holds what each level held before.
6. **The owner plays** Drydock and Ropewalk against bots: they come up the stairs, and the levels still play
   well.

## Not in this slice

The levels with floors. Ladders, lifts, ropes, slopes. Bots that jump. Damage from a fall. Other soldiers'
footsteps. Floors that break.
