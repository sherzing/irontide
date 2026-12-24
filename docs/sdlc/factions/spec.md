# Factions: spec

status: draft 2026-12-15, from the grill of that day (D-208) · point 1, the four crews, built on the preview
2026-12-17 on the owner's word (D-214) · the rest for the owner to accept · bead irontide-biw ·
intent: [intent.md](intent.md) · every point marked **[assumed]** is mine and the owner's to overturn

## Words

- **Faction**: one of the two sides, as people. **The law** wears uniform; **the others** wear their own
  clothes. On screen they need a name each: **Watch** and **Freight** **[assumed]**. In the code a faction is
  the team it always was (1 and 2).
- **Crew**: one of a faction's two looks; four in all. Looks only.
- **Uniform**: one dark paint from head to foot, a hard helmet, a visor of glass that does not glow. **Own
  clothes**: a top and trousers of two different colours, paler than a uniform, and no helmet: a head and a
  face of his own.

## The four crews

Names **[assumed]**. The range target stays as it is. The Watch's second crew is the old Clearance Divers
without the air tanks and with its teal toned down: the owner picked it on the sheet over two crews in black
and over its own bright teal (D-209 to D-212). The owner found the four "a good v1" on 2026-12-17 (D-214).

| Faction | Crew | Head | Hung on him | Paint |
| --- | --- | --- | --- | --- |
| Watch | Boarding Team | brown glass, a headset on the helmet | nothing more | dark grey-green from head to foot |
| Watch | Clearance Divers | dark teal glass | nothing | graphite, quiet teal flashes |
| Freight | Hill Men | bare: a flat wool cap, a full beard | a scarf round the neck, a bedroll | an olive jacket under a khaki rig, tan trousers, brown boots |
| Freight | Runners, a cartel's gunmen | bare: short dark hair, dark glasses, a moustache | nothing | a light canvas jacket, the shirt showing at the belt, pale washed jeans, brown gloves, brown boots |

A crew is the body's one texture repainted (`client/src/crewkit.js`), by part of the body where a top must
differ from the trousers: head, torso, waist, arms, hands, hips, legs, feet. Little is hung on it: on the
sheet, paint is what looked right. No law crew wears tan or olive **[assumed]**. The Runners wore a pale top
under a dark vest until the quiz took them for the Watch (D-226): from behind that was a dark figure. The owner
chose the jacket from two lighter looks on 2026-12-21 (D-235).

Nothing is hung over the helmet. It is 0.20 m across, 0.23 m deep and 0.26 m high, and a shell over it reads
as a ball on the body, which the owner threw out (D-210). For the Freight the owner asked for no helmet and a
face (D-213): the helmet's triangles are taken off the body and a head modelled in code
(`client/src/crewhead.js`) stands in the collar; with what it wears it is no larger than the helmet was. One
face a crew. Two things follow from it:

- **What a shot hits does not change** **[assumed]**. The intent's guardrail is one body to hit for every
  crew, so the head's ball keeps the helmet's size (a radius of 0.125 m) on a bare head. A Runner's head is 1.2 cm
  narrower on each side than the helmet: a round that close past his ear still counts.
- **A head has two forms.** Seen from near it has 12,900 triangles, more than the body's 11,200. From where
  it is under 18 pixels high on a screen of 900 (about 7 m with the game's lens, further through a scope) a
  plain form of 1,700 is drawn in its place. So a Freight soldier far off costs what a soldier costs today
  (11,000 to 11,800 triangles against 11,200), and one close by twice that.

## What is built

1. **Four crews in place of the eight** (`shared/crews.js`), as in the table. *Built 2026-12-17.* Until
   point 7 is built the score still counts the Watch as Blue and the Freight as Red; the Crew drawer says so.
2. **No soldier is a signal.** No colour on a soldier or his kit is stronger than a saturation of 0.45 or
   brighter than 0.8 (the old lime had 0.77, the orange 0.88, and the white plate was 0.91 bright). No visor glows.
   The one exception is a flag on its carrier's back: a carrier is meant to be seen.
3. **Nothing floats over a soldier.** The name over a teammate goes. A teammate's name shows under the
   crosshair, in white, when the crosshair rests on him with nothing solid between, at any distance and with
   or without the sights (the owner, 2026-12-18, D-227; it was 20 m): there within 0.15 s, gone 0.3 s after
   **[assumed: the two times]**. Never an enemy's. A player who is down and watching
   still reads whom they watch.
4. **Telling a player their side, and changing it**, is a slice of its own since 2026-12-17
   ([your side](../your-side/spec.md), D-215): an area on the opening screen, a question at Drop in and a line
   on entering a match, in place of the entry card this spec had.
5. *(moved with point 4.)*
6. **The player's arms are their crew's**: sleeves and gloves in first person follow it. *Built 2026-12-18*
   (D-218): sleeve and glove are read from the crew's row in `shared/crews.js`, as the body has them.
7. **The screen speaks of factions.** The score shows the player's faction first, marked as theirs. Score,
   scoreboard, the end of a match, the lines of Control and the Crew drawer say Watch and Freight; the words
   "blue" and "red" appear nowhere. The two colours stay on a flag's cloth, on the compass and in the digits
   of the score: blue for the Watch, red for the Freight.
8. **Where there are no sides** **[assumed]**: in a deathmatch a player wears the crew they chose for it, any
   of the four. In co-op every player is with the Watch and the enemies are the Freight. Bots are dealt
   either crew of their faction.

## Stages

1. **The sheet.** The four crews drawn as hidden drafts beside the old eight; the owner judged them on one
   page and called the build (D-214).
2. **In the match.** The four in place of the eight first (built, on the preview). Then **the quiz**, cut from
   that build, which stays the gate before friendly fire **[assumed: the owner called the build before it]**.
   Then points 3, 6 and 7.
3. **Played on the beta**, friendly fire off, for a week. The shot report counts the rounds a player fires that
   pass through a teammate, with level and distance. That number is where friendly fire starts from; this
   slice sets no bar for it **[assumed]**.

## Acceptance

1. **Sheet.** `node scripts/crew-sheet.mjs` shows the four crews front, back and at 15 and 40 m, and no
   dropped candidate is in any file. `node scripts/crew-check.mjs` reads every colour of a crew and its kit
   and fails on one over 0.45 saturation or 0.8 brightness, on a Watch crew that is not one dark paint with a
   visor of glass, on a Freight crew whose top and trousers are not apart or who has no head of his own, on a
   head larger than the helmet in either of its forms, on a faction without its two crews, and on any of the
   eight old ids left in `shared/crews.js`.
2. **Quiz.** A page shows 48 single soldiers, one at a time for one second each, then asks: Watch or Freight?
   They are cut from the game as a player sees them at 1600 × 900: every crew at 10, 30 and 60 m, standing and
   crouched, spread over the light of all six levels, in an order fixed by a seed. **48 of 48 passes.** A wrong
   call is listed with its crew, level and distance. A quiz closed halfway keeps its calls. A third answer,
   "can't tell" (the owner, 2026-12-18, D-225), is no right call and is listed apart from the wrong ones.
   *The owner's first run: 25 of 48 (D-226). The bar after it* (D-227): the 32 pictures at 10 and 30 m, all
   called right, cut again with the lighter Runners (the jacket, D-235). The sixteen at 60 m are cut through the
   bolt rifle's scope, shown and listed, and do not count **[assumed: through the scope, and not counted]**.
   *The second run, on that cut: 28 of 32, 2 wrong, 2 could not be told, and 14 of 16 through the scope (D-238).*
   **The bar since 2026-12-24 (the owner, D-240): at most 2 wrong calls among the 32; "can't tell" is no wrong
   call. The second run meets it: the quiz is passed and closed, and the dress stays as it is.**
3. **Equal to see.** On the quiz's pictures the contrast of a soldier against what is round him, averaged over
   all 48, differs between the factions by no more than a fifth **[assumed: the measure and the fifth]**.
   *Not met on the second cut: the Watch 23.9, the Freight 12.2, 49 in 100 apart (bead irontide-biw.25). With the
   dress staying as it is (D-240) this is a known gap, not worked on until asked* **[assumed]**.
4. **Nothing floats.** In a scripted team match no name is drawn over any soldier at any distance. A teammate
   under the crosshair at 10 m: his name within 0.15 s. At 25 m and at 60 m: his name. Behind a wall at 10 m: none. An enemy
   at 10 m: none. The crosshair moved off him: gone within 0.5 s.
5. *(the card: moved to [your side](../your-side/spec.md).)*
6. **Arms.** A first-person picture of each crew shows its sleeve and glove (`scripts/arms-shot.mjs`), and
   `crew-check` holds the arms to the rule of point 2.
7. **Words.** A script plays every team mode to its end and reads every text the page shows: score,
   scoreboard, end, Control's lines, objective, menu, Crew drawer. "blue" and "red" occur in none.
8. **A stored crew that is gone.** A player stored with an old crew, and a player's file of an older build,
   open with the faction's first crew: no message, no error (`scripts/profiles-test.mjs`).
9. **Builds that differ.** A server of this build given a crew it does not know deals one of the side's; a
   page of this build told a crew it does not know draws the side's first. No error either way
   (`scripts/net-test.mjs`).
10. **Cost.** With twenty soldiers in view on the built-in Intel graphics at Medium, the frame rate is within
    2 frames of today's (`scripts/bench.mjs`, same place, `&dr=0`). A soldier further off than the head's
    plain form begins has at most a tenth more triangles than today's 11,200.
11. **Rules untouched.** `node scripts/sim-test.mjs` exits 0 and its match numbers do not move: a crew is looks.

## Said beforehand

- **You will not know which teammate is which beyond 20 m.** Only that he is one, by his dress.
- **Dress alone is the hard way.** With friendly fire later, mistakes at range and in poor light are part of
  the game. The quiz is the one gate before that.
- **A level favours one side.** Dark uniforms show on sand and concrete, earth colours in a dark alley. The
  average over the levels is held, not each level.
- **"Own clothes" is paint and a vest on an armoured body**, with a head of plain shapes: one face a crew, no
  expression, a mannequin from very near. The owner found it a good first version; a second body stays the
  owner's new decision, not a quiet extra.
- **The names are mine.** Watch, Freight and the four crews' names stand until the owner says otherwise.
