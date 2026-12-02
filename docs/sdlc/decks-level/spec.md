# A level with decks: spec

status: draft 2026-12-02, written before the grill's first round: every point marked **Q1** to **Q8** is my
recommendation and waits for the owner's answer · bead irontide-7r5

## Words

- **Deck** — a storey of a level one can walk on, at its own height (**Q7**). Not "floor", which is the smallest
  size the governor draws at, and not "level", which is a place to play.
- **Way** — what joins two decks: a stair, a ramp of fine steps, a hatch to drop through.
- **Opening** — a place where one deck sees another: a hole, a grating, an edge.
- **Blockout** — the level in plain blocks, with everything that can be touched and nothing that is only looks.

## What changes

**Stage 1: the game learns decks** (**Q2**, **Q3**), shown on the levels there are.

1. **The grid in layers.** The grid bots walk on is built from a level's solids, as today, but a place on the
   plan may hold several cells above each other: one wherever a soldier can stand with room for his height.
   Cells beside each other join when their heights differ by no more than a step (0.5 m), so a stair joins two
   decks by itself. Asking the grid for open floor, the nearest cell, a clear line or a route takes a height
   and gives one. The largest joined part is kept, as today.
2. **Bots.** A route may lead over stairs. Where a bot saw or heard someone is kept with its height, so it goes
   to that deck and not to the spot under it. A bot that steps off an edge goes on from the deck it lands on.
   Gunfire is heard by the distance through the air, not on the plan.
3. **Placing.** A spawn point, a pick-up and a flag stand may be on any deck and are placed and checked on it.
   A dropped flag lies on the deck its carrier fell on.
4. **The levels there are** (**Q3**). Their raised floors that a stair reaches become part of the grid: the
   catwalk on Drydock (2.7 m up), the gallery in Breakers' hold (2.8 m), the gallery in Crosswind's hangar
   (3.2 m) and the roof of its operations block (4.3 m), the net loft on Ropewalk (2.8 m). Bots go there on
   their rounds and after a soldier they saw there.
5. **The screen.** A marker or a compass pin for something more than 2 m above or below shows an arrow up or
   down beside its distance.
6. **The looks.** On the UHD 770 setting the map of a level's lamps is kept for each deck. Wet ground mirrors on
   the lowest deck only. A spent casing lands on the deck under it.
7. **The tools.** `level-map` draws one plan a deck; `level-lines` counts the lines on each deck and between
   decks; `places` and `bench` can stand on any deck.

**Stage 2: the blockout, and stage 3: its looks.**

8. **The place** (**Q4**). Topside: a drilling platform in the yard's basin for a refit, three decks over the
   water. The **cellar deck**: pumps and pipes, low and close. The **main deck**: pipe racks, a crane's foot,
   cabins, long lines. The **helideck** on the cabins' roof: small, and the high ground.
9. **The size** (**Q5**). About 50 by 36 m on the plan, the main deck 3.6 m above the cellar deck and the
   helideck 3.4 m above that. It suits 4 to 12 players.
10. **Ways.** At least five between the cellar and the main deck: two stair towers 1.6 m wide, a ramp, a hatch
    that is a way down only, and a stair along the outside that is quick and in everyone's sight. Two up to
    the helideck.
11. **Openings.** At least four: a well through the middle of both decks, a walkway of grating that holds a
    soldier and stops neither a look nor a bullet (as the railings do today), the hatch, and the edges.
12. **Falling** (**Q6**). Off the platform is into the water and counts as a fall does today: down, and nobody's
    point. From one deck to the next costs nothing. The height below which a fall kills becomes the level's
    own, where it is one number for every level today.
13. **Modes.** Deathmatch, team deathmatch and capture the flag. Where the stands are is found in the blockout.

Code: `shared/nav.js` (layers), `shared/bots.js` and `shared/ctf.js` (heights wherever a place is kept),
`shared/sim.js` (spawn placing, what is heard), `shared/collision.js` (the fall height), a new
`shared/levels/topside.js` with its dressing, `client/src/hud.js` and `game.js` (the arrows),
`client/src/levelbuild.js` and `materials.js` (lamp maps), `client/src/fx.js`, the scripts named above,
`scripts/floor.mjs`.

## Acceptance

1. **`node scripts/sim-test.mjs` exits 0**, with these added:
   - *The same twice.* A level's grid built twice is the same grid.
   - *Raised floors.* On each level the floors of point 4 are in the grid (cells printed) and a route leads
     there from the ground.
   - *Up after him.* A bot on the ground that saw a soldier on the gallery, who then steps out of sight, stands
     on the gallery within 20 s; the same from the gallery down.
   - *Off the edge.* A bot pushed off a gallery is on the grid of the deck below within 2 s and walks on.
   - *Placing.* A full match on every level: nobody inside a solid, on a deck other than their spawn point's,
     or closer than 0.6 m to another.
   - *Flags.* A stand given a height is on that deck; a flag dropped on a gallery lies on the gallery.
   - *Topside's plan.* At least five ways and four openings; the cellar deck has at least 30% of the floor and
     the main deck at least 40% (printed); no spawn point within 2 m of an edge.
   - *Topside's bots.* A seeded match of ten minutes: more kills than players; bots spend at least 20% of their
     time on each of the two large decks and some on the helideck; at least 1 kill in 10 is between decks.
   - *The edge.* A soldier who walks off the platform is down by a fall, and nobody's score moves.
2. **`node scripts/floor-test.mjs`** ends with `floor ok` on every level, Topside included: a bot counts as on
   the floor on the grid of the deck it stands on.
3. **Capture the flag** as today: the seeded matches on every level see their takes.
4. **The browser.** `play-test` on every level, the old ones too: `errors: 0`. `level-map topside`: one plan a
   deck. On the UHD 770 setting a picture from under the main deck shows no light from the lamps above it, and
   `look-test` prints `look ok`. Every picture opened.
5. **Frame rate.** On the PC with the UHD Graphics 770, `rate-test` on Topside holds 58 frames a second.
6. **The owner plays** stage 1 on a level there is (bots come up the stairs), then the blockout, and says
   whether the plan stands before any looks are made; then the finished level.

## Not in this slice

Ladders, lifts, ropes, slopes. Damage from a fall. Other soldiers' footsteps. Sites for plant and defuse. Floors
that break. Water one can swim in.
