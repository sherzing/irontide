# Sound in space: spec

status: draft 2026-12-28 · bead irontide-rhz · [intent](intent.md) · branch `sound-space` · measures:
`reports/sound-space/`

## Words

- **Voice** — one sound playing: a shot, a step, an impact.
- **Between** — what stands on the line from a sound to the listener. A sound with a wall between is
  **muffled**: duller and quieter. Round a corner it is partly muffled.
- **Place** — the kind of spot a listener stands in, by its echo: a **room** (a roof and walls close by), a
  **street** (walls close by, open above), the **open**. A spot is a mix of the three.
- **Crack and thump** — a rifle round flies faster than sound: it cracks as it passes, and the shot itself (the
  thump) arrives later. The gap tells how far the rifle is.
- **Headphones / Speakers** — the setting "Sound for". Headphones shape a sound the way an ear hears a direction.

## What is built

1. **Arrival.** A sound with a place in the level arrives after its distance at 343 m/s. The player's own
   sounds arrive at once.
2. **Air.** The further a sound, the duller, beside getting quieter as today.
3. **Between.** Five lines are tested from a sound to the listener against the level's solids: the straight one
   and four to points 1.2 m beside and above the two ends. The share that is blocked, and whether the straight
   one crosses one wall or more, give how muffled the sound is. A muffled sound is still heard.
4. **Place.** Four times a second the listener's place is worked out from eight lines round them and one up.
   Three echoes, made in code, replace the one of today, mixed by the place. A sound from under a roof heard
   outside, or the other way round, is muffled a little more. Wind and sea are quieter in a room.
5. **Crack and thump.** A carbine's, machine gun's or bolt rifle's round passing within 6 m cracks at once, at
   the nearest point of its path; its shot follows by rule 1. Slower rounds hiss within 2 m as today.
6. **Steps.** Every living soldier's steps are heard from where he walks, by the surface under him, a step for
   each stride as the player's own: sprinting loud, walking less, crouched nearly silent. Not beyond 40 m.
7. **Sound for: Headphones / Speakers**, in Settings and on the pause screen, kept like any setting. Speakers
   is as today, and a sound behind the listener is a little duller. Starts on Speakers [assumed: nothing gets
   worse for a player who never opens Settings].

## Checks

`node scripts/sound-test.mjs <url>` renders the game's own sound without a sound card (48 kHz) in a scripted
match and prints each number. It finds its spots in the level itself. "Before" is main.

- **S1 Arrival.** A carbine shot at 10, 60 and 200 m begins 29, 175 and 583 ms after it is fired, each
  within 5 ms (before: 0). The player's own shot begins within 2 ms.
- **S2 Air.** The share of a shot's sound above 4 kHz is at least 10 dB smaller at 200 m than at 10 m.
- **S3 Between.** At the same distance (20 to 30 m), a shot with a house between is 5 to 14 dB quieter than one
  in plain sight, and at least 12 dB quieter above 2 kHz. One round a corner (some lines free) lies between.
- **S4 Place, without a browser.** Inside Drydock's warehouse the place is a room (0.6 or more), on its quay
  the open (0.6 or more), in a lane of Ropewalk a street (0.5 or more). The same shot in the three: in the
  first 250 ms after it the echo is loudest in the room and quietest in the open; after 600 ms the other way
  round.
- **S5 Crack and thump.** A carbine round from 150 m passing 2 m from the listener: a crack within 20 ms and
  the shot 437 ms after it, within 10 ms. A submachine gun's round: no crack.
- **S6 Steps.** A soldier sprinting past at 8 m gives a step for every 2.5 m; walking, one for every 2 m and at
  least 3 dB quieter; crouched, at least 6 dB quieter again. None from one who stands, is dead or is 45 m off.
  On steel plate the step rings (a peak near 190 Hz that concrete has not). The player's own steps are as before.
- **S7 Headphones.** A sound 10 m to the right is at least 6 dB louder in the right ear and 0.3 to 0.9 ms
  earlier there. The same sound in front and behind differ by 3 dB or more in some third of the spectrum.
  **Speakers:** left and right as before; behind, at least 3 dB duller above 4 kHz than in front.
- **S8 Cost.** Ten seconds with forty voices on Headphones render in under 2.5 s on the Intel test machine. In
  a scripted match with nine bots, what the game spends on lines for sound is under 0.15 ms a frame on average.
- **S9 Nothing else moves.** `play-test` on every level and the range: `errors: 0`, pictures opened. At most
  forty voices at once, as before. `shared/` and `server/` are untouched.
- **S10 The owner's ear.** One page with the same moments before and after as clips: a shot at 10, 60 and
  200 m; one behind a house; one's own shot in a room, a lane and the open; a rifle round passing; steps coming
  round a corner; a sound walked round the head. Then the preview.

## Out of scope

Recordings, voices, music. Bots that hear steps. Sound through doors that are open or shut. Echo that depends
on where the sound is made as well as where it is heard, beyond rule 4's roof.

## What would make us stop

Two rounds of clips and play without a clear gain to the owner's ear (intent). A cost that S8 cannot meet on
Headphones: then Headphones shapes only the nearest voices.
