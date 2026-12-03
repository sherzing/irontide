# Load time: intent

status: accepted 2026-12-03: the owner answered the grill's four points, and set the aim of outcomes 2 and 3
in their own words (D-127) · bead irontide-cme · the facts: [analysis](analysis.md) · the [spec](spec.md)

## Problem

A level takes long to open, and a level the browser has been in before does not open much sooner.

The owner, on 2026-12-03: "levels load quite slow, even when there they were open in the browser before. Could
content be cached with an etag if it doesn't change."

The game does that already: every file carries a tag made of its bytes, and a browser keeps textures, models
and skies for a day and then asks whether they changed. Measured on the build of 2026-12-02, on Ropewalk, the
heaviest level, on this project's Linux machine:

- **A first visit** downloads 57 MB in 175 files and is in the match after 7.5 s.
- **A repeat visit** downloads nothing, 170 files come from the browser's cache, and it is in the match after
  4.3 to 4.8 s. For about 3 of those the page is busy.

So a repeat visit waits for the page's own work: every texture is unpacked and put on the graphics card again,
sixty shader programs are compiled again, the sky is read and the soldiers' clothes are painted again. A first
visit waits for 57 MB besides, 54 of them pictures. None of this is measured on the owner's Mac.

## Outcome

1. **The game says what a load cost**: seconds, megabytes downloaded, files taken from the cache. The owner
   reads it on their own machine, and "slow" is a number. This comes first: the bars below are set from it.
2. **A level the browser has been in before opens in half the time** it takes today, on the owner's Mac and on
   the PC with the UHD Graphics 770. That is the first bar. The aim is the owner's: "if a level was there
   before it should be immediate".
3. **Going back to a level in the same visit is immediate**: it is on screen within a second.
4. **A first visit downloads less**: the heaviest level under 40 MB on High, under 25 MB on the UHD 770 setting
   and on Low.
5. **A level holds less of the graphics card's memory** than today (2.2 to 3.1 GB at High), or no more.

## Guardrails

- On High and Ultra the picture is the one of today: `look-test` prints `look ok`, and the owner finds no
  difference in play.
- The frame rates the levels hold stay held; nothing new is compiled or unpacked during a match.
- A release still installs without a build, and a server still needs nothing but Node and plain HTTP.
- A browser that holds a file never downloads it again because of this work.

## Out of scope

- A new renderer (WebGPU), a physics library, another way to carry a room's messages: the
  [analysis](analysis.md) says why none of them serves this.
- A new look of drawn patterns in place of photographed surfaces. The frame rate in a match.

## What would make us stop

- **On the owner's Mac the wait is the download**, because their browser keeps no cache (a private window, or
  a setting that empties it). Then the answer is that setting, and of this slice only outcome 4 is left.
- **Packed textures cost more than they give**: a first visit that grows by more than a quarter, or a
  picture on High the owner can tell from today's.
- **Half is not reachable** without changing what the levels look like, and the owner prefers the look.
