# Glossary

status: backfilled — needs my review (2026-11-29)

_Domain terms, one line each._

## The game

- **Level** — a place to play, written as data: Drydock, Breakers, Crosswind, Ropewalk, Highrise, Topside, and the training
  range. **Blockout** — a level in plain blocks, with everything that can be touched and nothing that is only looks.
- **Mode** — how a match is won: deathmatch (`dm`), team deathmatch (`tdm`), capture the flag (`ctf`), campaign.
- **Quick match** — a match against bots that runs entirely in the browser.
- **Campaign** — "Low Tide", six objectives on Drydock; also played co-op in a room.
- **Training** — "Firing Line", the range that teaches the weapons and then stays open.
- **Room** — one match on a server. The first player in decides its level, mode and fill.
- **Fill** — the player count that bots fill a room up to.
- **Skill** — how good the bots are: `easy`, `normal`, `hard` (`SKILLS` in `shared/bots.js`).
- **Cover** — something a soldier can stand or crouch behind so that an enemy has no line to his chest and head.
  **Low cover** hides a crouched soldier only. A bot works it out from a level's solids; no level names it.
- **Purpose** — what a bot is doing and why: going somewhere, fighting, looking for someone, falling back, holding
  a place, working on an objective. It keeps one until it is done or something new happens.
- **BLUE, RED** — the two sides of a team mode.
- **Crew** — what a soldier wears; four for each side; looks only.
- **Callsign** — a player's name in a match. A setting of a profile, not its name: two profiles may use the same.
- **Profile**, in the game **player** — what the game keeps for one person in one browser, under a name that
  person gives it: settings, controls, crew, the menu's last choices, the coach's record.
- **Active profile** — the one a browser tab plays as. **Machine settings** — what the browser keeps once,
  whoever plays: graphics, the readouts, the volume, the server's address.
- **Action** — one thing a player does in a match that a key or a mouse button triggers: Reload, Lean left.
  **Input** — a key, told by its place on the keyboard, or one of the five mouse buttons a browser reports.
  **Slot** — an action has two, each empty or holding one input; an input is in one slot of one action at most.
- **Lean** — the key held (Q and E unless the player changed them): the view moves to the side to look round a
  corner.
- **Sights down** — firing without looking through the sight. The weapon stays at the shoulder; it is not fired
  from the hip, and the game does not say so. The shots fall in a wider cone, which the crosshair shows.
- **Way of shooting** — how the weapons of a match handle. **Real**: with the sights up they wander by how the
  weapon is held, most standing, less kneeling, least rested on a top, and a held trigger climbs. **Easy**: the
  sights stay where they point and a held trigger opens the cone, as in the first release. Whoever opens a match
  chooses with the switch **Shooting**; everyone in it plays that way, bots too. A new player starts on Real;
  Training and the Coach are always Real (D-241).
- **Reach** — how far a weapon's round goes and how much of its force is left on the way: full to a first
  distance, then less in a line to where the round ends. A rifle's is what its army's manual states for the weapon
  it is modelled on; the same in both ways of shooting.
- **Sheet**, **card** — a weapon's sheet is its numbers with where each comes from; its card is what the menu's
  Weapons drawer and the range show a player of them, for the way of shooting of the next match.
- **Hold** — how a soldier the others see carries his rifle: **aim** (at the shoulder, along his view: he fired, has
  his sights up, or slides), **ready** (before him, muzzle down: standing, walking), **run** (low across the body).
  **Sights up** — the state a client tells the others; a bot shows it while it has someone in sight.
- **Slide** — a crouch pressed in a sprint.
- **Rest** — the top of a solid that a weapon's bipod can stand on: a barrier, sandbags, a hide. **Rested** — the
  bipod stands on one, and the weapon is steadier: no key, sights up and standing still do it. The machine gun and
  the marksman's rifle have a bipod. Live as an experiment (D-188).
- **Stand** — where a side's flag is at home in capture the flag. **Carrier** — the soldier who has a flag, or the
  charge.
- **Round** — one attempt inside a match: everyone starts, nobody comes back, one side wins it. **Watching** — what
  a soldier who is down does until the round ends. **One life** — a setting of team deathmatch: it is played in
  rounds, and who goes down stays down until the next. **Drawn round** — a round that counts for neither side.
- **Sabotage** — the mode in which one side sets a charge and the other stops it, in rounds; the name may change.
  **Attackers**, **defenders** — the two jobs; they swap at half. **Charge** — what the attackers carry, one a
  round. **Site** — one of two places, A and B, where it may be set. **Set** — to arm the charge at a site.
  **Disarm** — to make a set charge safe. **Fuse** — the time a set charge takes to go off.
- **Recommended size** — the player range a level suits, shown in the menu.
- **Floor** — a storey of a level one can walk on, at its own height; the lowest is the ground floor. **Way** —
  what joins two floors: a stair, a ramp, a hole to drop through.
- **Perch** — a place a player can stand on and a bot cannot come to. The game is to have none.
- **Dangerous goods** — a match option, off or on, that goes with any mode: with it on, hazards go off when shot.
  **Hazard** — one such thing: a gas cylinder, a welding cart, a fuel can, a fuel drum. **Fuel drum** — the red
  barrel with the yellow warning mark; the blue barrels are plain cover. **Place** — hazards within 8 m of one
  another. **Strength** — the
  damage a hazard takes before it breaks. **Hiss** — the warning between the hit that breaks a hazard and its blast. **Blast** — damage to everyone near a point, less
  with distance, none behind cover.
- **Friendly fire** — a match option of team deathmatch and Sabotage, off until a player ticks it: with it on, a
  round stops at the first soldier it meets, of either side. **Own side**, **teammate** — a soldier of the same
  side in a match with sides. A teammate killed costs the one who did it a kill, and in team deathmatch their side
  a point.

## The code

- **Sim** — `GameSim` in `shared/sim.js`: the rules, run in the page for solo play and on the server for a room.
- **Transport** — how a client talks to its sim: `LocalTransport` in the page, `WsTransport` to a server.
- **Tick, snapshot** — one step of the sim (20 a second); the state a server sends its clients after it.
- **Solid** — anything a player or a shot can touch. **Dressing** — scenery that is looks only.
- **Viewmodel** — the first-person gun, arms and hands.
- **Ragdoll** — how a killed soldier falls.
- **Preset** — a graphics quality: `uhd770`, `low`, `medium`, `high`, `ultra`. In the menu: UHD 770, Low, Medium,
  High, Ultra.
- **Auto** — the default graphics setting: the game picks a preset by the graphics chip's name and steps it down,
  never up, when the frame rate does not hold.
- **UHD 770 setting** — the preset `uhd770`, made for the graphics built into Intel processors of office PCs.
- **Dynamic resolution** — lowering the render resolution when frames get slow.
- **Governor** — the part of the engine that does that: it counts frames that missed their beat and, when the
  drawing is what is late, draws smaller, down to the preset's smallest size.
- **Beat** — the screen's rhythm, 60 a second on most: a frame that misses its beat is shown one beat later.
- **Smallest size** — the fewest pixels the governor may draw a preset at (`floor` in a preset's options). Not
  called "the floor" any more: a floor is a storey.
- **Lamp map** — a map of a level's ground that says, for each spot, where its lamps are and how much light they
  give; the UHD 770 setting lights surfaces from it instead of from single lamps.
- **Trace** — an option, off by default: what held a frame up, and every shot of the player, shown in a corner and
  written to the log of the server that served the page.
- **Play time** — the time a player spends inside a match; the menu and a paused match against bots do not count.
  **Play day** — a day on which a player was in at least one match.
- **Player number** — a random number made once in a browser for one of its players, by which a server counts them.
- **Room play**, **own play** — a match in a room on a server; a match that runs in the browser.
- **Feedback** — what a player sends from inside the game: a kind, a text, and what the game adds by itself.
- **Entry** — one piece of feedback as a server keeps it, with its **state**: sent, read, taken up, not now, done.
- **Server owner** — whoever runs a server; on the owner's own server, the owner.
- **Stand** — where a side's flag stands in capture the flag; on the ground, or on a floor of its own.
- **Load cost** — what one load of a level took: the seconds, the megabytes downloaded, and how many of its files
  the browser took from its cache. Shown in the menu and on the pause screen.
- **First visit**, **repeat visit**, **return** — a level opened by a browser that holds none of its files; the page
  opened again by a browser that holds them; a level opened again by a page that built it before, in the same visit.
- **Shot record** — the trace's lines about shots: where the shooter and the target stood, what the shot did, and why
  it passed an enemy (the spread, cover, or the aim).
- **Odd line** — a line in the server's log about a client whose shots or sound look wrong.

## The work

- **Green** — every check that a change's files call for has passed (the table in `AGENTS.md`).
- **Bench** — a script that produces pictures to judge by eye (`aim-lab`, `vm-lab`, `death-strip`, `crew-sheet`).
- **Coach** — a training mode in the menu: a session against bots whose skill follows the player, one line after
  each death on what decided it, a report after the match. Once a player has trained, their other matches are
  recorded and reported after.
- **Coach level** — bot skill as one number, 1 to 10: 3 is Recruit, 5 Regular, 7 Veteran.
- **Contact** — one enemy from coming into sight until one of the two is down or 3 s pass: what the coach measures in.
- **Silenced** — a weapon with `quiet` (the pistol): bots notice its shot only close by, players hear it only
  close by, and it leaves no mark on the compass.
- **Machine gun** — the Capstan 556: belt-fed, 200 rounds, on key 2. **Belt** — its rounds before a reload.
  **Braced** — crouched with it: a crouch stands in for its bipod. **Burst** — a few rounds, then the trigger
  rests; with the sight up a burst lands like the carbine's, a held trigger opens up.
- **Put aside** — a weapon that is in the code and in nobody's hands and on no key. None is today: the submachine gun was, until it came back as the sixth weapon (D-198).
- **Play-test** — a scripted match in a headless browser that must end with `errors: 0`.
- **Blockout** — a level in plain blocks, with everything that can be touched and nothing that is only looks:
  what the owner plays before a level gets its looks.
- **Live port** — where friends play the build of `main`. **Preview port** — where unmerged work is shown.
- **Deploy** — `main` built and the live server restarted, on the owner's word.
- **Hand-back** — the end of a run: where to try it, what was checked, what was not, what needs a decision.
- **Slice** — a piece of work of a few days, with a folder under `docs/sdlc/`. **Bead** — a task in `bd`.
