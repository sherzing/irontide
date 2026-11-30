# Office PCs: analysis

Bead irontide-qha.2 · 2026-11-30 · answers the intent's question: what does it take, and is the bar within reach?

**Measured on** a UHD Graphics 770 (Core i5-13600, two DDR5 modules; Linux, Mesa, Chromium through ANGLE on
OpenGL) at a 1920x1080 screen with `scripts/cost.mjs`: four fixed places per level, a deathmatch with 9 bots,
dynamic resolution off, the browser's frame-rate limit lifted, 4 s per place. Numbers are **[measured]** unless
marked. Raw output: [data/](data/).

## Answer

**The bar is within reach, and the look can stay.** On that chip almost all of a frame is spent shading
surfaces, and two parts of that shading can be had far cheaper: the weathering every surface computes per pixel,
and the lamps. With those two taken out, Drydock, the heaviest level, runs at 70 frames a second (64 at its worst
place) where Low runs at 44 (36) today. Nothing has to change in a level, a model or a texture. What it takes is
in "What reaches the bar" below; what the stop rule of the intent asks about is in "What it does to the look".

## Today

Frames a second at a 1920x1080 screen, mean of the four places (worst place):

| Level | Low, draws 1536x864 | Medium, 1920x1080 | High, 1920x1080 |
| --- | --- | --- | --- |
| Drydock | 44 (36) | 20 (17) | 15 (13) |
| Ropewalk | 48 (45) | 26 (25) | 20 (18) |
| Crosswind | 56 (54) | 32 (30) | 23 (22) |
| Breakers | 77 (68) | 45 (40) | 32 (29) |

- The game starts on High. With its resolution lowered to the floor (55 %) High would reach about 30 on Drydock.
  **[computed from the frame costs]**
- A 60 Hz screen shows a frame that takes a little over 16.7 ms as 30 a second, so 44 to 56 is seen as 30.
  **[measured: headless under a 60 Hz frame clock, frames arrive at 16.7, 33.3 or 50 ms and nothing between]**
- Low on Drydock costs 6.9 ms plus 11.9 ms per million pixels (31.5, 23.0, 18.0 and 13.1 ms at 1920x1080,
  1536x864, 1280x720 and 960x540). To hold 60 at its worst place, today's Low would have to draw 960x540.

## Where a frame goes

Drydock on Low, 23.0 ms. Each line is what the frame loses when that part is taken away:

| Part | ms |
| --- | --- |
| The level in one flat colour: geometry, the sun's shadow map | 5.4 |
| Colour textures | 1.6 |
| Weathering computed per pixel (stains, streaks, puddle shapes) | 4.0 |
| Rain ripples in the puddles | 0.7 |
| Lighting | 8.8 |
| Effects after the scene: light shafts 0.5, composite 0.4, bloom 0.5, final 0.8 | 2.2 |

- **Lighting, split:** the lamps about 4.2, gloss (highlights and the mirrored sky) 2.4 with the lamps and 1.0
  without them, the sun's shadow 1.8,
  the sky's even light 0.3. Low keeps 9 lamps in every surface's shader: 6 of the level's and 3 dark ones for
  muzzle flashes and explosions. Two runs that switched off only some of them (the level's 6: 4.5 ms; one dark
  one: 1.7 ms) do not add up with the run that switched off all 9, so the split between them is not settled.
- **What does not matter**, each under 1 ms: a 1024 shadow map instead of 2048 (0.5), bloom (0.7), the soldiers
  (0.6), everything beyond 60 m (0.6), 8-bit instead of half-float pictures (0.4).
- **Drawing depth first** (the level once without colour, so that a hidden surface is never shaded) takes the
  mean from 23.0 to 21.0 ms and the worst place from 28.0 to 22.2 ms. Once shading is cheap it costs more than
  it saves (14.8 against 12.9 ms).
- **Not measured:** the preset's lamp count and texture filtering. The script's change came after the menu had
  built the level, so those two rows in `data/uhd770-drydock.txt` ("low no lamps", "low aniso 1", "+lamps 10",
  "+aniso 8") show no difference and mean nothing.

What each extra adds to a frame on Drydock: reflection 5.3 ms on Low and 5.5 on Medium; edge smoothing (MSAA 2x)
2.8 on Low and 5.1 on Medium at full size; ambient shading 3.9; the sun's shadow map every frame instead of every
third 2.0; light shafts 0.4 on Medium. High spends 12.7 ms on the reflection, 5.5 on ambient shading and 2.8 on
light shafts.

## Candidates

All on Low's settings at 1536x864 unless said. "No weathering" stands in for weathering read from a texture, and
"lamps off" for lamp light read from a map: both leave out a little that the real thing will cost.

| Candidate, Drydock | ms | Frames a second (worst place) |
| --- | --- | --- |
| Low today | 23.0 | 44 (36) |
| No weathering | 18.3 | 55 (49) |
| No weathering, depth first | 18.2 | 55 (53) |
| No weathering, lamps off (**G**) | 14.2 | 70 (64) |
| G at 1280x720 | 11.6 | 86 (81) |
| G without gloss | 13.1 | 76 (73) |

The same at 1536x864 on every level, frames a second (worst place):

| Level | Low today | No weathering | G |
| --- | --- | --- | --- |
| Drydock | 44 (36) | 54 (49) | 70 (64) |
| Ropewalk | 48 (45) | 57 (54) | 76 (75) |
| Crosswind | 56 (54) | 62 (60) | 73 (70) |
| Breakers | 77 (68) | 88 (81) | 106 (98) |

## What reaches the bar

1. **Read the weathering from a texture.** About 4 ms on Low, more on Medium and High where more pixels are
   drawn; no change to the look. It helps every machine.
2. **On Low, take the lamps out of the surface shader** and read their light from a map drawn once per level.
   About 4 ms.
3. **Draw 1536x864 and no smaller than 1280x720, sharpen while scaling up, smooth the edges in the last pass.**
   MSAA 2x costs 1.5 ms on the candidate; a filter in the last pass is cheaper. **[the filter's cost is an
   estimate]**
4. **A governor that knows the screen's rhythm.** Today it lowers the size below 47 frames a second and raises
   it above 56. On a 60 Hz screen there is nothing between 60 and 30, so a machine that just misses goes to the
   floor and stays at about 30 (seen on an Apple M1 at High, irontide-zve.7).
5. **Pick the setting at the first start**, since the default is High.

Estimate for the finished Low: G plus about 1.5 ms for the texture reads, the lamp map and the edge filter. On
Drydock at 1536x864 that is about 15.7 ms, 64 frames a second, with the worst place (about 17 ms) just over the
16.7 ms beat; at 1280x720 about 13 ms, with room. So on Drydock the governor will sit between the two sizes.
Ropewalk and Crosswind hold 1536x864 with little to spare (about 15 ms), Breakers easily.
**[inferred from the measurements]**

## What it does to the look

[look-drydock.jpg](look-drydock.jpg), [look-ropewalk.jpg](look-ropewalk.jpg): two places per level; High, Low
today, candidate G.

- **Stays:** the sun and its shadows, the sky, the textures, rain, the weapon, the soldiers, the lamps' glow.
- **Goes with Low already:** High's mirror image on wet ground (Low shows a sheen of sky instead), ambient
  shading in corners, light shafts, smoothed edges.
- **In the candidate's pictures only:** surfaces are cleaner (the stains come back with the texture), and the
  lamps no longer light the ceiling and ground around them (that comes back with the map).
- **A dead end:** switching off gloss as well saves another 1 ms but turns metal and wet ground dark. Not
  proposed.

The stop rule is not met: nothing that makes a level look like itself has to go.

## Not known

- **Windows.** Not measured (D-59). The earlier benchmark's reading of published scores puts Windows at or above
  these numbers.
- **One memory module.** Built-in graphics lose a fifth to a quarter with one module **[published, from the
  benchmark report of irontide-vik]**. This machine has two.
- **A whole match.** The four places are not a match's worst moments (a firefight with smoke, many soldiers in
  view). The spec's check plays a match under a 60 Hz clock.
- **The real costs** of the texture reads, the lamp map and the edge filter: estimated at 1.5 ms together.
