# Bullet flight: what other shooters do

status: research 2026-12-02, for the owner's decision · bead irontide-9p3

A number in brackets links to the page a claim comes from. Quoted words are the source's own.
**[community source]** marks a fan wiki or forum post; **[unverified]** marks what was not confirmed on a page
that was opened. "Hitscan" is the trade word for an instant hit along a straight line.

## In short

- Both models are in wide use. Instant lines: Source-engine games and most Destiny 2 guns. Flown bullets with
  drop: Battlefield, PUBG, Arma 3, Apex Legends, Hunt. Overwatch has both, per weapon.
- Call of Duty mixes both by distance: instant inside a "true hitscan range", "on average to about 35 meters",
  and a simulated bullet beyond it [[13]](https://www.callofduty.com/patchnotes/2026/11/call-of-duty-modern-warfare-4-season-1-patch-notes).
- Published rifle speeds run from 430 to 930 m/s. That is 27 to 58 ms of flight at 25 m and 54 to 116 ms at 50
  m, with 1.4 to 6.6 cm of drop at 50 m.
- Nearly everywhere the server decides a hit and first moves the targets back to where the shooter saw them.
  Flown bullets fit that less well: Valve did not rewind for projectiles in Half-Life [[3]](https://developer.valvesoftware.com/wiki/Latency_Compensating_Methods_in_Client/Server_In-game_Protocol_Design_and_Optimization).

## Game by game

Speeds are in the units the source gives. "None found" means no first-party number was found.

| Game | Instant or flown | Speeds and gravity, where published | Rule by distance | Source |
| --- | --- | --- | --- | --- |
| Counter-Strike (Source engine) | Instant: `FireBullets` traces one line per bullet. The CS:GO and CS2 code is not public; that they do the same is **[unverified]** | No speed, no drop | None; the trace ends at the weapon's `m_flDistance` | [[4]](https://github.com/ValveSoftware/source-sdk-2013/blob/master/src/game/shared/baseentity_shared.cpp) [[6]](https://developer.valvesoftware.com/wiki/Hitscan) |
| Valorant | Instant **[unverified]**: Riot's posts describe no flight and no leading, but never say it in those words | None found | None | [[7]](https://www.riotgames.com/en/news/peeking-valorants-netcode) [[8]](https://playvalorant.com/en-us/news/dev/the-state-of-hit-registration/) |
| Rainbow Six Siege | Instant **[unverified]**; Ubisoft's netcode post does not say | None found | None found | [[9]](https://www.ubisoft.com/en-us/game/rainbow-six/siege/news-updates/1su64agGqZZQWb0mBeJUem/dev-blog-ping-abuse-peekers-advantage-and-next-steps) |
| Overwatch 2 | Both, per weapon: "hitscan projectiles" (Tracer, Reaper, Cassidy, Soldier: 76) and "travel time projectiles" (Zenyatta, Pharah) | Hanzo's arrow "increased from 85 to 100" (2018); the notes split flown shots at "50 meters per second" | By weapon, not by distance | [[10]](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2018/5/) [[11]](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2024/02) |
| Call of Duty: Modern Warfare (2019), Warzone | Flown, in the developer's words: "The bullet actually travels. Every gun is a legitimate projectile." | "the actual mass of the bullet and muzzle velocity"; no numbers found | No first-party rule found for the 2019 game | [[15]](https://www.inverse.com/article/58506-call-of-duty-modern-warfare-gun-bench-scanning-captain-price-sound) |
| Call of Duty: Modern Warfare 4, Warzone (2026) | Both, by distance | Axion (an assault rifle) 415 → 470 → 500 m/s; Patriot XMR 620 → 640 m/s; drop is simulated | Instant inside a "true hitscan range", "on average to about 35 meters" after a "3.91x" increase (about 9 m at launch, by division); simulated beyond | [[13]](https://www.callofduty.com/patchnotes/2026/11/call-of-duty-modern-warfare-4-season-1-patch-notes) [[14]](https://www.callofduty.com/patchnotes/2026/11/call-of-duty-mw4-warzone-season-1-patch-notes) |
| Battlefield 4 | Flown, with drop | AK-12: 600 m/s, drop 15 m/s². M40A5: 520 m/s, drop 9.81 m/s² **[community source]** | None | [[20]](https://web.archive.org/web/2019/https://symthic.com/bf4-weapon-info?w=AK-12) [[21]](https://web.archive.org/web/2019/https://symthic.com/bf4-weapon-info?w=M40A5) |
| Battlefield 2042 | Flown | PP-29 "Bullet speed decreased ... by ~10% (520 to 450)" | None | [[22]](https://www.ea.com/games/battlefield/battlefield-2042/news/battlefield-2042-update-notes-7-0-0) |
| Battlefield 6 (2026) | Flown, with drop and drag | "decreased muzzle velocity for most weapons, especially SMGs"; no numbers | Drag makes bullets "lose velocity and drop significantly past 150 meters" | [[16]](https://www.ea.com/games/battlefield/battlefield-6/news/bf-combat-gunplay) |
| PUBG | Flown, with drop and drag | K2 880 m/s; Mk12 930 m/s; SLR 840 → 870 m/s; VSS 330 → 430 m/s | None; sights are zeroed in steps (VSS: 100 m) | [[24]](https://pubg.com/en/news/1740) [[23]](https://pubg.com/news/10179) [[25]](https://pubg.com/news/8725) [[26]](https://pubg.com/en/news/1729) |
| Apex Legends | Flown, with drop; the server runs a "ballistic simulation" | R-301: 29000 units a second, given as 736 m/s **[community source]**; Charge Rifle "Reduced projectile gravity" | None | [[27]](https://www.ea.com/games/apex-legends/news/servers-netcode-developer-deep-dive) [[28]](https://www.ea.com/games/apex-legends/news/astral-anomaly-event) [[29]](https://apexlegends.wiki.gg/wiki/R-301_Carbine) |
| Escape from Tarkov | Flown **[unverified]**; its developer wrote in 2019 that the "current ballistic system needs changes" | M855 round 922 m/s **[unverified]** | None found | [[30]](https://devtrackers.gg/escapefromtarkov/p/7cd2cf1d-how-to-make-snipers-snipe) |
| Arma 3 | Flown. A path follows from `initSpeed`, `airFriction` and `coefGravity` (default 1) | Set per magazine; no table was opened | None | [[31]](https://community.bistudio.com/wiki/Arma_3_Damage_Description) [[32]](https://community.bistudio.com/wiki/CfgAmmo_Config_Reference) |
| Squad | Flown **[unverified]** | Real muzzle speeds with a gravity multiplier **[unverified]** | A 2018 forum post says an instant trace covers the first 10 to 50 m **[unverified]** | |
| Insurgency: Sandstorm | Flown, with the start skipped: "We just pre-simulate the first 0.1 seconds of bullet travel time" **[community source]** (a forum post quoting a developer) | None found | 0.1 s is 40 m at 400 m/s and 90 m at 900 m/s (by multiplication) | [[33]](https://steamcommunity.com/app/581320/discussions/0/1836811737983329983) |
| Hunt: Showdown 1896 | Flown; drop was added in August 2024 | Mosin Obrez 550 → 520 m/s; crossbow bolt 100 → 125 m/s | Each weapon has a "Drop Range"; the 2.3 notes list values from 55 m to 175 m | [[34]](https://huntshowdown.com/news/introducing-hunt-showdown-1896-out-now-on-pc-ps5-xbox-series-x-s) [[37]](https://devtrackers.gg/hunt-showdown/p/a09d4447-update-2-3-garden-of-the-witch-event-now-live) |
| Halo Infinite | The shooter's machine "creates the projectile"; which weapons are instant is **[unverified]** | None found | None found | [[38]](https://www.halowaypoint.com/news/closer-look-halo-infinite-online-experience) |
| Destiny 2 | Mostly instant: "Hitscan ... applies to most weapons in the game". Rocket launchers, grenade launchers and "partially drawn Bows" have "travel time" | None found | "fully drawn Bows (at most distances)" are instant | [[39]](https://www.bungie.net/en/News/Article/50572) |
| Fortnite | Changed twice: "all Chapter 5 weapons were projectile", then "Chapter 6 Season 1 weapons are HITSCAN!" (press, quoting an official account) | None found | None found | [[40]](https://www.videogamer.com/news/fortnite-chapter-6-will-make-weapons-much-more-overpowered) |

## How much it matters at short range

Formula: time in the air = distance / speed, at constant speed (no drag). Drop = ½ × g × time², with g = 9.81
m/s² unless the row says otherwise. Drag makes real figures a little larger. Each cell is time / drop.

| Speed, and whose | 25 m | 50 m | 100 m | 150 m | 250 m |
| --- | --- | --- | --- | --- | --- |
| 430 m/s, PUBG VSS [[25]](https://pubg.com/news/8725) | 58 ms / 1.7 cm | 116 ms / 6.6 cm | 233 ms / 26.5 cm | 349 ms / 59.7 cm | 581 ms / 165.8 cm |
| 500 m/s, Call of Duty Axion [[13]](https://www.callofduty.com/patchnotes/2026/11/call-of-duty-modern-warfare-4-season-1-patch-notes) | 50 ms / 1.2 cm | 100 ms / 4.9 cm | 200 ms / 19.6 cm | 300 ms / 44.1 cm | 500 ms / 122.6 cm |
| 600 m/s with g = 15 m/s², Battlefield 4 AK-12 [[20]](https://web.archive.org/web/2019/https://symthic.com/bf4-weapon-info?w=AK-12) | 42 ms / 1.3 cm | 83 ms / 5.2 cm | 167 ms / 20.8 cm | 250 ms / 46.9 cm | 417 ms / 130.2 cm |
| 736 m/s, Apex R-301 [[29]](https://apexlegends.wiki.gg/wiki/R-301_Carbine) | 34 ms / 0.6 cm | 68 ms / 2.3 cm | 136 ms / 9.1 cm | 204 ms / 20.4 cm | 340 ms / 56.6 cm |
| 880 m/s, PUBG K2 [[24]](https://pubg.com/en/news/1740) | 28 ms / 0.4 cm | 57 ms / 1.6 cm | 114 ms / 6.3 cm | 170 ms / 14.3 cm | 284 ms / 39.6 cm |
| 930 m/s, PUBG Mk12 [[24]](https://pubg.com/en/news/1740) | 27 ms / 0.4 cm | 54 ms / 1.4 cm | 108 ms / 5.7 cm | 161 ms / 12.8 cm | 269 ms / 35.4 cm |

- **Stronger gravity than real.** Battlefield 4's AK-12 drops at 15 m/s², 1.53 times real gravity; its
  bolt-action M40A5 drops at 9.81 m/s² **[community source]** [[20]](https://web.archive.org/web/2019/https://symthic.com/bf4-weapon-info?w=AK-12) [[21]](https://web.archive.org/web/2019/https://symthic.com/bf4-weapon-info?w=M40A5). No gravity value was found for PUBG,
  Apex Legends or Call of Duty; their rows assume 9.81.
- **Slower than real.** Battlefield 4's 520 and 600 m/s, and Call of Duty's 415 to 640 m/s, are below a real
  rifle's roughly 700 to 950 m/s **[unverified]**. PUBG's 880 and 930 m/s are inside it. Battlefield 6 lowered
  speeds on purpose in 2026 [[16]](https://www.ea.com/games/battlefield/battlefield-6/news/bf-combat-gunplay).
- **Close to real, by intent.** Hunt: "each weapon now determines the max bullet velocity, close to real-world
  specs" [[35]](https://huntshowdown.com/news/ammo-range-changes). Arma 3's wiki calls its ballistics "very simple and quite accurate" [[31]](https://community.bistudio.com/wiki/Arma_3_Damage_Description). Overwatch's flown
  shots are far slower, sorted around "50 meters per second" [[11]](https://overwatch.blizzard.com/en-us/news/patch-notes/live/2024/02).

## How a hit is settled between players

The common arrangement: the shooter's machine shows the shot at once, the server decides, and before deciding
it moves the targets back to where that shooter saw them ("lag compensation", "rewind").

- **Valve (Source).** The server "moves all other players - only players - back to where they were at the
  command execution time", which is "Current Server Time - Packet Latency - Client View Interpolation". It
  keeps "a history of all recent player positions for one second" [[1]](https://developer.valvesoftware.com/wiki/Source_Multiplayer_Networking) [[2]](https://developer.valvesoftware.com/wiki/Lag_Compensation); the limit is `sv_maxunlag`, default
  `1.0` [[5]](https://github.com/ValveSoftware/source-sdk-2013/blob/master/src/game/server/player_lagcompensation.cpp). The price is named: "you can be hit by an attacker you can't even see anymore because you already
  took cover" [[1]](https://developer.valvesoftware.com/wiki/Source_Multiplayer_Networking).
- **Riot (Valorant).** "shot results are entirely server authoritative"; "the server rewinds the simulation to
  the timestamp given by the client before evaluating hit registration" [[8]](https://playvalorant.com/en-us/news/dev/the-state-of-hit-registration/), within "limits on how far the
  server is willing to rewind" [[7]](https://www.riotgames.com/en/news/peeking-valorants-netcode).
- **343 Industries (Halo Infinite).** "in Halo we choose to favor the shooter": "the server rewinds time and
  places all objects that they might be shooting towards at the position / orientation they were at when the
  shooter took the shot" [[38]](https://www.halowaypoint.com/news/closer-look-halo-infinite-online-experience).
- **Respawn (Apex Legends).** The server "constantly rolls back the world state to see if your shot hit
  someone", on servers "running at 20Hz" [[27]](https://www.ea.com/games/apex-legends/news/servers-netcode-developer-deep-dive).
- **Ubisoft (Siege).** "all shots need to be validated by the server". Extra checks start at "around 100-140
  ms of ping"; at "around 400-500 ms" "almost all of your hits will be rejected by the server" [[9]](https://www.ubisoft.com/en-us/game/rainbow-six/siege/news-updates/1su64agGqZZQWb0mBeJUem/dev-blog-ping-abuse-peekers-advantage-and-next-steps).
- **DICE (Battlefield).** Battlefield 1 let either side decide: its notes speak of the "decision if to perform
  client or server side hit registration", with thresholds "for server side hit detection: 130ms for US +
  Europe, 200ms elsewhere". Above the threshold a player must lead: "For US @ 150ms ping, you have to lead by
  20ms" (notes as copied by press) [[19]](https://www.playstationlifestyle.net/?p=573791). Battlefield 4: "a portion of damage dealt was rejected by the server"
  [[18]](https://battlelog.battlefield.com/bf4/news/view/addressing-netcode-in-bf4/). Battlefield 6: "the server decides whether damage should count" [[17]](https://www.ea.com/id/games/battlefield/battlefield-6/news/battlefield-6-community-update-ongoing-quality-of-life-improvements).
- **Bohemia (Arma 3).** Unguided bullets "are calculated locally/on the client only. They do not cause undue
  network traffic in multiplayer" [[31]](https://community.bistudio.com/wiki/Arma_3_Damage_Description).
- **Engines.** Photon Fusion: rewind exists only with a server or host; otherwise "each client has authority
  and decides what they hit. This is precise, but vulnerable to cheating." [[41]](https://doc.photonengine.com/fusion/current/manual/lag-compensation) Unity Netcode for Entities:
  the server can "rewind its game state to an earlier point in time to validate incoming information from
  clients with high latency" [[42]](https://docs.unity3d.com/Packages/com.unity.netcode@1.7/manual/server-rewind.html).

What flown bullets change:

- **A rewind is one moment; a flight is many.** Valve, 2001: "if the projectile lives autonomously on the
  server, then what time space should the projectile live in? ... In Half-Life, we avoided them; we simply
  don't lag compensate projectile objects" [[3]](https://developer.valvesoftware.com/wiki/Latency_Compensating_Methods_in_Client/Server_In-game_Protocol_Design_and_Optimization).
- **Some games rewind for flown shots too.** Halo's shooter "creates the projectile and fires it", and the
  server "will also execute the shot" against rewound targets [[38]](https://www.halowaypoint.com/news/closer-look-halo-infinite-online-experience). Blizzard's lead engineer on Overwatch:
  "You don't need to lead targets based on your lag ... You just need to lead targets based on the velocity of
  the projectile." (press) [[12]](https://kotaku.com/overwatchs-low-tick-rate-can-be-a-problem-1778708854)
- **Both sides must fly the bullet the same way.** Apex predicts on the shooter's machine because "we know the
  ballistic of the weapon", and has had bugs "with the way we were computing ballistics and bullet
  trajectories" [[27]](https://www.ea.com/games/apex-legends/news/servers-netcode-developer-deep-dive).
- **The instant part can depend on the simulation's step.** Call of Duty raised "the refresh rate of our
  ballistic simulation", which "as a side effect reduced the initial hitscan range of weapons" [[13]](https://www.callofduty.com/patchnotes/2026/11/call-of-duty-modern-warfare-4-season-1-patch-notes).
- **Many bullets at once.** Bungie tried flight for shotgun pellets and "found that there are networking
  issues with firing rapid bursts of non-hitscan projectiles" [[39]](https://www.bungie.net/en/News/Article/50572).

## Why designers chose what they chose

- **Response for the shooter.** Valve: "From a game design point of view, the decision for us was easy: let
  each individual player have completely responsive interaction with the world and his or her weapons." [[3]](https://developer.valvesoftware.com/wiki/Latency_Compensating_Methods_in_Client/Server_In-game_Protocol_Design_and_Optimization)
- **No leading by ping.** Riot: games without rewind "force players to lead their shots on moving targets by a
  variable amount ... That's unintuitive for players and counters our goal of rewarding gunplay." [[7]](https://www.riotgames.com/en/news/peeking-valorants-netcode)
- **Close fights should feel instant.** Infinity Ward, 2026: the longer instant range is for "making
  short-range gunfights more responsive" [[13]](https://www.callofduty.com/patchnotes/2026/11/call-of-duty-modern-warfare-4-season-1-patch-notes).
- **Real guns as the model.** Infinity Ward, 2019: "We put the actual mass of the bullet and muzzle velocity
  into the system." [[15]](https://www.inverse.com/article/58506-call-of-duty-modern-warfare-gun-bench-scanning-captain-price-sound)
- **Leading a target as a skill.** DICE, 2026: "We have decreased muzzle velocity for most weapons, especially
  SMGs, and tuned bullet drag to make anticipating the movement of targets more important", while medium range
  stays "snappy and responsive" [[16]](https://www.ea.com/games/battlefield/battlefield-6/news/bf-combat-gunplay).
- **Giving each weapon class a range.** PUBG calls muzzle velocity "one of the most important factors
  affecting DMR performance" [[23]](https://pubg.com/news/10179) and says "at very long distances you would expect SRs to have an advantage"
  [[26]](https://pubg.com/en/news/1729).
- **Long sight lines.** Crytek: drop "complements the stretching vistas and verticality" of the new map,
  "meaning that bullets can't travel forever" [[34]](https://huntshowdown.com/news/introducing-hunt-showdown-1896-out-now-on-pc-ps5-xbox-series-x-s). Its design director: "We are more daring with these longer
  sightlines now as the added bullet drop provides a fresh challenge to snipers" [[36]](https://shacknews.com/article/141007/hunt-showdown-1896-mammons-gulch-dev-interview).
- **Network cost.** Bungie dropped flown pellets over "networking issues" [[39]](https://www.bungie.net/en/News/Article/50572); Arma 3 keeps bullets on the
  shooter's machine [[31]](https://community.bistudio.com/wiki/Arma_3_Damage_Description).
- **Fairness under lag.** Respawn: the bad cases cannot be removed, only moved from one player to another, so
  "the nonsense is distributed symmetrically" [[27]](https://www.ea.com/games/apex-legends/news/servers-netcode-developer-deep-dive). Ubisoft chose the other way: "hit validation should favor
  players that have the faster and more stable connection" [[9]](https://www.ubisoft.com/en-us/game/rainbow-six/siege/news-updates/1su64agGqZZQWb0mBeJUem/dev-blog-ping-abuse-peekers-advantage-and-next-steps).

## Small and browser games

- **Quake III Arena.** Machine gun and railgun are traces the server makes at its own time [[43]](https://github.com/id-Software/Quake-III-Arena/blob/master/code/game/g_weapon.c). Rockets fly
  at 900 units a second, plasma at 2000, grenades at 700 [[44]](https://github.com/id-Software/Quake-III-Arena/blob/master/code/game/g_missile.c). There is no rewind: Valve's paper says a Quake
  3 player with 100 ms of latency must aim "50 units in front of" a target running at 500 units a second [[3]](https://developer.valvesoftware.com/wiki/Latency_Compensating_Methods_in_Client/Server_In-game_Protocol_Design_and_Optimization).
- **OpenArena** adds the "Unlagged" code: with `g_delagHitscan` set, `G_TimeShiftAllClients` moves the players
  back before an instant shot is traced [[47]](https://github.com/OpenArena/gamecode/blob/master/code/game/g_unlagged.c).
- **Xonotic.** Bullets are traces with rewind (`fireBullet`, `traceline_antilag`) [[45]](https://github.com/xonotic/xonotic-data.pk3dir/blob/master/qcsrc/server/weapons/tracing.qc). The rewind is the
  shooter's ping, at most 0.4 s: `min(0.4, CS(e).ping * 0.001)` [[46]](https://github.com/xonotic/xonotic-data.pk3dir/blob/master/qcsrc/server/antilag.qh).
- **Cube, AssaultCube, Sauerbraten.** The shooter's machine decides. AssaultCube's manual: "many things in
  AssaultCube/Cube are done clientside, not just movement ... but also aim"; "someone on a 200 ping can
  compete on an almost even playing field with someone with a 20 ping, the disadvantages are mainly in that
  its harder to combat cheating" [[48]](https://assault.cubers.net/docs/cubeengine.html). A Sauerbraten developer, 2008: "aiming and movement are done entirely
  on the client", while "damage, health, pickups" moved to the server "to prevent some annoying abuses" [[49]](https://lists.puremagic.com/pipermail/enet-discuss/2008-March/000852.html).
- **Krunker and other browser shooters.** No first-party statement or source code was found.

## What this means at IRONTIDE's distances

Same formula as above, g = 9.81 m/s², no drag. 400, 600 and 900 m/s span the speeds published by the games
above. The last two columns are how far a soldier moves while the bullet is in the air.

| Distance | Bullet speed | In the air | Frames at 60 a second | Drop | Soldier at 3 m/s | Soldier at 4.6 m/s |
| --- | --- | --- | --- | --- | --- | --- |
| 25 m | 400 m/s | 62.5 ms | 3.8 | 1.9 cm | 18.8 cm | 28.8 cm |
| 25 m | 600 m/s | 41.7 ms | 2.5 | 0.9 cm | 12.5 cm | 19.2 cm |
| 25 m | 900 m/s | 27.8 ms | 1.7 | 0.4 cm | 8.3 cm | 12.8 cm |
| 60 m | 400 m/s | 150.0 ms | 9.0 | 11.0 cm | 45.0 cm | 69.0 cm |
| 60 m | 600 m/s | 100.0 ms | 6.0 | 4.9 cm | 30.0 cm | 46.0 cm |
| 60 m | 900 m/s | 66.7 ms | 4.0 | 2.2 cm | 20.0 cm | 30.7 cm |
| 120 m | 400 m/s | 300.0 ms | 18.0 | 44.1 cm | 90.0 cm | 138.0 cm |
| 120 m | 600 m/s | 200.0 ms | 12.0 | 19.6 cm | 60.0 cm | 92.0 cm |
| 120 m | 900 m/s | 133.3 ms | 8.0 | 8.7 cm | 40.0 cm | 61.3 cm |
| 250 m | 400 m/s | 625.0 ms | 37.5 | 191.6 cm | 187.5 cm | 287.5 cm |
| 250 m | 600 m/s | 416.7 ms | 25.0 | 85.2 cm | 125.0 cm | 191.7 cm |
| 250 m | 900 m/s | 277.8 ms | 16.7 | 37.8 cm | 83.3 cm | 127.8 cm |

- **Against the game's own clock.** A frame is 16.7 ms and a server tick is 50 ms. A 900 m/s bullet covers 15
  m in a frame and 45 m in a tick; a 400 m/s bullet covers 6.7 m and 20 m.
- **Against the delay that is already there.** A browser draws the other soldiers about 0.11 s late. In 0.11 s
  a soldier at 3 m/s moves 33 cm and one at 4.6 m/s moves 51 cm. A bullet is in the air for 0.11 s over 44 m
  at 400 m/s, 66 m at 600 m/s and 99 m at 900 m/s.
- **Against the instant ranges others use.** Call of Duty's "about 35 meters" [[13]](https://www.callofduty.com/patchnotes/2026/11/call-of-duty-modern-warfare-4-season-1-patch-notes) covers the near part of
  IRONTIDE's usual 15 to 60 m. Sandstorm's 0.1 s **[community source]** [[33]](https://steamcommunity.com/app/581320/discussions/0/1836811737983329983) is 40 m at 400 m/s and 90 m at
  900 m/s.
- **Carbine.** At 720 rounds a minute a shot leaves every 83 ms. A 900 m/s bullet lands before the next one
  leaves out to 75 m; a 600 m/s bullet out to 50 m.
- **Other weapons.** At the shotgun's 45 m and the pistol's 55 m, a 400 m/s bullet flies 113 ms and 138 ms and
  drops 6.2 cm and 9.3 cm. At the marksman's rifle's 80 m, where full damage ends, a 900 m/s bullet flies 89
  ms and drops 3.9 cm.
- **Who decides.** A hit decided on the shooter's machine, as in IRONTIDE, is the arrangement of the Cube
  family [[48]](https://assault.cubers.net/docs/cubeengine.html), of Photon Fusion without a server [[41]](https://doc.photonengine.com/fusion/current/manual/lag-compensation) and of Battlefield 1 under its ping threshold [[19]](https://www.playstationlifestyle.net/?p=573791). Of
  the games that fly bullets, Arma 3 computes them on the shooter's machine [[31]](https://community.bistudio.com/wiki/Arma_3_Damage_Description); Halo Infinite fires on the
  shooter's machine and again on the server [[38]](https://www.halowaypoint.com/news/closer-look-halo-infinite-online-experience).

## Recommendation

*(The project's own reading of the above, for the owner to decide. Not part of the research.)*

**Keep instant bullets for now.** Revisit when a level has sight lines over about 150 m.

- **The drop is too small to feel here.** On the longest line the levels have (under 120 m) a 900 m/s bullet
  drops 8.7 cm, less than a chest is high. At the usual 15 to 60 m it drops 0.1 to 2.2 cm. Drop earns its
  place on maps with "stretching vistas", in Crytek's words; these are yards and streets.
- **The flight time would be felt, and it works against the player.** At 60 m a 900 m/s bullet is in the air
  for 67 ms, and a soldier at 3 m/s walks 20 cm in that time. In the owner's shot record of 2026-12-02, 39 of
  41 misses with the marksman's rifle were on a soldier who moved, by a middle 14 cm past his outline. Flight
  time adds a lead to exactly those shots; it mends none of them. On which side of him they went, and so
  whether a delay is part of it, is being measured first (bead irontide-f3j.2).
- **Where others are instant, this game's fights are.** Call of Duty made its bullets instant to "about 35
  meters" to make "short-range gunfights more responsive"; Insurgency: Sandstorm skips the first 0.1 s of
  flight, which is 40 to 90 m. Most fights here are inside those distances. The owner's own view, "on short
  distance a near instant hit is ok", is what those studios chose.
- **It could be built without a server that rewinds.** The shooter's browser decides a hit here, as in Arma 3
  for bullets and in the Cube family. A flown bullet would be traced a stretch a frame against the soldiers as
  drawn. The cost is elsewhere: a bullet that outlives its frame, tracers that show where it is, the server's
  check of a hit that arrives later than its shot, bots whose bullets must fly too or the fight is unequal,
  and the shot record. A slice of its own, not a setting.

**If the owner wants the feel of a flown shot all the same**, the smallest honest version is: the marksman's
rifle only, flight time without drop, instant inside about 40 m. That is the weapon whose user chooses to shoot
far, and leading a runner with a bolt-action rifle is the skill other games keep flight for.

## Not found

- A first-party statement of an instant range in Modern Warfare (2019) or the first Warzone. The rule by
  distance is sourced only for the 2026 game [[13]](https://www.callofduty.com/patchnotes/2026/11/call-of-duty-modern-warfare-4-season-1-patch-notes).
- A first-party sentence that Valorant, Rainbow Six Siege, CS:GO or CS2 bullets are instant, and which Halo
  Infinite weapons are.
- First-party speeds for Escape from Tarkov, Squad and Insurgency: Sandstorm (the Tarkov and Squad figures
  above come from search results only), and for Battlefield 3, 1 and V.
- Gravity values for PUBG, Apex Legends, Call of Duty and Hunt; Epic's reasons for Fortnite's two changes.
- The content of Blizzard's 2016 netcode video and its 2017 conference talk; only a press quote was read [[12]](https://kotaku.com/overwatchs-low-tick-rate-can-be-a-problem-1778708854).
- Anything first-party for Krunker, Red Eclipse or Unreal Engine's handling of rewind.

## Sources

1. <https://developer.valvesoftware.com/wiki/Source_Multiplayer_Networking> — Valve's wiki on Source networking and lag compensation (read in an archive.org copy). First-party.
2. <https://developer.valvesoftware.com/wiki/Lag_Compensation> — Valve's wiki page on lag compensation (archive.org copy). First-party.
3. <https://developer.valvesoftware.com/wiki/Latency_Compensating_Methods_in_Client/Server_In-game_Protocol_Design_and_Optimization> — Yahn Bernier's 2001 paper (archive.org copy). First-party.
4. <https://github.com/ValveSoftware/source-sdk-2013/blob/master/src/game/shared/baseentity_shared.cpp> — Source SDK 2013, `FireBullets`. First-party.
5. <https://github.com/ValveSoftware/source-sdk-2013/blob/master/src/game/server/player_lagcompensation.cpp> — Source SDK 2013, lag compensation. First-party.
6. <https://developer.valvesoftware.com/wiki/Hitscan> — Valve's wiki page on hitscan (archive.org copy). First-party.
7. <https://www.riotgames.com/en/news/peeking-valorants-netcode> — Riot, "Peeking into VALORANT's Netcode", 2020. First-party.
8. <https://playvalorant.com/en-us/news/dev/the-state-of-hit-registration/> — Riot, "The State of Hit Registration", 2020. First-party.
9. <https://www.ubisoft.com/en-us/game/rainbow-six/siege/news-updates/1su64agGqZZQWb0mBeJUem/dev-blog-ping-abuse-peekers-advantage-and-next-steps> — Ubisoft, Siege dev blog on ping and hit validation, 2017. First-party.
10. <https://overwatch.blizzard.com/en-us/news/patch-notes/live/2018/5/> — Overwatch patch notes, May 2018. First-party.
11. <https://overwatch.blizzard.com/en-us/news/patch-notes/live/2024/02> — Overwatch 2 patch notes, February 2024. First-party.
12. <https://kotaku.com/overwatchs-low-tick-rate-can-be-a-problem-1778708854> — Kotaku, 2016, quoting Blizzard's netcode video. Press.
13. <https://www.callofduty.com/patchnotes/2026/11/call-of-duty-modern-warfare-4-season-1-patch-notes> — Call of Duty: Modern Warfare 4 patch notes, November 2026. First-party.
14. <https://www.callofduty.com/patchnotes/2026/11/call-of-duty-mw4-warzone-season-1-patch-notes> — Call of Duty: Warzone patch notes, November 2026. First-party.
15. <https://www.inverse.com/article/58506-call-of-duty-modern-warfare-gun-bench-scanning-captain-price-sound> — Inverse, 2019, interview with Infinity Ward's multiplayer design director. Press.
16. <https://www.ea.com/games/battlefield/battlefield-6/news/bf-combat-gunplay> — Battlefield 6, "Battlefield Combat - Gunplay", June 2026. First-party.
17. <https://www.ea.com/id/games/battlefield/battlefield-6/news/battlefield-6-community-update-ongoing-quality-of-life-improvements> — Battlefield 6 community update, March 2026. First-party.
18. <https://battlelog.battlefield.com/bf4/news/view/addressing-netcode-in-bf4/> — DICE, "Addressing Netcode in Battlefield 4", 2014. First-party.
19. <https://www.playstationlifestyle.net/?p=573791> — PlayStation LifeStyle, 2017, copy of Battlefield 1 May update notes. Press.
20. <https://web.archive.org/web/2019/https://symthic.com/bf4-weapon-info?w=AK-12> — Symthic, Battlefield 4 AK-12 data. Community.
21. <https://web.archive.org/web/2019/https://symthic.com/bf4-weapon-info?w=M40A5> — Symthic, Battlefield 4 M40A5 data. Community.
22. <https://www.ea.com/games/battlefield/battlefield-2042/news/battlefield-2042-update-notes-7-0-0> — Battlefield 2042 update notes 7.0.0, March 2024. First-party.
23. <https://pubg.com/news/10179> — PUBG patch notes 42.1, June 2026. First-party.
24. <https://pubg.com/en/news/1740> — PUBG patch notes 12.2, June 2021. First-party.
25. <https://pubg.com/news/8725> — PUBG patch notes 36.1, June 2025. First-party.
26. <https://pubg.com/en/news/1729> — PUBG patch notes 13.1, July 2021. First-party.
27. <https://www.ea.com/games/apex-legends/news/servers-netcode-developer-deep-dive> — Respawn, Apex Legends servers and netcode post, April 2021. First-party.
28. <https://www.ea.com/games/apex-legends/news/astral-anomaly-event> — Apex Legends patch notes, January 2025. First-party.
29. <https://apexlegends.wiki.gg/wiki/R-301_Carbine> — Apex Legends wiki, R-301. Community.
30. <https://devtrackers.gg/escapefromtarkov/p/7cd2cf1d-how-to-make-snipers-snipe> — Mirror of a Tarkov developer's forum reply, 2019. Mirror of a developer post.
31. <https://community.bistudio.com/wiki/Arma_3_Damage_Description> — Bohemia's wiki, Arma 3 damage and ballistics (archive.org copy). First-party.
32. <https://community.bistudio.com/wiki/CfgAmmo_Config_Reference> — Bohemia's wiki, ammunition settings (archive.org copy). First-party.
33. <https://steamcommunity.com/app/581320/discussions/0/1836811737983329983> — Steam forum thread on Insurgency: Sandstorm quoting a developer, 2019. Community.
34. <https://huntshowdown.com/news/introducing-hunt-showdown-1896-out-now-on-pc-ps5-xbox-series-x-s> — Crytek, Hunt: Showdown 1896 launch post, August 2024. First-party.
35. <https://huntshowdown.com/news/ammo-range-changes> — Crytek, "Ammo range changes", August 2021. First-party.
36. <https://shacknews.com/article/141007/hunt-showdown-1896-mammons-gulch-dev-interview> — Shacknews, 2024, interview with Hunt's design director. Press.
37. <https://devtrackers.gg/hunt-showdown/p/a09d4447-update-2-3-garden-of-the-witch-event-now-live> — Mirror of Crytek's Hunt update 2.3 notes, 2025. Mirror of a developer post.
38. <https://www.halowaypoint.com/news/closer-look-halo-infinite-online-experience> — 343 Industries, "Closer Look: Halo Infinite's Online Experience". First-party.
39. <https://www.bungie.net/en/News/Article/50572> — Bungie, "This Week at Bungie", 19 August 2021 (archive.org copy). First-party.
40. <https://www.videogamer.com/news/fortnite-chapter-6-will-make-weapons-much-more-overpowered> — VideoGamer, November 2024, quoting an official Fortnite account. Press.
41. <https://doc.photonengine.com/fusion/current/manual/lag-compensation> — Photon Fusion manual, lag compensation. First-party.
42. <https://docs.unity3d.com/Packages/com.unity.netcode@1.7/manual/server-rewind.html> — Unity Netcode for Entities manual, server-side rewind. First-party.
43. <https://github.com/id-Software/Quake-III-Arena/blob/master/code/game/g_weapon.c> — Quake III Arena source, instant weapons. First-party.
44. <https://github.com/id-Software/Quake-III-Arena/blob/master/code/game/g_missile.c> — Quake III Arena source, flown weapons. First-party.
45. <https://github.com/xonotic/xonotic-data.pk3dir/blob/master/qcsrc/server/weapons/tracing.qc> — Xonotic source, bullet traces. First-party.
46. <https://github.com/xonotic/xonotic-data.pk3dir/blob/master/qcsrc/server/antilag.qh> — Xonotic source, rewind limit. First-party.
47. <https://github.com/OpenArena/gamecode/blob/master/code/game/g_unlagged.c> — OpenArena source, "Unlagged" rewind. First-party.
48. <https://assault.cubers.net/docs/cubeengine.html> — AssaultCube manual, "How the AssaultCube/Cube Engine works". First-party.
49. <https://lists.puremagic.com/pipermail/enet-discuss/2008-March/000852.html> — Mailing-list post by a Sauerbraten developer, 2008. First-party.
