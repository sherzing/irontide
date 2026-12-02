# Player profiles: spec

status: accepted 2026-12-01 (D-99), both rounds of the grill worked in (D-80 to D-88) · bead irontide-ime

## Words

- **Profile**: what the game keeps for one person in one browser, under a name that person gives it. The game
  calls it a player.
- **Callsign**: the player's name in a match, as today. A profile's setting, not its name.
- **Machine settings**: what the browser keeps once, whoever plays.
- **Active profile**: the one a browser tab plays as.

## What changes

1. **What belongs to whom** (D-81).

   | Kept for | What |
   | --- | --- |
   | Each profile | Its name, and the callsign |
   | Each profile | Mouse sensitivity, invert up and down, aim by click or hold, field of view |
   | Each profile | Controls (`keys`, slice `mouse-buttons`) |
   | Each profile | Crew |
   | Each profile | The menu's last choices: mode, game type, level, bots, skill, difficulty, room |
   | Each profile | The coach's record |
   | The machine | Graphics, dynamic resolution, frame-rate readout, trace |
   | The machine | Volume |
   | The machine | The server's address |

2. **Who plays.** The menu shows "Playing as" with the active profile's name. A click on it opens the list of
   players, each with name and callsign: pick one, add one, rename, save to a file, remove, add from a file.
   Picking takes effect at once: the menu and every panel show that player's settings. The list is reached from
   the menu only, not from the pause screen.
3. **Names** (D-83). A profile has a name of its own, 1 to 16 characters, given when it is added and changed in
   the list. No two profiles of one browser have the same, upper and lower case counted as equal; a taken or
   empty name is refused with a line. The callsign stays free, as today: two profiles may use the same.
4. **Adding.** "Add player" asks for a name. The new player starts with the game's own defaults and the name as
   callsign, and is the active one at once. The game sets no number of players (D-84): the list scrolls, and
   when the browser has no room left, adding says so and adds nothing.
5. **Removing.** It asks once and says what goes: "Remove Anna? This player's settings and coach record (12
   matches) are deleted. Save them to a file first to keep them." The last player cannot be removed. When the
   active player is removed, the first of the list is active.
6. **At start** (D-82) the game opens as the profile that played last in this browser. A tab keeps its profile
   for as long as it is open, also through a reload: picking another player in a second tab does not change a
   match in the first.
7. **No lock** (D-82). There is no password. Anyone at the computer can pick, rename and remove any player.
8. **A profile in a file** (D-87). "Save to a file" downloads one profile as `irontide-<name>.json`: its name,
   callsign, settings, controls, crew, menu choices and coach record, and nothing of the machine. "Add from a
   file" reads such a file and adds its player, who is active at once. Nothing follows the file: it is a copy of
   one moment.
9. **A player who is already here** (D-88). When a profile of the file's name exists, the game asks whether the
   file should replace that player's settings and coach record. If not, the file's player is added as a new one,
   "Anna 2". Closing the question changes nothing. Replacing is how a profile travels and comes home.
10. **A file may be wrong or made up.** Not JSON, not a profile of this game, written by a newer version of the
    game, or larger than 1 MB: refused with a line, and nothing changes. In a good file every field passes the
    checks the store's fields pass: what cannot be read gets its default, names are cut to their length, and
    every text is shown as text, never as HTML.
11. **Stored.** `irontide` keeps the machine settings, the list of players and who played last. Every profile has
    two entries of its own, its settings (`irontide.p.<id>`) and its coach record (`irontide.coach.<id>`). A tab
    writes only its own profile's entries, so two tabs with two players do not overwrite each other. Which
    player a tab plays as is kept with the tab (`irontide.tab` in session storage).
12. **What is there today becomes the first player**, named by the stored callsign. On the first load the profile
    fields of `irontide` and the entry `irontide.coach` move into it. A load that finds the move half done (the
    page was closed in the middle) finishes it: never two copies, never a lost record. A second load changes
    nothing. An older build of the game does not see the players: it starts with default settings and an empty
    coach record and leaves their entries alone, so they are back with the newer build.
13. **What cannot be read.** A profile whose settings cannot be read keeps its name and gets defaults. A list
    that cannot be read is made anew from the profile entries that can. "Played last" naming nobody means the
    first of the list. An entry of an id the list does not know is left alone, never deleted.
14. **When the browser refuses to store**, the game plays on with what it has until the page is closed. Adding,
    from a name or from a file, says that the player could not be saved, and no half player is left behind.
15. **Online.** The active profile's callsign goes to the server as the callsign does today. `server/` does not
    change.

Code: a new `client/src/profiles.js` (the list, which field belongs to whom, the move, the file's form, reading
and writing); `client/src/main.js` (settings through it, the list of players); `client/src/coach.js` and
`coachui.js` (the record per profile); `client/index.html`, `ui.css`. Built after `mouse-buttons` (D-85), so that
`keys` is a profile's field from its first day.

## Acceptance

1. **By hand, the owner, on the Mac** (D-85). Add a second player. As them: another sensitivity, another key for
   Reload, one match. Switch back: your sensitivity, your key, your coach record as they were. Reload the page:
   it opens as whoever played last. Save the second player to a file, remove them, add them from the file: all
   of theirs is back.
2. **`node scripts/profiles-test.mjs [port]` prints `profiles ok`.** It starts a server and a headless browser:
   - *Alone.* With nothing stored there is one player with a default name, and a match starts.
   - *Moved.* With today's two entries stored (a callsign, sensitivity 22, a coach record of 3 matches) there is
     one player named by that callsign, with 22 and 3 matches. After a second load the stored text is the same.
   - *Half moved.* From each state an interrupted move can leave behind, a load ends with one player, 3 matches
     and no second copy.
   - *Add.* "Two" is added: active, default settings, callsign "Two". One's stored settings have not changed.
   - *Apart.* As Two: sensitivity 30, another crew, Reload on G. As One again: 22, the first crew, R reloads.
     As Two again: 30, G.
   - *Coach apart.* A match finished as Two is in Two's record. One's record still holds 3 matches and its level.
   - *Kept.* After reloading the page Two is active. A new tab opens as Two.
   - *Names.* An empty name, one of 17 characters, and "one" while "One" exists are refused with a line; the
     list is unchanged. Renaming Two leaves its callsign. Two profiles with the same callsign are accepted.
   - *Many.* Twenty players with 30 recorded matches each load and store with 0 errors, and the script prints
     how much of the browser's room one takes (measured: 310 KB with a full coach record, 6.2 MB for twenty,
     which Chromium holds). With storing made to fail, "Add player" says so and the list is as before.
   - *Remove.* "Keep" changes nothing. "Remove" deletes Two's two entries and nothing of One's, and One is
     active. The last player has no Remove. Removing a player a second tab has already removed gives no error.
   - *Two tabs.* Tab A as One, tab B as Two. B changes its sensitivity: A's is the same, in the game and in the
     store. Two removed in A while B is in a match as Two: B plays on with 0 errors and is One at its menu, with
     a line that says so.
   - *There and back.* Two saved to a file, removed, added from the file: name, callsign, 30, crew, G and the
     coach record's stored text are what they were.
   - *The file again.* Adding it a second time asks. A closed question and a closed file dialog change nothing.
     "Replace", done twice, leaves the same stored text as done once. "Add as new" gives "Two 2".
   - *Bad files.* Text that is not JSON, JSON that is not a profile, a newer version's mark, a file of 2 MB: each
     refused with a line, the list unchanged, 0 errors. A good file with sensitivity "fast" gives the default
     sensitivity; a name of `<b>x</b>` shows as those characters.
   - *Broken store.* The list as a number, a listed id without entries, a profile entry that is not JSON, a
     "played last" nobody has: 0 errors, every listed player has settings, no entry was deleted.
   - *No store.* With storing made to fail a match plays.
   - *Online.* In a multiplayer room the scoreboard shows the active profile's callsign.
3. **Nothing else moved.** `play-test` prints `errors: 0` on Drydock, the training range and multiplayer;
   `keys-test` prints `keys ok`; the coach's report opens for a player with a record.
4. **By eye**, mine first and then the owner's: the menu with one player and with three, the list open, a
   refused name, the remove question, the question for a player who is already here, in a wide and in a narrow
   window. The name is plain to see at a glance and nothing overlaps.

## Not in this slice

Accounts and passwords; anything on a server; keeping two browsers in step; a link that opens the game as one
player; two people playing at once on one computer; statistics, ranks and campaign progress.
