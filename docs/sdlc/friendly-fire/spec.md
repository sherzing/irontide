# Friendly fire: spec

status: done 2026-12-19 · the owner played it on the preview, found it good and had it merged ("Friendly fire is
good, merge that please", D-229); on main by itself, see **On main** at the end · written 2026-12-18 from the owner's four answers of that day (D-223) · built the same day on branch
`friendly-fire-build` and on the preview, switched off until chosen; what the build settled is marked *(built)* · bead irontide-7vj · intent: [intent.md](intent.md) · every point marked **[assumed]** is mine and
the owner's to overturn

## Words

- **Friendly fire**: the option of a match by which a round can hit a soldier of the shooter's own side.
- **Own side, teammate**: a soldier of the same faction in a match with sides.

## What is found today

One rule says who is an enemy: `hostile(a, b)` in `shared/sim.js`. Three places ask it before a round may hit:
a player's round in the browser (`tryFire`, `client/src/game.js`), the server's check of it (`judge`) and a
bot's round (`botFire`). A round passes through a teammate as through air: in thirty matches of bots 2.7
rounds in 100 do (`reports/friendly-fire/own-side.txt`). Bots ask the same rule whom to look for, and never
look for a teammate in their line. A blast hurts everyone already and gives its kill to nobody when it
kills a teammate (`shared/blast.js`). Kills are the score in team deathmatch; rounds are in One life and in
Sabotage.

## What is built

1. **One rule, in no mode.** A match carries the option `ff`. With it, the three places ask a second rule
   beside `hostile`: who a round can hit, which is every living soldier but the shooter. Who is an enemy stays
   as it is, so bots hunt, spawns keep away and alarms sound as today. The rule knows no mode: a mode with
   sides gets friendly fire by being offered the switch.
2. **A round stops at the first soldier it meets**, of either side, with the weapon's damage for that distance
   and that part of the body. A teammate in the line is cover for the enemy behind him. *(built)* A bot's
   round meets its own side only from its muzzle on, half a metre ahead: bots walk through each other, and a
   soldier standing in the shooter's own place is not hit. A player's round is as written.
3. **A blast** set off by a player or a bot counts as theirs for a teammate too, with the option on.
4. **The score.** A teammate killed takes one kill off the one who did it, and in team deathmatch one point
   off their side, never under 0 **[assumed]**; *(built)* a soldier's own kills may go under 0. The one killed has a death. Where rounds are the score (One
   life, Sabotage) no round changes hands for it: the side is a soldier short **[assumed]**.
5. **Told to both.**
   - The one who fired: the hit mark is a different one, and "Own side" stands under the sights for 2 s.
   - The one hit: "Hit by your own side" with the name; killed, the line that names the killer says so.
   - Everyone: the list of kills marks it, and it never reads as a kill to be proud of.
   - Wording and marks **[assumed]**; no new sound.
6. **Bots know the sides and hold their fire.** A bot never takes a teammate for an enemy. It does not fire
   while a soldier of its own side, a player included, stands within half a metre of its line and nearer than
   the target; it keeps its aim and goes on moving as it would. A soldier who steps into a burst can still be
   hit. A bot shot by its own side does not shoot back **[assumed]**. Bots do not step out of a player's line.
   *(built)* The line runs from the muzzle to the target's chest. A bot also holds a round that its own
   sights, with their error, show on a teammate where it last saw him: the half-metre rule alone left 10
   deaths in 100 by the own side.
7. **The switch.** A tick "Friendly fire" beside Dangerous goods, unticked for a new player, shown when the
   game type is Team deathmatch (with or without One life) or Sabotage, for a quick match and in the "If new"
   rows of a room. Stored with the player. The summary line and the room list name it. *(built)* It stands
   in the Dangerous goods row, and counts only where it shows.
   - A room keeps what it was opened with; the server refuses a hit on a teammate in a room without it.
   - A player is told on entering: the line that names their side adds "friendly fire is on", and the
     scoreboard's head says it **[assumed]**.
   - Capture the flag, co-op, deathmatch and Training show no tick. The rule would work in the first two; a
     tick there waits for a look at how bots crowd a flag, and for the owner's word.
8. **Scripted starts**: `&ff=1` beside `?auto=`; a room: `ff=1` when it is opened. Nothing said is off.
9. **Not this slice**: the quiz (factions, bead irontide-biw.3) and the score's words Watch and Freight
   (irontide-biw.6). Both are wanted before friendly fire is in the live game; neither stops the preview.

## Stages

1. The rule, the blast and the score, in `shared/`, with a failing test first.
2. Bots hold their fire; the count below is measured.
3. The browser: a teammate can be hit, both are told, the switch, the room.
4. **On the preview, unticked.** The owner plays it.
5. **Into the live game** only after the owner's quiz, and on the owner's word.

## Acceptance

1. **Off is today.** Without the option `sim-test` holds what it holds and a seeded match of bots ends with
   the same kills as before this slice; `reports/friendly-fire/own-side.mjs` prints the same figures.
2. **The rule.** A shooter, a teammate 5 m ahead and an enemy 10 m ahead in one line, for a player's round, a
   bot's round and each part of the body: off, the enemy is hit and the teammate is not; on, the teammate
   takes what an enemy would at 5 m and the enemy nothing.
3. **The server.** A page that reports a hit on a teammate is refused in a room without the option and
   counted as odd; with it, accepted. A shooter never hits themselves with a round.
4. **The score.** Team deathmatch: a teammate killed is one kill less for the one who did it, one point less
   for their side, a death for the other, nothing for the enemy side; at 0 the side stays at 0. Sabotage and
   One life: one kill less, no round moves; a side that shoots its last soldier loses the round.
5. **A blast.** A cylinder shot by a player that kills a teammate: off, nobody's kill, as today; on, as point 4.
6. **Told.** A script shoots a teammate and reads the page of each of the two: the mark and "Own side" for
   the one who fired, "Hit by your own side" and the name for the one hit, the list of kills' own mark.
7. **Bots.** Thirty seeded team deathmatches of bots with the option on: of 100 deaths at most 3 are by the
   own side, on no level more than 5; the kills a match stay within a fifth of the same matches without it;
   no bot fires with a teammate within half a metre of its line and nearer than its target (counted: 0).
   Twenty seeded Sabotage matches: at most 5 deaths in 100 by the own side, and every match ends.
   *(built, second round of work)* 2.1 in 100 over the thirty matches (3.8 on Topside), kills a match 90
   for 92; Sabotage 0.5 in 100; rounds with a teammate in the line: 0 (`reports/friendly-fire/count.txt`).
8. **The switch.** The tick shows for Team deathmatch and Sabotage and for nothing else; it survives a reload
   and travels in the player's file; nonsense in the stored field is off (`profiles-test`); the room list
   and the summary line name it; `&ff=1` starts a match with it.
9. **No mode's own.** `sim-test` sets the option by script in Capture the flag: acceptance 2 holds there and
   the match ends.
10. **Builds that differ** (`net-test`): a page that says nothing gets a room without it; a server of an
    older build ignores the word, the page learns from the greeting that it is off and hits no teammate.
11. **Layout.** The opening screen at 1280 × 720, 1600 × 900 and 1710 × 992, Team deathmatch chosen, with
    every tick showing: nothing covers anything, nothing scrolls.
12. `play-test` with `&ff=1` in Team deathmatch on every level and one Sabotage match: errors 0, every
    picture opened.

## What would make us stop

As the intent has it. In numbers: acceptance 7 not reached after two rounds of work on the bots means
friendly fire is offered for rooms without bots only, and the owner decides.

## Said beforehand

- **The sides are not yet told by dress alone.** The owner's quiz gave 25 of 48 (D-226): nobody is told at
  60 m, and the Runners read as the Watch. Factions answers with a teammate's name under the crosshair at any
  distance and with lighter Runners (D-227). Until the quiz's new bar is met friendly fire stays on the
  preview, where a wrong call costs a point.
- **A player can shoot teammates on purpose.** The game has no accounts, so nothing follows but the score.
- **Bots that hold their fire shoot less** in a crowd. Acceptance 7 keeps that within a fifth.

## On main (2026-12-19, D-229)

Friendly fire went to main ahead of the work it was built on (the weapons model's stage 1, the four crews, your
side, the menu's row on one line): its three commits were replayed onto main alone. What is different there
until that work follows:

- **Told on entering** (point 7). Main has no line that names a player's side. "Friendly fire is on" stands
  under the sights for 5 s at the player's first spawn in the match; the scoreboard's head says it as written.
- **A shotgun's pattern** (point 6) is the weapon's cone on main, which has no scatter of its own yet.
- **The sides** are BLUE and RED with their eight crews, and a teammate's name floats over him as before. The
  name under the sights and the words Watch and Freight belong to factions.
- **The gate** (stage 5, "Said beforehand") is lifted by the owner's word **[inferred]**: friendly fire left the
  preview before the quiz's new bar was met (D-227). It is off until ticked. The live game gets it with the next
  deploy, which is the owner's word too.
- **Acceptance, run again on main.** 1 to 5 and 9: `friendly.mjs` and `sim-test` hold. 3 and 10: `net-test`
  holds. 7: team deathmatch 2.2 deaths in 100 by the own side (3.9 on Breakers), kills a match 82 for 85, no
  round with a teammate in the line; Sabotage 1.2 in 100, 20 of 20 ended. 6: the script shoots with the pistol,
  main's carbine having no single rounds. 8 and 11: `friendly-shot` holds in all four parts, and
  `profiles-test` with it. 12: `play-test` with `&ff=1`, team deathmatch on the six levels and Sabotage on
  Highrise: errors 0, every picture opened.

Left unbuilt, as a gap: the tick for Capture the flag and co-op (point 7; bead irontide-7vj.8).
