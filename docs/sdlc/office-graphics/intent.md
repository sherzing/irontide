# Office PCs: intent

status: draft — needs my acceptance (answers D-56 to D-59 in docs/product/decided.md) · bead irontide-qha

## Problem

The game is made to look photoreal and is tuned on machines with capable graphics. Most people sit at something
else: an office PC or laptop that draws with the graphics built into its Intel processor. On such a machine (UHD
Graphics 770, a 1920x1080 screen) the game starts at its High setting and draws the heaviest level, Drydock, at
15 frames a second; where it lowers its own resolution it reaches about 30 with a blurred picture. The Low setting
reaches 44 on Drydock and 48 to 56 on Ropewalk and Crosswind, which a 60 Hz screen shows as 30; only Breakers
holds 60. Low also has rough edges, and where High mirrors the wet ground Low shows a plain sheen. *(Measured on
that chip, 2026-11-30, the 30 computed from it: [analysis.md](analysis.md).)*

So someone who is invited to a match and opens the game at work sees a slideshow, does not know that a setting
would help, and the setting that helps most still does not run smoothly.

## Outcome

On an office PC with built-in Intel graphics of the UHD Graphics 770 generation, at a 1920x1080 screen, the game
runs at 60 frames a second and never under 45, on every level, and is plainly the same game: the sun and its
shadows, the sky, the textures, the weapons and the soldiers. The player does nothing for it: the game finds the
setting for the machine the first time it starts.

It is judged on a UHD Graphics 770 under Linux, per level, at fixed places and through a whole match, and by
pictures of the same places beside the High setting's.

## Guardrails

- A machine that runs the game well today keeps its look and its frame rate.
- A setting the player has chosen is never changed by the game.
- A setting changes how a level looks, not what a player can see: nobody gets to look through smoke, rain or
  shadow, or to see further, by choosing a lower one.
- The levels stay one set of data. No second, simpler set of levels or models is kept by hand.

## Out of scope

- Older or weaker graphics (UHD Graphics 630 and before), phones and tablets.
- Windows as a measured target. It stays an estimate (D-59).
- Screens larger than 1920x1080 at full sharpness: the game may draw smaller and scale the picture up.
- Loading time, download size and the network.

## What would make us stop

If the analysis shows that 60 frames a second on this chip takes away what makes a level look like itself, the
work stops before anything is built and the owner chooses between a lower frame rate and a plainer look (D-56).
