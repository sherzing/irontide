# Sound in space: intent

status: accepted 2026-12-28 (D-252) · bead irontide-rhz · [spec](spec.md)

## The problem

A match is heard flat. Every sound is made in code (`client/src/audio.js`). A sound of another soldier's is
panned left or right and gets quieter with distance, and that is all the game says about where it is.

- A shot 200 m off is heard the instant it is fired, and as bright as one at 10 m, only quieter.
- A shot behind a house sounds like one in the open.
- A room, a lane between houses and an open quay have the same echo.
- Nobody but the player is heard walking: a soldier can run up behind a player in silence.
- A round that passes close hisses, within 2 m. Nothing tells how far away its rifle is.
- Left and right is all the direction there is: nothing says in front, behind or above.

The owner asked what comes next towards a match that feels real, was shown the four largest gaps found in the
code, and chose this one (D-252). It costs no frame rate, which counts on a Mac that already draws Sharp at a
little over half its size (D-251).

## The outcome

With eyes shut, a player can tell of a sound where it is, how far it is, and whether something stands between;
and can tell the kind of place they stand in by what a shot does there. A soldier who runs round a corner is
heard before he is seen. On headphones a direction is exact; on speakers left and right carry it, and distance,
walls and echo carry the rest.

## For whom

The owner and the younger players, who play on a MacBook through its speakers or through headphones, as it
comes. Players on office PCs: nothing here may cost them frames.

## Not in this slice

Recorded sounds. Voices and shouts. Bots that listen for steps. Music. New sounds for the weapons, beyond
repairing what measuring shows wrong.

## How we will know

The game's own sound is rendered without a sound card and measured: when a sound arrives, how loud, how dull,
how much echo, how the two ears differ. The same moments before and after go on one page as clips the owner
listens to, with what they play with. Then the preview is played.

**What would make us stop:** two rounds of clips and play without a clear gain to the owner's ear. Then the
sounds themselves are the weak part, and recordings are looked at instead.

## Answers from the grill (2026-12-28)

1. Heard through: "Both, it varies". The game gets a Headphones / Speakers setting and both are tuned.
2. "Made in code (Recommended)". Recordings would be their own step.
3. Other soldiers' steps: "Yes, everyone (Recommended)": enemies too, by surface; running loud, walking
   less, crouched nearly silent.
4. Judging: "Clips, then play (Recommended)", with the stop rule above.
