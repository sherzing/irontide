# Changelog: spec

status: draft 2026-12-10, waits for the owner's word. **Q1** to **Q8** are the owner's answers (D-192). The points
**O1** to **O5** are the builder's and go as written unless the owner says otherwise · bead irontide-gzm ·
[intent](intent.md)

## Words

- **Changelog** — the dated list of what changed: `CHANGELOG.md` in the repo's root. It travels in every build.
- **Section** — what changed on one day, under that date.
- **Line** — one change in a player's words, with its **kind**: New, Changed or Fixed. (Not "entry": an entry is
  a piece of feedback.)
- **Experiment** — a mark on a line: this may change, tell the owner what you think.
- **For hosts** — the lines of a section that only someone who runs a server notices.
- **What's new** — the menu's name for the changelog. **Seen** — a player has opened it while the line was in it.

## The file (Q4, Q5, Q6)

```
# Changelog

## 2026-12-10

- New: Rest a weapon on a wall or a sandbag and it shakes less. Stand behind it and raise the sights. (Experiment)
- New: Topside, a level on an oil rig.
- Fixed: The pistol's barrel no longer sticks out of its slide.

### For hosts

- Changed: A security update of the package the server takes connections with. Update your copy.
```

- **F1** Sections stand newest first, one per date. No date lies in the future.
- **F2** A line is `- <Kind>: <text>`, where the kind is New, Changed or Fixed, and may end in ` (Experiment)`. The
  text begins with a capital, ends with a full stop and has 20 to 200 characters.
- **F3** A player's line names nothing of the workshop: no bead, no `D-<n>`, no backtick, no file path. A hosts'
  line may name a flag or a file.
- **F4** A section has at least one line, and at most 8 for players.
- **F5** The file is tidy: `node scripts/changelog.mjs tidy` leaves it as it is. Tidy sorts the sections, joins
  two of one date, and puts New before Changed before Fixed. Tidying twice gives the same file as tidying once.

## Writing a line (Q3)

- The builder writes the lines in the pull request that makes the change. The owner reads them in the builder's
  report and on the preview, before saying merge.
- A line says what a player can now do or will see, in everyday words and in the menu's own names. One line per
  thing a player would name: a slice of ten commits is one to three lines. An experiment says what to try.

## The check (Q3)

`node scripts/changelog.mjs check [<base>]` ends with exit code 0 or 1 and prints one line per fault, naming the
section and the line. It runs on every pull request to `main`, with `main` as the base.

- **C1** The file breaks one of F1 to F5, or there is no file: fail. This needs no base.
- **C2** The pull request changes `client/`, `shared/`, `server/`, `public/` or `install.sh` and adds no line:
  fail, with "this pull request changes the game and brings no line for the changelog".
- **C3** The same pull request with a commit that says `Changelog: none (<why>)`: pass, and the reason is printed.
- **C4** A pull request that changes only other paths (docs, scripts, CI): pass without a line.
- **C5** A section the pull request adds is older than the newest section of the base: fail. New lines are
  always on top.
- **C6** The base cannot be read (a shallow copy): exit code 2 with the command that fetches it. Never a pass.

## What's new in the menu (Q1, Q2, Q5, Q6)

- **M1** The menu's row of buttons has "What's new", beside Crew, Settings and Controls. It opens a drawer as
  they do; Escape or the button closes it.
- **M2** The drawer lists this build's sections, newest first: the date written out ("10 December 2026"), each
  line with its kind as a label, and "Experiment" as a second label. For hosts is left out, and so is a section
  that holds nothing else.
- **M3** The button carries a mark while this build holds a player's line that the current player has not seen.
  Opening the drawer makes every line seen. The lines that were new carry a dot for as long as it stays open.
- **M4** Seen is kept for each player of the browser, with their settings. A second player has their own mark.
- **M5** A player with no record (a first visit, or the first build that has a changelog): the mark shows, and
  the newest section carries the dots.
- **M6** The browser refuses to store: the list works and the mark shows on every visit. No error.
- **M7** The list is part of the built page. A quick match through Vite with no server shows it; nothing is asked
  of a server, and no message between client and server changes.
- **M8** A build without a player's line: no button. A line goes in as text, never as HTML.
- **M9** At 1280×720 the drawer scrolls and nothing in the menu moves when the mark appears. In a match there is
  no mark and no list.

## The history (Q4, Q7)

- **H1** One section for each day `main` changed and a player or a host could notice: at most the 11 days from
  2026-11-17 to 2026-12-10. Written from the merges, the decision log and the slice folders.
- **H2** Two to six lines for players in a section: levels, weapons, modes, controls, graphics settings. A fix
  only where a player would have met the fault.
- **H3** An experiment that still runs on 2026-12-10 is marked. Resting is one.
- **H4** A hosts' line where a host had to act or was at risk: the installer, a new server flag, the security
  update.

## Done when

- **A1** `scripts/changelog-test.mjs` is written before the parser. Each of F1 to F5 and C2 to C6 has a small
  file that fails for that reason and one that passes; tidy twice equals tidy once. It ends with exit code 0.
- **A2** `node scripts/changelog.mjs check origin/main` on the slice's branch: exit code 0. On a trial branch
  that changes a weapon's row and adds no line: exit code 1 with C2's words. The pull request's checks show the
  same.
- **A3** `node scripts/ui-shot.mjs <out> <url> news` saves the menu with the mark, the open drawer and the menu
  after. It fails when the mark is still there after opening, when a hosts' line is in the drawer, or when a
  second player of the browser has no mark of their own. The pictures are opened.
- **A4** `play-test` prints `errors: 0` on one level, and `profiles-test` passes as before.
- **A5** The owner judges it as the intent says.
- **A6** `AGENTS.md` has a row in Green for the changelog and a note on writing a line. A bead for the owner
  asks the month's question on 2027-01-10; a wrongly refused merge is noted on the epic, and the third rewrites
  the rule (Q8).

## The builder's points

- **O1** A section carries the day its pull request was made ready, not the day of the merge: a merge is one
  click and writes nothing. C5 keeps the order true.
- **O2** "No player will notice" is said in a commit message (`Changelog: none (<why>)`), so it stays in the
  history and the check reads it without GitHub.
- **O3** One file with sections, not a small file per change. Two pull requests open at once both add at the
  top: git is told to keep both (`merge=union` for this file) and tidy orders them. If GitHub reports a conflict
  all the same, the pull request takes `main` in first.
- **O4** The parser has no DOM and lives in `client/src/changelog.js`; the script and the menu both use it. The
  slice changes `client/`, `scripts/`, the CI file, `AGENTS.md` and docs, and nothing in `shared/` or `server/`.
- **O5** Not built here, filed as gaps: the changelog packed into a release, and the installer telling a host
  what changed.
