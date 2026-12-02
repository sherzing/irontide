# Player profiles: intent

status: done 2026-12-02 (D-105: the owner found it good in use) · accepted 2026-12-01 (D-99), both rounds of the
grill worked in (D-80 to D-88); frozen · bead irontide-ime

## Problem

The game remembers one of everything per browser: one callsign, one mouse sensitivity, one "invert" setting, one
field of view, one crew, one coach record. The Settings panel says so: "Saved in this browser". Once the slice
`mouse-buttons` is built, one set of controls joins them. *(Read from the code: the browser holds two entries,
`irontide` for the settings and `irontide.coach` for the coach.)*

People of one household take turns at one computer, for example children on a parent's laptop on a trip (D-80).
When a second person plays there:

- they play under the first one's callsign, or change it, and the first has to change it back;
- whatever they set for their own hand (sensitivity, inverted mouse, soon the keys) they set for the other too. A
  left-handed and a right-handed player sharing a computer redo their controls at every change of seats;
- their matches go into the first one's coach record. The coach then judges two people's play as one, and starts
  the next coach session at a level the other player reached.

The owner: "how different player could use the same browser".

## Outcome

Several people can play in the same browser, each under a profile of their own that they name themselves, with
their own callsign, controls, mouse settings, crew, difficulty and coach record. Before a match, one click picks
who plays. What that person set the last time is back, and nothing they do changes another player's. The game
opens as whoever played last, with the profile's name plain to see on the menu.

A profile can be saved to a file and added from that file in another browser, so that it can travel with its
player and come home again (D-87, D-88).

It is judged by the owner on the Mac (D-85): a second player is added, gets another sensitivity and another key,
and plays a match. After switching back, the first player's settings and coach record are as they were. After
reloading the page the game opens as the player who played last. The second player is saved to a file, removed,
and added from the file: everything of theirs is back. And by a script that does the same.

## Guardrails

- Nothing the browser holds today is lost: it becomes the first player.
- Whoever plays alone sees nothing new but their profile's name on the menu.
- What belongs to the machine stays one for all: graphics, the readouts, the volume, the server's address (D-81).
- A profile is a convenience, not a lock: no password, and anyone at the computer can pick any player (D-82).
- Everything stays in the browser unless a player saves a file. A server learns the callsign, as today, and
  nothing more.
- A file is read as something that may be wrong or made up: what cannot be read is refused or gets its default.
- Scripted matches (`?auto=…`) play as before.

## Out of scope

- Accounts, passwords, anything kept on a server.
- Keeping two browsers in step: a file is a copy of one moment, and nothing follows it.
- Two people playing at the same time on one computer.
- Records the game does not keep today: statistics, ranks, a campaign's progress.

## What would make us stop

Nothing found. Two limits are known. A browser gives the game about 5 MB to store in. One player with a full
coach record takes up to about 180 KB *(my estimate from the code, not measured; the script measures it)*, so
there is room for about 25. The game sets no number of its own and says so when the browser is full (D-84). And a
browser that empties its storage (a private window, "clear on exit") loses every player: a saved file is the
only copy that outlives it.
