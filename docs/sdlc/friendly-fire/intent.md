# Friendly fire: intent

status: draft 2026-12-15, written on the owner's word (D-206) · not yet grilled: the questions at the end are its
first round · frozen once the owner accepts it · bead irontide-7vj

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

1. **Team deathmatch can be played with friendly fire.** A round then hits whoever it meets first, of either
   side, and stops there. Without it a match plays as today.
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
- The crews are redone once, not twice. The factions draft (`../factions/intent.md`, not yet grilled) puts four
  crews in place of the eight and a player's crew on their own arms; it and this intent are settled together.

## Not in this slice

Deathmatch, which has no sides. Co-op against bots. Punishing a player beyond the score: no kick and no ban,
since the game has no accounts. Voices and calls ("friendly!").

## What would make us stop

- **Bots cannot be kept off their own side.** If a match of bots still loses more soldiers to their own side
  than the spec allows, friendly fire is for rooms of people only.
- **The sides still cannot be told.** If on pictures at 10, 30 and 60 m in each level's light the owner takes a
  soldier for the wrong side, the sign is drawn again before friendly fire is switched on anywhere.
- **Fights freeze.** If nobody fires into a fight a teammate is in and the owner finds the matches duller.

## Open, for the grill's first round

1. Factions and this: one slice or two, and which first? Both redo the crews.
2. A setting that starts unticked, of team deathmatch only (One life with it), or of every team mode?
3. The eight crews: one look a side, the factions' two a side, or all eight under one plain sign of the side?
4. What tells a teammate: something worn (a band, a light, the side's colour), something over him (a mark in
   place of the name), or both? Through a wall? For someone who cannot tell two colours apart?
5. A hit on one's own side: the full damage, less, or thrown back at the one who fired? And in the score?
6. Bots: do they also step out of a player's line? How many deaths by one's own side may a seeded match have?
7. How is "told before the trigger" checked: the owner's eye on pictures at 10, 30 and 60 m, a measured size
   of the sign on the screen, or both?
