# Server statistics: spec

status: accepted 2026-12-04: written after the grill's one round (D-130); the owner read it with the points I
had assumed and said "server statistics ok" (D-133) · bead irontide-zmx · the [intent](intent.md) · shares the data folder, the key and the server
owner's page with [player feedback](../player-feedback/spec.md)

## Words

- **Play time** — the time a player spends inside a match. The menu does not count, nor a paused match against
  bots.
- **Play day** — a day, by the server's clock, on which a player was in at least one match.
- **Player number** — a random number made once in a browser for one of its players. A server counts by it; only
  the server owner sees it.
- **Room play**, **own play** — a match in a room on the server; a match that runs in the browser: quick match,
  campaign alone, coach, range.

## What changes

1. **The player number.** Each player of a browser gets one when it is first needed, kept with that player in
   the browser. It is not in the player's file: the same person on two machines counts as two.
2. **Room play, seen by the server.** A page sends its player number when it joins a room. The server writes
   one record when that player leaves or the match ends: when, the number, the callsign, the room, the level,
   the mode, the seconds in play. A join without a number is nobody: scripts and the packer's own test join
   leave no record.
3. **Own play, told by the page.** When such a match ends, is quit or the page is closed, the page sends one
   report to the server that served it: the same fields, the kind of match, and the seconds played without the
   pauses. A report is small, limited per address, and carries a random number of its own so that sent twice it
   counts once. Under 20 s of play it is not sent; over 4 h it is refused. A report the server
   could not take is kept in the browser, 20 at most, and sent with the next visit. A page driven
   by a script sends none.
4. **The store.** One line a record in the server's data folder. Records older than 12 months are dropped when
   the server starts, and once a day.
5. **The numbers**, for the last 7 days, the last 30 days and everything:
   - players, play days, matches, play time;
   - for each player: the callsign last used, play days, matches, play time, the level played most, last seen;
   - for each level and each mode: play time and its share, matches, players. A record keeps a mode's setting
     beside it where the setting makes another game of it (team deathmatch with one life a round): the two are
     two rows (D-144);
   - room play and own play apart, and together.
6. **How the server owner reads them** (the owner: "an easy way for me to get the numbers on my server"). The
   server owner's page has a part "Statistics" beside "Feedback", behind the same key. A browser that has given
   the key shows a link to that page in the menu. `node server/stats.mjs [7|30|all]` prints the
   same table as text.
7. **What a player is told.** While a server counts, the menu says in one line: "This server counts matches and
   play time." Opened, it says what is kept (a random number for this player, the callsign, the level, the mode,
   when and how long) and what never is (an address, anything about the machine, kills and results).
8. **Off.** `--stats off` (the installer passes it on): nothing is written, no report is taken, the menu's line
   is not there. On is the default.

Code: new `server/stats.js`, `server/stats.mjs`, `client/src/played.js`; `server/index.js` (the join, one new
address, the setting); `shared/sim.js` only to tell its host when a match ends; `client/src/profiles.js` (the
number), `client/src/main.js`, `client/index.html`; `install.sh`; a new `scripts/stats-test.mjs`.

## Stages

1. The store, room play, the command. 2. Own play and the menu's line. 3. The part on the server owner's page,
with or after that page ([feedback](../player-feedback/spec.md), stage 2).

## Acceptance

`node scripts/stats-test.mjs <free port>` starts its own server with an empty data folder and prints
`stats ok`. It checks:

1. **Room play.** Two scripted players with numbers join a room; one leaves after 30 s, the other after 60 s.
   Two records, each within 2 s of its time, with level, mode and callsign. A third without a number leaves
   none.
2. **Own play.** A quick match of 40 s with 10 s on the pause screen gives one record of 28 to 32 s. Closing
   the page in the middle of a match gives a record of the seconds until then.
3. **Once.** The same report sent twice is one record. Two tabs of one player at once are two records
   (their time counts twice).
4. **Refused, and nothing written**: more seconds than have passed since the match began, a level or mode the
   game does not have, a report over its size, a sixth in a minute from one address.
5. **Not lost.** With the server down at a match's end, the next visit sends the report, and it counts once.
6. **The numbers.** From a store written by the check, with known records on known days, the command prints
   the table the check holds, for 7 days, 30 days and everything: players, play days, play time, each player,
   each level, each mode, room and own play apart. A record 13 months old is not counted, and is gone from the
   file after a start.
7. **Off, and broken.** With `--stats off` nothing is written and the menu has no line; `--check` takes `on`
   and `off` and refuses anything else. With a data folder that cannot be written the server starts, says so
   once in its log, and counts nothing.
8. **Checks are not play.** After `net-test`, the packer's own join and `play-test`, the store is empty.
9. **The page's part** (stage 3) shows the command's numbers, callsigns as text, and nothing without the key.

And besides: `sim-test` exits 0 and a tick takes no longer than before; `net-test` passes; `profiles-test`
prints `profiles ok`; the installer's row passes twice in a row with the first run's records kept; `play-test`
prints `errors: 0` and the menu's picture with the line is opened. Then **the owner plays a quick match and a
room match on the preview** and finds both in the table.

## Not in this slice

Results: kills, wins, a ranking. Counting installations, or players on other servers. Charts over time, export,
alerts. Knowing one person on two machines. A player's own view of their numbers.
