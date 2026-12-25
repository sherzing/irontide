# Architecture

status: backfilled — needs my review (2026-11-29)

_Living doc: the structure as built, updated at every slice fold-back._

This page holds the shape and the reasons. The file layout, the render pipeline and the level format are in
[README.md](../../README.md); the checks and the gotchas in [AGENTS.md](../../AGENTS.md); where each setting lives
in [docs/configuration.md](../configuration.md).

## Shape

```text
browser: client/ (three.js, WebGL2)                 server: server/index.js (Node, ws)

  Game session ── LocalTransport ──► GameSim         serves dist/ and GET /status, /version
                                     in the page     one room ──► one GameSim
  Game session ── WsTransport ─────────────────────► (20 ticks and 20 snapshots a second)

                      shared/  =  GameSim, rules, bots, levels, weapons, collision, navigation
```

- **One game, two hosts.** `shared/` is the game. A solo mode (quick match, campaign, training) runs `GameSim` in the
  page through `LocalTransport`; multiplayer runs the same class in a server room through `WsTransport`. Solo and
  multiplayer are one code path, so a rule is written once.
- **Rates and limits.** 20 ticks a second (`TICK` in `shared/sim.js`). At most 64 players in a match, humans and
  bots together (`MAX_PLAYERS`); each level recommends a smaller range.
- **Who decides a hit.** The shooter's client tests its shot against capsules on the target's bones and claims the
  hit. The server refuses only what cannot be (`humanFire`) and logs a client that looks odd. Bots' shots are
  decided in the sim against three upright volumes. A bullet is instant and straight: it hits in the frame it is
  fired, with no flight time and no drop (D-113 keeps it so for now).
  A shot that passes through an arm into the body counts as the body, as one into the head always counted as the
  head (D-184): an aiming soldier's forearms are before his chest.
  A rested weapon is the client's matter, as aim and recoil are: the view goes onto the rest (`restAhead` in
  `shared/weapons.js`), and the server takes a shot from where the client says, within 2 m of where it has the
  soldier.
- **A soldier as the others see him** (`client/src/characters.js`). Legs, spine and head come from three animations
  (standing, walking, running). The rifle is not carried by a hand: it is placed in the soldier's own frame in one
  of three holds, at aim, ready, or carried at a run (`HOLD`), and both arms are bent to reach it. Which hold comes
  from the state flags every client already gets: he fired, has his sights up (bit 16; a bot sets it while it has
  someone in sight), slides or runs. The flash and tracer of his shot start at that rifle's muzzle. A lean bends
  him (`LEAN_POSE`); a death hands the bones to the ragdoll.
- **Levels are data** (`shared/levels/`). What a player can touch is a solid; `dressing` is looks only, built by the
  client.
- **The client** renders and plays sound; it holds no rules. Sound is synthesised, weapons are modelled in code,
  soldiers wear what their crew says.
- **Weapons** are one table (`WEAPONS` in `shared/weapons.js`) that the client, the bots and the server's checks
  read. `WEAPON_ORDER` says which five are in the game and on which key; a weapon in the table and not in the order
  is put aside. The machine gun differs from the rest in three numbers of its own: what a crouch leaves of its
  spread and kick (a crouch stands in for its bipod), how far a held trigger opens its cone, and how much later a
  bot brings it onto a target.
- **A weapon's sheet.** Since the weapons model each weapon carries a `sheet`: its weight, its kick, how far its
  sights wander standing, kneeling and rested, each number marked measured or derived with its source. The game's
  numbers (`sway`, `scatter`, `recoil`) and the weapon's card (`cardOf`) are built from it, and a weapon has ways to
  fire (`modes`). `scripts/ballistics.mjs` holds the table to what was measured.
- **Two ways of shooting.** A match is played `real` or `easy` (its option `aim`), set when it is opened and told
  to every player in the greeting; players and bots of a match play one way. Real is the table as it stands. Easy
  is the first release's shooting (`EASY`): sights that stay where they point, its cone and its kick. A match takes
  its weapons once (`weaponsOf`: `GameSim.W`, `Game.W`) and every rule goes by the weapon it is handed, so nothing
  outside `shared/weapons.js` asks which way it is. Reach (`range`, `falloff`) is the same in both. The player's
  switch (`shooting` in a profile) says how their own matches are opened; a room keeps the way it was opened with.
- **A mode with jobs** is one class beside the sim: `Flags` (`shared/ctf.js`) for capture the flag, `Sabotage`
  (`shared/sabotage.js`) for the mode of rounds. The sim holds one while its mode is that; the class keeps the
  state, says what happened in messages of its own, and gives each bot its job through `order()`, which
  `shared/bots.js` carries out without knowing the mode. Sabotage adds what no mode had: rounds inside a match, a
  life that lasts one round, a start in which nobody moves, and a soldier who joins and waits. A blast is one function
  (`shared/blast.js`), written for the charge and for anything else that goes off. The client draws what the class
  says (`flags.js`, `charge.js`) and holds none of its rules; a player who is down in Sabotage is given the view from
  behind a soldier of their side.
- **Rounds** are a class of their own, `Rounds` (`shared/rounds.js`): the start in which nobody moves, the life
  that lasts a round, the pause after it, the bases that swap and the sides evened before each. `Sabotage` extends
  it with the charge, the sites and the jobs; `OneLife` (`shared/onelife.js`), held while team deathmatch was opened
  with the setting One life, extends it with nothing but how a round ends: a side all down, or the numbers when the
  time is up, and a drawn round when they are equal. The sim asks `rounds` for everything the two share. A match of
  rounds has no match clock, and its score is rounds won.
- **A match option** is one class beside the sim as well: `Goods` (`shared/goods.js`), held while a match was opened
  with dangerous goods, in any mode but a mission. Which props are hazards is said in the prop catalogue
  (`shared/props.js`). With the option a hazard's box in the collision world says which hazard it is, so a bullet that
  ends on one is known the same way to a bot, to a page and to the sim; a page names the hazard with its shot and the
  sim judges that as it judges a hit on a soldier. A hazard that went off is taken out of the world, on the sim's side
  and on each page's, and put back when it stands there again; the bots' grid is not rebuilt. Without the option
  none of this exists and the world is built as it always was. The blue steel barrel collides as the red one, the fuel drum,
  does, so a level turns one into the other without a match that has the option off noticing.
- **Friendly fire** is a match option without a class: a word of the match (`opts.ff`) and one rule, `canHit` in
  `shared/friendly.js`, asked by the places that let a round land: a player's shot in the browser, the server's
  judging of it, a bot's shot, and a blast that says whose it was. Who is an enemy stays the sim's `hostile`, so
  bots hunt, spawns keep away and alarms sound as without it. Bots hold their fire for a soldier of their own side
  in their line or in their sights (`shared/bots.js`). A page learns the option from the match's greeting, never
  from its own tick: a room keeps what it was opened with. The rule knows no mode; the menu offers it for team
  deathmatch and Sabotage.
- **The coach** is a menu mode and lives in the client: `coachui.js`
  (its menu mode and the report), `coach.js` (reads the player's view and shots and the match's messages through
  three hooks in `game.js`) and `coachrules.js` (what the record means; no DOM, so Node runs it). It changes one
  thing in the game: in a coach session it sets every bot's skill with `GameSim.setSkill`. Its record stays in the
  browser's storage.
- **Pauses** are traced in the client when the player turns it on (`trace.js`): it times each part of a frame and
  posts what came late to the server, which writes it to its log (`POST /trace`), with the frame rate every 10 s,
  each match start and a lost WebGL context. With it goes a record of the player's shots (`shotlog.js`): each
  shot with where the shooter and the target stood and, for one that passed an enemy, the reason. A hit the sim
  takes back is reported through `GameSim.odd` to its host: the page's trace in a solo mode, the server's log in
  multiplayer.
- **A load's cost** (`client/src/loadcost.js`): when `loadLevel` ends, the page counts the seconds and reads from
  the browser's record of each file (Resource Timing) what came over the wire and what came from its cache. The
  line shows in the menu and on the pause screen, and with the trace on goes to the server's log with where the
  seconds went. `node scripts/load-test.mjs` holds it against the browser's network record.
- **Players** (`client/src/profiles.js`, the panel in `profileui.js`): several people take turns in one browser,
  each under a name with their own settings, controls, crew and coach record. The game works with one settings
  object; `profiles.js` says which part is the machine's (graphics, readouts, volume, the server's address) and
  which the active player's, and stores each in its own entry. A tab plays as one player, writes only that
  player's entries, and reads the list again before it writes it, so two tabs do not undo each other. A player
  can be saved to a file and added from one; a file is read as untrusted, field by field. Nothing of this reaches
  a server but the callsign.
- **Controls** are the player's own (`client/src/binds.js`): every action of a match has two slots for a key or a
  mouse button, changed in the menu's Controls panel (`bindui.js`) and stored with the settings, only where they
  differ from the defaults. The game asks for actions (`Game.act`), and a text that names a key carries a mark
  that the client fills. A browser reports five mouse buttons; the two side buttons, a browser's "back" and
  "forward", are kept from it in a match and while the panel is open. Rolling the wheel always cycles the weapons.
- **Graphics settings** are presets (`QUALITY` in `client/src/engine.js`): `uhd770`, `low`, `medium`, `high`,
  `ultra`. The default is **Auto**: a preset picked by the graphics chip's name (`pickQuality`), stepped down by the
  frame-rate governor when the smallest picture does not hold the frame rate, never stepped up; a preset chosen by
  name is left alone. `uhd770` is for the graphics built into office PCs: lamps are read from a map of the level's
  ground (the lamp map) instead of kept as lights, the picture is at most 1536x864 pixels, edges are smoothed in the
  last pass. Slice: `docs/sdlc/office-graphics/`.
- **A wrong first pick must cost seconds.** `pickQuality` knows few chips by name and starts the rest on High; what
  keeps that playable is the governor's way down. A frame of over a quarter of a second is left out as a pause only
  while it stands alone: three in a row are the machine's pace. And where a frame would take over two and a half
  beats even at a setting's smallest size, the picture goes there at once and the setting is given up at once
  (D-164: a small card on a 3840x2160 screen showed 3 frames a second for 34 s before the first step).
- **The frame-rate governor** (`Engine.adapt`) counts the frames that missed the screen's beat and asks whether the
  drawing is what is late before it draws smaller: where that is in doubt it leaves four frames undrawn and
  looks, by the wall clock, whether the next comes sooner. What holds a frame back elsewhere changes nothing,
  and a browser or screen that shows only every second beat sets the beat held. Under the pause screen it
  does not judge: the browser blurs the picture there, and the size stays what the match left. Each change of
  the size is a line in the trace. `node scripts/governor-test.mjs` runs it against machines made of numbers.
- **Weathering** (stains, streaks, puddle shapes) is read from two noise textures the game draws once at start.
- **Video memory.** A page keeps every level it has built, but only the one on screen holds the graphics card: a
  level left behind frees what only it draws, and a new sky frees the old (`built.free()`, `loadEnvironment`). One
  level at High holds 2.2–3.1 GB. A lost WebGL context ends the match with a request to reload.
- **Assets** are downloaded (CC0), built into what the game ships by `npm run optimize`, and are not in git.
- **A release** is `npm run package`: an archive and `install.sh`, which installs without a build
  ([INSTALL.md](../../INSTALL.md)).

## Checks

Scripts under `scripts/` test the sim headless, the server's protocol, what the weapons do, and whole matches in a
headless browser; benches produce pictures to judge by eye. Which one a change has to pass:
[AGENTS.md, Green](../../AGENTS.md#green). There is no CI: the checks run on the development machine.

## Where it runs

The live game is a release packed from `main` and installed with the project's own installer, run by a per-user
systemd service that starts at boot; unmerged work runs from a staging build on a second port:
[AGENTS.md, Run & reach](../../AGENTS.md#run--reach). The beads data is pushed with git to the same public repo.
