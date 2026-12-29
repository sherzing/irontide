# Detail level: spec

status: draft 2026-12-25, built stage by stage on the owner's word (D-243, D-246, D-249, D-254). Stages 1 to 3 are
the commits cfa866f, f4ed613 and b528d23 on the branch `detail-level`; the owner played stage 3 on the Mac on
2026-12-26 and called it better (D-249). Stage 4's first level, Drydock, is built on the same branch (570c721,
893f2f3) and passed by eye (D-251), not by its frame rate. Stage 5 mends that (7d9103c, dde3068, c14dae5); the owner's
session on the Mac passed both levels by eye a second time (D-256) and leaves the bar for the size to decide
(irontide-oo3.20); stage 6 is the order of what follows · bead irontide-oo3 ·
[intent](intent.md) · the measures: `reports/detail-level/`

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

Each of the other six levels gets a fine look of its own: light, worn surfaces, what lies beyond the edge.
Drydock was the first and is built. The order of the rest is stage 6's (D-254).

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

## Stage 5: the picture's size (irontide-oo3.10, D-254)

D8 failed on the Mac on 2026-12-28: 60 a second, but with the picture at 55 % of each side, and never larger
again. The sessions' records say why, in two parts.

1. **The menu is not the match.** The menu's backdrop came late for reasons of its own (panels blurred over a
   picture of 3420 by 1984, a level loading), the governor drew it smaller, and the match began at that size: at
   55 % in one session, within a minute of the page opening. Now the governor keeps a book for the menu's backdrop
   and one for a match. A match starts at full size and goes on at the size the match before held. While a level
   loads nothing is judged, as under the pause screen.
2. **The way back.** A picture made smaller was tried larger only if the chip's time, as the browser tells it,
   stayed under the time at which frames were once late. Late frames that were not the drawing's set that time too
   low, and it held for good: 230 s at a flat 60 a second without one step up. Now a step refused for that reason
   makes the time count a tenth less, and a step that held raises it. From the smallest size a machine with room is
   at full size again within two minutes.
3. **What the trace says.** The ten-second line names the late frames, the chip's time and the page's for a frame,
   and, under full size, why the picture is not drawn larger. A line about the menu's backdrop says so.
4. **Not done, and why.** Late frames that are the page's own (memory freed, a fight's bookkeeping) are still taken
   for the drawing, and the picture goes smaller while they last. The one measure that would tell them apart is the
   chip's own time, and a browser may tell the time it takes to hand the drawing over instead, which does not grow
   with the picture: believed, it would hold a slow drawing at full size. First the bench on the Mac says what that
   browser's timer tells (GAP: irontide-oo3.16).
5. **The bench.** `bench-size.html`, beside the build on the preview: Drydock and Ropewalk at Sharp with the
   governor off, at four sizes, with parts of the look taken away, drawn twice and three times a frame (what a
   frame truly costs, whatever the timer says), and the menu with and without a blurred panel. Four minutes on the
   owner's Mac; the lines go to the preview's record.

Checks: **G1** `governor-test` prints `governor ok`, with the cases that failed before: a slow menu and then a
match; a match after a match; frames held back for 20 s, with and without the chip's timer, and with a timer that
tells 6 ms whatever the size; a machine too weak for full size under such a timer. **G2** `size-test` prints
`size ok` on a machine with a graphics chip. **G3** `rate-test` on the UHD 770 on Drydock and Ropewalk, the build
before beside this one; its `cap=2@30`; the cost bar. **G4** `trace-test`, `look-test` twice, `pick-test`,
`detail-test`; `play-test` on every level and the range: `errors: 0`, pictures opened. **G5** A weak machine's
first match of a visit, through the menu, before beside after: what it pays for starting at full size. **G6, the
owner on a quiet Mac:** the bench, then a match on Drydock and one on Ropewalk at Sharp, trace on
(irontide-oo3.15): the picture at 81 % or more in nine windows of ten at 60 a second, or the part of the look that
costs it named with its milliseconds.

**Checked on 2026-12-28** on the Intel UHD 770, at 7d9103c and on the preview's stage with it (bffc877). G1:
`governor ok`. G2: `size ok`; a picture taken to 59 % by eight seconds of held-back frames was at full size again
84 s after. G3: Ropewalk 58.3 a second before and 58.6 after. Drydock, five runs of each build in turn: 57.3 to 58.7
before (57.9 in the middle), 56.8 to 57.7 after (57.3); the governor took the same steps in both, both miss the bar
of 58 in most runs (irontide-iq4), and half a frame is within the runs' spread: no change that can be told. The cap
run prints `rate ok` before and after; the cost bar is met 14 times of 14. G4: `trace ok`, `look ok` twice,
`pick ok`, `detail ok`, `switch ok`; 42 pictures of the stage's scripted matches opened (every level and the range
at Sharp), `errors: 0`. G5: at the UHD 770 setting in a window of 1600 by 900, a visit's first match on Drydock ran
46, 54, 52 and 58 a second in its first 5, the next 5, the next 10 and the next 20 s, where it ran 57, 56, 57 and
58: the price of starting at full size on a machine that needs less, paid once a visit (irontide-oo3.17). The
bench ran whole on that chip. Open: G6. Records: `reports/detail-level/size/`.

**G6, on 2026-12-28** on the owner's MacBook in Brave, on the preview's stage bffc877 (irontide-oo3.15). By eye:
both levels good (D-256), with two faults on Ropewalk (below). By the record: part 1 holds, Ropewalk started at
full size and held it at 60 a second for 69 s. The bar is not met. Both levels went smaller within a minute or two
(Ropewalk to 73 %, Drydock from 73 % to 66 %) and never larger again, for a reason not known before:

6. **A timer that tells the wait.** That browser's chip timer told 18 to 28 ms a frame while every frame came on
   the beat of 16.7 ms, at every size, and 40 to 70 ms when frames were late: about how long a frame waits to be
   shown. The governor believed it, and no step up ever fitted ("a step up would take the chip 23 ms, and 14.2 ms
   is the most that fits"). Now a timer that tells more than the frames came apart (by 3 % or more, by the wall
   clock) for three seconds without one late frame is believed no more on that page, and a smaller picture is
   tried larger as where a browser tells no chip time: a step up after ten clean seconds, and after one that made
   frames late a wait of 60 s that doubles to 8 minutes.
   This also answers point 4: on this browser the timer cannot tell the page's late frames from the drawing's.
7. **What the Mac holds.** By the bench's frames (the scene drawn several times a frame), one draw at full size
   with the look costs about 15 ms while the machine is cool, and after three minutes of load 21 ms on Ropewalk
   and 24 to 26 ms on Drydock. Warm, it holds 60 a second at about 81 % of each side on Ropewalk and about 66 % on
   Drydock. The shade in corners is the look's costly part: 2.5 to 3.4 ms a draw at full size. So Drydock cannot
   meet the bar of 81 % as the look stands; whether the bar or the look gives way is the owner's to say
   (irontide-oo3.20).

**G1 again at c14dae5:** `governor ok`, with the Mac's kind of timer as cases that failed before (the picture
stayed at 55 %): back at full size 80 s after frames were held back for 20 s; a machine that warms from 14 to 20 ms
a frame ends at 81 % with four steps up in ten minutes and 0.2 % of the frames late; a timer that tells the truth
is believed as before, also at a held later beat and in a test browser that shows frames as they come. Not
checked: the fix on the Mac itself.

**The two faults of D-256.** A stain on the ground lay as a pale cloud with a straight end (irontide-oo3.18):
mended in 8292d9e, see `AGENTS.md`, Flicker. Something grey that flickers in a doorway (irontide-oo3.19, a423ad4): taken
to be the ropewalk shed's doors, whose painted frames ended in the plane of the wall's opening, so paint and brick
fought for the doorway's inside; a frame now stands 2 cm into its opening. `scripts/surface-test.mjs` is new for
it: it marks where two faces fight for a pixel. Its first version found 26 places on Ropewalk, 20 of them market
stalls' awnings (mended), and missed the door, because it could not see a fight between scenery and a wall; the
mended check finds it. What is left on Ropewalk and the other levels: irontide-oo3.21.

## Stage 6: Ropewalk and Drydock in full, then the other five in two batches (D-254)

1. **Ropewalk in full** (irontide-oo3.11): relief, baked shade and small things on every street, as on Market
   Street. **Drydock in full** (irontide-oo3.12): the same for a terminal. [assumed, D-254: the owner asked
   whether these two should be finished first; taken as yes, theirs to refuse.]
2. **Batch 1** (irontide-oo3.13): Breakers and Crosswind, each with its own light, worn surfaces, a far view and
   small things. The owner's verdict on both, then
3. **Batch 2** (irontide-oo3.14): Highrise, Topside and the Firing Line.
4. Stage 3's limits hold for each level, and stage 2's for small things: no download, built in code, the same
   every time from the seed; UHD 770, Low and Medium build none of it.

Checks per level: D1 to D7 with the level's name in Drydock's place, and M4 to M6 where it has an area. Then the
owner on the Mac, trace on: S7's rate, and by eye, once for each batch.

## Out of scope

Pictures of their own for each wall (the
reference's way: a thousand of them, 750 MB to fetch); leaner shadows; packed textures; Auto picking Sharp; the
first-person hands (their own slice, D-245); anything of the reference's art, names or look.

## What would make us stop

S7 failing on a quiet machine with the picture at its smallest and the shade in corners taken back; or the owner
seeing no clear gain on a level after its look [assumed, D-246, D-249]: then the limits themselves (built in
code, a level's download at most 80 MB) are the question to put, not one more level.
