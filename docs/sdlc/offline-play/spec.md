# Offline play: spec

status: preliminary 2026-12-25: it stands on the recommended answers to the intent's six questions and changes
with the owner's · the facts: `reports/offline-play/findings.md` · bead irontide-3ix · [intent](intent.md)

## The chosen way

A service worker, a script of the site that the browser runs between the page and the network, keeps a copy of the
game in the browser's storage for the site. It keeps the page, its code and its fonts at the first visit, each
level once it was played, and all levels on one press in Settings. While the server answers, the page comes from
the server as today; the copy is used only when it does not. Why: the solo modes need nothing else, a trial did it
in 40 lines (the findings, section 3), nobody installs anything, and an update reaches players as it does today.

## Words

- **Kept copy** — what a browser holds of the game for offline: one page set, and level files.
- **Page set** — the page, its code, its styles and its ten fonts, of one build. Kept whole or not at all.
- **Offline** — the server does not answer. The browser's own "online" flag is never asked.

## Preconditions

1. **A secure address:** HTTPS, or localhost. The owner's step: the VPN's own HTTPS feature in front of the server,
   which stays plain http. Done when `net-test` over `wss://` reports 20 snapshots a second.
2. **The page knows its own build:** written into it when it is built, in the words `/version` answers.
3. **A level that fails to load does not hang,** online or offline (check 4).

## Behaviour

1. **First visit.** As today: 48 MB, the menu on Drydock. Behind it the worker keeps the page set (0.6 MB) and the
   files of the level on screen: what the page fetched, not fetched again. When both are whole, the menu's corner
   says "Kept for offline: Drydock".
2. **A level is kept** when its first load ends, in a match or behind the menu.
3. **Settings, "Offline play".** A line: "2 of 7 levels kept · 77 MB". A button "Keep all levels", with what is
   still to fetch. It shows megabytes done, rests while a match runs and goes on after an interruption. It asks
   the browser to protect the copy and says so in one line if the browser declines.
4. **"Free the storage"** removes the kept copy and the worker. Settings and players stay.
5. **The menu offline** opens within 3 s. Under the build: "No answer from the server · kept copy · build f3015e5
   of 2026-12-25". A level not kept is marked; choosing it says "Crosswind is not kept in this browser. It is
   fetched when the server answers again." and a kept level stays behind the menu. In place of the rooms:
   "Multiplayer needs the server, and it does not answer"; Join is off. The page asks again every 15 s; when the
   server answers, the lines go and the rooms return, without a reload.
6. **Updates.** A page load asks the server first and waits at most 3 s. Its answer is always used. Behind the
   page the worker fetches the new build's page set whole, then drops the old one; a kept level file whose hash
   changed is fetched anew. Offline the copy is the last build that was kept whole.
7. **Never two builds together.** Page, code and rules are of one build. Before it joins a room the page compares
   its build with the server's; if they differ: "This page is build A, the server runs B. Reload." and no join.
8. **Never kept:** `/status`, `/version`, `/trace`, a room's connection. Offline the worker answers `/status`
   itself with "no answer", so the browser logs no error. Trace lines made offline are dropped, as today.
9. **Development.** Vite's dev server registers no worker and removes one it finds on its address.

Code: a worker file and a list of the build's files with their hashes, both written by the build; a new
`client/src/offline.js`; `client/src/main.js` (`loadLevel`, the start, the build line, Join); `rooms.js`;
`loadcost.js`; `scripts/package.mjs`; a new `scripts/offline-test.mjs` with its row in the Green table.

## Limits

- All seven levels are about 110 MB of disk, the page set 2 MB. The browser's own cache may hold the files again.
- One copy for each browser and address. Nothing is carried between them.
- No promise for a private window, for Safari after seven days without a visit, or after browsing data is cleared.
- An offline copy does not learn of a newer build. Multiplayer, and a level never fetched, are not there.
- From the HTTPS page the Server field reaches only servers on HTTPS, or on localhost.

## Acceptance

`node scripts/offline-test.mjs <free port>` starts its own server on localhost, uses a browser with a profile on
disk and prints `offline ok`. "No connection" is Playwright's `setOffline(true)`; in check 3, a stopped server.

1. **One visit is enough.** An empty browser opens the page and waits for "Kept for offline: Drydock". Closed, no
   connection, opened again: the menu within 3 s, 0 MB over the wire, no error logged.
2. **A match on every kept level.** After "Keep all levels", with no connection: `play-test` on each of the seven
   levels, the campaign and the coach prints `errors: 0`; no request fails; the HUD shows the game's fonts.
3. **The server stopped** instead: checks 1 and 2 hold.
4. **A level not kept.** Offline, choose it: within 2 s the loading screen is gone, the message names the level
   and the menu works. The same when the server stops in the middle of a load, and at the start of the page when
   the menu's own level is the missing one.
5. **Multiplayer offline** shows its line and Join is off; `?auto=multi` is back in the menu within 3 s. The
   server started again: the rooms are back within 20 s, without a reload.
6. **Which build.** The corner names the page's build and date, online and offline, also with `/version` blocked.
7. **A new build, online.** The server moves from build A to B. The first page load is B, with no second reload.
   Within 30 s the kept page set is B; offline afterwards the page is B.
8. **An old build, offline.** The server moves to B unseen. Offline: A plays and names itself and its date. The
   server answers again: as check 7.
9. **Never mixed.** In 7 and 8 the build in the page equals the build in its code at every load. The update cut
   when half of B's page set has come: offline shows A, whole. A page of A, told B by `/version`, presses Join:
   refused, both builds named, no connection opened.
10. **No secure context.** On plain http at the machine's own address: no worker; Settings says "Offline play needs
    an https address or localhost. This address is neither."; `play-test` prints `errors: 0`.
11. **The connection lost in the middle of the first fetch,** when 60 files have come. Offline: the browser's own
    error page, or the menu saying that Drydock is not kept; never "Kept for offline". Online again: only the
    missing files are downloaded, then the line shows.
12. **Storage refused.** With the site's quota forced to 20 MB: no level is marked kept, Settings says once "The
    browser gave no room to keep Drydock", nothing is tried in a loop, and the online game is as today.
13. **Thrown away.** Level files deleted behind the page's back: offline they are marked not kept, from what is
    there and not from a note. Everything of the site deleted: the next online visit is a first visit.
14. **Twice is once.** A second online visit downloads under 0.1 MB, and the storage in use stays within 1%. "Keep
    all levels" pressed while it runs: one run. Pressed after it ended: no file fetched. Cut, then pressed: on.
15. **Free the storage.** Afterwards under 1 MB in use, no worker, settings and players as before.
16. **Online as today.** `load-test` exits 0 and its megabytes are true with the worker in control; `net-test`
    through the HTTPS address reports 20 snapshots a second; `npx vite` serves no worker.
17. **The owner** on the Mac, in Brave: visit, "Kept for offline", Wi-Fi off, the bookmark, Training and a quick
    match, Wi-Fi on, the rooms return.

## Out of scope

Multiplayer offline. A desktop app. Settings and players moving between addresses by themselves: a player's file
does it. Feedback and statistics kept for later. Smaller files. The second choice, the release's own server on a
player's machine: a paragraph in INSTALL.md, its own bead.

## Stages

1. **An evening, nothing changed on the host.** The hang fixed. The build in the page, and the check at Join. The
   worker: the page set, level files as they pass and when a load ends, the page from the server first. The
   offline lines in the menu. `offline-test` with checks 1, 3, 4, 5, 6 and 10. The owner tries it on the preview
   with the browser's testing switch (`unsafely-treat-insecure-origin-as-secure`) set for that one address.
2. **The address:** HTTPS through the VPN, `net-test` over it, the hosting guide, the players move.
3. **Updates held:** the build's file list with hashes; checks 7, 8, 9 and 16.
4. **Keep for offline:** the Settings rows, protection asked for, free the storage; checks 2 and 11 to 15.
5. **Later, if wanted:** the page installed as an app; Safari and Firefox by hand; everything kept by itself.
