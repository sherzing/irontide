# Smarter bots: intent

status: draft 2026-12-25, waits for the owner's review · written from the owner's ask of 2026-12-25 ("they do
hectic moves, but are not actually smart") and an investigation (`reports/smarter-bots/findings.md`, counted by
`reports/smarter-bots/measure.mjs`) · takes up step 2 of the plan of 2026-11-26 (bead irontide-9m7.2) · bead
irontide-s9b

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

A player who watches a bot can say what it is doing and why. A bot stops to shoot. Where something stands near,
it fights from behind it: out to fire, back to reload. Hit in the open, it gets out of the line. When its enemy
goes out of sight it watches the place or goes to check it, and it does not change its mind every second. A
Regular match stays about as hard as today.

## For whom

Everyone who plays against bots: the owner, their friends and the younger players, in quick matches, with the
coach, and in rooms that bots fill up.

## Not in this slice

Team play: roles by weapon, pairs, ways round the side, places to guard, bots hearing bots. Leaning (D-18). New
animations for sideways and backward steps (bead irontide-9m7.3). Campaign enemies. Any change for human
players. Machine learning: it would end "same seed, same match", which every check rests on.

## How we will know

The same seeded matches before and after, counted by one script that joins the repo's checks:

1. Sharp changes of direction in a fight: from 41–44 a minute to under 15. No jump on the spot in a fight
   (today 1.4–1.8 a minute).
2. Changes of purpose: from 21–29 a bot-minute to under 10.
3. Whole body in the enemy's line: from 90–92 to under 60 of 100 seconds of a fight.
4. Reloading in an enemy's sight: from 90–95 to under 50 of 100 seconds.
5. Kills a bot-minute at Recruit, Regular and Veteran within a fifth of today's (team deathmatch: 0.49, 1.35,
   2.23).
6. The worst step of a full room on Highrise is no slower than today (routes already take 23 to 39 of its
   50 ms there): the new thinking asks for no more routes.
7. The owner plays a quick match on the preview and finds the bots calmer and no easier to fool.

The bars in 1 to 4 are proposals; none has been tried against changed bots.

## Open questions for the owner

Asked in the grill of 2026-12-25; the answers replace this section.

1. Is this what you mean by hectic: the sideways dance while shooting, the jump on the spot, the turning about?
   (recommended: yes; the count says a bot spends most of its time in it)
2. Fights first, team play and objectives in the next slice? (recommended: yes; two cheap things come now: a bot
   does not stop in a doorway, and keeps 1.5 m from a teammate)
3. Should a match stay as hard as today? (recommended: yes: kills within a fifth, by a larger aim error; Recruit
   uses cover seldom, Veteran always)
4. May bots crouch behind chest-high things (bead irontide-9tj)? (recommended: yes; leaning stays out)
5. What a bot knows of a level is worked out from its solids when the level is built, never written by hand?
   (recommended: yes; it took under a second a level in the test)
6. What makes us stop? (recommended: the owner plays after the first step, calm and stop to shoot; if the bots
   are not calmer, or only easier, we stop and think again)
