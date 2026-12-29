# IRONTIDE

Browser first-person shooter (three.js / WebGL2). Six levels, a training range and four ways to play:

| Level | Size | Suits | Setting |
| --- | --- | --- | --- |
| **Drydock** | small, 68 × 75 m | 8–24 players | Harbour freight yard, rain clearing at golden hour, a feeder ship alongside |
| **Breakers** | medium, 120 × 108 m | 12–32 players | Shipbreaking beach at noon: a freighter hauled up the tidal flat and half cut apart |
| **Crosswind** | large, 240 × 232 m | 24–64 players | Coastal airfield on a cold clear morning: hangars, apron, a closed runway with a wreck on it |
| **Ropewalk** | medium, 116 × 82 m | 8–24 players | Harbour quarter on a clear afternoon: streets and lanes between the fish quay and the goods yard, an 84 m rope shed, a market square |
| **Highrise** | three floors of 44 × 30 m | 12–20 players | A tower under construction, twelve floors up: three open floors in a bare frame, with stairs, two wide ramps, wells and a net round every floor, a working deck above and the harbour sixty metres below |
| **Topside** | two floors of 50 × 30 m and a helideck | 4–12 players | A drilling platform in the yard's basin for a refit, on four columns over two pontoons: a cellar floor of mud pits, pump rooms and lanes under a main floor with the derrick over its well, pipe racks and a crane, bays of grating to see and shoot through, a helideck on the cabins, the quay's cranes to the north and the water all round |

- **Training** – "Firing Line", a range that teaches the weapons in six steps and then stays open: every weapon, endless ammunition, targets that get back up, steel plates that show where the rounds land
- **Quick match** – deathmatch, team deathmatch, capture the flag or Sabotage against 1–63 bots (three skill levels) on any level
- **Campaign** – "Low Tide", a six-objective mission on Drydock (also playable co-op via multiplayer)
- **Multiplayer** – dedicated WebSocket server, rooms of up to **64 players**, bots fill empty slots; the first player picks the level

Six weapons, all carried at once and picked with the number keys; the menu's **Weapons** shows a card for each: what it is for, what it is good and bad at, and its numbers. Every key and mouse button named here is the
default: the menu's Controls panel puts any action on any key, or on a mouse's side buttons.

A browser keeps some keys to itself. In a window on Linux and Windows Ctrl+W closes the tab, and Ctrl is crouch and
W forward. So a match is played in full screen there (Settings: **Full screen in a match**, on by default on Linux
and Windows, off on a Mac): in full screen a Chromium browser (Chrome, Brave, Edge) hands those keys to the game. Esc
leaves full screen together with the mouse, Resume takes both again. In a window, and in Firefox, the browser asks
before a match's page is closed, reloaded or left ("Leave site?"; Cancel goes on playing). C crouches as well. A
roll of the wheel is the game's in a match, also with Ctrl held.

Several people can take turns in one browser. The menu's **Playing as** lists the players: each has a name, and
their own callsign, mouse settings, controls, crew and coach record. A player can be saved to a file and added from
one, on this or another computer. There is no password; graphics and volume are the machine's, the same for all.

| Key | Weapon | Kind |
| --- | --- | --- |
| 1 | VK-7 Carbine | rifle, 30 rounds: automatic, three rounds or one a pull |
| 2 | Capstan 556 | belt-fed light machine gun, 200 rounds: steadiest on its bipod and in bursts, slow to bring up, six and a half seconds to reload |
| 3 | Marlin 12 | semi-automatic shotgun, 7 shells of 8 pellets in a tight pattern |
| 4 | Kestrel .338 | bolt-action sniper rifle with a scope, 5 rounds |
| 5 | Halyard 45 | submachine gun, 25 rounds: the lightest and steadiest on the move, automatic or one a pull |
| 6 | P-9 Silenced | silenced pistol, 15 rounds: its shots leave no mark on the compass and are heard only close by |

With the sights up they wander, as a shooter's arms do, and a round goes where they point at that moment: most
standing, less kneeling (crouch), least with the weapon rested on a top: stand still behind a wall, a crate or a
bench with the sights up and every long weapon settles onto it. A heavy weapon wanders more in the arms and less on
its bipod. **B** or **V** changes what one pull fires, where a weapon has a choice.

That is **Real** shooting. The switch **Shooting** under the options of a quick match, the campaign and a new room
also offers **Easy**: the sights stay where they point, and a held trigger opens the cone instead. A match is played
one way by everyone in it, bots included; a room keeps the way it was opened with, and the room list says which.
Training and the Coach are always real.

**Q** and **E** lean the soldier to the left and to the right while held. The view goes 40 cm to the side: enough to
look and shoot round a corner with the head and one shoulder showing and the rest behind it. Everyone else sees the
lean, and their shots are tested against the soldier as he leans. Bots do not lean; they see and shoot at a player who does.

**Ctrl** or **C** pressed in a sprint is a slide: the soldier goes on the way he was running, sitting low, for 0.8 s and
4.5 m, and ends crouched. He can fire and aim in it, with a walking shooter's spread; the keys do not steer it; a jump
ends it; the next slide has to wait a second. Everyone else sees him slide and shoots at him as he slides. Bots do not
slide; to them a slider is a crouching player.

**Capture the flag** is played by BLUE against RED. Each side's flag stands in front of its spawn points. Step on the
enemy's flag to take it and carry it to your own stand: that is a capture, if your own flag is on its stand. A carrier who
falls drops the flag; an enemy can pick it up, one of its own side sends it home by stepping on it, and after 20 s it goes
home by itself. Three captures win, or the lead when the ten minutes are up. Kills count for the player, not for the side.
Markers and the compass show where both flags are, also on an enemy's back. Bots guard, attack, carry and escort.

**Sabotage** is played in rounds, BLUE attacking first; the first side to win six rounds wins, and after round 5 the
sides swap jobs and bases. Everyone has one life a round: who goes down watches their own side from behind until the
next. One attacker carries the charge. Inside one of the two sites, A or B, they hold Interact for 3.5 s to set it;
from then it goes off after 40 s, unless a defender beside it holds Interact for 6 s. A round goes to the attackers
when the charge goes off or every defender is down, and to the defenders when they disarm it, when the round's time
runs out with no charge set (four minutes, or what the room was opened with), or when every attacker is down before
one is set. Bots carry, set, disarm and cover.

**One life** is an option of team deathmatch, off until it is ticked where the match is set up. With it on, the match
is played in rounds and everyone has one life a round: who goes down watches their own side until the next. A round
goes to the side that still has someone up; when its time runs out (three minutes, or what the match was opened
with), to the side with more soldiers up, and with equal numbers it is drawn and counts for nobody. In a round's last
30 seconds everyone still up shows on the compass, and bots go for the nearest. The first side to win six rounds wins;
the sides swap bases after round 5, and after eleven rounds the side with more of them has the match.

**Friendly fire** is an option of Team deathmatch and of Sabotage, off until it is ticked where the match is set up.
With it a round stops at the first soldier it meets, of either side: a teammate in the line is hit as an enemy would
be, and is cover for the enemy behind him. Who fired reads "Own side" under the sights and sees another hit mark; who
was hit reads "Hit by your own side" and the name. A teammate killed takes a kill off the one who did it, and in Team
deathmatch a point off their side; the list of kills marks it. Bots know the sides and hold their fire while one of
their own stands in their line. On entering such a match "Friendly fire is on" stands under the sights for five
seconds, and the scoreboard says so.

**Dangerous goods** is an option of a match, off until it is ticked where the match is set up: with a quick match's
options, or with what a new room is opened with. With it on, the gas cylinders, welding carts, fuel cans and red fuel
drums of a level go off when shot. Two rounds of the carbine break one; it hisses for 0.7 s, a flame at its valve, and
then its blast kills within 3.5 m and hurts out to 9.8 m (a fuel can: 2.1 m and 5.6 m): the other side, the own side and
whoever shot, but nobody behind something solid. A hazard beside it follows. It is gone then, and stands there again
after 90 s, once nobody is within 12 m. A red barrel with the yellow warning mark is a fuel drum; the blue barrels
are plain cover. Bots do not aim at hazards, and their bullets count.

Eight crews decide what a soldier wears, four for each side: Harbour Watch, Cutter Crew, Clearance Divers and Bar Pilots on
BLUE; Wreckers, Night Shift, Dead Freight and Low Tide Runners on RED. A player picks one for each side under **Crew** in
the menu; bots are dealt crews of their side. A crew is looks only (`shared/crews.js`).

## Run

```bash
npm install
npm run assets      # downloads the CC0 textures/models/skies into assets-src (~370 MB, once) and builds what the game ships into public/assets
npm run play        # builds the client and starts the server on http://localhost:8787
```

`npm run assets` ends with `scripts/optimize-assets.mjs`, which builds what the game ships from the downloads: every texture
as an AVIF, every sky packed without loss (`.sky`), and a simplified `.lod.gltf` of every scanned prop (a single road barrier
is 61k triangles as downloaded). That takes a few minutes; re-run it alone with `npm run optimize`. A first visit to Drydock
then downloads 48 MB, where the downloads as they come would be 106 MB: `node scripts/load-test.mjs <url>` shows what a
first visit downloads and where its time goes.

Development: `npm run dev` (Vite with hot reload + game server; Vite proxies `/ws` to port 8787).

Server options: `node server/index.js --port 8787 --mode tdm|dm|ctf|sab|campaign --fill 12 --skill easy|normal|hard --level drydock|breakers|crosswind|ropewalk|highrise|topside`.
Other machines join by opening `http://<your-ip>:8787` (or entering `<your-ip>:8787` under Multiplayer → Server).
The first player into a room decides its mode, level and bot fill, and whether it is played with dangerous goods and, in team deathmatch, with One life. The menu's Multiplayer options list the open rooms: level, mode
("Team deathmatch · One life" where it is on), who is in each, how far the match is, and a mark on a room with dangerous goods; a click on one joins it, as it is. The list is `GET /status`, read every 3 seconds.
A room opened with friendly fire keeps it for everyone who joins, whatever their own tick says, and the list marks it.

Installing a packaged release on another machine, with no build there: [INSTALL.md](INSTALL.md). `npm run package` makes the release.
Hosting it for other people, with hardware requirements: [docs/server-setup.md](docs/server-setup.md).
Every setting and where it lives: [docs/configuration.md](docs/configuration.md). Guide for coding agents: [AGENTS.md](AGENTS.md).

## Layout

| Path | What |
| --- | --- |
| `shared/` | Engine-agnostic game core used by both browser and server: collision, navigation grid, weapons and what a shot does (`weapons.js`), bot AI, crews (`crews.js`), the authoritative `GameSim`, level data |
| `shared/levels/` | Levels as plain data (`drydock.js`, `breakers.js`, `crosswind.js`, `ropewalk.js`, `highrise.js`, `topside.js`, the training range `range.js`), authoring helpers (`kit.js`, and `storeys.js` for a level of several floors), registry (`index.js`) |
| `client/src/` | Renderer + post chain (`engine.js`), level builder (`levelbuild.js`), instanced containers (`containers.js`), scenery builders (`dressing.js`, `dressing-yard.js`, `dressing-airfield.js`, `dressing-town.js`, `dressing-site.js`, `dressing-fine.js` for a level's detail and `dressing-far.js` for what lies beyond its edge, both placed by `detail.js`, `dressing-rig.js`), surface shaders (`materials.js`), the sky reader (`sky.js`), rain (`rain.js`), FX, first-person weapons (`viewmodel.js`, `vmkit.js`, `vmparts.js` and one file per gun: `vmcarbine.js`, `vmsmg.js`, `vmshotgun.js`, `vmsniper.js`, `vmpistol.js`), soldiers (`characters.js`), what each crew wears (`crewkit.js`) and how they fall when killed (`ragdoll.js`), HUD (`hud.js`, `ui.css`), the frame-rate readout (`perf.js`), the menu's room list (`rooms.js`), session (`game.js`), transports (`net.js`) |
| `server/index.js` | Static file server (compresses code and models in transit) + WebSocket rooms, one `GameSim` per room |
| `install.sh`, `scripts/package.mjs` | The installer for a packaged release, and the script that packs one into `release/` |
| `assets-src/`, `public/assets/` | The downloaded textures, models and skies, and what `scripts/optimize-assets.mjs` builds from them for the game. Neither is in git |
| `scripts/` | Asset fetcher and builder, headless sim test (`sim-test.mjs`), what a first visit downloads (`load-test.mjs`), server protocol test (`net-test.mjs`), the model of what the weapons do, in both ways of shooting (`ballistics.mjs`; `weapons-live.js` is release 0.1.0's weapons file, which the easy way is held to), the kills of the seeded bot matches for any build's rules (`bot-kills.mjs`), a level's sight lines and walking distances (`level-lines.mjs`), Playwright screenshot/playtest tools and benches (`aim-lab.mjs`, `crew-sheet.mjs`, `death-strip.mjs`, `vm-lab.mjs`) |

Solo modes run the very same `GameSim` in-process (`LocalTransport`), so quick match, campaign and multiplayer share one code path.

## Match size

The game caps a match at 64 players, humans and bots together (`MAX_PLAYERS` in `shared/sim.js`). That is the game's limit,
not a level's: each level says what size it suits with `players: { min, max }` — 8–24 on Drydock, 24–64 on Crosswind. The menu shows that range
next to the level name and as a band on the bot and fill sliders, and warns when a match is set larger; `/status` reports it
per room. A level without the field gets an estimate from its floor area (`recommendedPlayers` in `shared/levels/index.js`).
When a match has more players than the level has spawn points, players are placed on free floor next to them.

## Rendering

Each frame: sun shadow map → planar reflection of everything above the ground plane (wet asphalt, puddles) → the scene
into an MSAA HDR target with a depth texture → ambient occlusion from that depth → ray-marched sun shafts through the
shadow map plus lamp glow (half resolution) → composite with height fog → nets and mesh, drawn over the haze → bloom →
filmic tone map and grade.
Rain streaks and splash rings are GPU-instanced and use a top-down "cover" height map built from the level, so it stays
dry under roofs. Settings has graphics presets (`QUALITY` in `client/src/engine.js`) and a dynamic-resolution switch that lowers the render resolution
when frames get slow (the HUD's bottom-left line shows fps and the current resolution scale).
One shadow map covers a level up to 200 m across; on a wider one (Crosswind) it covers the 80 m around the camera and
travels with it. A dry level (`weather: { rain: 0, wet: 0 }`) skips the reflection and rain passes.

## Adding a level

1. Copy one of the files in `shared/levels/` and change the geometry. A level is data: `solids` (boxes with a material),
   `containers`, `props` (models from `shared/props.js`; one marked `hazard` there, a gas cylinder or a fuel can, goes off
   when shot in a match opened with dangerous goods, and needs nothing more written), `lights`, `decals`, `pickups`, `spawns`, `flags` (where each side's
   flag stands in capture the flag: `[x, z]`, or `[x, z, y]` on a floor of its own; with `swapSides: true` the sides
   change bases with every new match), `killY` (below it a fall kills; -1.2 m when left out), `floors` (the heights of
   its storeys, when it has more than one: the tools then draw and count a floor at a time), `dressing`, `env`, `shots`,
   `players` (the match size it suits), `pitch` (the menu's line about it) and optionally a `campaign` (stages of type
   `reach`, `eliminate`, `interact`, `defend`; a training level also uses `score`, which counts practice targets dropped,
   and `free`, which never ends). `training: true` makes it the level behind the menu's Training mode and keeps it out of
   the level pickers (`shared/levels/range.js`).
2. Register it in `shared/levels/index.js`.
   `spawns` holds `dm`, `team1` and `team2`; a level whose bases for capture the flag are not where its sides start in
   team deathmatch adds `base1` and `base2`.
3. `node scripts/sim-test.mjs` checks it: open spawn points, a full match placed cleanly, bots that find each other.
   `node scripts/storeys.mjs <id>` reports a level of several floors: the floor each storey has, the ways and the
   openings between each two, spawn points beside a fall, and places that would hold a soldier for good.
   `node scripts/level-lines.mjs <id>` reports what the layout does to a team match: whether the bases see each other,
   the longest clear line, and how far each side walks to every pickup.
   `node scripts/hazards.mjs <id>` lists what goes off in a match with dangerous goods, place by place: a match level
   has ten hazards or more in four places or more, none within 6 m of a spawn point or a flag stand. The red barrel
   (`Barrel_01`) is a fuel drum and a hazard; the blue ones (`barrel_03`, `Barrel_02`) are plain, and stand where a
   spawn point is near.

The kit (`shared/levels/kit.js`) has `box`, `rbox`, `wall` (with door and window openings), `stairs`, `container`, `prop`,
`decal`, `light`, `pickup`, `spawn(x, z, facing, y)` — facing is a compass bearing, 90 = east; `y` is the floor the
point is on, the ground when left out — and `frame(x, z, yaw)`,
which gives the same helpers in a turned coordinate system (Breakers' hull, Crosswind's aircraft).
Bots walk the ground and every raised floor a stair leads to; a floor only a jump reaches is a place for players alone.
Lay ground materials as tiles that meet edge to edge; two overlapping floors flicker at a distance.

`dressing` is visual-only scenery placed with `dress(type, {...})` from the kit and built by `client/src/dressing.js`:
`gantry`, `stsCrane`, `ship`, `lightMast`, `stacks`, `sign`, `skyline`, `breakwater`, `cones`, `pallets`, `bollards`,
`fenders`, `razorWire`, `cables`, `shedTrim`; the shipbreaking set `hulk`, `bowBlock`, `plates`, `scrap`, `anchor`,
`lifeboat`, `shelter`, `winch`, `crawlerCrane`, `mounds`; the airfield set `hangar`, `aircraft`, `vehicle`, `tower`,
`radome`, `latticeMast`, `fence`, `fuelTanks`, `windsock`, `sandbags`, `approach`, `treeline`, `ridge`, `taxiSign`; and the
harbour-quarter set `roof`, `facade`, `arch`, `ropeworks`, `marketHall`, `pump`, `boat`, `gallery`, `netRack`, `iceStacks`,
`rails`, `quay`, `coils`, `bales`, `casks`, `carts`, `stalls`; and the building-site set `siteNet`, `guardrail`, `scaffold`,
`towerCrane`, `hoist`, `rebar`, `rebarLine`, `rebarMat`, `siteStack`, `festoon`, `storeys`, `nosing`, `formBeams`, `yokes`, `trim`;
and the platform set `grating`, `rigHull`, `derrick`, `riser`, `rigCrane`, `rigHouse`, `doorFrame`, `pipeRack`, `manifold`,
`rigPanel`, `rigBeams`, `rigPipes`, `rigLamps`, `treads`, `helideck`, `rigBuoys`, `firePoints`, `flareBoom`, `rigLadder`, `rigBoat`.
Any item takes `lift`: the whole of it so many metres up or, below zero, down (a harbour sixty metres under a tower's floors).
It never collides — give anything the player can touch a solid
(`{ visible: false }` hides the collider when the dressing provides the look, as the gantry crane does).

`env` sets the mood: `hdri`, `sunAzimuth`, `sunElevation`, sun colour and intensity, `fog` (colour away from and toward
the sun, density, height falloff), `shafts` (volumetric sun shafts and lamp glow), `weather: { rain, wet }`, `water`,
`bloom` and `grade`. A dry, clear level is just `weather: { rain: 0, wet: 0 }` and a lower fog density. Two more for a level
that needs them: `air: { wind, sea }`, how loud the wind and the sea's wash are beside a yard at the water (1 each), and
`roofLight: [r, g, b]`, what a floor under a roof keeps of the sky's light (it cannot see the blue overhead).
`shots` are the slow camera moves shown behind the menu.

A street level is written house by house: `house(x0, z0, x1, z1, height, look, ridge)` in `shared/levels/ropewalk.js` makes the
walls, and the roof and what each street face shows (windows, shutters, doors) follow from which faces are open to a street.

Collision, the bot navigation grid, shadows and the menu's level picker are all derived from that data — nothing else to wire up.
New textures/models: add their Poly Haven ids to `scripts/fetch-assets.mjs`, run `npm run assets`, then add them to `MATS` in `client/src/materials.js` or `PROP_DEFS` in `shared/props.js`. A model the picture shows air in (a frame, a cart with open shelves) also names its `parts` there, or it stops bullets where a player sees through it. `node scripts/prop-parts.mjs <id>` draws where the model has matter and checks the parts against it.
`client/dev.html?level=<id>&p=x,y,z&yaw=..&pitch=..` is a free camera view for checking a level,
`node scripts/level-map.mjs out.png <id>` draws a top-down plan with colliders, spawns and objectives, and `client/vmlab.html` is a bench for the first-person weapons
(`node scripts/vm-lab.mjs out.jpg views <weapon>`, with Vite on port 5177).

The guns are modelled in code. They share one skeleton (`client/src/vmparts.js`): the same pistol grip, trigger and
magazine well in the same place, so the hand poses in `viewmodel.js` fit each of them.

## Tests

```bash
node scripts/sim-test.mjs                      # every level: spawn checks, full-match placement, a bot match; then complete matches and the campaign (no browser)
node scripts/floor-test.mjs                    # a hundred seeded bot matches a level: does every bot stay on the floor (no browser, three minutes)
node scripts/net-test.mjs ws://localhost:8787  # joins 64 clients, checks the 65th is refused
node scripts/ballistics.mjs                    # what the weapons do to a target, real and easy, and what the server makes of honest shots (no browser)
node scripts/play-test.mjs /tmp/shot "http://localhost:8787/?auto=dm&bots=6&level=breakers"   # drives a match in headless Chromium
```

The browser scripts use the machine's GPU through ANGLE/EGL (`scripts/browser.mjs`); `SWIFT=1` forces software rendering.

## Credits

Assets, fonts and the hand rig come from other projects: [CREDITS.md](CREDITS.md). The game's own code is MIT-licensed, see `LICENSE`.
