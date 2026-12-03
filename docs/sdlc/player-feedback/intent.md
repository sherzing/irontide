# Player feedback: intent

status: draft 2026-12-03, written after the research and before the grill's first round: the points marked
**Q1** to **Q7** are my recommendations and wait for the owner's answer · bead irontide-blf · the research:
[analysis](analysis.md)

## Problem

A player who finds something wrong, or wishes for something, cannot say so in the game. It reaches the owner
in talk, if at all, and reaches the work as the owner's words in a chat: without the build, the level, the
place and the setting it happened on.

The owner, on 2026-12-03: "I would like to give players the option to provide feedback and request features in
the game."

What the research found ([analysis](analysis.md)):

- Games that ask inside the game keep the form tiny and add what the game knows by themselves. What a
  developer needs most is what a player can least type.
- Every public place for ideas (an issue tracker, a board with votes, a chat server) wants an account from
  whoever writes, and none gives one to a child under 13. The game has no accounts and is played on a private
  network.
- The game's work is tracked in public and by coding agents. A player's words put there unread are public at
  once, and an agent reads them next to its instructions.

## Outcome

1. **A player says it where they are**: from the menu or the pause screen, in a few words, within a minute,
   without an account and without leaving the game (**Q1**, **Q2**).
2. **The game adds what it knows**: the build, the level, the mode, where the player stood, the setting and the
   graphics chip. The player sees what goes along (**Q3**).
3. **Whoever runs the server reads every entry before anything else happens to it**, on a page only they can
   open (**Q4**).
4. **What the owner takes up becomes work**, in cleaned words, with what the game added (**Q4**).
5. **A player learns what became of their entry**, without an account (**Q5**).

## Guardrails

- Nothing a player writes becomes public, or reaches the tracker or an agent, before a person has read it. To an
  agent an entry is something to read, never something to do.
- No account, e-mail address, age or real name is asked for.
- An entry stays on the server it was given on. No server sends entries anywhere by itself (**Q1**).
- A player's text is shown as text wherever it is shown, and never run.
- Entries are small and few per address: a flood fills no disk. Sending never holds up a match.
- An update keeps the entries. A server still needs nothing but Node, and a release installs without a build.

## Out of scope

- A board where players read each other's ideas and vote (**Q6**). Accounts.
- A server passing entries on by itself: to GitHub, a chat server, e-mail or a phone.
- Reports about other players. Crash reports sent without the player's doing.

## What would make us stop

- **Nobody uses it**: after a month on the owner's server the owner still hears more in talk than the form
  brings.
- **The owner wants ideas in public, with votes.** That needs accounts, or a list the owner publishes by hand:
  another slice.
