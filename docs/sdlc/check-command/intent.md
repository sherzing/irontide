# One check command and guard tests: intent

status: accepted 2026-12-06 (D-166): the owner read it and found it good; frozen from here · written from the
owner's answers of 5 and 6 December on how work gets verified · bead irontide-phq

## Problem

Whether a change broke the game is found by the owner playing it, usually hours later. The builder, a coding
agent, cannot say "the game still works" in one step.

The game has checks: 34 scripts in `scripts/`, and the Green table in [AGENTS.md](../../../AGENTS.md#green) says
which of them a change has to pass, by the files it touches. Four things keep them from being a verdict.
*(Counted and run on `main` 7edfa72 on 2026-12-06.)*

- **There is no one command.** `package.json` has no check or test entry. A builder picks rows from the table by
  reading paths. Each check has its own setup (a build, a server on a free port, a browser, a graphics chip) and
  its own sign of success: an exit code, a printed word, or "you have opened every screenshot".
- **Two checks cannot fail.** `net-test` prints what it found and always ends with exit code 0. `play-test`
  prints `errors: N` and leaves the judging to a reader. These two say whether a player can join a room and
  whether a match starts in a browser, which are the worst breaks.
- **One commit gives different results.** `shared/` draws random numbers in 22 places. Two runs of `sim-test` on
  the same commit differed in 29 of 83 lines (a deathmatch on Drydock: 186 kills, then 175), two runs of
  `ballistics` in 41 of 97. Both passed both times, but how far from failing is a matter of luck.
- **Nothing lists what is unguarded.** No page says which features have a check. Player movement, the HUD and
  the menus have none. New work gets its check after the code or with it, not before.

Most current work is not on `main`: 49 commits wait on a stack of local branches. A verdict has to be available
on any branch.

The owner: "tests first, as I think AI to build needs a way to verify changes, then CI." And about features that
already exist: "otherwise, how would you know that you break something that existed".

## Outcome

1. **One command, one answer.** A builder runs one command and gets pass or fail for the game, with the names of
   what failed. A fast level runs at every gate: no browser, no graphics chip, under ten minutes. A full level
   runs before a deploy and once a night.
2. **The same commit, the same answer.** Two runs agree in every line that states a result.
3. **Every feature is guarded or listed.** Each feature the game has today has a guard test of its main path and
   its corner cases, or it stands in a list of gaps, worst breaks first.
4. **Tests come first from here on.** A slice with an accepted spec is built from its tests: written first, made
   to pass one by one, and the code tidied against the architecture.

## How the owner judges it

- Run the command on `main`: one line says pass, within seconds.
- Break something on purpose (a spawn point inside a wall, a server that refuses a join): the command says fail
  and names it.
- Run it twice: the result lines are the same.
- Open the table in the spec: every feature the README names has a row.

## Not in this slice

- A server that runs the checks on every push (CI). That is the next slice.
- Alerts from the live game, a scripted release, a second reader before a merge.
- Judging look and feel. Pictures, sound and the feel of a weapon stay with the owner's playtest.
- Merging the waiting branches.

## We stop and look when

- one commit still gives two different results after the seed is fixed;
- the fast level takes more than ten minutes;
- after two slices built this way the owner finds no fewer bugs by playing.
