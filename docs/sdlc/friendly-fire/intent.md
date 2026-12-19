# Friendly fire: intent

status: done 2026-12-19 · the owner played it on the preview, found it good and had it merged (D-229); the
slice is closed and this folder is history · written 2026-12-15 on the owner's word (D-206), grilled 2026-12-18 (D-223): the answers are at the end
· factions came first (D-207) and its crews are built · frozen once the owner accepts it · bead irontide-7vj

## Problem

In a team match a round cannot hurt the shooter's own side. It does not even stop there: it goes through a
teammate as through air and hits whoever stands behind him. So nobody has to mind where a teammate stands: a
side fires through its own men, and a full doorway costs nothing. In matches of bots 3 rounds in 100 pass
through a soldier of the shooter's own side, 31 for every 100 that end on an enemy
(`reports/friendly-fire/own-side.txt`, thirty seeded matches). Only a blast knows no sides: dangerous goods and
the charge of Sabotage hurt everyone they reach.

Switched on as the game stands, friendly fire would punish a player for what they cannot see:

- **Whose side a soldier is on** has to be worked out. Eight crews, four a side, cold colours for BLUE and warm
  for RED: but BLUE's Bar Pilots wear lime and its Cutter Crew white, RED's Low Tide Runners sand. A teammate
  has his name over his head and an enemy has none; its letters are 20 cm high, two pixels at 50 m.
- **Which side the player is on** the screen does not say while they play. The score reads Blue and Red with no
  mark on their own, and their hands wear the same gloves on either side.

The owner, on 2026-12-15: "Right now every shot only hits enemies, but I would like to be able to have friendly
fire in team deathmatch. ofr this, the 2 groups with 8 uniforms are too much. I need a better way of knowing
which side I'm on and who are my team mates."

## Outcome

1. **Team deathmatch and Sabotage can be played with friendly fire.** A round then hits whoever it meets
   first, of either side, and stops there. Without it a match plays as today. The rule itself belongs to no
   mode: another mode with sides gets it by being offered the switch.
2. **A player knows their own side at any moment of a match**, without opening the scoreboard.
3. **A teammate is told from an enemy before the trigger is pulled**: at the distances and in the light the
   levels are fought in, by someone who has never learned the crews, and without reading a name.
4. **A hit on one's own side is told to both**: the one who fired learns what they did, the one hit learns it
   was their own side, and no score rewards it.
5. **Bots play by it.** A bot holds its fire while one of its own stands in the line, so that a side of bots
   does not cut itself down. How many deaths by one's own side still make a match is a number in the spec.

## Guardrails

- What tells the sides apart is looks only: the same body to hit, the same speed, nothing to hide behind.
- A match without friendly fire gains the same signs and loses nothing.
- The browser keeps deciding hits and the server keeps refusing what cannot be.
- Telling the sides apart is not this slice's work. Factions (`../factions/spec.md`) comes first and brings it:
  four crews in place of the eight, a side told by dress alone, the player's own side on the screen. Outcomes 2
  and 3 are met there and only checked again here, with friendly fire on.

## Not in this slice

Deathmatch, which has no sides. Co-op against bots. Punishing a player beyond the score: no kick and no ban,
since the game has no accounts. Voices and calls ("friendly!").

## What would make us stop

- **Bots cannot be kept off their own side.** If a match of bots still loses more soldiers to their own side
  than the spec allows, friendly fire is for rooms of people only.
- **The sides still cannot be told.** If on pictures at 10, 30 and 60 m in each level's light the owner takes a
  soldier for the wrong side, the sign is drawn again before friendly fire is switched on anywhere.
- **Fights freeze.** If nobody fires into a fight a teammate is in and the owner finds the matches duller.

## Settled in the grill

2026-12-15 (D-207, D-208): factions is a slice of its own and comes first; four crews; a teammate is told by
dress alone, his name only under the sights within 20 m; checked by the owner's quiz at 10, 30 and 60 m.

2026-12-18 (D-223), the owner's four answers:

1. **Order**: the spec and the build now, as an option that starts switched off, on the preview; the quiz is
   built beside it and decides whether friendly fire goes into the live game.
2. **Where**: "team deathmatch and sabotage would makes sense. but in general, once you build it as part of the
   targeting and damage model, it should be easy to be added to any game mode and not be limited".
3. **A hit on one's own side**: the full damage, and a teammate killed costs a point.
4. **Bots** know the sides and hold their fire while one of their own stands in the line.
