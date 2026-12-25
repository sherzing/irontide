# Smarter bots: intent

status: draft 2026-12-25, grilled the same day (D-244: the eight answers are at the end), waits for the owner's
word on the whole · written from the owner's ask of 2026-12-25 ("they do hectic moves, but are not actually
smart") and an investigation (`reports/smarter-bots/findings.md`, counted by `reports/smarter-bots/measure.mjs`)
· takes up step 2 of the plan of 2026-11-26 (bead irontide-9m7.2) · bead irontide-s9b

## Problem

The bots move a lot and decide little. In seeded matches of bots alone (16 Regular bots, four levels, four modes):

- **No plan.** One chain of ifs is asked anew twenty times a second and nothing holds a bot to a choice. A bot
  keeps a purpose for 2 to 3 seconds. 52 to 68 of 100 fights end because sight was lost for a moment, with both
  alive; sight is back after 0.7 to 0.8 s.
- **The hectic look is the fight itself.** With an enemy in sight a bot steps sideways by dice: 41 to 44 sharp
  changes of direction a minute, a jump on the spot once or twice a minute, and 80 to 84 of 100 rounds fired on
  the move, of which 10 or 11 hit. A bot spends 56 to 85 of 100 seconds like this. Skill changes its aim, not
  its moves.
- **It does not know cover.** In 90 to 92 of 100 seconds of a fight its whole body is in the enemy's line. Of
  100 seconds of reloading, 90 to 95 are in the enemy's sight. It never crouches. 36 to 48 of 100 deaths happen
  with cover for a standing soldier within 3 m.
- **Its weapon hardly changes how it fights**: half the bolt rifle's rounds are fired from under 17.5 m, half the
  shotgun's from over 12.5 m.

## Outcome

A player who watches a bot can say what it is doing and why, and still cannot tell beforehand what it will do.

- **Calm.** In a fight in the open a bot still moves, but slowly and seldom: a sideways step at a slow pace, a
  new one every few seconds at most. No jump on the spot, no turning about.
- **Cover.** Where something stands near, it fights from behind it: out to fire, back to reload, crouched behind
  low things. Hit in the open, it gets out of the line.
- **It stays with a choice.** When its enemy goes out of sight it does one of three things and stays with it:
  it watches the place, it goes to check it, or it holds where it is.
- **It varies.** In the same situation a bot does not always do the same; which way it takes is thrown by dice
  that the situation weighs (its weapon, its health, its skill).
- **As hard as today.** A Regular match stays about as hard as it is.

## For whom

Everyone who plays against bots: the owner, their friends and the younger players, in quick matches, with the
coach, and in rooms that bots fill up.

## Not in this slice

Team play: roles by weapon, pairs, ways round the side, places to guard, bots hearing bots. Leaning (D-18). New
animations for sideways and backward steps (bead irontide-9m7.3). Campaign enemies. Any change for human
players. Machine learning: it would end "same seed, same match", which every check rests on.

## How we will know

The same seeded matches before and after, counted by one script that joins the repo's checks:

1. Sharp changes of direction in a fight: from 41–44 a minute to under 15, and the sideways pace in a fight
   under 2 m/s (today 3.1). No jump on the spot in a fight (today 1.4–1.8 a minute).
2. Changes of purpose: from 21–29 a bot-minute to under 10.
3. Whole body in the enemy's line: from 90–92 to under 60 of 100 seconds of a fight.
4. Reloading in an enemy's sight: from 90–95 to under 50 of 100 seconds.
5. Kills a bot-minute at Recruit, Regular and Veteran within a fifth of today's (team deathmatch: 0.49, 1.35,
   2.23).
6. Varied: of 100 times a bot loses sight of its enemy, each of the three ways (watch, check, hold) is taken at
   least 15 times.
7. The worst step of a full room on Highrise is no slower than today (routes already take 23 to 39 of its
   50 ms there): the new thinking asks for no more routes.
8. The owner plays a quick match on the preview after the first step (calm) and finds the bots calmer and no
   easier to fool. If they are not calmer, or only easier, the slice stops there and is thought over.

The bars in 1 to 4 and 6 are proposals; none has been tried against changed bots.

## The grill of 2026-12-25 (D-244)

Each question with what was offered; the owner's answer in bold.

1. **The premise.** Is the hectic look the dance in a fight: the left-right stepping while shooting, the jump on
   the spot, the sudden turns? Offered: that dance (recommended), more the running about, both the same.
   **That dance.**
2. **The scope.** One bot's fight first (recommended), the side together, or flags and bomb sites. **One bot's
   fight.** Team play is the next slice; two cheap things come now: no stopping in a doorway, and 1.5 m between
   teammates.
3. **Difficulty.** As hard as today (recommended), harder is fine, or Recruit gets easier. **As hard as today:**
   kills within a fifth at each skill, held by a larger aim error; Recruit uses cover seldom, Veteran always.
4. **Judging.** Play after step one (recommended), play when all is built, or the numbers decide. **Play after
   step one.**
5. **Open ground.** Stand and shoot (recommended), keep moving but slower, or run for cover however far. **Keep
   moving, slower:** it still steps sideways, at a slow pace and at most every few seconds.
6. **Crouching.** Behind low things (recommended), also in the open, or not at all. **Behind low things.**
   Leaning stays out (D-18).
7. **Sight lost.** Watch, then check (recommended), go after them at once, or hold where it is. The owner's own
   answer: **"behaviour should vary, otherwise it becomes too predictable".** [inferred] All three ways are
   built and a bot takes one by weighted dice, and the same holds wherever a bot has a choice; check 6 counts it.
8. **Cover data.** Worked out from the level (recommended), placed by hand, or both. **Worked out from the
   level's solids** when the level is built; no level file names cover.
