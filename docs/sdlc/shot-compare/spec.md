# Shot report: spec

status: draft 2026-12-14, cut down to the report (D-196). **Q1** to **Q3** of the first draft are settled by that
answer; **Q4** and **Q5** stand as recommended, [assumed] (D-197) · bead irontide-f3j

## Words

- **Shot line**: one line of the shot record in a server's log, for one round (the shotgun: one pull).
- **Pull**: the rounds of one weapon fired with no more than a round's time and 0.15 s between them.
- **At a man**: a round with an enemy within 50 cm of the aim. The others are "at nobody".
- **Reason**: why a round at a man missed: the aim was beside him, the cone took it away, or cover stopped it.
- **Session**: the lines under one trace id: one browser, from opening the page to closing it.

## As built

*(Read from the code and the logs on 2026-12-14.)* `client/src/shotlog.js` writes a shot line as text: the weapon,
the eye's place and the view; then `hit <name>'s <part> at <m>` or `missed <name> at <m>` with the reasons, or
`nobody within 50 cm of the aim`; then sights up or down, the stance, rested, the cone in degrees; for a moving man
how far the aim was behind or ahead of his middle, in cm and ms. Every 10 s a line sums up: shots, hits, the three
reasons, at nobody. A session's first line names the browser, the screen, the preset and the build. The server
prints each line as `[trace <id>] <s> <level> <mode>: <text>`. Nothing reads these lines back.

## What is built

1. **`node scripts/shot-report.mjs <log> [<log> ...]`** (**Q4**): a file, or `-` for what is piped in, so the live
   server's journal can be read without a copy. `weapon=<id>` and `session=<id>` narrow it.
2. **It prints, for each weapon that fired**:
   - rounds, rounds at a man, hits and their share, hits in the head;
   - the same by distance: to 5, 10, 20, 40, 80 m and beyond;
   - by how it was held: sights up or down; standing, crouched or rested; still, at a walk or at a run;
   - by the man: standing or moving;
   - by the round of a pull: the first, 2 to 6, 7 to 10, from 11 on; and the middle length of a pull;
   - the misses at a man by reason; for the aim, the middle distance beside his outline, and for a moving man the
     share behind him and the middle time behind;
   - beside each row, the share of rounds the weapon's cone lets land on a man there when the aim is on his
     middle, from the functions `scripts/ballistics.mjs` uses.
3. **It prints the weapons side by side**: one table, a column a weapon, for the rows of point 2.
4. **It says what it read**: each session with its browser and build, the lines it could not read (counted, the
   first three shown), and whether its count equals the log's own 10 s sums.
5. **One grammar for writing and reading.** The words of a shot line live in one place that both
   `client/src/shotlog.js` and the report use. A line written by an older build is read as far as it goes; what it
   does not say is counted as "not said", never guessed.

Code: `client/src/shotlog.js` (the words moved to where both sides read them, no line changes by a letter);
a new `scripts/shot-report.mjs`; `scripts/shot-test.mjs`.

## Acceptance

1. **`node scripts/shot-test.mjs <port>` prints `shots ok`**, with these added and written first:
   - *Round trip.* Every kind of shot line the game can write (a hit, each reason, at nobody, rested, a moving
     man behind and ahead) is read back to the same facts.
   - *No change.* The lines of a scripted match are, letter for letter, what the build before writes.
2. **The counts made by hand come out again** (logs kept on this machine, out of git):
   - `reports/trace-2026-12-01-quick-matches.log`: 1,142 shots, 338 hits; of the 464 past an enemy 378 the aim,
     59 the cone, 27 cover.
   - `reports/mg-sights-down/preview-18bd82c-2026-12-11.log`, the two sessions from the second machine: 2,624
     shots, 373 hits, 540 the aim, 96 the cone, 134 cover, 1,481 at nobody.
   - On both, its count equals the log's own 10 s sums.
3. **Failure and half-way states.** An empty file: it says so and exits 0. A log with other lines between: the
   numbers do not change. A last line cut off in the middle: counted as unread, the rest stands. A file that is
   not there: exit 2 and the name. Run twice: the same output, byte for byte.
4. **The owner's question is answered from play**: on the log of 2026-12-11 the side-by-side table shows the
   machine gun beside the carbine, by distance and by round of a pull.
5. **`sim-test`, `ballistics`, `trace ok`** as before; `play-test` prints `errors: 0` on one level.
6. **By hand, the owner**: after the next match, the report of that log. Good is: it names the weapon and the
   distance where rounds are lost and says whether the hand or the weapon lost them.

## Stop (**Q5**)

As the intent says: if the report keeps saying "the aim" with the weapons model in, the next slice is hitting a
moving man. Until then the report is built once and used on every weapon question.
