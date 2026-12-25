# Offline play: intent

status: draft 2026-12-25, waits for the owner's review · written from the owner's ask of 2026-12-25 and an
investigation (`reports/offline-play/findings.md`, with a trial in `reports/offline-play/evidence/`) · the
preliminary [spec](spec.md) · bead irontide-3ix

## Problem

IRONTIDE is a page that its server hands out. Training, a quick match against bots, the campaign and the coach then
run wholly in the browser. Still the page cannot be opened without the server: with no connection the browser shows
its own error page, though it holds every file. A page that is open when the connection goes plays on until it
needs a level it has not fetched; then it hangs on the loading screen. So a laptop away from the private network,
or a server that is switched off, means no game at all.

The owner, on 2026-12-25: "I would like to make irontide offline playable once you loaded the JS from the server.
This way it could be played while having no connection."

## Outcome

1. **Open it with no connection.** A player who has opened the game once from its server opens the same address
   again with no connection and gets the menu.
2. **Play alone.** Training, quick match, campaign and the coach play on every level that browser has kept, with
   the same settings, players and coach record as online.
3. **Know beforehand.** While connected, a player sees which levels are kept, and one action keeps them all.
4. **The game says how things stand.** Offline it names its build and the build's date, Multiplayer says that it
   needs the server, and a level that is not kept says so. Nothing hangs.
5. **Online nothing is different.** A player gets the newest build at once, as today, and no page ever plays in a
   room of a server on another build.

## For whom

The owner and the small group who play on the owner's server over a private network: most on an Apple-silicon Mac
in Chrome or Brave, a few on Windows or Linux desktops. First of all a laptop that leaves the house.

## Not in this slice

Multiplayer without the server. A desktop app. Phones and tablets. Settings and players following someone to
another browser or address by themselves. A smaller download (the load-time slice). Feedback or statistics kept
for later (their own slices). Safari and Firefox as a promise: they are tried by hand.

## Shortcomings the owner accepts by accepting this

- **A new address.** Browsers allow this only over HTTPS or on localhost; today's plain-http address can never do
  it. Players move to an HTTPS address, start there with empty settings and bring their player along as a file.
- **The host's name becomes public** in the certificate log, if the VPN's own HTTPS feature is used.
- **Only what was fetched.** The first visit must have finished; a level never fetched is not there offline.
- **The browser may throw the copy away:** a full disk, cleared browsing data, a private window, Safari after
  seven days without a visit. One online visit brings it back.
- **An offline copy can be an old build** and cannot know it.
- **About 110 MB of disk** for all seven levels. Trace lines made offline are lost. From the HTTPS page the menu's
  Server field no longer reaches a server on plain http.

## Open questions for the owner (hardest first; the recommended answer in bold)

1. **The address.** May the host get an HTTPS address through the VPN's own feature, which puts the machine's name
   into a public log, and do the players move to it? **Yes, after a look at that name; the old address stays.**
2. **The premise.** Is "no connection" a laptop away from the private network, playing alone? **Yes.** Playing
   together without the owner's server is not what this gives.
3. **How much is kept.** **The page and every level once played, by itself; all levels (105 MB) on one press.**
   Otherwise: everything by itself for everyone, or nothing without a press.
4. **Which browsers.** **Chrome and Brave on a desktop are promised;** Safari and Firefox are tried once by hand.
5. **How it is judged.** **A script in the Green table, and the owner on the Mac:** visit, Wi-Fi off, open the
   bookmark, play Training and a quick match, Wi-Fi on, see the rooms return.
6. **What would make us stop.** **The HTTPS address carries a room worse than today's, or the name must not be
   public.** Then the second choice: the release's own server on the player's machine. It exists and needs Node.js.
