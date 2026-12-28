# Configuration

Four layers. The first three need no code change; the fourth is code and data.

## 1. Server

Set when the server starts. A command-line flag wins over the environment variable.

| Flag | Environment | Default | Meaning |
| --- | --- | --- | --- |
| `--port` | `PORT` | `8787` | TCP port for the web page and the game traffic |
| `--mode` | `MODE` | `tdm` | Mode of a new room when the first player does not ask for one: `dm`, `tdm`, `ctf` (capture the flag), `sab` (Sabotage) or `campaign` |
| `--fill` | `FILL` | `12` | Player count that bots fill a new room up to, 0–64, when the first player does not ask for one |
| `--skill` | `SKILL` | `normal` | Bot skill in every multiplayer room: `easy`, `normal` or `hard`. Players cannot change it per room |
| `--level` | `LEVEL` | `drydock` | Level of a new room when the first player does not ask for one: `drydock`, `breakers`, `crosswind`, `ropewalk`, `highrise` or `topside` |

```bash
node server/index.js --port 9000 --mode dm --fill 24 --skill hard
```

`GET /status` returns the open rooms as JSON, one object each: `room` (its name), `mode`, `level`, `players` (the
humans in it), `names` (their callsigns), `bots`, `max` (the cap), `recommended` (the level's suggested size) and
`phase` (`play` or `end`), `goods` (`true` when it is played with dangerous goods), `aim` (the way of shooting, `real` or `easy`; a server of an older build leaves it out, and its rooms are real), `oneLife` (`true` for team deathmatch with One life) and `ff` (`true` when it is played with friendly fire). A match adds `left` (seconds), `score` (`[BLUE, RED]`: kills, or captures in capture the flag; the leader's kills in a
deathmatch) and `limit`; a Sabotage room, and one with One life, has no `left`, and adds `round` and the rounds won as `score`; a co-op room
adds `stage` and `stages` instead. Any web page may read it: the menu on
another host lists this server's rooms when a player names it under Server.
`GET /version` returns the build: version, commit and build time for a packaged release, `{"version":"dev"}` in a
source checkout.

An unusable value stops the server at start with exit code 78 and a line naming the value and the accepted ones.
`node server/index.js --check`, with the same flags or environment, prints the settings it would use and exits
without starting.

An installation made with `install.sh` keeps the ones that were set as `PORT=`, `MODE=`, `FILL=`, `SKILL=` and
`LEVEL=` lines in `irontide.env` in its folder; a key that is absent takes the default above. See
[INSTALL.md](../INSTALL.md#day-to-day).

## 2. Room

Decided by the first player who joins a room name, from the menu's Multiplayer fields. They travel as parameters of
the WebSocket address `/ws`. Later joiners' values are ignored.

The menu lists the server's open rooms beside these fields, from `GET /status`; a click on one joins it. How often
it asks (every 3 s, every 15 s while the server does not answer) is `EVERY` and `SLOW` in `client/src/rooms.js`.

| Parameter | Menu field | Meaning |
| --- | --- | --- |
| `room` | Room | Room name, up to 24 characters. Default `public` |
| `name` | Callsign | Player name, up to 16 characters |
| `mode` | If new | `dm`, `tdm`, `ctf` (capture the flag), `sab` (Sabotage) or `campaign` (co-op) |
| `round` | Round | Sabotage: the seconds a round lasts, 60–360. Default 240. With One life: 180–360, default 180 |
| `onelife` | One life (the checkbox in the first If new row, with team deathmatch) | `1`: the room's team deathmatch is played in rounds, a life a round. Ignored in every other mode |
| `fill` | Fill to | Players that bots fill the room up to, 0–64 |
| `level` | Level | Level id: `drydock`, `breakers`, `crosswind`, `ropewalk`, `highrise` or `topside`. A co-op room always plays Drydock, the level with the mission |
| `goods` | Dangerous goods (the checkbox in the second If new row) | `1`: the room is played with dangerous goods, in any mode but co-op. Anything else, or nothing: without |
| `ff` | Friendly fire | `1`: in the room a round can hit a soldier of the shooter's own side, in any mode with sides or co-op; a deathmatch ignores it. Anything else, or nothing: without. The first player decides, as with the level and the mode |
| `aim` | Shooting (the switch under the options, Real unless the player chose Easy) | `easy`: the room is played the easy way, sights that stay where they point, by everyone who joins. Anything else, or nothing: the real way. The game's page sends `easy` while its switch says so; a page of an older build sends nothing |

## 3. Player

Menu → Settings, Controls, Crew and Players. Kept in the browser's local storage, in three kinds of entry
(`client/src/profiles.js`):

| Entry | Holds |
| --- | --- |
| `irontide` | The machine's settings, whoever plays: Graphics, Dynamic resolution, Frame rate readout, Trace, Volume, and the multiplayer server's address. The list of players (`players`: an id and a name each) and who played last (`last`) |
| `irontide.p.<id>` | One player's settings: everything else in the table below |
| `irontide.coach.<id>` | One player's coach record, up to 30 matches |

A browser tab plays as one player and keeps that through a reload (session storage, `irontide.tab`); a new tab opens
as whoever played last. Menu → "Playing as" lists the players: pick, add, rename, save to a file
(`irontide-<name>.json`), remove, add from a file. There is no password. A name has 1 to 16 characters and no two
players have the same, capitals aside. What a browser held before there were players (everything in `irontide`,
the record in `irontide.coach`) becomes the first player on the first load.

| Setting | Values | Default |
| --- | --- | --- |
| Callsign (`name`) | up to 16 characters; also under Multiplayer | `Player` and a random number |
| Graphics (`quality`) | `auto`, `uhd770`, `low`, `medium`, `high`, `ultra`, `sharp`. `auto` starts on a setting picked by the graphics chip's name and steps it down when the frame rate does not hold; the setting it is on is kept in `auto`. A setting chosen by name is never changed. `sharp` is chosen by name only: the picture at the screen's own sharpness (a pixel ratio of up to 2) with lamps from the map as on `uhd770`, short light shafts and a small mirror for wet ground, for a strong machine with a dense screen | `auto` |
| Dynamic resolution (`dynres`) | `on`, `off` | `on` |
| Full screen in a match (`full`), also on the pause screen: asked for by the click that starts or goes on with a match, left on the menu; in it a Chromium browser hands Ctrl+W and its like to the game (`enterFull` in `client/src/main.js`) | `on`, `off` | `on` on Linux and Windows, `off` on a Mac (`FULL` in `client/src/profiles.js`) |
| Frame rate readout (`perf`), also the P key and the pause screen | `off`, `on` | `off` |
| Trace pauses and shots (`trace`), also on the pause screen: a frame that comes late, the browser told to close or leave the page in a match (with what was held), the mouse let go (the pause screen, with the keys, buttons and loss of focus the page saw around it), a wait for the server's snapshots and a shot that passed an enemy (with the reason) are shown in a corner; these, every change of the drawn size (with the governor's reason), what each load of a level cost (`client/src/loadcost.js`) and every shot, with where the shooter and the target stood, are written to the log of the server that served the page (`client/src/trace.js`, `client/src/shotlog.js`) | `off`, `on` | `off` |
| Mouse sensitivity (`sens`) | 2–40 | 14 |
| Invert mouse up / down (`invertY`) | `off`, `on` | `off` |
| Aim (`aim`): how the key or button for Aim works | `toggle` (click on, click off), `hold` | `toggle` |
| Field of view (`fov`) | 60–100 | 78 |
| Volume (`volume`) | 0–100 | 80 |
| Controls (`keys`), in the menu's Controls drawer | every action of a match on up to two keys or mouse buttons (left, right, wheel click and the two side buttons); only the actions the player changed are stored; "Restore defaults" removes them | the table `ACTIONS` in `client/src/binds.js`: W A S D, left Shift, Space, left Ctrl or C, Q and E, the mouse buttons, R, 1–5, F, Tab, Enter |
| Crew (`look`), in the menu's Crew drawer | one crew for BLUE (`b`), one for RED (`r`), and which of the two is worn in a deathmatch (`d`) | Harbour Watch, Wreckers, the BLUE one |
| Shooting (`shooting`), the switch under the options of a quick match, the campaign and a room | the way of shooting the player's own matches are opened with: `real` or `easy`. A room that is open keeps its own. Training and the Coach are real always | `real`, also for a player stored before the switch and for a word that is neither |
| Quick match (`q`) | game type, level, bots 1–63, bot skill, dangerous goods (`goods`: `off`, `on`), One life for team deathmatch (`onelife`: `off`, `on`) and its round's time (`lifeRound`: 180, 240, 300 or 360) | deathmatch, 9 bots, Regular, without dangerous goods, without One life, 3:00 |
| Campaign (`c`) | difficulty | Regular |
| Multiplayer (`m`) | server, room, mode, level, fill 0–64, dangerous goods for a new room (`goods`: `off`, `on`), One life for a new room of team deathmatch (`onelife`, `lifeRound`, as above) | this host, `public`, team deathmatch, Drydock, 12, without dangerous goods, without One life |
| Friendly fire (`q.ff` for a quick match, `m.ff` for a new room) | `off`, `on`. It counts for Team deathmatch and Sabotage, where its tick shows. A stored player without the field has it off | `off` |

Address-bar parameters, mainly for testing:

| Parameter | Effect |
| --- | --- |
| `?q=low` | Start with that graphics setting (`auto` and the presets' names) |
| `?gpu=Apple M1` | Under `auto`, pick as for a graphics chip of that name (the pick alone: the drawing stays the machine's) |
| `?dr=0` | Dynamic resolution off |
| `?perf=1` | Frame rate readout on |
| `?full=0` | Full screen in a match off (kept, like the setting; `?full=1` turns it on) |
| `?trace=1` | Trace pauses and shots on (kept, like the setting; `?trace=0` turns it off) |
| `?auto=dm`, `tdm`, `ctf`, `sab`, `campaign`, `range`, `multi` | Skip the menu and start that mode (`range` is Training, `ctf` capture the flag, `sab` Sabotage) |
| `&bots=20` | Bots for `auto=dm`, `tdm`, `ctf` or `sab` |
| `&skill=easy` | Bot skill for `auto=dm`, `tdm`, `ctf` or `sab` |
| `&round=120` | The seconds a round lasts for `auto=sab`, and for `auto=tdm` with `onelife=1` (there 180 at the least) |
| `&onelife=1` | One life for `auto=tdm`, and for a room of team deathmatch that `auto=multi` opens: rounds, a life a round. Not kept: without `auto` the menu's checkbox decides |
| `&goods=1` | Dangerous goods for `auto=dm`, `tdm`, `ctf` or `sab`, and for the room `auto=multi` opens: the level's hazards go off when shot. Not kept: without `auto` the menu's checkbox decides |
| `&ff=1` | Friendly fire for `auto=tdm`, `sab` or `ctf`, and for the room `auto=multi` opens: a round can hit the shooter's own side. A deathmatch has no sides and ignores it. Without it a start by `auto` has none, whatever the menu's checkbox says. Not kept: without `auto` the checkbox decides, and only for Team deathmatch and Sabotage |
| `&aim=easy` | The easy way of shooting for a start by `auto=dm`, `tdm`, `ctf`, `sab` or `campaign`, and for the room `auto=multi` opens: sights that stay where they point, as in release 0.1.0. Without it a start by `auto` is played the real way, whatever the menu's switch says: a script says what it measures. `auto=range` and `auto=coach` are real always. Not kept: without `auto` the switch decides |
| `&level=crosswind` | The level for quick match and for a new multiplayer room |
| `?coach=1` | Opens the menu on the Coach mode (a training session whose bots follow the player). The mode is in the menu without it too. `?auto=coach` starts a session |

## 4. Game rules and content

Code and data. `shared/` runs in both the browser and the server, so after a change here rebuild the client and
restart the server.

| What | Where |
| --- | --- |
| Players per match (hard cap) | `MAX_PLAYERS` in `shared/sim.js` |
| Simulation and snapshot rate | `TICK` in `shared/sim.js` |
| Match time limit and score limit | `GameSim` constructor defaults in `shared/sim.js` (`timeLimit`, `scoreLimit`) |
| Capture the flag: the captures that win, how near a flag a soldier must come, how long a dropped flag lies, and what a side's bots do (how many guard, how many go for a flag on the ground, when an attacker stops for nobody) | `CTF` in `shared/ctf.js` |
| Where each side's flag stands on a level | `flags` in the level's file under `shared/levels/`. `node scripts/sim-test.mjs` fails on a stand without open floor round it, within 4 m of a spawn point, or in sight of the other stand |
| What a flag looks like: pole, cloth, colours, where it sits on a carrier's back | `FLAG` in `client/src/flags.js` |
| Sabotage: the rounds that win, the round's time and its limits, the start, the site's size, the times to set and to disarm, the fuse, the blast | `SAB` in `shared/sabotage.js` |
| Sabotage: the name a player reads | `NAME` in `shared/sabotage.js` |
| One life: the rounds that win and the most a match has, the round's time and its limits, the start, the last seconds in which everyone is shown | `ONE` in `shared/onelife.js` |
| What Sabotage and One life share: how a round begins and ends, when the bases swap, how the sides are evened | `Rounds` in `shared/rounds.js` |
| Sabotage: what the bots do (how near an enemy stops a bot from setting or disarming, when the carrier runs, how many fetch a dropped charge, where defenders stand) | `SAB_BOTS` in `shared/sabotage.js` |
| Where a level's two sites are | `sites` in the level's file under `shared/levels/`. `node scripts/sites.mjs <level> x,z x,z` prints what a pair is worth (`x,z,y` on a level of floors, where a site has `y`, its floor's height); `node scripts/sim-test.mjs` holds every level to `RULES` there |
| What the sites and the charge look like, and how fast a set charge flashes and ticks | `CHARGE` in `client/src/charge.js` |
| The view of a player who is down in Sabotage | `WATCH` in `client/src/game.js` |
| Dangerous goods: a hazard's strength, the hiss, the blast's damage by distance, when a hazard comes back | `GOODS` in `shared/goods.js`; what a kind of hazard does differently (a fuel can's smaller blast) and the name a player reads: `KINDS` there |
| Which props are hazards, and of which kind | `hazard` in a prop's entry in `PROP_DEFS` (`shared/props.js`). The red barrel (`Barrel_01`) is the fuel drum; the blue barrels (`barrel_03`, `Barrel_02`) have none: they are cover |
| Where a level's hazards stand | its `props` in `shared/levels/<id>.js`; `node scripts/hazards.mjs <id>` lists them place by place |
| How many hazards a match level has at least, in how many places, how far from a spawn point or a flag stand, and which levels are not held to it yet | `RULES` and `LATER` in `scripts/hazards.mjs` |
| What a blast does at a distance and behind cover, for dangerous goods and for the charge of Sabotage | `blastAt` and `reached` in `shared/blast.js` |
| What a blast of dangerous goods looks like (the ball of fire, the smoke, the sparks, the flash and its light, the scorch mark) and the flame of a hiss | `BLAST` and `JET` in `client/src/fx.js`; how many puffs of fire and smoke show at once: `PUFFS` there |
| How far a blast shakes the view, how loud it is beside the charge of Sabotage, and when blasts count as one row, drawn with less smoke each | `BANG` in `client/src/game.js` |
| How far the hiss of a broken hazard is heard | `HISS` in `client/src/audio.js` |
| Weapons: damage, fire rate, magazine, pellets, reload, the cone without the sights (`spread`, `moveSpread`, `bloom`) | `WEAPONS` in `shared/weapons.js`. `node scripts/ballistics.mjs` prints what the table does to a target |
| How far a weapon's round goes and how much of its force is left on the way | `range` and `falloff` in the weapon's entry of `WEAPONS`, for a real match and an easy one alike. `REACH` in `scripts/ballistics.mjs` holds the rifles' to the manuals' figures |
| A weapon's character: what its card says, its weight, recoil energy, scatter, and how far its sights wander standing, kneeling and rested | its `sheet` in `shared/weapons.js`, each number marked measured or derived. What a sheet leaves out is scaled from the carbine's (`RULES`, `build`); the game's `sway`, `scatter`, `recoil` and `climb` are written from the sheet, so change the sheet |
| How the sights wander: the rates of the drift, how fast it follows a change of position, what a walk adds | `SWAY` in `shared/weapons.js`. `node scripts/aim-lab.mjs sway` measures it in the running game |
| The easy way of shooting: each weapon's cone with the sights up, its kick and climb, what a crouch and a rest leave of them, what a bot's error is multiplied by, and what its card says where the real card speaks of sights that wander (`good`, `bad`) | `EASY`, `EASY_ADS` and `EASY_HOLD` in `shared/weapons.js`. They are release 0.1.0's: `node scripts/ballistics.mjs easy` fires them beside that release's own file (`scripts/weapons-live.js`) and fails on a difference |
| Which way of shooting a match is played by, and what a match that says nothing gets | `aim` in a match's options (`GameSim` in `shared/sim.js`): `real` or `easy`, real for anything else (`wayOf` in `shared/weapons.js`); the training range is real always |
| What a position does to the kick | `RECOIL` in `shared/weapons.js` (`stand`, `kneel`, `rest`, `bipod`: up and to the side) |
| What one pull fires, per weapon, and the number of rounds in a burst | `modes` in the weapon's entry (the first is what it starts on) and `BURST` in `shared/weapons.js`; the key is the action `mode` in `client/src/binds.js` |
| What bots carry, and how steady a bot can get | `BOT_WEAPONS` and `BOT_BEST` in `shared/bots.js` |
| How spread adds up; how fast a kick lands, how much of it sights and crouching leave, how fast the view comes back | `spreadOf` and `RECOIL` in `shared/weapons.js` |
| How much of a held trigger's growing cone counts with the sights down, for one weapon (the machine gun: less than with any other, so that it hits a man at 5 m) | `downBloom` in its entry in `shared/weapons.js`; a weapon without it counts all of `maxBloom` |
| What a player's shot can hit on a soldier | `HIT`, `HEAD` and `HEAD_R` in `client/src/characters.js` |
| What a bot's shot can hit | `hitCharacter` in `shared/collision.js` |
| Which shots the server refuses: rate, range, line of sight, and how far it trusts the client's own account | `humanFire` and `judge` in `shared/sim.js`; for a hit on a hazard, `Goods.claims` in `shared/goods.js` |
| Who a round can hit: an enemy, or with friendly fire anyone but the shooter; who counts as one's own side | `canHit` and `ownSide` in `shared/friendly.js` (the match's option is `opts.ff`) |
| What a teammate's death costs with friendly fire: a kill, and in team deathmatch a point, never under 0 | `kill` in `shared/sim.js` |
| What a player is told of a hit on their own side: the mark, the words under the sights and how long they stand, the mark in the list of kills | `hitmarker`, `ownSide` and `killfeed` in `client/src/hud.js`, called from `case 'dmg'` and `case 'kill'` in `client/src/game.js`; what is said on entering a match with it: `case 'spawn'` there |
| For which game types the Friendly fire tick shows and counts | `ffTicked` in `client/src/main.js`, and the `data-if` of its two ticks in `client/index.html` (they stand in the rows of Dangerous goods: a row of their own does not fit the opening screen at 1280 × 720) |
| With friendly fire, how near its line a soldier of its own side holds a bot's fire, how far ahead of it he must stand, how wide its sights keep clear of him | `LINE` in `shared/bots.js` (`mateInLine`, `mateInSights`); how far ahead of a bot's eye its muzzle is, from where its round can meet its own side: `MUZZLE` in `shared/friendly.js` |
| How many deaths by the own side a match of bots may have with friendly fire, and by how much its kills may move | `BAR` in `scripts/friendly-count.mjs` |
| How many shots that arrive in one bunch the server accepts (a second's worth), and how fast it lets them out (twice the weapon's rate) | `credit` in `humanFire`, and `pace`, in `shared/sim.js` |
| What the server logs as odd for a player, how often it looks, and how many messages a second a client may send | `ODD`, `LOOK` and `FLOOD` in `server/index.js` |
| What a player's client reports to the server and how often; what counts as a slow frame or a late snapshot | `EVERY`, `SLOW` and `DRY` in `client/src/health.js` |
| How many sounds play at once, and from what distance a shot loses its crack and its action | `VOICES` and `NEAR` in `client/src/audio.js` |
| Crews: names, sides, colours, kit | `CREWS` in `shared/crews.js`; the shape of each kit item in `KIT` in `client/src/crewkit.js` |
| The training course: steps, what the range officer says, where the targets stand | `campaign` and `TARGETS` in `shared/levels/range.js` |
| Which weapons exist and their number keys | `WEAPON_ORDER` in `shared/weapons.js`: six, on keys 1 to 6. A weapon in `WEAPONS` that is not in the order is put aside: no player gets it |
| What a crouch leaves of one weapon's spread and kick, where it differs from the rest (the machine gun: a crouch stands in for its bipod); how much later a bot brings a heavy weapon onto a target | `crouch` and `slow` in a weapon's entry |
| How a weapon with a bipod rests on cover: how long without a step, how high a top may be, how far over it the view is, how far the view turns before the bipod is set again | `REST` in `shared/weapons.js`. What the rest leaves of one weapon's spread and kick: `rest` in its entry, `[spread, kick]`; a weapon without it never rests |
| Which weapon a bot gets, and how far it likes to stand from its target | `addBot` in `shared/sim.js`; `pref` in `shared/bots.js` |
| Which weapon is silenced and how near a bot must be to notice its shot; how far any other shot alerts bots; how much further a player's ear reaches than a bot's | `quiet` in a weapon's entry, `HEARD` and `CARRY` in `shared/weapons.js` |
| How a weapon is held, aimed and reloaded on screen | `DEFS` in `client/src/viewmodel.js` |
| How hard a weapon shoves the body it kills, and a blast of dangerous goods; how much of the shove goes upwards | `SHOVE` and `LIFT` in `client/src/ragdoll.js` |
| How a killed soldier falls: weight, joint stops, friction, gravity | the constants at the top of `client/src/ragdoll.js` |
| How long a body lies, and how many lie at once | `LINGER` and `MAX_LYING` in `client/src/characters.js` |
| Bot skill levels and bot names | `SKILLS` and `BOT_NAMES` in `shared/bots.js` |
| Bot skill as one number (the coach level, 1 to 10) | `RUNGS` and `skillAt` in `shared/bots.js` |
| A coach session: bots, length, start level, how far a kill or a death moves the level | `SESSION` in `client/src/coach.js` |
| What the coach calls good and bad, how many samples a rule needs, and every sentence it says | `RULES` in `client/src/coachrules.js` |
| What counts as standing still, as range and as never seen | `STILL`, `RANGE`, `FAR` and `SIGHT` in `client/src/coachrules.js` |
| How bots move with nobody in sight: their paces, how they slow for a corner and round it, how far ahead they look, how often they glance aside or stand and look about, how their view turns | `GAIT` in `shared/bots.js` |
| How far a soldier's waist turns when he looks one way and goes another | `TWIST` in `client/src/characters.js`. `node scripts/aim-lab.mjs volumes out.jpg` has him running with his eyes 50° to the left |
| Player size, eye height, step height | `PLAYER` in `shared/collision.js` |
| Leaning (Q and E): how far the head goes to the side, how fast, how much the view tilts, how close it comes to a wall | `LEAN` in `shared/collision.js` |
| The slide (a crouch pressed in a sprint): its speed at the start and at the end, how long it lasts, the wait before the next, how low the view goes | `SLIDE` in `shared/collision.js` |
| How the soldier sits when he slides | `SLIDE_POSE` in `client/src/characters.js`. `node scripts/aim-lab.mjs slide out.jpg` shows the pose, checks his head against the sliding view and his feet against the floor |
| How the soldier bends when he leans | `LEAN_POSE` in `client/src/characters.js`. `node scripts/aim-lab.mjs lean out.jpg` shows the pose and checks his head against the leaning view |
| Which levels exist | `LEVELS` in `shared/levels/index.js`. One with `training: true` is the Training mode's and is not offered for matches |
| A level's recommended match size | `players: { min, max }` in `shared/levels/<id>.js` |
| A level's mood: sky, sun, fog, rain, bloom, colour grade; how loud its wind and sea are (`air`); the sky's light under a roof (`roofLight`) | `env` in `shared/levels/<id>.js` |
| How far the sun's shadows reach on a wide level | `SHADOW_FIT` and `SHADOW_RANGE` in `client/src/engine.js`; `env.shadowRange` for one level |
| How direct the bots' routes are | `weight` in `shared/nav.js` |
| A level's layout, spawn points, pickups, campaign | `shared/levels/<id>.js`; format in the README, "Adding a level" |
| Ropewalk's houses: footprint, height, colour, which have a room to walk into | the `house(...)` calls in `shared/levels/ropewalk.js`; the colours in `WASH` and `PAINT` there |
| What a house, a warehouse or a boarded shed shows the street | `B.facade` in `client/src/dressing-town.js` |
| Where a level has detail, and how far a small thing may stand out of a wall or how low it may hang | `AREAS` and `SMALL` in `client/src/detail.js` |
| What the detail of a window, a door, a front, a roof or a street is made of | `client/src/dressing-fine.js` |
| A level's light on the settings that draw detail (sun, sky, fog, colour grade), the light sunlit ground throws back into the shade, and the size of the shade in corners it brings to Sharp | `LOOK` in `client/src/detail.js` |
| What lies beyond a level's edge on those settings: hills, a church, cranes | `FAR` in `client/src/detail.js`; the builders `hills` and `church` in `client/src/dressing-far.js` |
| Which walls lose their wash in places, and what a wall's blotches, damp and bare brick look like | `bare` in `MATS`, `FINE_WALL` and `FINE_BARE` in `client/src/materials.js` |
| Which surfaces are steel and rust on those settings, and what the rust looks like | `steel` in `MATS`, `FINE_STEEL` in `client/src/materials.js` |
| Which level is the default | `DEFAULT_LEVEL` in `shared/levels/index.js` |
| Graphics quality presets | `QUALITY` in `client/src/engine.js` |
| The default key of a control, or a new control | `ACTIONS` in `client/src/binds.js`; a key that can never be assigned: `refused` there |
| Which setting a graphics chip starts on under Auto | `pickQuality` in `client/src/engine.js` |
| The order Auto steps down in | `QUALITY_ORDER` in `client/src/engine.js` |
| The frame rate the governor holds, the size of its steps, the frames it leaves undrawn to ask whether the drawing is late, how soon a picture made smaller is tried larger again | `BEAT`, `STEP`, `UNDRAWN`, `RELAX`, `HELD` and `UNTRUE` (when the chip's timer is believed no more) in `client/src/engine.js`; the rest of its timing in `Engine.adapt` |
| The frame rates the UHD 770 setting must reach on that chip | `MEAN` and `STRETCH` in `scripts/rate-test.mjs` (a whole match under a 60 Hz clock); `BAR` in `scripts/cost.mjs` (what the chip can do with the frame-rate limit lifted) |
| How far a picture may be off its reference before the look check fails | `FIELD` and `SAME` in `scripts/look-test.mjs` |
| Textures and models to download | lists at the top of `scripts/fetch-assets.mjs` |
| How hard the shipped textures are compressed, how large a prop's textures are, a prop's triangle budget | `QUALITY`, `TEX` and `BUDGET` in `scripts/optimize-assets.mjs`; `npm run optimize` then builds everything again |
| How long a browser keeps the game's files before it asks whether they changed | `keep` in `server/index.js` |
| How much a first visit may download, and how many shader programs may be compiled while drawing, before the load check fails | `BUDGET_MB` and `LATE` in `scripts/load-test.mjs` |
| How much sound may go missing in a busy match before the sound check fails | `LOST_MS` in `scripts/sound-test.mjs` |
| Dev server port and WebSocket proxy | `vite.config.js` |

The options inside a `QUALITY` preset:

| Option | Controls |
| --- | --- |
| `scale`, `dpr` | Render resolution: a multiplier, and the highest device pixel ratio used |
| `shadow`, `shadowEvery` | Sun shadow map size, and how many frames pass between its updates |
| `msaa` | Anti-aliasing samples (0 = off) |
| `ao` | Ambient occlusion resolution (0 = off) |
| `vol` | Ray steps for the sun shafts (0 = off) |
| `refl` | Resolution of the wet-ground reflection (0 = off) |
| `vmAO` | Contact shadows on the first-person weapon (0 = off) |
| `aniso` | Texture anisotropy |
| `rain` | Amount of rain streaks and splashes |
| `lights`, `pointShadows` | How many of the level's lamps are lit, and whether lamps cast shadows |
| `px`, `floor` | The most pixels the setting draws (a larger screen gets the picture scaled up), and the fewest the frame-rate governor may go down to. Without `floor`, as in every preset now, it is 55 % of each side |
| `lamps`, `glow` | How many of the level's lamps light it from the lamp map instead of as lights (`lights` is then 0), and how many glow in the haze (elsewhere `lights` + 2) |
| `rings` | Layers of rain rings a puddle draws: 2, or 1 where lamps come from the map, unless given |
| `detail` | A level's detail is built and drawn: relief on house fronts and roofs, baked shade, small things. On `high`, `ultra` and `sharp` |
| `fxaa`, `sharpen` | Edges smoothed in the last pass, and how strongly it sharpens (0.35 where not given) |
