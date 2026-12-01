# Office PCs: what was built, and what it does

Beads irontide-qha.4 to .9 · 2026-12-01 · follows [analysis.md](analysis.md) and [spec.md](spec.md)

**Measured on** the same UHD Graphics 770 (Core i5-13600, two DDR5 modules; Linux, Mesa, headless Chromium through
ANGLE on OpenGL) at a 1920x1080 screen. Raw output: [data/](data/) (`uhd770-built-*.txt`). Pictures, High beside
the new setting at its full and at its smallest size: [built-drydock.jpg](built-drydock.jpg),
[built-ropewalk.jpg](built-ropewalk.jpg), [built-crosswind.jpg](built-crosswind.jpg),
[built-breakers.jpg](built-breakers.jpg), [built-range.jpg](built-range.jpg).

## Answer

A UHD 770 now starts on a setting of its own and plays a whole match at 56 to 60 frames a second where it showed
15. **The bar (60, never under 45) is met on the training range and Breakers, about met on Drydock and Ropewalk
(57 to 59), and missed by one or two on Crosswind (56 to 58). No 10 s stretch of any match fell under 45. It is
reached by drawing small**: in a fight Crosswind is drawn at about 845x475 and scaled up, Drydock and Ropewalk
at about 906x510. That is softer than the 1280x720 the spec's draft promised. The analysis was too hopeful, for
a reason found only in the build (below). Whether soft at 57 or sharper at 45 is the owner's call (D-69).

## A whole match

`node scripts/rate-test.mjs <url> level=all bar=1`: the browser keeps its 60 Hz frame clock, 9 bots fight, the
player walks a round; 90 s, the first 10 s left out. **[measured, headless]**

| Level | Frames a second, two runs | Slowest 10 s | Drawn at (smallest) |
| --- | --- | --- | --- |
| Drydock | 58.2, 57.2 | 56.9, 52.3 | 906x510 |
| Breakers | 59.3, 58.8 | 58.4, 57.8 | 1244x699 |
| Crosswind | 57.7, 56.2 | 53.3, 47 | 844x475 |
| Ropewalk | 58.8, 57.4 | 57.6, 54.5 | 906x510, 1007x566 |
| Training range | 60.0, 60.0 | 60, 60 | 1536x864 |

A match is not the same twice (the bots fight where they meet), so two runs differ by about one frame a second.
Under Auto, with the chip named as Mesa names it, Drydock ran at 57.9 and Crosswind at 56.5.

With the draft's floor of 1280x720 the same matches ran at 45 (Drydock), 46 (Crosswind), 48 (Ropewalk), 57
(Breakers) and 59 (`data/uhd770-built-rate-floor-720.txt`).

## Why 16.7 ms was the wrong budget

With the frame-rate limit lifted, Drydock on the new setting costs the chip 15.3 ms a frame at 1536x864: 65
frames a second, and the analysis read that as "holds 60". Under a screen's clock it does not:

- Drydock in a match at 1280x720 (13.3 ms with the limit lifted): 68 % of the frames on the beat. At 1075x604:
  82 %. At 844x475 (8.6 ms): 98 %. **A frame stays on the beat when it costs about 9.5 ms with the limit
  lifted.**
- The game's own work (6 to 8 ms a frame in the browser here) and the chip's do not overlap the way two
  independent workers would, and both are clocked down by the system while they are not busy: making the page
  spin for 5 ms a frame doing nothing raised the frames on the beat from 68 % to 84 %. The game does not do
  that.
- The picture of a busy match costs more than the four quiet places of `cost.mjs`: nine soldiers alone are
  1.2 ms, and with them gone and the shadow map left alone, 1280x720 reached 85 %.

So the check that counts is the whole match. `cost.mjs` stays as a guard on what the chip can do.

## What the chip can do, limit lifted

Frames a second at the four places, mean (worst place):

| Level | UHD 770 at 1536x864 | at 844x475 |
| --- | --- | --- |
| Drydock | 65 (59) | 116 (111) |
| Breakers | 103 (95) | 193 (178) |
| Crosswind | 72 (67) | 103 (100) |
| Ropewalk | 72 (69) | 127 (123) |
| Training range | 137 (134) | 272 (264) |

The other settings on Drydock, before and after (all read the weathering from textures now): Low 44 → 51,
Medium 20 → 23.5, High 15 → 16.4.

What each part of the new setting costs on Drydock at 1536x864 (`uhd770-built-parts-*.txt`): the soldiers 1.2
ms, the lamp map 0.9, bloom 0.9, the weathering textures 1.0, edge smoothing 0.4, rain rings 0.4, the lamps'
glow 0.5 (0.2 since its blur went), a 2048 shadow map instead of 1024 0.8.

## What it does to the look

- **Stays:** the sun and its shadows, the sky, the textures, rain, the weapon, the soldiers and their shadows,
  the lamps' glow and their light on ground and walls (from the lamp map).
- **Goes, as on Low:** High's mirror image on wet ground (a sheen of sky instead), ambient shading in corners,
  light shafts.
- **Softer than Low:** shadows (a 1024 map) and, on the heavy levels, the whole picture when the governor draws
  it small. Edges are smoothed, which Low's are not.
- **Weathering:** High's pictures before and after differ by 5 % at most in any field of any level, Low's by
  0.3 % (`look-test … before=`): the stains lie where they did.
- **Lamps from the map:** right under one lamp; where pools of several lamps overlap, walls get the light of
  one lamp in their mean direction. A first version put that lamp at their mean place and lit a far wall seven
  times too bright; found on the sheets, fixed.

## Not known

- **A real screen.** Everything here is a headless browser on a 60 Hz frame clock. A window on that machine's
  own screen may do better or worse; the trace (`?trace=1`) of one match played there says.
- **Windows**, and a PC with one memory module (D-59, analysis).
- **A Mac, by hand.** The owner chose the UHD 770 setting on a MacBook (Brave, chip name hidden, a 1710x991
  screen at 2x) and found it good: 5 minutes on Drydock and 10 on Crosswind at 60 frames a second, drawn at
  1513x876 all the way, the governor never stepped (`data/mac-uhd770-by-hand-trace.txt`). That is the look at
  full size on a fast chip; it says nothing about the smallest size or about Auto.
- **The Mac under Auto.** On this chip with its name hidden, as Brave does, Auto started on High at 16 frames a second and
  was on the UHD 770 setting at 56 to 60 after 35 s (`uhd770-built-rate-auto-hidden-name.txt`). On the Mac
  itself it is bead irontide-qha.11.

## What would bring the sharpness back

In the order of what was measured: a lighter soldier for the distance (1.2 ms, `GAP:` irontide-qha.12); a shadow
map that redraws only what moves; fewer draw calls on Crosswind (424 a frame, twice Drydock's); drawing depth
first (`GAP:` irontide-qha.10).
