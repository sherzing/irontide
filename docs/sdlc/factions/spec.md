# Factions: spec

status: draft 2026-12-15, from the grill of that day (D-208) · for the owner to accept · bead irontide-biw ·
intent: [intent.md](intent.md) · every point marked **[assumed]** is mine and the owner's to overturn

## Words

- **Faction**: one of the two sides, as people. **The law** wears uniform; **the others** wear their own
  clothes. On screen they need a name each: **Watch** and **Freight** **[assumed]**. In the code a faction is
  the team it always was (1 and 2).
- **Crew**: one of a faction's two looks; four in all. Looks only.
- **Uniform**: one dark colour from head to foot, with a helmet. **Own clothes**: no helmet,
  top and trousers of two different colours, nothing matching the next man.
- **Entry card**: what a player sees when going into a match that has sides.

## The four crews

Names **[assumed]**. The range target stays as it is. The Watch's second crew has three candidates: all are
drawn for the sheet, the owner picks one there, and the others are dropped before the quiz (D-209, D-211).
The first draft's respirator is gone: the owner found it odd. The favourite so far is the third, today's
Clearance Divers without the air tanks. As it stands it breaks "No soldier is a signal" below (its teal has a
saturation of 0.85, its face plate glows), so it is drawn twice, as it is and inside that rule, and the owner
chooses on the sheet which of the two it is to be.

| Faction | Crew | Head | Chest | Paint |
| --- | --- | --- | --- | --- |
| Watch | Boarding Team, the American way | rails and a headset on the helmet | plate carrier, pouches | one dark grey-green |
| Watch | *(candidate)* Night Section, the British way | goggles pushed up on the helmet, face covered | black vest, rope | all black |
| Watch | *(candidate)* Quay Patrol, armed police | a clear visor tipped up on the helmet, face covered | vest with a plain grey panel, no word | all black |
| Watch | *(candidate, the favourite so far)* today's Clearance Divers without the air tanks | a teal face plate, teal bars on the helmet | nothing added | graphite, teal flashes |
| Freight | Hill Men | head wrapped in a scarf | chest rig over a jacket | olive top, tan trousers |
| Freight | Runners, a cartel's gunmen | cap or bare head, a neck scarf | a vest over a shirt | shirt and jeans of their own |

Head and chest are modelled and hung on the one body (`client/src/crewkit.js`); the rest is its one texture
repainted, by part of the body where a top must differ from the trousers. No law crew wears tan or olive
**[assumed]**: the owner's "delta force" look is kept in its cut, not in its colours.

The body's head is a helmet already, 0.20 m across and 0.23 m from front to back. A law crew keeps it and is
told by what sits on it: a shell hung over it has to be larger than it everywhere and reads as a ball on the
body, which the owner threw out on the first draft (D-210). For the others this is open: a scarf wrapped close
can pass, a cap or a bare head needs the head taken off and another put in its place (bead irontide-biw.11).

## What is built

1. **Four crews in place of the eight** (`shared/crews.js`), as in the table, with the candidate the owner picked.
2. **No soldier is a signal.** No colour on a soldier or his kit is stronger than a saturation of 0.45 or
   brighter than 0.8 (today's lime has 0.77, the orange 0.88, the white plate is 0.91 bright). No visor glows.
   The one exception is a flag on its carrier's back: a carrier is meant to be seen.
3. **Nothing floats over a soldier.** The name over a teammate goes. A teammate's name shows under the
   crosshair, in white, when the crosshair rests on him within 20 m with nothing solid between: there within
   0.15 s, gone 0.3 s after **[assumed: the two times]**. Never an enemy's. A player who is down and watching
   still reads whom they watch.
4. **The entry card.** Going into team deathmatch, capture the flag or Sabotage, in a quick match or a room,
   the player sees their own soldier as the others will see him, turning, with the faction's name, the crew's
   name and "You are with the Watch". Two buttons, each also on a key for either hand: **Go** and **Change
   sides**. The card closes on Go, or by itself after 8 s; until then the player is not in the match and
   cannot be shot. A room's match does not wait for it; a quick match against bots does.
5. **Changing sides** happens on the card and nowhere else **[assumed]**. It is granted when bots can be moved
   so that the sides stay within one soldier of each other: friends may gather on one side while bots fill the
   other. Otherwise it is refused and the card says why. The new side's crew is the one the player chose for
   that faction.
6. **The player's arms are their crew's**: sleeves and gloves in first person follow it.
7. **The screen speaks of factions.** The score shows the player's faction first, marked as theirs. Score,
   scoreboard, the end of a match, the lines of Control and the Crew drawer say Watch and Freight; the words
   "blue" and "red" appear nowhere. The two colours stay on a flag's cloth, on the compass and in the digits
   of the score: blue for the Watch, red for the Freight.
8. **Where there are no sides** **[assumed]**: in a deathmatch a player wears the crew they chose for it, any
   of the four, and there is no card. In co-op every player is the law and the enemies are the others. Bots
   are dealt either crew of their faction.

## Stages

1. **The sheet and the quiz.** Six soldiers on the bench: the three settled crews and the three candidates. The
   owner picks the Watch's second crew, then calls the quiz on the four. Nothing changes in a match that is
   merged. A crew that fails is drawn again before anything else is built.
2. **In the match.** Points 2 to 8, on the preview.
3. **Played on the beta**, friendly fire off, for a week. The shot report counts the rounds a player fires that
   pass through a teammate, with level and distance. That number is where friendly fire starts from; this
   slice sets no bar for it **[assumed]**.

## Acceptance

1. **Sheet.** `node scripts/crew-sheet.mjs` shows the crews front, back and at 40 m: six until the owner has
   picked, four after, and no dropped candidate is in any file. `shared/crews.js` holds none of the eight old
   ids. A script reads every colour of a crew and its kit: none over 0.45 saturation or 0.8 brightness; every
   law crew one colour head to foot and with a helmet; both of the others with top and trousers apart and
   without one.
2. **Quiz.** A page shows 48 single soldiers, one at a time for one second each, then asks: Watch or Freight?
   They are cut from the game as a player sees them at 1600 × 900: every crew at 10, 30 and 60 m, standing and
   crouched, spread over the light of all six levels, in an order fixed by a seed. **48 of 48 passes.** A wrong
   call is listed with its crew, level and distance. A quiz closed halfway keeps its calls.
3. **Equal to see.** On the quiz's pictures the contrast of a soldier against what is round him, averaged over
   all 48, differs between the factions by no more than a fifth **[assumed: the measure and the fifth]**.
4. **Nothing floats.** In a scripted team match no name is drawn over any soldier at any distance. A teammate
   under the crosshair at 10 m: his name within 0.15 s. At 25 m: none. Behind a wall at 10 m: none. An enemy
   at 10 m: none. The crosshair moved off him: gone within 0.5 s.
5. **Card.** A scripted start of each team mode shows the card with the right faction and crew, and the player
   takes no damage while it is up. It closes on Go and after 8 s. Change sides: the roster, the soldier shown
   and the score's mark all change; pressed twice, everything is as at first and no soldier is left over. With
   no bot to move and the sides even, it is refused, nothing changes and the card says why. A player who
   leaves while the card is up leaves no soldier behind. A deathmatch and co-op show no card.
6. **Arms.** A first-person picture of each crew shows its sleeve and glove (`scripts/vm-shot.mjs`).
7. **Words.** A script plays every team mode to its end and reads every text the page shows: score,
   scoreboard, end, Control's lines, objective, menu, Crew drawer. "blue" and "red" occur in none.
8. **A stored crew that is gone.** A player stored with an old crew, and a player's file of an older build,
   open with the faction's first crew: no message, no error (`scripts/profiles-test.mjs`).
9. **Builds that differ.** A server of this build given a crew it does not know deals one of the side's; a
   page of this build told a crew it does not know draws the side's first. No error either way
   (`scripts/net-test.mjs`).
10. **Cost.** With twenty soldiers in view on the built-in Intel graphics at Medium, the frame rate is within
    2 frames of today's (`scripts/bench.mjs`, same place, `&dr=0`).
11. **Rules untouched.** `node scripts/sim-test.mjs` exits 0 and its match numbers do not move: a crew is looks.

## Said beforehand

- **You will not know which teammate is which beyond 20 m.** Only that he is one, by his dress.
- **Dress alone is the hard way.** With friendly fire later, mistakes at range and in poor light are part of
  the game. The quiz is the one gate before that.
- **A level favours one side.** Dark uniforms show on sand and concrete, earth colours in a dark alley. The
  average over the levels is held, not each level.
- **"Own clothes" is paint and a vest on an armoured body.** It may not pass the sheet. Then a second body is
  the owner's new decision, not a quiet extra.
- **Sides change only on the card.** Who closes it too fast plays the match on the side they were dealt.
- **The names are mine.** Watch, Freight and the four crews' names stand until the owner sees them on the sheet.
