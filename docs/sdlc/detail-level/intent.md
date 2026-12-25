# Detail level: intent

status: accepted 2026-12-25 with its recommended answers (D-243: "I'm ok with your suggestion. let's start with
cheap pixels first and improve one street on ropewalk") · written from the owner's ask of 2026-12-25 and an
investigation (`reports/detail-level/`) · the [spec](spec.md) · bead irontide-oo3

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

## What the owner answered (D-243)

The bench ran on the Mac the same day: every run that came up held 60 a second, also the cheap settings at the
screen's own 3420 by 1924 with 8 million triangles added. The runs last 8 s each and the browser shows 60 at
most, so how the Mac does over ten minutes is read from a played match (spec, stage 1).

1. The soft picture on the Mac is part of detail and comes first. **Cheap pixels first.**
2. Some of High's effects may become cheaper versions if the side by side looks better, judged by eye on the
   Mac. [assumed from "ok with your suggestion"]
3. A level's download may grow to 80 MB. [assumed]
4. New surfaces are built in code and from the free libraries used today. [assumed]
5. Ropewalk first: **one street of it.**
6. The stop was the Mac not holding the screen's size with cheap pixels and two million triangles. The bench
   answered it: it holds, with eight.
