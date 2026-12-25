# Detail level: spec

status: draft 2026-12-25, built stage by stage on the owner's word (D-243): both stages are built on the branch
`detail-level` (Sharp cfa866f, the street f4ed613) and wait for the owner's eye on the Mac (irontide-oo3.6) ·
bead irontide-oo3 · [intent](intent.md) · the measures: `reports/detail-level/`

## Words

- **Sharp** — a graphics setting for a strong machine with a dense screen: the picture at the screen's own
  sharpness, with light that costs little for each pixel.
- **Relief** — what stands out from a house's wall or sits back in it by 5 cm or more: frames, sills, shutters,
  door surrounds, gutters, pipes, the edge of a roof.
- **Baked shade** — the dark under an eave or a sill and in a corner, worked out once when a level is built and
  drawn for nothing after that.
- **Small things** — scenery nobody can touch and nobody could hide behind: on a wall, on a sill, overhead, or
  lower than 0.5 m.
- **A level's detail** — its relief, baked shade and small things. Drawn on High, Ultra and Sharp only.

## Stage 1: Sharp

1. **The setting.** `sharp` in `QUALITY`: a pixel ratio of up to 2, so a MacBook's screen is drawn pixel for
   pixel (3420 by 1984 in a window of 1710 by 992, where High draws 2565 by 1488 and stretches it). Lamps come
   from the level's lamp map, edges are smoothed in the last pass, there is no shade computed in corners. The
   sun's shadow, the textures and the rain are High's. The shafts of light march ten steps (High: twenty) and
   wet ground keeps its mirror at a quarter of the picture's size.
2. **Chosen by hand.** A seventh button "Sharp" in Graphics, in the menu and in the pause screen. Auto never
   picks it and it is no step on the way down. The frame-rate governor still draws it smaller when frames are
   late, down to 55 % of each side.
3. **Everything else as it was.** No other setting changes its picture or its cost.

Checks, with a build and its server running (the second machine has the chip the bars are made for):

- **S1** `node scripts/look-test.mjs <url>`, the same with `from=high`, and `node scripts/pick-test.mjs <url>`
  print `look ok` and `pick ok`: the UHD 770 setting's picture is the kept one, field by field.
- **S2** `node scripts/cost.mjs <url> level=all runs=uhd770,uhd770-floor bar=1` exits 0 and
  `node scripts/rate-test.mjs <url> level=all bar=1` prints `rate ok`: office PCs draw as fast as before.
- **S3** `play-test` with `&q=sharp` on every level and the range prints `errors: 0`, and every picture was
  opened. `vram-test` prints `vram ok`; `load-test` exits 0.
- **S4** On a pretended screen of 1710 by 992 at a pixel ratio of 2, Sharp draws 3420 by 1984 and High 2565
  by 1488 (`reports/detail-level/sharp/sharp-shots.mjs`). The pictures of four places on four levels, High
  beside Sharp, were opened: Drydock's wet ground is dark and mirrors, the shafts are there.
- **S5** On the UHD 770 at 1920 by 1080 a frame of Sharp on Drydock takes at most 55 % of High's (`cost.mjs`:
  32 ms against 62).
- **S6** From High to Sharp and back in the pause screen: the level stays, no error. A browser that stored
  `sharp` and then loads a build without it starts on Auto.
- **S7, the owner on the Mac.** A ten-minute match on Sharp with the trace on. From the session's record: 60 a
  second (median of the ten-second windows, none under 55) and the picture at 81 % of its size or more (2770
  pixels across; High holds 1872 there today) in nine windows of ten. Expected, not measured: it will not hold
  100 % for ten minutes, because High at its full size did not. And by eye: Sharp beside High on Ropewalk and
  Drydock, is the crisp picture worth the plainer corners?

## Stage 2: Market Street

The 28 m of Ropewalk's Market Street between the quay and the gate of the square: its five house fronts (two
to the north, three to the south) and their roofs. Looks only: `shared/` is not touched, so nothing changes for
a bullet, a player or a bot. Where a level has detail is written in the client (`AREAS`).

1. **Relief.** Every window on the street sits in a frame 12 cm deep, on a sill with corbels and under a stone
   head; shutters have slats and hinges; a door has panels, pilasters, a cornice and a step. A front has stone
   at its corners and mouldings at the footing, the first floor and the eave. A roof is slates laid one by
   one; under each eave that looks on the street a gutter runs the house's length into a downpipe.
2. **Baked shade** under eaves, sills and window heads, in a front's two corners, at the wall's foot and on
   the ground before it: dark strips that cost one blend where they lie.
3. **Small things.** At least 60 along the street, of at least 8 kinds (built: flower boxes, pots, hanging
   baskets and signs, lanterns, house numbers, knockers, boot scrapers, wall anchors, shutter hooks, drains,
   gulls, washing lines, bunting, a lamp on wires). On a wall one stands out 0.4 m at most, on a sill 0.45 m,
   overhead its lowest point is 2.6 m up, a low one ends 0.5 m up. The builder refuses one that breaks this,
   with an error in the console.
4. **By setting.** On UHD 770, Low and Medium the street is drawn as today and none of the detail is built.
   Changing the setting in a match builds, shows or hides it without an error.
5. **Budget.** The street's detail is 0.3 to 1.0 million triangles in at most 12 meshes, merged by material;
   only what is 8 cm deep or more throws a shadow. No new download: it is built in code. Measured standing in
   the street on the UHD 770 at 1920 by 1080: 2.2 ms of a 25 ms frame at Sharp, 5.1 ms of a 53 ms frame at High.
6. **The same every time.** What stands where comes from the level's seed: two loads give the same picture.

Checks:

- **M1** `git diff --stat main -- shared/` is empty; `node scripts/sim-test.mjs` exits 0;
  `node scripts/level-lines.mjs ropewalk` prints 0 lines and equal walks, as before.
- **M2** S1 and S2 again: the UHD 770 setting's picture and cost on Ropewalk are the kept ones.
- **M3** `play-test` on Ropewalk at Sharp, High and UHD 770 prints `errors: 0`.
- **M4 to M6** `node scripts/detail-test.mjs` prints `detail ok`: a crate 0.8 m tall on the street's floor is
  refused and says so; 60 small things of 8 kinds; the budget of point 5; two runs put the same triangles in
  the same places; the plain scenery is the same with the detail and without. With a build's address it goes
  on in the browser: started on UHD 770 none is built, Sharp chosen in the match builds and shows it, UHD 770
  hides it, High shows it again, no error.
- **M7** Six fixed views of the street (`scripts/street-shots.mjs`), today beside new, at Sharp on the
  pretended dense screen, on the comparison page; every picture opened.
- **M8, the owner on the Mac:** the street at Sharp holds S7's rate, and the owner says by eye whether this is
  the measure for the rest of Ropewalk.

## Checked on 2026-12-25

On the second machine's UHD 770, with the build of f4ed613, unless said otherwise.

- **Green:** S1 (`look ok` twice, `pick ok`); S2's cost bar (Drydock 63.7 a second); S3 (seven scripted matches
  at Sharp `errors: 0`, pictures opened, `vram ok`, `load-test` exit 0); S4; S5 (32.3 ms against 61.7, 52 %); S6
  (a build without Sharp that finds `sharp` stored starts on Auto); M1; M2 but for the rate; M3; M4 to M6
  (`detail ok`: 332,838 triangles in 10 meshes, 127 small things of 15 kinds); M7 (24 pictures opened).
- **Not green:** S2's `rate-test`: `rate FAILED` on Drydock, Crosswind and Highrise (56.9 to 57.6 a second, the
  bar is 58). Run in turn with main's build it sits on the bar the same way (main 58.1, this build 58.4 over six
  runs each), so it is filed as a bug of its own, irontide-iq4, and not held against this slice.
- **Open:** S7 and M8, the owner on the Mac. Nothing was measured on Apple silicon.

## Out of scope

The rest of Ropewalk and the other levels; a far view; leaner shadows; packed textures; Auto picking Sharp for
a machine; the first-person hands (their own slice, D-245); anything of the reference's art, names or look.

## What would make us stop

S7 failing on the rate (Sharp under 55 a second on the Mac) with the picture already at its smallest; or the
owner finding Sharp flatter than High in a way the street's baked shade does not mend.
