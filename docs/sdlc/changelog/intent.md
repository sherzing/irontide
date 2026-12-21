# Changelog: intent

status: draft 2026-12-10, waits for the owner's word · written from the owner's ask and their eight answers of
2026-12-10 (D-192) · bead irontide-gzm

## Problem

A player cannot find out what changed in the game. On 2026-12-10 `main` took in a level, a mode, resting a weapon
and three smaller changes, and the live server got them the same evening. Nothing in the game says so.
*(Read on `main` ddd9b12 on 2026-12-10.)*

- **The menu names the build, not what is in it.** Its corner says "Build ddd9b12 · 2026-12-10 18:51 UTC". A
  player who compares it with last week's learns that something changed.
- **The repo has no list either.** No changelog, no published release. `main` changed on 11 days since
  2026-11-17, through 19 merges; their titles are branch names ("Merge pull request #19 from …/rest-proto").
- **What changed is written down for builders.** The decision log and the slice folders hold all of it, in the
  words of the people who build: "the rested weapon's kick", "the stand-up fix".
- **So the owner tells friends by talk**, and a change nobody mentions is found by accident. Resting a weapon is
  such a change: the game says "Bipod set" once a weapon rests and nothing before that. It is also an experiment:
  the owner wants to hear what players think of it, and the players do not know they are asked.

The owner: "I would like to ship a changelog with every merge to main that people can see what changed in the
current release. like now we ship resting a gun, but how will people know about that".

## Outcome

1. **A player reads what is new, in the game.** The menu of a build lists what changed, newest first, in a
   player's words: what they can now do, or what they will see.
2. **A player notices without being stopped.** The way into the list is marked until the player has opened it.
   Nothing stands between a player and a match.
3. **The list is what the build is.** It travels inside the build: the live server, the preview and a server
   someone else installed each show their own.
4. **No change for players reaches `main` unsaid.** A pull request that changes the game brings its line, or says
   that no player will notice. The checks refuse it otherwise.
5. **An experiment says that it is one**, so a player knows their word is wanted.
6. **The history is there from the first day.** Every day `main` changed since November has its part, the big
   things only.
7. **A host finds what concerns a host** (the installer, a server setting, a security update) in the same file in
   the repo, and not in the menu.

## How the owner judges it

- Open the live menu after a deploy: "What's new" carries a mark. Open it: today's lines are on top, and resting
  is marked as an experiment. Close it: the mark is gone, and it stays gone after a reload.
- Scroll down: the game since November, a few lines a day.
- Read a change's lines on the preview before saying merge.
- A pull request that changes a weapon and brings no line: its checks fail and say why.

## Not in this slice

- Messages outside the game (mail, chat), accounts, counting who has read what.
- Version numbers. A build keeps its name by commit and time; the list goes by dates.
- Published releases on GitHub (an open decision: bead irontide-s2z.4).
- Telling a host what changed while an installed copy updates.
- What is planned and what is known to be broken. The list says what changed.
- Other languages.

## We stop and look when

- after a month of deploys (about 2027-01-10) the owner asks their friends and nobody has read it: the button goes
  and the file stays;
- the check wrongly refuses a merge more than twice: its rule is rewritten;
- the lines come out as notes for builders and the owner has to rewrite them: then who writes is asked again.
