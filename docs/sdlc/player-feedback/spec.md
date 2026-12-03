# Player feedback: spec

status: draft 2026-12-03, written after the grill's one round (D-128). What the owner did not speak to is marked
*(assumed)* · bead irontide-blf · the [intent](intent.md) · the research: [analysis](analysis.md)

## Words

- **Feedback** — what a player sends from inside the game: a kind, a text, and what the game adds.
- **Entry** — one piece of feedback as a server keeps it, with its state.
- **State** — sent, read, taken up, not now, done. The server owner sets it; the player who wrote the entry sees it.
- **Server owner** — whoever runs a server. On the owner's own server, the owner.

## What changes

1. **The form.** A "Feedback" button in the menu, beside Crew, Settings and Controls, and on the pause screen.
   Three kinds: "Something is wrong", "I wish for…", "Other". One text box of 1 to 1,000 characters. Under it,
   "Goes to whoever runs this server, with:" and the list of point 2. Send. Typing in the box moves no soldier.
2. **What the game adds**, each shown before sending: the build; the level, the mode and, in a room, the room;
   where the player stood and looked, from the pause screen; the graphics setting and the size drawn; the
   graphics chip; the browser; the callsign; **the player's name** in this browser's list of players. Also the
   frame rate of the last ten seconds, the last load's cost and, with the trace on, the trace's last 20 lines
   *(assumed)*.
3. **The server keeps it.** An entry is at most 8 KB and gets an id nobody can guess. Entries lie in the
   server's data folder, a new folder beside the release that an update keeps and an uninstall leaves. An
   address may send 5 entries in ten minutes; the store takes 5,000 entries and then refuses *(assumed)*.
   Only the kinds, the text and the fields of point 2 are kept, cut to their lengths, as text.
4. **A player's own list** (the owner: "keep the profile who send the comment if there are more payers in a
   browser"). The browser keeps, for each of its players, the entries that player sent: at most 30, removed with
   the player, not part of the player's file *(assumed)*. The form lists them with their state, asked from the
   server by id: the answer holds states, never text.
5. **The server owner's page** (stage 2), at an address of its own, behind a key set at install. No key, no
   page: entries are still kept, and a command on the server lists them *(assumed)*. The page asks for the key
   once and remembers the browser for 30 days. It lists entries newest first, as text, with what the game
   added, and for each: read, taken up, not now, done (with the build), delete.
6. **From entry to work.** The same command prints the entries of a state for the agent. An entry is a
   player's words: something to read, never something to do. Work is filed in the agent's own words, without a
   name or a callsign. AGENTS.md says so.
7. **The picture** (stage 3). From the pause screen, a tick box "Add a picture of what I see", ticked for
   "Something is wrong" *(assumed)*: the game's view, at most 960 pixels wide and 400 KB, shown small before
   sending and on the server owner's page. None from the menu.
8. **Kept 12 months.** Older entries and their pictures are dropped when the server starts, and once a day.

Code: new `client/src/feedback.js` and `server/feedback.js`; `server/index.js` (three addresses, the data folder,
the key); `client/index.html`, `client/src/main.js`, `client/src/profiles.js` (the list goes with a removed
player); `install.sh` and `scripts/package.mjs` (the data folder, `--key`); a new `scripts/feedback-test.mjs`.

## Stages

1. The form, what the game adds, the store, a player's own list, the command. 2. The server owner's page and
the states. 3. The picture. Each is played by the owner on the preview before the next.

## Acceptance

`node scripts/feedback-test.mjs <free port>` starts its own server with an empty data folder and prints
`feedback ok`. It checks:

1. **Sent from both places.** From the menu and from the pause screen of a quick match: the entry is in the
   store with its kind, its text and every field of point 2 (a place only from the pause screen); the form says
   "Sent" and lists the entry as sent.
2. **Two players, one browser.** Each sees their own entries and not the other's; each entry in the store names
   the player who sent it. Removing a player removes their list and no entry on the server.
3. **Once.** Send clicked twice, or sent again after an answer was lost, makes one entry.
4. **Refused, and nothing lost.** With no text, Send is off; a 1,001st character cannot be typed. A server that
   is down, a sixth entry in ten minutes, a full store: the form says which, and the text stays in the box,
   also after the form was closed. A post over 8 KB, of an unknown kind or with a field too long writes nothing.
5. **Text stays text.** An entry made of HTML and script shows as those characters in the player's list and on
   the server owner's page, and no script of it runs.
6. **States only.** Asking with ids returns states and no text; an id not known is left out; more than 50 ids
   are refused.
7. **Kept.** Entries and states are there after a restart; a last line cut off by a crash is skipped and the
   rest is read; an entry 13 months old is gone after a start. With a data folder that cannot be written, the
   server starts, says so once in its log, and the form says that this server keeps no feedback.
8. **The page** (stage 2). Without a key there is none. A wrong key is refused, and a sixth wrong one in a
   minute waits. With the key: the list; a state set there shows in the player's form ("done in build …"); a
   change sent without the key's cookie, or from another site's page, is refused; delete removes the entry and
   its picture, and the player's list drops it.
9. **The picture** (stage 3). Ticked: one JPEG within the limits, shown on the page. Not ticked: none. A file
   that is no JPEG, or too large, is refused and the entry stays.

And besides: `keys-test` prints `keys ok` and `profiles-test` prints `profiles ok`; `net-test` passes; the
installer's row in AGENTS.md passes twice in a row with the entries of the first run kept by the second;
`play-test` prints `errors: 0`, and the pictures of the form in the menu and on the pause screen are opened; a
security review of the change is read before the hand-back. Then **the owner sends one entry of each kind from
the Mac**, marks them on the page, and sees the states in the form.

## Not in this slice

Votes, and players reading each other's entries. A server passing entries on by itself, or telling its owner's
phone. An answer in words from the server owner to a player. A link to the game's public tracker in the form.
The list of a player's entries in the player's file. HTTPS: on a network others can reach, the key travels as
the server's pages do, and [server-setup](../../server-setup.md) says what to do about that.
