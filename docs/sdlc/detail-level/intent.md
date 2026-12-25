# Detail level: intent

status: draft 2026-12-25, waits for the owner's review · written from the owner's ask of 2026-12-25 and an
investigation (`reports/detail-level/`) · bead irontide-oo3

More to see in a level, at 60 frames a second on the Mac.

## Problem

Beside a browser shooter the owner named on 2026-12-25 (a stone town under a dam), IRONTIDE's levels look
bare: walls are one flat surface with a flat window, few small things stand about, nothing lies beyond the
playing field. Measured on one machine with one script, the reference shows 2.5 to 3.3 million triangles in a
view and holds about a thousand small textures, one per wall or object; IRONTIDE shows 0.3 to 1.2 million and
holds about 230 tiling ones.

At the same time IRONTIDE's picture on the owner's MacBook Air (M5) is soft. At the setting High the game
holds 60 frames a second there only by drawing 1514×878 pixels of a screen that has 3420×1984, and stretching
the result. The frame is spent on what each pixel costs (four-fold edge smoothing, light shafts, per-pixel
shade in corners, a mirror pass, fourteen lamps computed for every pixel), which is the reverse of how the
reference spends it: cheap pixels, baked shade, many triangles.

## Outcome

On the MacBook Air (M5), in the browser the owner plays in, at 60 frames a second:

- the picture is drawn at the screen's own sharpness, or close to it;
- a house wall has relief one can see from the side: frames, sills, shutters, doors, gutters, roof edges;
- a street or yard holds several times the small things it holds today;
- corners, eaves and the ground under things are shaded without a cost per frame;
- there is something to look at beyond the edge of the playing field.

A screenshot of a street stands up beside one of the reference in how much there is to see, with IRONTIDE's
own harbour look, names and art.

## For whom

The owner and their friends on Apple-silicon Macs (M2 to M5). Players on office PCs with built-in graphics
keep today's picture and frame rate: added detail belongs to the settings a strong machine uses.

## Not in this slice

- Nothing of the reference's art, names, layout or look.
- New levels, new weapons, new soldiers.
- A change of what a bullet or a player collides with: detail is looks only, as dressing is today.
- A download in the hundreds of megabytes (the reference fetches about 750 MB; a level of IRONTIDE 45 to 54).

## How we will know

1. The bench on the Mac (task irontide-oo3.3) says how many pixels and triangles the M5 holds at 60 with
   cheap pixels: that number sets the budget before anything is built.
2. One street of one level is built to the new measure and judged by the owner on the Mac beside today's.
3. The frame rate on the M5 stays at 60 (median of ten-second windows, none under 55) at the screen's size the
   budget names, read from the session's record.
4. The UHD 770 setting draws the same level at its frame rate of today, within 2 frames a second.
5. The level's download stays within the size the owner sets.

## Open questions for the owner

1. The premise: is the soft picture on the Mac part of what you mean by detail? (recommended: yes, it comes
   first, because every later gain is seen through it)
2. Some of High's effects would become cheaper versions: light shafts, the mirror on wet ground, lamps as real
   lights. Acceptable if the side-by-side looks better overall? (recommended: yes, judged by eye on the Mac)
3. How large may a level's download become? (recommended: up to 80 MB, with packed textures)
4. Where may new surfaces come from: built in code and from the free libraries used today, or also pictures
   made with an AI picture tool as the reference's maker does? (recommended: code and free libraries first)
5. Which level first? (recommended: Ropewalk, the street level, closest to the reference's kind of place)
6. What would make us stop? (recommended: if the bench shows the M5 cannot hold the screen's size with cheap
   pixels plus two million triangles)
