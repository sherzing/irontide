# Detail level: spec

status: draft 2026-12-25, built stage by stage on the owner's word (D-243, D-246, D-249). Stages 1 to 3 are the
commits cfa866f, f4ed613 and b528d23 on the branch `detail-level`; the owner played stage 3 on the Mac on
2026-12-26 and called it better (D-249). Stage 4's first level, Drydock, is built on the same branch (570c721,
893f2f3) and waits for the owner's eye (irontide-oo3.6) · bead irontide-oo3 · [intent](intent.md) · the
measures: `reports/detail-level/`

## Words

- **Sharp** — a graphics setting for a strong machine with a dense screen: the picture at the screen's own
  sharpness, with light that costs little for each pixel.
- **Relief** — what stands out from a house's wall or sits back in it by 5 cm or more: frames, sills, shutters.
- **Baked shade** — the dark under an eave or a sill and in a corner, worked out once when a level is built.
- **Small things** — scenery nobody can touch or hide behind: on a wall or a sill, overhead, or under 0.5 m.
- **A level's detail** — its relief, baked shade and small things, and what lies beyond its edge.
- **Fine look** — a level's own light and worn surfaces on the settings that draw detail (High, Ultra, Sharp).

## Stage 1: Sharp (built)

1. `sharp` in `QUALITY`: a pixel ratio of up to 2, so a MacBook's screen is drawn pixel for pixel (3420 by 1984
   in a window of 1710 by 992). Lamps come from the level's lamp map, edges are smoothed in the last pass, no
   shade is computed in corners. The sun's shadow, the textures and the rain are High's.
2. Chosen by hand: a seventh button in Graphics. Auto never picks it. The frame-rate governor still draws it
   smaller when frames are late, down to 55 % of each side. No other setting changes its picture or its cost.

Checks (S1 to S6 passed at cfa866f): **S1** `look-test` (also `from=high`) and `pick-test` print `look ok`,
`pick ok`. **S2** the cost bar (`cost.mjs level=all runs=uhd770,uhd770-floor bar=1`) exits 0. **S3** `play-test`
at Sharp on every level and the range: `errors: 0`, pictures opened; `vram ok`; `load-test` exit 0. **S4 to S6**
Sharp draws 3420 by 1984 on a pretended dense screen, costs at most 55 % of High's frame on the UHD 770, and
switches to and from High in a match without an error. **S7, the owner on the Mac:** ten minutes on Sharp with
the trace on: 60 a second (median of ten-second windows, none under 55), the picture at 81 % of its size or more
in nine windows of ten; and by eye.

## Stage 2: Market Street (built)

The 28 m of Ropewalk's Market Street between the quay and the gate of the square: five house fronts and their
roofs. Looks only: `shared/` is not touched. Where a level has detail is written in the client (`AREAS`).

1. **Relief:** windows in frames 12 cm deep on sills with corbels, shutters with slats, doors with panels and a
   cornice, stone at a front's corners, mouldings, slates laid one by one, gutters and downpipes.
2. **Baked shade** under eaves, sills and heads, in corners, at the wall's foot: strips that cost one blend.
3. **Small things:** at least 60 of at least 8 kinds; one that breaks the limits of `SMALL` is refused aloud.
4. On UHD 770, Low and Medium none of it is built. Changing the setting in a match builds, shows or hides it.
5. Budget: 0.3 to 1.0 million triangles, merged by material. No download. The same every time, from the seed.

Checks (M1 to M7 passed at f4ed613): **M1** `shared/` untouched, `sim-test` exits 0, `level-lines ropewalk`
prints 0 lines and equal walks. **M2** S1 and S2 again. **M3** `play-test` on Ropewalk at Sharp, High and
UHD 770: `errors: 0`. **M4 to M6** `detail-test` prints `detail ok`, without a browser and with a build's
address. **M7** six fixed views (`street-shots.mjs`), today beside new, on the page. **M8, the owner on the
Mac:** the street holds S7's rate, and the owner says whether it is the measure for the rest.

## Stage 3: Ropewalk's fine look (D-246)

What the owner's playtest asked for: what is drawn, not how sharply. On all of Ropewalk, on the settings that
draw detail, in the client only (`LOOK`, `FAR` in `client/src/detail.js`); the level's file is not touched.

1. **Light.** A warmer and stronger sun, more light from the sky in the shade, light thrown back from sunlit
   ground onto walls in the open, thinner haze, more colour. Sharp, which computes no shade in corners, gets it
   here: High's pass at 35 % of each side of the picture.
2. **Walls.** Every weathered wall gets blotches and damp at its foot; a lime-washed or plastered wall has lost
   its wash in places and shows courses of brick. Compiled in only with the fine look: every other setting, and
   every level without a look, runs the shaders it ran.
3. **Beyond the edge.** Hills round the town, a headland across the bay, a church spire north of the square,
   two cranes at the far quay. Part of the level's detail: 25 m or more outside the bounds, at most 60,000
   triangles. No download. The detail's meshes: at most 16.

Checks: **L1** M1 again, and `server/` untouched. **L2** S1 and the cost bar; `play-test` on Ropewalk at
UHD 770 and Medium: as before. **L3** `play-test` on Ropewalk at Sharp, High and Ultra, and at Sharp on three
other levels and the range: `errors: 0`, pictures opened. **L4** `detail-test` prints `detail ok` (far scenery
out of reach and within its triangles; a look only sets what a level's light has; a level without one keeps its
light). **L5** The look off and on again in one page: no error, and the first picture again. **L6** The cost on
the UHD 770 at 1920 by 1080, the build before beside this one. **L7** Fourteen fixed views (`street-shots.mjs`),
the build the owner played beside the new one, on the page; every picture opened. **L8, the owner on the Mac,**
trace on: S7's rate on Ropewalk, and by eye: is this the clear gain?

**Checked on 2026-12-26** on the Intel UHD 770, at b528d23. L1 to L5 pass (65 pictures of scripted matches
opened, the cost bar met 14 times of 14). L6, the build before against this one: Ropewalk 27.0 to 31.9 ms at Sharp
(4.0 of it the shade in corners) and 49.6 to 52.5 ms at High. L7: fourteen pairs opened, and on the page.

**The owner's sessions of 26 Dec** (from their records). Stages 1 and 2: 60 a second on Ropewalk in 26 windows
of 26 at full size; by eye no clear gain (irontide-oo3.7). Stage 3: by eye better (D-249); 58 to 60 a second on
Ropewalk for 300 s, but the picture at 55 % of each side, on a laptop the owner calls busy. So S7's and L8's rate
are open until a run on a quiet machine, and M8 with them (irontide-oo3.6).

## Stage 4: the look on every level, Drydock first (D-249)

Each of the other six levels gets a fine look of its own, one at a time, each judged by the owner before the
next: light, worn surfaces, what lies beyond the edge. Relief and small things stay on Market Street.

1. **Drydock's light.** Its fault was a grey veil: a milky sky, sunlit faces burnt out, lamps lost in the glare.
   The look is darker, with less light from the sky and less haze, more contrast and colour, and a glow only
   round what is really bright. The container lanes keep enough light to spot someone standing in them.
2. **Steel.** Sheet steel, plate and paint get a worn variant of their own on every level with a look: blotches,
   rust at the foot and running down in patches. Containers keep their own wear.
3. **Beyond the edge.** Hills inland behind the terminal, and the far shore of the bay. A level may have a look
   and far scenery without an area of relief.
4. Stage 3's limits hold: compiled in only with a look, no download, 16 meshes, 60,000 triangles beyond the edge.

Checks: **D1** L1 again. **D2** the cost bar; `play-test` on Drydock at UHD 770 and Medium: as before. **D3**
`play-test` on Drydock at Sharp, High and Ultra, on every other level and the range at Sharp: `errors: 0`,
pictures opened. **D4** `detail-test` prints `detail ok`, also for a level with far scenery and no area. **D5**
`look-test` twice, `pick-test`, `vram-test`, `load-test drydock`. **D6** the cost on the UHD 770 at 1920 by 1080,
the build before beside this one, on Drydock and on Ropewalk. **D7** twelve fixed views of Drydock
(`reports/detail-level/drydock/level-shots.mjs`) and Ropewalk's fourteen again, before beside new, opened; ten
pairs on the page. **D8, the owner on a quiet Mac,** trace on: S7's rate on Drydock and Ropewalk, and by eye.

**Checked on 2026-12-26** on the Intel UHD 770, at 893f2f3. D1 to D7 pass: 60 pictures of scripted matches
opened, `detail ok` (in the browser Drydock's hills are built, hidden and shown as the setting changes), `look ok`
twice, the cost bar met 14 times of 14; Low, Medium and the Intel setting compile the programs they did. D6, the
build before against this one, twice each: Drydock 33.6 to 37.8 ms at Sharp (3.4 of it the shade in corners),
63.8 and 62.6 ms at High; Ropewalk at Sharp 32.1 and 32.1 ms. D7: twelve pairs opened, ten on the page;
Ropewalk's fourteen views came out as they were. Open: D8. Found on the way (irontide-7ed): a level's detail,
built in a match, now builds in slices, and a new setting is drawn only when it is there.

## Out of scope

Relief and small things outside Market Street; pictures of their own for each wall (the
reference's way: a thousand of them, 750 MB to fetch); leaner shadows; packed textures; Auto picking Sharp; the
first-person hands (their own slice, D-245); anything of the reference's art, names or look.

## What would make us stop

S7 failing on a quiet machine with the picture at its smallest and the shade in corners taken back; or the owner
seeing no clear gain on a level after its look [assumed, D-246, D-249]: then the limits themselves (built in
code, a level's download at most 80 MB) are the question to put, not one more level.
