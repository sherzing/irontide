# Easy and real shooting: spec

status: done 2026-12-25: built, and on the owner's word of 2026-12-24 (D-241) on main and in the live game,
with the rifles' long reach in both ways · written 2026-12-18 from the owner's four answers of that day (D-222) · bead irontide-i7i · intent: [intent.md](intent.md) · every point marked **[assumed]** is mine and
the owner's to overturn

## Words

- **Real**: the shooting of the weapons model ([spec](../weapons-model/spec.md)): sights that wander by
  position, kick by weight.
- **Easy**: the shooting of the live game before it: sights that stay where they point, a cone that grows under
  a worked trigger, and the old kick. Its rifles reach as far as Real's (the owner, D-241).
- **The way of shooting**: which of the two a match is played by.

## What is found today

Real is the only way on the preview; the live game has only what is here called easy. The aim's numbers and
rules are in `shared/weapons.js` (`sway`, `scatter`, `recoil`, `swayOf`, `kick`, `spreadOf`), used by the
browser, by `scripts/ballistics.mjs` and by the bots (`shared/bots.js`, whose error follows a weapon's drift
since D-204). Dangerous goods shows how a match carries an option: a tick on the opening screen, `goods=1` for
a room, a word in the room list. Tracing is a setting, "Trace pauses and shots", in the Settings drawer and on
the pause screen, and `?trace=1`.

## What is built

1. **Two ways of shooting, one for a match.** Real is as built. Easy takes its aim from the live game's table:
   no drift, the old cone with and without the sights, the old kick and climb. The submachine gun, which the
   live game does not have, gets easy numbers scaled from the carbine's as the old pistol's were
   **[assumed]**.
2. **Kept in both**: the fire modes and their key, the six weapons, damage up close, rate of fire, magazines,
   reloads, resting on a top (in easy it steadies the kick as it did, there is no drift to steady), the weapon
   cards.
   - **The reach of the three rifles is kept in both too** (the owner, 2026-12-24, D-241, after the younger
     players had played Easy and liked it): carbine 500 m, machine gun 600 m, bolt rifle 1,100 m, with the force
     falling as the round's speed ([weapons model](../weapons-model/spec.md), point 10). From 2026-12-21 to that
     day it was Real's alone (D-236, D-239), and Easy had the live game's 120, 120 and 250 m. So an Easy
     match differs from the first release in this: a far shot is ended by its cone, not its reach, and past
     the distance of full force a round keeps more of it (a carbine: 5 hits at 70 m, where it took 7).
3. **A card says what is true of the way being played.** In easy the rows about wandering sights are left out
   and the line under "Weapons" says so **[assumed]**.
4. **Bots follow the match.** In real they are as tuned in D-204. In easy they shoot as in the live game.
5. **The switch.** A row "Shooting" with **Easy** and **Real** on the opening screen, for a quick match and the
   campaign, and in the "If new" rows for a room. The summary line under the options names it.
   - A room keeps the way it was opened with. The room list says it, and a player who joins plays by it
     whatever their own switch says; a line on entering says so when the two differ **[assumed]**.
   - Training and the Coach are always real: their lessons teach it **[assumed]**.
   - A new player, and a player stored before this build, start on **Real** (the owner, 2026-12-24, D-241;
     offered beside it: Easy).
6. **Stored with the player**, like the other options, and it travels in their file.
7. **Scripted starts**: `&aim=easy` or `&aim=real` beside `?auto=`; without it real, so every existing check
   measures what it measured. A room: `aim=easy` when it is opened.
8. **Tracing as a switch.** The setting "Trace pauses and shots" in Settings and on the pause screen, one
   setting, and nowhere on the opening screen (D-228: a tick "Trace" stood in the Shooting row for a day and
   was taken off). A traced match's opening line names its way of shooting, so a trace can be read by it.
9. **Later, not now**: the Shooting switch moves into Settings on the owner's word. It stays on the opening
   screen for now (D-228). Not built: GAP bead irontide-e9r.

## Acceptance

1. **Easy is the old shooting.** `node scripts/ballistics.mjs` prints both ways. Easy gives the figures the
   live game's table gives for the five weapons it has (same spread, same kick, a held trigger at 20 m as
   before); real gives what it gave. Exit 0.
2. **No drift in easy.** `node scripts/aim-lab.mjs sway` in an easy match: the sights move 0 with the mouse
   still, standing and walking, for every weapon. In a real match, as today.
3. **Bots.** `sim-test` plays both ways: real within what it holds today; easy within a fifth of the live
   game's kills a match on each level.
4. **One way a match.** A room opened easy: its status says so, a player with the switch on Real joins and
   shoots easy (no drift measured), and reads the line. The same the other way round. A second player cannot
   change it.
5. **Builds that differ** (`net-test`): a page that sends no way gets real; a server of an older build ignores
   the word and the match is real, and the page shows no card or line that says easy.
6. **The switch.** A script picks each value for a quick match, the campaign and a new room, starts the match
   and reads the way it is played by; after a reload the switch is where it was left; a player's file carries
   it; nonsense in the stored field gives real without an error (`profiles-test`).
7. **Fire modes in both.** The mode key goes through each weapon's modes in an easy match and a pull fires
   what the mode says.
8. **Cards.** In an easy match no card and no line speaks of wandering sights; in a real one they are as today
   (`ui-shot weapons`).
9. **Trace.** No switch of the setting stands on the opening screen. Settings and the pause screen show one
   state, kept over a reload; a match started with it on posts its lines, off none. The first line of a traced
   match names the way of shooting.
10. **Layout.** The opening screen at 1280 × 720, 1600 × 900 and 1710 × 992 with the new row: nothing
    covers anything, nothing scrolls, the row beside Drop in stays one line.
11. `play-test` on every level in both ways and the range: errors 0, every picture opened.
12. **Reach** (D-236, D-241). `ballistics` fails unless every weapon's reach is the same in both ways, a rifle's
    is the figure above, and the other three's are the live file's. `sim-test` opens a match of each way and
    fails unless a player's carbine hit at 300 m takes 17 in both and a bot's round ends at 500 m in both. A
    card says "half at 500 m, where it ends" in a real and in an easy match.

## Said beforehand

- **Two ways are two sets of numbers to keep right.** While both live, a change to a weapon is made, balanced
  and checked for each, for players and for bots. The owner: "Assume both would stay for a while".
- **It is a match's option, not a player's.** In a room the opener decides. Two players under different rules
  in one fight would not be a fair fight, and bots can follow one way only.
- **Real stays the default** (asked and answered on 2026-12-24, D-241): it is what the accepted weapons model set out to
  do, and one click changes it.
- **Easy is not "no skill".** It is the live game's shooting: the cone still opens under a held trigger.
