# Voice chat: spec

status: draft 2026-12-25, preliminary: it stands on the recommended answers to the intent's nine questions and
changes with the owner's · bead irontide-a3y · [intent](intent.md)

Track: full, because voice is personal data and some of it is the younger players': a security review comes
before the live server gets it. Facts and sources: `reports/voice-chat/findings.md`.

## The chosen way, and why

1. The browser takes the microphone, makes it mono at 48 kHz and encodes Opus with WebCodecs.
2. It sends the packets over a second WebSocket (`/voice`) on the game server's own port.
3. The server passes each message on to the room or to the sender's team, with the sender's id set by the server.
   It decodes nothing and keeps nothing.
4. Listeners decode per talker and play through Web Audio, a little behind, to even out late packets.
5. Why: no new program, no new port, no UDP, no outside server; teams come straight from the match; the game
   socket and its 20 snapshots a second stay as they are. Second choice, if it sounds bad in use: a WebRTC
   forwarding server beside the game.

## Preconditions

- **HTTPS.** A browser opens a microphone only on an https page (or on `localhost`). The host turns on the VPN's
  HTTPS feature and serves the game's port through it: one command, inside the VPN only. The machine's name then
  stands in a public certificate log. Players use the new `https://` address; each saves their player to a file
  on the old address and adds it on the new one.
- The server runs with `--voice on`. The default is off.
- Chromium 94 or newer (Chrome, Brave), Firefox 130, Safari 26. Any other browser plays without voice.

## Behaviour

- **Channels.** All: everyone in the room. Team: the sender's side as the match has it at that moment. In a
  deathmatch and in co-op, Team reaches everyone. In a match of rounds a fallen or waiting player talks and hears
  as the others do.
- **Keys**, actions like any other, two slots each, changed in Controls: Talk to team G, H · Talk to all T, Y ·
  Voice off/on M, N. Sound is sent while a talk key is held. The key pressed first sets the channel; a second
  talk key does nothing until both are up. Losing the window's focus, the pause screen and typing a chat line end
  a talk. With the setting Open microphone, sound goes to the team without a key, and T still talks to all.
- **Microphone.** Asked for only by the button "Allow microphone" in Settings, never in a match. Opened on
  joining a room, closed on leaving it. Echo cancellation, noise suppression and automatic gain are on.
- **Marks.** A list of who speaks, at the left above the chat lines: the name and "team" or "all", team lines in
  the side's colour, and one's own line while sending. A speaker sign in the scoreboard row; a crossed one for a
  player one has muted. Bots have none.
- **Settings**, in the menu and on the pause screen: Voice on/off and Push to talk/Open microphone (the
  player's); Microphone (which one) and Voice volume (the machine's); Test (a level bar, and three seconds of
  one's own voice played back). The pause screen lists the room's players with a mute tick and a volume each,
  kept until the page is closed.
- **What a player is told.** Microphone refused: where to allow it. No https: "Voice needs the https address of
  this server." Server switch off: "Voice is switched off on this server." A talk key shows the line once a match.
- **Where there is none.** Menu, training, quick match, coach, solo campaign: no room, no voice.

## Limits

| What | Value |
| --- | --- |
| Codec | Opus, mono, 48 kHz, packets of 20 ms, 24 kbit/s target, nothing sent in silence |
| A message | Two packets and a header (3 bytes up, 7 down); 512 bytes at most, or the voice socket is closed |
| A talker | 30 messages and 6 kB a second; more is dropped and counted; after 5 s of it the voice socket is closed |
| Talkers at once | 4 on All per room, 4 per team; a fifth is told "busy" and sees it |
| A slow listener | Over 8 kB waiting: voice for them is dropped, never queued |
| Playing | Every talker sent is mixed; 60 ms behind; over 200 ms piled up, the oldest sound is dropped |
| Voice socket | One per player, tied by a random key from the greeting; own origin only; ends with the game socket |

## Privacy and safety

- Nothing is recorded or stored, on the server or in the browser. Voice exists only inside a room.
- The log holds a voice socket opened or closed (player id) and counts in the "odd" line. Never sound, never who
  spoke to whom.
- Voice off for one player: the switch in their profile; no voice socket is opened. It has no lock.
- Voice off for a server: `--voice off`, the default; `install.sh --voice on|off` keeps it across updates.

## Acceptance criteria

Without a browser, `node scripts/voice-test.mjs ws://localhost:<port>`, exit code 0:

1. **All.** Three players in a room, one in another. One sends 50 numbered messages to All: the two others get
   50 each, in order, with the sender's id; the fourth gets none.
2. **Team.** Of three (BLUE, RED, BLUE) the first sends 50 to Team: the third gets 50, the second none in 2 s.
   In a deathmatch room both get 50. The side is asked of the match for every message.
3. **A forged id** in a message changes nothing: it arrives with the true sender's id.
4. **Flood.** 200 messages a second for 3 s: the others get at most 30 a second, the sender's game socket stays
   open, everyone still counts 20 snapshots a second, the log has one line with the count. After 6 s of it the
   voice socket is closed; a new one opens once it stops.
5. **Too big.** A message of 600 bytes closes the voice socket and not the game socket.
6. **The key, and joining twice.** A wrong key is refused. A second voice socket with the same key replaces the
   first, and listeners get each message once. A second tab in the same room is a second player with its own key.
7. **Switch off.** Started with `--voice off`, and with no flag: the greeting says off, `/voice` refuses,
   `--check` prints the setting. `--voice maybe` exits with 78.
8. **Load.** 64 sockets, 4 talking to All for 30 s: a listener counts 19.5 to 20.5 snapshots a second, and waits
   of over 110 ms between snapshots are no more frequent than without talkers. The server's core share is printed.
9. **Nothing stored.** After the run: no new file in the server's folder; the log's voice lines hold ids, counts
   and reasons only.

In headless browsers with fake microphones, one tone each, `node scripts/voice-play.mjs <free port>`:

10. **The right ears.** Three pages in a team room. The first holds Talk to team: within 0.4 s the third reads
    the first's tone on its voice output, 50 times stronger than at 3 kHz, and shows the name with "team"; the
    second reads none for 3 s and shows no mark. Talk to all: both read it.
11. **The key twice.** A held key's repeat starts no second talk. Press, release, press gives two talks. No mark
    stays longer than 0.5 s after release. Focus lost while held ends the talk.
12. **Microphone refused.** Settings says where to allow it, a talk key shows one line, the page still hears the
    others, console errors: 0.
13. **No secure context** (plain http, not `localhost`): no voice socket, Settings shows the https line, a match
    plays, `play-test` prints `errors: 0`.
14. **A talker leaves mid-sentence** (their sockets are killed): the mark goes within 1 s, their sound ends
    without a repeat, errors: 0.
15. **Reconnect.** The voice socket alone is cut: it is back within 5 s by itself. The game socket is cut: the
    menu, as today, and the microphone is closed.
16. **Voice off in a profile.** That page opens no voice socket, shows no marks, plays no voice.
17. **Old and new.** A page of the build before voice plays unchanged in a room with talkers; a new page on a
    server without voice says so. `net-test`, `keys-test`, `profiles-test`, `sound-test`, `play-test` stay green.

By people:

18. **Two players, one evening,** on the https address: each hears the other about a quarter of a second after
    they speak, and a match feels as before.
19. **Without a headset** (a laptop's speakers and microphone), push to talk: the others do not hear themselves
    back. The same with Open microphone; what is heard is written down.
20. **A real Brave and a real Chrome on a Mac:** the prompt, "Allow on every visit", no prompt on the next visit.

## Out of scope

Voice outside a room; voice from where a soldier stands; voices for bots; recording and transcripts; phones;
accounts, kicking or reporting; the public internet; a fallback for browsers without WebCodecs; squads and
private channels; a lock on a profile; mutes remembered after the page is closed.

## Stages

0. **The host's step** (the owner): turn on the VPN's HTTPS, serve the port, press "Join room" on the https
   address (this also shows whether WebSockets pass), move one profile by file.
1. **One evening, two people.** `--voice on`, the voice socket and its key, relay to All, the size limit; in the
   client one key (Talk to all), the microphone, Opus, playing, a plain "name speaks" line. Checks 1, 3, 5, 6, 18,
   19. Then the owner decides: go on, or the second choice.
2. **The whole of it.** Team, the keys in Controls, marks, Settings, mute and volume, the texts, the profile
   switch, limits and flood. Checks 2, 4, 7, 10 to 17.
3. **Before the live server.** Load (8), `install.sh --voice`, the docs (HTTPS on a private network in
   `docs/server-setup.md`, the settings in `docs/configuration.md`), the security review, checks 9 and 20, then
   deploy on the owner's word.
