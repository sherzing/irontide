# Detail level: spec

status: draft 2026-12-25, built stage by stage on the owner's word (D-243, D-246). Stages 1 and 2 are the commits
cfa866f and f4ed613 on the branch `detail-level`; the owner played them on the Mac on 2026-12-26 and saw no clear
gain (irontide-oo3.7). Stage 3 is built on the same branch (b528d23) and waits for the owner's eye
(irontide-oo3.6) · bead irontide-oo3 · [intent](intent.md) · the measures: `reports/detail-level/`

## Words

- **Sharp** — a graphics setting for a strong machine with a dense screen: the picture at the screen's own
  sharpness, with light that costs little for each pixel.
- **Relief** — what stands out from a house's wall or sits back in it by 5 cm or more: frames, sills, shutters,
  door surrounds, gutters, pipes, the edge of a roof.
- **Baked shade** — the dark under an eave or a sill and in a corner, worked out once when a level is built.
- **Small things** — scenery nobody can touch and nobody could hide behind: on a wall, on a sill, overhead, or
  lower than 0.5 m.
- **A level's detail** — its relief, baked shade and small things, and what lies beyond its edge.
- **Fine look** — a level's own light and walls on the settings that draw detail (High, Ultra, Sharp).

## Stage 1: Sharp (built)

1. `sharp` in `QUALITY`: a pixel ratio of up to 2, so a MacBook's screen is drawn pixel for pixel (3420 by 1984
   in a window of 1710 by 992, where High draws 2565 by 1488 and stretches it). Lamps come from the level's lamp
   map, edges are smoothed in the last pass, no shade is computed in corners; shafts march ten steps, wet ground
   mirrors at a quarter of the picture's size. The sun's shadow, the textures and the rain are High's.
2. Chosen by hand: a seventh button in Graphics. Auto never picks it and it is no step on the way down. The
   frame-rate governor still draws it smaller when frames are late, down to 55 % of each side.
3. No other setting changes its picture or its cost.

Checks: **S1** `look-test` (also `from=high`) and `pick-test` print `look ok`, `pick ok`. **S2** the cost bar
(`cost.mjs level=all runs=uhd770,uhd770-floor bar=1`) exits 0 and `rate-test level=all bar=1` prints `rate ok`.
**S3** `play-test` at Sharp on every level and the range: `errors: 0`, pictures opened; `vram ok`; `load-test`
exit 0. **S4** on a pretended screen of 1710 by 992 at a ratio of 2, Sharp draws 3420 by 1984. **S5** on the
UHD 770 at 1920 by 1080 a frame of Sharp on Drydock takes at most 55 % of High's. **S6** High to Sharp and back
in a match: no error; a build without Sharp that finds `sharp` stored starts on Auto. **S7, the owner on the
Mac:** ten minutes on Sharp with the trace on: 60 a second (median of ten-second windows, none under 55), the
picture at 81 % of its size or more in nine windows of ten; and by eye.

## Stage 2: Market Street (built)

The 28 m of Ropewalk's Market Street between the quay and the gate of the square: five house fronts and their
roofs. Looks only: `shared/` is not touched. Where a level has detail is written in the client (`AREAS`).

1. **Relief:** windows in frames 12 cm deep on sills with corbels, shutters with slats, doors with panels and a
   cornice, stone at a front's corners, mouldings, slates laid one by one, gutters and downpipes.
2. **Baked shade** under eaves, sills and heads, in corners, at the wall's foot: strips that cost one blend.
3. **Small things:** at least 60 of at least 8 kinds; one that breaks the limits of `SMALL` is refused aloud.
4. On UHD 770, Low and Medium none of it is built. Changing the setting in a match builds, shows or hides it.
5. Budget: 0.3 to 1.0 million triangles, merged by material; only what is 8 cm deep throws a shadow. No download.
6. The same every time: what stands where comes from the level's seed.

Checks: **M1** `git diff --stat main -- shared/` is empty, `sim-test` exits 0, `level-lines ropewalk` prints 0
lines and equal walks. **M2** S1 and S2 again. **M3** `play-test` on Ropewalk at Sharp, High and UHD 770:
`errors: 0`. **M4 to M6** `detail-test` prints `detail ok`, without a browser and with a build's address.
**M7** six fixed views (`street-shots.mjs`), today beside new, on the comparison page. **M8, the owner on the
Mac:** the street holds S7's rate, and the owner says whether it is the measure for the rest.

## Stage 3: Ropewalk's fine look (D-246)

What the owner's playtest asked for: what is drawn, not how sharply. On all of Ropewalk, on the settings that
draw detail, in the client only (`LOOK` and `FAR` in `client/src/detail.js`); the level's file is not touched.

1. **Light.** A warmer and stronger sun, more light from the sky in the shade, light thrown back from sunlit
   ground onto walls that stand in the open (none under a roof), thinner haze, more colour in the grade. Sharp,
   which computes no shade in corners, gets it here: High's pass at 35 % of each side of the picture.
2. **Walls.** Every weathered wall gets blotches and damp at its foot; a lime-washed or plastered wall has lost
   its wash in places, mostly low down, and shows courses of brick, with the wash's edge in shade. Compiled in
   only with the fine look: every other setting, and every other level, runs the shaders it ran.
3. **Beyond the edge.** Hills round the town from the coast north of it to the coast south, a headland across
   the bay, a church whose spire stands over the roofs north of the square, two cranes at the far quay. Part of
   the level's detail: built and shown with it, 25 m or more outside the bounds, at most 60,000 triangles.
4. **Budget.** No download. The detail's meshes: at most 16.

Checks:

- **L1** M1 again: `shared/` and `server/` untouched, `sim-test` exits 0.
- **L2** S1 and S2's cost bar again; `play-test` on Ropewalk at UHD 770 and Medium, pictures opened: as before.
- **L3** `play-test` on Ropewalk at Sharp, High and Ultra, and at Sharp on three other levels and the range:
  `errors: 0`, pictures opened.
- **L4** `detail-test` prints `detail ok` without a browser (far scenery out of reach and within its triangles;
  a look only sets what a level's light has; a level without one keeps its light) and with a build's address.
- **L5** The look off and on again in one page (`reports/detail-level/look/zz-toggle.mjs`): no error, the
  picture with it off differs, the picture with it on again is the first one.
- **L6** What it costs on the UHD 770 at 1920 by 1080 (`cost.mjs`, `street-cost.mjs`), beside round two's figures.
- **L7** Fourteen fixed views (`street-shots.mjs`): the build the owner played beside the new one, at Sharp on
  the pretended dense screen, on the comparison page; every picture opened.
- **L8, the owner on the Mac,** trace on: S7's rate on Ropewalk, and by eye: is this the clear gain?

**Checked on 2026-12-26** on the Intel UHD 770, at b528d23. L1 to L5 pass: 65 pictures of scripted matches
opened, `detail ok`, `look ok` twice, `pick ok`, `vram ok`, the cost bar met 14 times of 14, and the look off and on
gives the first picture again. L6, the build before against this one: Ropewalk at the bench places 27.0 to 31.9 ms
at Sharp (4.0 of it the shade in corners) and 49.6 to 52.5 ms at High; standing in Market Street 25.9 to 30.9 and
53.2 to 55.7 ms; Drydock as it was (32.5 and 32.4 ms). L7: fourteen pairs opened, and on the page. Open: L8.

**The owner's session of 26 Dec** (stages 1 and 2, from its record). S7's rate held on Ropewalk for the four and
a half minutes played: 60 a second in 26 windows of 26, the picture at full size. On Drydock: 60 in 14 windows of
16, none under 57, the picture at 90 % after the first minute. Ten minutes were asked for. By eye: no clear gain
(irontide-oo3.7). M8 is open: the street was crossed in about four seconds.

## Out of scope

The other levels; relief and small things on Ropewalk's other streets; pictures of their own for each wall (the
reference's way: a thousand of them, 750 MB to fetch); leaner shadows; packed textures; Auto picking Sharp; the
first-person hands (their own slice, D-245); anything of the reference's art, names or look.

## What would make us stop

S7 failing on the rate with the picture already at its smallest; or the owner seeing no clear gain again after
stage 3 [assumed, D-246]: then the limits themselves (built in code, a level's download at most 80 MB) are the
question to put, not a fourth stage.
