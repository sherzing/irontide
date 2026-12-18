# Your side on the menu: spec

status: accepted by the owner 2026-12-18 (D-219), as written: the points marked **[assumed]** were mine and
stand with it · written 2026-12-17 from the owner's three answers of that day (D-215) · bead irontide-3y4 ·
intent: [intent.md](intent.md)

## Words

- **Your side**: the faction a player plays a match with, the Watch or the Freight
  ([factions](../factions/spec.md)).
- **The side area**: the small area on the opening screen that shows it.
- **The question**: "Which side?", asked at Drop in.
- **The answer**: the Watch, the Freight, or *deal me a side*. **Kept**: ticked, so the question is not asked
  again.
- **The line**: the words a player reads on entering a match.

## What is found today

A side is dealt in `GameSim.pickTeam`: the side with fewer soldiers, the Watch on a tie. Nobody can ask for
one. A quick match puts its bots in first, so nine bots send the player to the Freight and eight to the Watch.
A match of rounds evens the sides before a round and tells a moved player "You are on the blue side now"
(`shared/rounds.js`). The menu has one soldier on a turntable, inside the Crew drawer.

## What is built

1. **The side area** stands on the opening screen beside the buttons, seen without opening anything. It reads
   "You are with the Watch", shows the player's own soldier for that faction, turning slowly, and smaller
   beside him the faction's other crew under "also your side". Each has his crew's name under him. A click on
   a soldier opens the Crew drawer; **Change**, in the area's top line, opens the question. The area is as
   wide as its two soldiers: no part of it is kept for a button alone (D-216).
   - Answer kept: the same, with "kept" beside the name.
   - Answer *deal me a side*: "Dealt when you join", with the player's two soldiers, one for each faction,
     each under his faction's name.
   - Deathmatch chosen on the menu: "Deathmatch", "No sides" and the soldier worn in one.
   - In Multiplayer the list of rooms stands above the area: the soldiers are drawn at two thirds and the list
     ends above them (two rooms whole, the rest by scrolling).
   - Campaign, Training and a co-op room: "You are with the Watch", without Change **[assumed]**.
   - A new player, and a player stored before this build: the Watch, asked at every Drop in **[assumed]**.
2. **The question.** Drop in on a match with sides (team deathmatch, capture the flag, Sabotage; a quick match
   or a room, new or open) asks "Which side?" over the menu: the Watch with its soldier, the Freight with its
   soldier, and *Deal me a side*; the last answer is marked. Under them a tick: "Keep this and do not ask
   again". **Go** starts the match, **Back** closes the question and starts nothing. Keys for either hand: the
   arrows or A and D move the mark, the up and down arrows or W and S set the tick, Enter or Space is Go, Escape
   or Backspace is Back **[assumed: these keys]**.
3. **Kept.** With the tick set, Drop in starts at once, as today. Change in the side area opens the same
   question without starting a match; there the tick can be taken off.
4. **Keeping to the answer.** *Deal me a side* is today's rule. Otherwise:
   - **A quick match always grants it.** The bots are dealt round the player so that the sides are within one
     soldier of each other.
   - **A room grants it when the sides stay within one soldier of each other**, after moving one bot to the
     other side if that is what it takes. So friends can gather on one side while bots fill the other. It is
     refused when only moving a player could even the sides: then the player is dealt a side as today.
   - **A match of rounds** still evens the sides before a round. It moves a bot before a player, a player who
     was dealt before one who asked, the newest first.
5. **The line.** On entering a match with sides the player reads "You are with the Watch · Boarding Team" at
   the top of the screen for 3 s **[assumed: the time]**. A refused answer reads "The Watch is full. You are
   with the Freight this match." for 5 s. A player moved before a round reads "You are with the Freight now:
   the sides were evened." for 5 s. Nothing waits for the line: the match runs and the player can shoot and be
   shot. None in a deathmatch, in co-op or in Training. A refusal is told by the server's greeting, which
   says what it took the player's answer for (`asked`).
6. **Sides change before a match only** **[assumed]**. In a room: leave, answer again, join again.
7. **Stored with the player**: the answer and the tick are part of a player's settings, like their crew, and
   travel in their file **[assumed]**.
8. **Scripted starts** (`?auto=`) never ask. `&side=watch` or `&side=freight` is the answer; without it the
   side is dealt as today, so every check that exists measures what it measured.
9. **The factions spec loses its entry card and its change of sides.** Its points on the arms, the score and
   the words stay there.

## Stages

1. **A picture first.** The side area, the question and the line as pictures on the spec's page, for the owner
   to judge before anything is built.
2. **Built, on the preview**: points 1 to 8. *Built 2026-12-18* on branch `your-side`; the wording above follows
   the build where it had to choose.

## Acceptance

1. **Area.** A script opens the menu at 1280 × 720 and at 1600 × 900 and saves a picture of each state of
   point 1. The area covers neither the options nor the list of rooms and needs no scrolling. Its words and its
   two crews are right for each state. A crew changed in the Crew drawer shows in the area at once.
2. **Question.** It comes up for each of the three team modes, in a quick match and for a room, and for none
   of deathmatch, campaign, Training and a co-op room. Back: no match starts and nothing is stored. Go: the
   match starts and the player's side is the answer. Drop in pressed twice starts one match. Every choice is
   reached with the keys of point 2 alone.
3. **Kept.** After a tick, Drop in starts without the question and the area says "kept". After a reload the
   same. Change, tick off: the next Drop in asks again.
4. **A quick match grants it.** `node scripts/sim-test.mjs`: for every number of bots from 1 to 63 and both
   answers, the player is on the side asked for and the sides are within one soldier.
5. **A room** (sim-test, no browser):
   - an empty room filled to eight, the Freight asked: the player is with the Freight, the sides four and four;
   - four players in a row ask for the Watch, the room filled to eight: all four with the Watch, four bots
     with the Freight;
   - a room without bots, two with the Watch and nobody with the Freight, a third asks for the Watch: refused,
     dealt the Freight, and told so;
   - an answer that is none (`side=7`, `side=x`, an empty one): dealt, no error.
6. **Builds that differ** (`scripts/net-test.mjs`): a page of an older build, which sends no answer, is dealt
   as today. A server of an older build ignores the answer; the player is dealt, and the line names the side
   they got.
7. **Rounds.** In Sabotage and in one life, with three players who asked for the Watch and one bot there: the
   evening before a round moves the bot. With no bot to move, it moves the player who joined last, and that
   player reads the line.
8. **Line.** It shows within half a second of the first spawn, with the right faction and crew, and is gone
   3 s after it is first drawn; the refused one names the side that was full and stays 5 s. A script fires a round while it
   shows, and the round counts. In a deathmatch, in co-op and in Training no line.
9. **Stored** (`scripts/profiles-test.mjs`): answer and tick survive a reload and travel in a player's file. A
   player stored before this build opens asked, with the Watch marked. A file with nonsense in the field gets
   that default, without a message and without an error.
10. **Words.** Every text of the area, the question and the line names the factions; "blue" and "red" occur
    in none.
11. **Cost.** The area's two soldiers are one picture, drawn only while the opening screen shows. With the
    menu open on the built-in Intel graphics at Medium the frame rate is within 2 frames of today's
    **[assumed: the measure]**. In a match nothing of the area is drawn.

## Said beforehand

- **In a room the answer is a wish.** When people gather on one side and no bot is left to move, the last to
  come are put on the other side and told so on entry. The side area cannot know that beforehand.
- **Until the tick is set there is one more click before every team match.** That is the owner's choice over a
  side picked once and never asked for, which stays the fallback (intent, "What would make us stop").
- **The area shows what your side wears, not who is on it.** The names of a room's players by side were
  offered and not chosen.
- **The line is easy to miss in a firefight.** It is three seconds of text. The side area, the arms and the
  marked score are what a player has after that.
- **The first reading of the answer is mine.** "ask at the drop, but have a checkbox to keep or to auto
  assign" is built here as one question with three answers and one tick. If the owner meant two ticks, or a
  tick that stands for *deal me a side*, point 2 changes and nothing else.
