# Voice chat: intent

status: draft 2026-12-25, waits for the owner's review · written from the owner's ask of 2026-12-25 and an
investigation (`reports/voice-chat/findings.md`) · track full: a security review comes before it ships · bead
irontide-a3y

## Problem

Players in a room cannot speak to each other inside the game. The only way to say something is the text chat: a
typed line, which takes the hands off the controls, and which always goes to everyone in the room. There is no
way to say something to one's own team only. (Assumed, for the owner to correct: whoever wants to talk today
sets up a call beside the game, which the younger players cannot do alone.)

## Outcome

- In a room a player holds a key and the others hear them: one key for everyone in the room, one for their team.
- Everyone sees who is speaking, and whether to all or to the team.
- A player can silence one other player, silence voice altogether, and set how loud voices are.
- Whoever looks after a younger player can switch voice off for that player. Whoever runs a server can switch it
  off for the server.
- Nothing that is said is recorded or kept anywhere.
- A match plays as well as before: the same frame rate, and 20 snapshots a second.

## For whom

The owner and their friends, who play over a private network, mostly on Apple-silicon Macs in Chrome or Brave.
Some are the younger players, playing next to a parent. One player is left-handed.

## Not in this slice

Voice outside a room (the menu, quick match, training, coach, solo campaign). Voice that comes from where a
soldier stands. Voices for bots. Recording, transcripts, speech to text. Phones. Accounts, kicking or reporting
a player. Hosting on the public internet. Browsers without WebCodecs (Safari before 26, Firefox before 130).
Squads or private channels. A lock on a profile.

## Open questions for the owner (hardest first, recommended answer first)

- **Q1. The premise: voice needs an https address.** A browser opens no microphone on today's plain-http address.
  The smallest way is the VPN's own HTTPS feature, inside the VPN only. It writes the host machine's name into a
  public certificate log for good; players get a new address; each player saves their profile to a file and adds
  it again on the new address. *Recommended: yes, after checking that the machine's name says nothing private
  (rename it first if it does).* Otherwise voice chat cannot be built in the browser at all.
- **Q2. The game server passes the voice on.** It handles every packet and keeps none; no second program, no new
  port. *Recommended: yes.* The alternative is a separate voice server beside the game: better sound on poor
  links, more to install and look after.
- **Q3. How it is judged first.** Two people, one evening, on the https address: talk to all only, push to talk,
  no settings yet. *Recommended: yes*, then the rest in two more stages.
- **Q4. What would make us stop.** If voice makes snapshots late on the owner's network, or the echo from a
  player on speakers cannot be lived with, stop and take the second choice (Q2's alternative). *Recommended:
  accept this rule.*
- **Q5. A new server starts with voice off**, and the owner's server turns it on. *Recommended: off by default*,
  because others install this release on addresses anyone can reach, and the game has no accounts.
- **Q6. Push to talk is the default; an open microphone is a choice per player.** *Recommended: yes.* Nothing
  leaves the room a player sits in unless they hold a key.
- **Q7. Keys:** Talk to team G (second key H), Talk to all T (second key Y), Voice off/on M (second key N).
  *Recommended: these*; the left-handed player should say whether H, Y and N are in reach. (Z and X are taken:
  the lying-down slice gives them to "Lie down".)
- **Q8. One-life rounds: may the fallen talk to the living?** *Recommended: yes*, to their team and to all; they
  only ever watch their own side. Stricter: the fallen are heard only by the fallen.
- **Q9. The younger players.** A new player hears voices at once; the microphone works only after "Allow
  microphone" was pressed in the menu; "Voice off" in a profile has no lock. *Recommended: enough for now*; a
  lock with a PIN would be a slice of its own.
