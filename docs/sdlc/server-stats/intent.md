# Server statistics: intent

status: draft 2026-12-03, written before the grill's first round: the points marked **Q1** to **Q7** are my
recommendations and wait for the owner's answer · bead irontide-zmx

## Problem

Nobody can say how much the game is played. A server keeps nothing: it writes a line to its log when a room
opens and when a connection comes or goes, with no name in it, and it forgets everything when it restarts. And
a server sees only its rooms: a quick match, the campaign played alone, the coach and the training range run in
the browser, and the server that served the page hears nothing of them.

The owner, on 2026-12-03: "I would like to get some statistics on server side how many unique players use the
game, how often and how long they play and which maps are most used."

Three things in that sentence the game cannot say yet:

- **A unique player.** There are no accounts. A player is a name in one browser's list of players; a callsign
  is free text that two players may share and that anyone may change (**Q3**).
- **How often and how long.** Nothing says when playing starts and when it ends (**Q5**).
- **Maps.** The game and its menu say level, so the statistics do.

## Outcome

1. **How many players played on the owner's server**: last week, last month, since counting began (**Q1**, **Q3**).
2. **How often and how long**: for all players together and for each one, the days they played on and the time
   they spent in matches (**Q4**, **Q5**).
3. **Levels and modes in the order of the time played on them** (**Q5**).
4. **All play counts**: a match against bots in the browser as well as one in a room, shown apart (**Q2**).
5. **The owner reads this without reading a log**: on a page only they can open, and from a command on the
   server (**Q6**).
6. **A player can know what is counted**: the game says so where they start a match (**Q7**).

## Guardrails

- The numbers stay on the server that counted them. No server sends them to another machine (**Q1**).
- Never kept: an address, the browser or the machine, what happened in a match (kills, results), and no text
  of a player's but the callsign.
- Counting costs a match nothing: no frame and no tick waits for it, and a server that cannot write plays on.
- An update keeps the numbers. A server still needs nothing but Node, and a release installs without a build.
- What checks do is not play: the installer's own test join, the test scripts and bots leave no mark.
- Numbers about one player are shown to whoever runs the server, and to nobody else (**Q6**).

## Out of scope

- Results: kills, wins, a ranking of players. The coach keeps a player's own record, in their browser.
- Counting installations of the game, or players on servers other people run.
- Charts over time, export to other tools, alerts.
- Accounts, and knowing one person on two machines.

## What would make us stop

- **The owner wants to know how many people play the game anywhere**, not on their server. That is a game that
  reports home: another slice, with another promise to those who install it.
- **Play in the browser cannot be counted honestly**: its reports get lost, or are made up, often enough that
  the numbers disagree with what the owner knows was played. Then rooms alone are counted.
- **Players are not to be told.** Then no numbers about one player are kept, only totals.
