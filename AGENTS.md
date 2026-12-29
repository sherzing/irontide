# IRONTIDE

Browser first-person shooter. `client/` renders (three.js), `server/` hosts rooms (Node, WebSocket), and `shared/` is
the game itself — rules, bots, levels — run by both. [README.md](README.md) has the layout, the render pipeline and
the level format.

## Local setup

1. `npm ci`. Done when `node_modules/.bin/vite` exists.
2. `npm run assets` (downloads about 370 MB into `assets-src/`, then builds what the game ships into `public/assets/`,
   a few minutes of encoding; re-run it after an interruption, it skips what is there). Done when it exits 0 and
   `public/assets/models/concrete_road_barrier/concrete_road_barrier.lod.gltf` exists.
3. `npm run build`. Done when `dist/index.html` exists and `dist/assets/tex/` holds textures.
4. Start `node server/index.js --port <free port>` in the background. Done when
   `curl -s localhost:<port>/status` prints `[]`.
5. For the browser checks: `npx playwright-core install chromium`. Done when `~/.cache/ms-playwright/` holds a
   `chromium-*` folder.

## Green

A change is finished when every check its files touch is **green**.

| Touched | Check | Green |
| --- | --- | --- |
| `shared/` | `node scripts/sim-test.mjs` | Exit code 0 |
| `shared/bots.js`, `shared/nav.js`, or where a level's solids stand | `node scripts/floor-test.mjs` (three minutes) | It ends with `floor ok` |
| `server/`, or a message between client and server | Restart the server, then `node scripts/net-test.mjs ws://localhost:<port>` | It reports the cap connected and one more player rejected, at 20 snapshots a second |
| `shared/weapons.js`, a hit volume, or `humanFire` in `shared/sim.js` | `node scripts/ballistics.mjs` | Exit code 0 |
| What the sights do while they are up: `SWAY`, `swayOf`, `swayStep` or a weapon's `sheet` in `shared/weapons.js`, the sway and the fire modes in `client/src/game.js` | `npx vite --port 5177`, then `node scripts/aim-lab.mjs sway` | It ends with `sway ok` |
| A weapon's card: `cardOf` in `shared/weapons.js`, `client/src/weaponcards.js`, the Weapons drawer | `W=1280 H=720 node scripts/ui-shot.mjs <out prefix> http://localhost:<port> weapons` | It ends with `weapons ok`, and you have opened the pictures |
| How a weapon rests: `REST`, `restAhead`, `restEye` or a weapon's `rest` in `shared/weapons.js`, the rule in `Game.update` and `restAt` in `client/src/game.js` | `node scripts/sim-test.mjs`; then `npm run build`, restart the server, and `node scripts/rest-test.mjs "" "http://localhost:<port>/?auto=range"` | Exit code 0; the second ends with `rest ok` |
| `install.sh`, `scripts/package.mjs` | `npm run package`, then `sh release/install.sh --from release/irontide.tar.gz --dir <new folder> --port <free port> --service none` | The first prints `started and joined OK`; the second exits 0 and prints `is installed in <new folder>` |
| `client/` | `npm run build`, then `node scripts/play-test.mjs <out prefix> "http://localhost:<port>/?auto=dm&bots=9&level=<id>"` for each level the change can reach (the training range: `?auto=range`) | It prints `errors: 0`, and you have opened every screenshot it saved |
| A level's detail and fine look: `client/src/detail.js`, `client/src/dressing-fine.js`, `client/src/dressing-far.js`, the fine variant of a surface in `client/src/materials.js`, the detail code of the kit in `client/src/dressing.js`, `B.roof` or `B.facade` in `client/src/dressing-town.js`, `detail` in `QUALITY` | `node scripts/detail-test.mjs` (no browser, seconds), then `npm run build`, restart the server and `node scripts/detail-test.mjs http://localhost:<port>` (a minute) | Both print `detail ok` |
| A boat on a level, or `B.boat` in `client/src/dressing-town.js` | `node scripts/scenery-fit.mjs` | Exit code 0: walked at from 16 sides, no player ends with his eye inside a boat's hull |
| `client/src/trace.js`, a `trace.lap` in `main.js` or `game.js`, or `POST /trace` in `server/index.js` | `npm run build`, restart the server, then `node scripts/trace-test.mjs http://localhost:<port>` | It prints `trace ok` |
| `client/src/shotlog.js`, the shot it reads in `Game.tryFire`, `Character.hit` or `pass`, `GameSim.odd`, or the server's line for a refused hit | `npm run build`, then `node scripts/shot-test.mjs <free port>` (it starts its own server) | It prints `shots ok` |
| A weapon's `reload` or `drawTime` in `shared/weapons.js`, its reload clip or its `cues` in `client/src/viewmodel.js`, a reload sound in `client/src/audio.js`, `startReload` or `switchWeapon` in `client/src/game.js` | `npm run build`, restart the server, then `node scripts/reload-test.mjs http://localhost:<port> <weapon>` | It prints `reload ok` |
| What the browser stores and for whom: `client/src/profiles.js`, `client/src/profileui.js`, the settings code at the top of `client/src/main.js`, the record's place in `client/src/coach.js`, a new setting (say in `FIELDS` whether it is a player's or the machine's) | `npm run build`, then `node scripts/profiles-test.mjs <free port>` (it starts its own server; five minutes) | It prints `profiles ok` |
| The controls: `client/src/binds.js`, `client/src/bindui.js`, the input code of `client/src/game.js` (`bindInput`, `down`, `act`), or a text with a key's mark in it (`{reload}`) | `npm run build`, then `node scripts/keys-test.mjs <free port>` (it starts its own server) | It prints `keys ok` |
| `client/src/reticle.js`, a sight's lens or `lensMaterial` in `client/src/viewmodel.js` | With the dev server or a build: `node scripts/reticle-test.mjs <url> [out prefix]` | It prints `reticle ok`, and with an out prefix you have opened the pictures it saved |
| Loading a level or a sky (`loadLevel` in `client/src/main.js`, `client/src/levelbuild.js`, `loadEnvironment` in `client/src/engine.js`), or anything that keeps textures or render targets | `npm run build`, then `node scripts/vram-test.mjs http://localhost:<port>` (four minutes) | It prints `vram ok` |
| The frame-rate governor (`Engine.adapt`, `book`, `governed`, `steady`, `undrawn` or `newGov` in `client/src/engine.js`), or what `main.js` tells it (`engine.book`, `engine.watching`) | `node scripts/governor-test.mjs` (no browser, a second), then the row below; and on a machine that holds a setting at 60 frames a second, `npm run build`, restart the server, `node scripts/size-test.mjs http://localhost:<port>` and `node scripts/rate-test.mjs http://localhost:<port> q=auto gpu="<a chip Auto gives that setting>" secs=75 cap=2@30` | It prints `governor ok`, the size test `size ok` and the rate test `rate ok` |
| A graphics setting (`QUALITY`, `pickQuality` or the governor in `client/src/engine.js`), the weathering or lamp code in `client/src/materials.js`, a level's lamps or its lamp map (`client/src/levelbuild.js`), the Graphics choice in `client/src/main.js` | `npm run build`, restart the server, then `node scripts/look-test.mjs http://localhost:<port>`, the same with `from=high`, and `node scripts/pick-test.mjs http://localhost:<port>` (about four minutes each) | They print `look ok` and `pick ok` |
| What the UHD 770 setting costs: a surface's shader, a pass of the frame, the preset itself | On a machine with an Intel UHD Graphics 770: `node scripts/cost.mjs <url> level=all runs=uhd770,uhd770-floor bar=1`, then `node scripts/rate-test.mjs <url> level=all bar=1` (ten minutes each) | Exit code 0, and `rate ok` |
| A level's scenery (`dress`, `decal`, a builder in `client/src/dressing*.js`), a prop, decals in `client/src/levelbuild.js` | On a machine whose browser draws on a graphics chip: `npm run build`, restart the server, `node scripts/surface-test.mjs http://localhost:<port> level=<id> out=<folder>` for each level the change can reach (a minute a level) | It prints `surface ok`, or only places a bead already names; you have opened the pictures of any new one |
| `client/src/audio.js`, or a new sound | `npm run build`, then `node scripts/sound-test.mjs http://localhost:<port>` (a minute) | Exit code 0 |
| What a load costs, or what the game says it cost: `scripts/optimize-assets.mjs`, an asset, a loader, a material or shader, a render pass, `client/src/loadcost.js`, the order of `loadLevel` in `client/src/main.js`, the cache lines the server sends with a file (`server/index.js`) | `npm run build`, restart the server, then `node scripts/load-test.mjs http://localhost:<port> ropewalk` (a minute). It prints a first visit, a repeat visit and a return; put the three lines into the hand-back | Exit code 0 |

## Run & reach

The owner plays from another machine over Tailscale: "localhost" in their browser is not this machine. The address
is kept in the agent's local memory, never in a tracked file or a bead. Nothing is exposed to the public internet.

| What | Port | Serves |
| --- | --- | --- |
| **Live** | 5185 | A release packed from `main`, installed in `~/irontide` and run by the per-user systemd service `irontide` (`systemctl --user status\|restart irontide`, log `journalctl --user -u irontide -f`). It starts at boot; `curl -s localhost:5185/version` names the commit it runs |
| **Preview** | 5186 | Unmerged work, from a staging build, run by hand: at the start of a session it may be gone. Put a `build.json` with the commit beside its `server/` (`{"name":"irontide","version":"preview","commit":"<short hash>","built":"<ISO time>"}`): the menu's corner, `GET /version` and the first line of every trace in the log then say which build was played |

- **Public.** The GitHub repo is public, and so is the beads data: the pre-push hook sends it to
  `refs/dolt/data` with every git push. No address, host name, e-mail address or private plan goes into a tracked
  file, a commit message or a bead.

- **Ports.** Only 5170–5190 reach this machine from the owner's. Give every address as
  `http://<this machine's Tailscale address>:<port>/`, and before handing back check that it answers from outside
  localhost: `curl -s http://<that address>:<port>/status`.
- **Staging.** Build unmerged work outside the repo: copy `server/`, `shared/` and `package.json` into a folder,
  link `node_modules` into it, run `npx vite build --outDir <that folder>/dist --emptyOutDir` here, then
  `node <that folder>/server/index.js --port 5186`. Copy again and restart after a `shared/` or `server/` change.
- **Deploy**, on the owner's word only: merge the pull requests with merge commits, put the worktree on `main`,
  `npm run package`, wait until `curl -s localhost:5185/status` prints `[]` (no open room), then
  `sh release/install.sh --from release/irontide.tar.gz --dir ~/irontide --port 5185 --service user`: it keeps the
  settings, replaces the release and restarts the service. Then check `/version`, run the net-test against 5185 and
  play a short scripted match against it.
- **A release names `HEAD`.** `scripts/package.mjs` labels the build with `HEAD`'s commit, and adds `+changes` when
  the tree is not clean. Where the worktree cannot be put on `main`, pack from a second checkout:
  `git worktree add --detach <folder> origin/main`, run `npm ci` in it, make `<folder>/public` and copy
  `public/assets` into it (a link there would be packed as a link), `npm --prefix <folder> run package`, install
  from `<folder>/release/`, then `git worktree remove --force <folder>`.
- **A release packs what is installed.** `scripts/package.mjs` copies `ws` out of `node_modules`, whatever version
  lies there. After a change to `package-lock.json`, pack from a folder where `npm ci` ran: a linked, older install
  ships the older `ws`. `curl -s localhost:<port>/version` does not tell; `<folder>/app/node_modules/ws/package.json`
  does.

## CI

`.github/workflows/check.yml` runs on every pull request and on `main`: the checks of the Green table that need no
browser and none of the downloaded assets (`sim-test`, `floor-test`, `ballistics`, `governor-test`, a server and
`net-test`). Bots play there: seeded matches on every level and in every mode. It judges no frame rate and no
picture, so the browser rows of the table are still run here before a hand-back. A check added to the table that
needs neither a browser nor the assets goes into the workflow too.

## Gotchas

- **Stale.** The server serves `dist/` and keeps `shared/` in memory. After a `client/` change, rebuild. After a
  `shared/` or `server/` change, rebuild and restart the server. A browser and a server on different `shared/`
  versions disagree silently.
- **Fast loop.** `npx vite --port <free port>` serves `client/` with hot reload. Quick match and campaign run the
  whole game in the browser, so they need no server; multiplayer through Vite needs the server on the proxy port in
  `vite.config.js`.
- **Headless.** The browser scripts drive Playwright's Linux Chromium on the machine's GPU
  (`scripts/browser.mjs`). On a machine without a GPU set `SWIFT=1`: the pictures are right, the frame rates mean
  nothing. A line on stderr that begins `browser.mjs: this account can open no graphics chip` means the same has
  happened unasked (after a restart the account may have lost the chip): `trace-test`, `rate-test` and load times
  are not to be believed until it is gone, and `rest-test`, `reload-test` and `keys-test` fail on a build that is
  right (a reload measures twice its time, a rest is missed, a soldier is not back in time). Run those on a machine
  with a chip: copy `server/`, `shared/`, `scripts/`, `package.json` and the built `dist/` into a folder there that
  has `ws` and `playwright-core` in reach, start a server in it, and run the scripts from it.
- **Scripting a match.** `?auto=dm|tdm|ctf|sab|campaign|range|multi` skips the menu. `window.__irontide` exposes `game`, `engine`,
  `settings` and `chars`. `game.debugInput = { yaw, pitch, keys: ['KeyW'], fire, ads }` plays for you; its `keys` are
  the codes of the default keys, whatever the player has bound. `auto=multi` opens its room with the mode the menu
  last held (team deathmatch in a new browser) and takes only `level` and `goods` from the address: to check a room
  of another mode on a server, join it with a WebSocket client as `scripts/net-test.mjs` does, and read the server's
  log for the mode that ran.
  `play-test` saves a fight picture only when a bot comes into view: a run that prints `errors: 0` and saved two
  pictures is a run to repeat.
- **Controls.** What a key or a mouse button does is the player's choice: `client/src/binds.js` holds the actions
  and their defaults, the Controls panel (`client/src/bindui.js`) changes them. The game asks for an action
  (`game.act('reload')`), never for a key, and a text that names a key carries a mark (`{reload}`, `{use}`, a weapon's
  id) that the client fills with the player's own. A new action is one line in `ACTIONS`. A browser reports five
  mouse buttons; the side buttons mean "back" and "forward" to it, and `main.js` keeps them from it in a match and
  while the Controls panel is open.
- **A browser's cache.** A browser script's browser keeps its cache in memory, as a private window does, and such a
  cache takes no large file: a repeat visit fetches the sky and the heaviest textures again (13 MB of Ropewalk's 57).
  To measure what an installed browser does, give it a profile on disk: `launch({ profile: <folder> })` in
  `scripts/browser.mjs`, as `load-test` does.
- **Frame rates.** Measure with `&dr=0`, because dynamic resolution hides the cost, and report the GPU and the
  quality preset with the number. `&perf=1` (in play: P) shows all of it on screen: frames a second, the slowest of
  the last 240 frames, the resolution drawn, the preset and the GPU (`client/src/perf.js`).
  `node scripts/bench.mjs <url> [level=] [css=1280x800] [dpr=2]` does that at four fixed places per preset on a
  pretended screen, with the browser's frame-rate limit lifted, and prints the chip as the browser names it. Check
  that name: on a machine with two chips headless Chromium takes Mesa's unless
  `__EGL_VENDOR_LIBRARY_FILENAMES=/usr/share/glvnd/egl_vendor.d/10_nvidia.json` is set, and with the NVIDIA card add
  `angle=vulkan` (through OpenGL it runs the game at half the rate).
- **Comparing two builds.** `scripts/rate-test.mjs` plays a match that goes differently every time, and how far the
  governor happens to step down decides the result: on Ropewalk at the Intel setting 34 runs gave 57.2 to 59.3 a
  second against a bar of 58. One run says nothing about a change. Measure the drawing with `scripts/cost.mjs`
  (fixed places, the governor off, repeats within 0.1 ms), and run the rate test in pairs, the two builds in turn,
  ten pairs or more.
- **What a frame costs.** `node scripts/cost.mjs <url> [level=] [runs=low,medium,high|all]` measures the same four
  places with one thing changed at a time (the drawn size, an effect on or off, the surface shader's parts) and
  prints the graphics chip's milliseconds per stage. The runs are listed in the script; `try=` adds one, `shots=`
  saves pictures. Two things to know: the menu has already built the level, so a preset field that the level build
  reads (`lights`, `aniso`, `rain`) changes nothing there; and the sky's picture is the only light in shade, so a
  run without it is black. Without the frame-rate limit lifted, headless Chromium runs a 60 Hz frame clock and a
  frame arrives at 16.7, 33.3 or 50 ms, as on a screen: that is how to judge the resolution governor
  (`scripts/rate-test.mjs` plays a whole match that way). `level=all bar=1` makes it the check of the UHD 770
  setting. A test machine that cannot reach this one's ports gets the server through the SSH connection:
  `ssh -R <port>:localhost:<port> <machine> 'node scripts/cost.mjs http://localhost:<port> …'`.
- **Graphics settings.** Graphics is `auto` by default: `pickQuality` (`client/src/engine.js`) picks a preset by
  the chip's name, `?gpu=<name>` pretends another chip, and the governor (`Engine.adapt`) steps the setting down
  when the smallest size does not hold the frame rate. It lowers nothing before it knows that the drawing is what
  is late: where that is in doubt, it leaves four frames undrawn and looks whether the next comes sooner. (Do
  not time a frame by reading a pixel back: that waits for the screen, and read 30 ms for a frame the chip drew
  in 12. And time such things by the wall clock: the time `requestAnimationFrame` hands over jumps from beat to
  beat, so frames that come every 26 ms read 33, 17, 33.) A slow game is left alone; a browser that shows 30 a
  second sets the beat held, and the picture stays as it was. What the governor does it says in the trace
  (`drawn smaller: 81% -> 66% of its size | …`), and `rate-test`'s `cap=2@30` is a browser that begins to show
  every second frame only. The menu's backdrop and a match are governed apart (`Engine.book`): the menu's frames
  come late for reasons of its own, and a match starts at full size and goes on at the size the match before
  held. Nothing is learnt while a level loads or the pause screen is up (`engine.watching`). The trace's
  ten-second line says the chip's time and the page's for a frame and why the picture is not drawn larger
  (`Engine.governed`). Do not let the chip's own timer argue that the drawing is not late, beyond "a few ms": a
  browser may tell the time it takes to hand the drawing over, which does not grow with the picture. Another
  (Brave on a MacBook) tells how long a frame waits to be shown, 18 to 28 ms while every frame is on the beat:
  a timer that tells more than a beat for frames on the beat is believed no more (`timerLies`), and the picture
  is then tried larger as where a browser tells no chip time at all.
  `node scripts/size-test.mjs <url>` checks the books in a browser. `sharp` is chosen by hand only: the screen's own sharpness, lamps from the map as on
  `uhd770`, short shafts and a small mirror for wet ground. `uhd770` keeps
  no lamp as a light: a level draws its lamps into a map of its ground (`lampMap` in `client/src/levelbuild.js`)
  and every lit material reads it (`lampLight` in `client/src/materials.js`, put in through three.js's
  `onBeforeCompile` for materials that have no shader code of their own). A built level follows a change of
  setting through its `quality()`.
- **Shader variants.** three.js keeps one set of uniforms per material: that of the program it compiled last. A
  material with two programs (lamps as lights, lamps from the map) must give both the same uniforms, or it draws
  nothing after switching back, without an error. And a backtick in a GLSL comment ends the JavaScript string the
  shader is written in.
- **The look, as numbers.** `node scripts/look-test.mjs <url> out=<folder>` saves a sheet per level, High beside
  the UHD 770 setting, and compares each picture's 4x4 field colours with `scripts/look-ref.json`. It stops the
  level's clock and loads the game's dice, since a blinking lamp or a swinging sign moved a field by 20 %; two
  runs then agree within 1 %. `ref=write` makes the current pictures the reference: only once the owner has
  looked at the sheets, and on a graphics chip (pictures drawn in software were 9 % off it on High, with 12 %
  allowed). `before=<other build's url>` compares two builds instead. The four places are the open floor nearest
  each quarter of a level, by the bots' grid: a prop set down on one moves the place and the whole picture with
  it (a fuel drum moved Drydock's first by 2 m), so a place that fails in many fields has moved.
- **Pauses.** The option Trace pauses and shots (`&trace=1`; in Settings and on the pause screen, nowhere on the
  opening screen) times each part of every frame (`trace.lap(...)` in the loop in
  `main.js` and in `Game.frame`). A frame more than 80 ms late, the mouse let go (the pause screen), and in
  multiplayer a snapshot more than 250 ms late show in a corner and go to the log of the server that served the page,
  as `[trace <id>] <seconds into the match> <level> <mode>: frame <ms> | <part> <ms> ... | outside the game <ms> | <what
  changed>`. "Outside the game" is time no lap covers: the browser, the driver, garbage collection. Read the live
  game's with `journalctl --user -u irontide | grep trace`. Quietly it also logs each match start (the way of
  shooting first, `match starts | easy shooting | ...`, then levels kept, textures) and the frame rate every 10 s, and loudly a lost WebGL context. A line about a moment in a match ends
  with where the player stood and looked.
- **The mouse let go.** A page is not told why a browser ends the mouse lock, and a browser may keep the press of
  Esc to itself. So the line for it says only what the page saw: `pause screen: the mouse was let go: <the one
  reading it is sure of> | before: <keys, buttons, changes of the window in the 1.5 s before> | after: <the same in
  the 0.7 s after> | held: <...> | the mouse had been held for <s>`. To find what lets go without being asked,
  compare such a line with one where Esc was pressed on purpose. `trace-test.mjs` lets go by script. A change of
  size in such a line says what it was and is (`1600x900 -> 1500x900`; `the page's zoom or screen changed: ... at
  1.5 -> ... at 1.65`; `..., as it was` for a window that only lost and got its place), and a roll of the wheel is
  named.
- **The browser's own keys.** On Linux and Windows Ctrl+W closes the tab, Ctrl+Shift+W the window, Ctrl+Shift+Q the
  browser, and a page in a window is never shown these keys: with Ctrl for crouch, a player closes the game by
  walking. It reads like a crash and is none: Chrome's profile says `exit_type: Normal` and nothing is in the
  system's log. So `main.js` makes the browser ask while a match is on (`beforeunload`), and the trace writes
  `the browser was told to close or leave the page | before: ... | held: Left Ctrl`. A script cannot press such a
  key: the browser's debugging interface hands keys to the page, past the browser's shortcuts, and headless Chromium
  closes a page without the question, so `keys-test.mjs` asks by a reload. Playwright answers the question itself
  when a script listens for no dialog, so a script may leave a match as before. In full screen Chromium shows a
  page every key but its own exit and F11 before it acts (`IsReservedCommandOrKey`), and `Game.bindInput` keeps
  what is pressed with Ctrl: hence the setting Full screen in a match (`enterFull` in `main.js`). A browser grants
  full screen only from a click or a key, so a match begun with `?auto=` or `playLocal()` from a script stays in
  the window; a script that clicks Drop in gets full screen (`?full=0` turns it off).
- **"That should have hit."** The same option logs every shot of the player (`client/src/shotlog.js`):
  `[trace <id>] <s> <level> <mode>: <weapon> from <eye x,y,z> looking <yaw>°/<pitch>° | hit <name>'s <part> at <m>
  m (he at <feet x,y,z>, ...)` or `| missed <name> at <m> m (...): <reason> | <stance>, spread <°>`. The reasons:
  the aim was on him and the spread took the bullet past (by how many cm); something stopped the bullet in front
  of him (what, how far in front: cover right at him that is not drawn is a level bug); the aim was beside him
  (by how many cm and drawn pixels: under one pixel, the picture could not show it). Where he walks across the
  line of the aim at 1 m/s or more, a hit or a miss also says `aim <cm> behind his middle (<ms> at <m/s> across)`,
  or `ahead of`: measured from his chest, and as the time he takes to walk that far. A player whose shots are
  all behind by the same few tens of ms is late, not wide (a screen shows a frame some 30 to 50 ms after it is
  drawn; the game itself tests a shot in the frame the press is handled, against the soldiers as last drawn).
  The first round of a pull ends with `| button pressed <ms> ms before`. A miss near an enemy also shows in the
  corner. Every 10 s a line sums the shots up. A hit the rules take back (`GameSim.odd`) is a line of
  its own with where both sides had the two players: `the game took back a hit ...` in a solo mode, and
  `[room <name>] ! <id> <name>: a hit on ... refused: out of sight | ...` written by a multiplayer server itself
  (the first 5 a player between two looks, then counted). For a party: every player opens the game with
  `?trace=1`, and the server's log holds all of it. Places are metres as `node scripts/level-map.mjs` draws them.
- **Video memory.** three.js frees what it put on the graphics card only on `dispose()`. A sky is disposed when the
  next replaces it (with it go the cubes three.js makes of it, 0.6 GB at High), and a level left behind stays built
  in the page but frees what only it draws (`built.free()`): three.js uploads it again on the way back. One level
  holds 2.2–3.1 GB at High on a 1600x900 screen, so a 4 GB card has no room for a second. `scripts/vram-test.mjs`
  counts it per level; `LEFT=2` names the code that holds what stays behind. A lost WebGL context stops the match
  and asks for a reload.
- **Levels.** Every spawn point and campaign enemy stands on open floor; sim-test checks it on every level.
  `dressing` is looks only: what a player can touch is a solid, so a scenery builder and its colliders are written
  as a pair (see `cargoPlane` in `shared/levels/crosswind.js`, and `openLeaves` in `shared/props.js`, which gives an
  open container's door leaves to both the picture and the colliders). `dress()` stores `yaw` in radians: a builder
  hands `o.yaw` to `k.push` as it is.
- **Open props.** To a bullet and to a bot's eye a prop is one closed box, unless its entry in `PROP_DEFS`
  (`shared/props.js`) names `parts`: what the picture really shows there, as boxes. The prop's own box then stops
  soldiers only, and a bullet and a look go through where no part is (the storage cart: a cabinet, a shelf over it,
  four posts, and air between at a crouched eye's height). Take the parts from the model's triangles, not by eye:
  `node scripts/prop-parts.mjs <prop>` draws the model from the front and from the side, a mark where there is
  matter, and fails when a prop's parts leave matter out or claim air (it needs the models, so it is no part of
  sim-test). sim-test (`Open frames`) holds each such prop to its parts, turned four ways: the storage cart, the
  tool cart, the steel shelves and the buoy. A board or a post is a part that hides nobody (`false` as its third
  entry): a bullet ends on it, a bot sees past it.
- **Streets.** Ropewalk is written house by house (`house(...)` in `shared/levels/ropewalk.js`); roofs, and the
  windows and doors of every face open to a street, are derived from that list. A solid that stands against a house
  goes into `houses` or `covers`, or the house draws windows into it. `node scripts/level-lines.mjs ropewalk` prints
  whether one base sees the other (0 lines is right: a boat, containers and the bobbin racks are placed to keep it
  so) and how far each side walks to the middle of each lane (equal is right).
- **Detail** is relief on house fronts and roofs, baked shade and small things (`client/src/dressing-fine.js`). It
  is built and drawn only on the settings with `detail` in `QUALITY` and only in a level's `AREAS`
  (`client/src/detail.js`), so the other settings pay nothing for it. It is looks only and the level file knows
  nothing of it: put it through `k.detail`, `k.small` or `k.shade` and give it dice of its own, or the plain front
  changes with it. A small thing has no collider, so it may only be where nobody could stand in it or hide behind
  it (`refuse`). `node scripts/street-shots.mjs <url> <out folder>` photographs Ropewalk's Market Street from six
  views with the detail hidden and shown. Its cost goes with the setting: a third of a million triangles are 2 ms
  of a frame at Sharp and 5 ms at High, which samples every pixel four times (UHD 770, 1920x1080, standing in the
  street).
- **Fine look.** On the settings with `detail` a level may have a look of its own (`LOOK` in
  `client/src/detail.js`): whole keys of its light replaced (sun, sky, fog, colour grade), light that sunlit ground
  throws back into the shade (`bounce`), shade in corners on a setting that computes none (`shade`: Sharp gets the
  pass High has, smaller), and the fine variant of every weathered surface (`FINE` in
  `client/src/materials.js`): blotches, damp at a wall's foot, bare brick where a material with `bare` has lost
  its wash, and rust instead of damp on a material with `steel`. `FAR` there is scenery beyond the level's edge
  (`client/src/dressing-far.js`), built into the detail. A level needs no `AREAS` for a look or for `FAR`: Drydock
  has both and no relief. A look is the level's own: what lifted Ropewalk (a stronger, warmer sun) burnt Drydock
  out, whose fault was haze. Try a light from several places before choosing.
  The level's file knows nothing of any of it, and a setting without `detail` compiles the shaders it always did.
  To tune the light without a rebuild: `npx vite --port <port>`, then
  `dev.html?level=ropewalk&q=sharp&p=x,y,z&yaw=&pitch=&env={"fine":{...}}` replaces the look whole, and
  `&env={"fine":null}` shows the level without it. `street-shots` takes the rest of Ropewalk as views 7 to 14;
  hiding the detail there hides its meshes, not the look, so "today" is a picture from the build before.
  `node scripts/level-shots.mjs <url> <out folder> <level>` does the same for another level, from the views
  written in it: run it in each build's folder against that build.
- **Timber.** A tint multiplies a texture, and the planks of `wood` are dark: tinted, or in shade on a dry level,
  they go black. Use `timber` (the same planks, lighter) with a pale tint, and `matte` for painted joinery.
- **Flicker.** Two faces in one plane flicker as the view moves, and so do faces closer together than the depth
  buffer tells apart: 0.6 mm at 20 m, 4 mm at 50 m. Scenery that overlaps its neighbour (two stalls' awnings)
  needs a step between the two, and scenery never ends in the plane of a solid's face: a door frame stands 2 cm
  into its opening (`IN` in `B.ropeworks`), or paint and brick fight for the doorway's inside.
  `scripts/surface-test.mjs` finds both: it draws each view with every tie in depth decided the other way, and
  with the scenery two steps of the depth buffer nearer and farther, and marks where the pictures differ. It also
  checks that a stain's picture is nothing at its border: a stain is glossy only on wet ground, and on dry ground
  a glossy one mirrors the sky as a pale cloud.
- **Ground** is flat tiles that meet edge to edge. Overlapping floors flicker at a distance.
- **Floors.** Bots walk the ground and every floor a stair leads to (`shared/nav.js`). Two cells are joined when a
  soldier walks from one to the other and back, asked of `World.moveCharacter`, so a stair is a way when its steps
  are ones a soldier takes (0.5 m at most), and a ledge of 0.6 m is none. From an edge without a rail the grid
  leads down only. A place takes a height: `nav.walkable(x, z, y)`, `nav.path(ax, az, bx, bz, ay, by)`; without
  one the ground is meant, as before. sim-test prints each level's raised floors and their cells: a floor that is
  missing there has a stair no soldier climbs, or no room to stand. A spawn point, a flag stand and a pick-up take
  a height too and are placed on that floor.
- **Sabotage** (`shared/sabotage.js`: rounds, one life a round, a charge and two sites; the name a player reads is
  `NAME` there, in one place, because it may change). A level plays it when it has `sites`; where a pair of them is
  good is a rule, not a taste: `node scripts/sites.mjs <level> x,z x,z` prints a pair's numbers before it is written
  into the level (`x,z,y` on a level of floors: a site there has `y`, its floor's height), and sim-test holds every
  level to `RULES` there. The sites lie by base 2 and whoever attacks starts at base 1: `Sabotage.reset` puts the
  bases back at every new match, because a match ends with them swapped. Bots get their jobs from `Sabotage.order`
  (`SAB_BOTS` tunes them); sim-test plays ten matches of bots alone on each level (`selfPlay`) and prints how often
  the attackers won: after a change to a bot, a weapon or a site, read that line. On screen: `node scripts/ui-shot.mjs
  out http://localhost:<port> sab` plays a round from its start to the blast and watches the next. A match in the page
  is `game.net.sim`: a script puts the player where a picture needs them (`sim.sab`).
- **Rounds** (`shared/rounds.js`) are what Sabotage and One life share: the freeze, a life that lasts the round,
  the pause after it, the bases that swap, the sides evened. A mode of rounds extends `Rounds`, ends a round with
  `end(team, why)` (team 0: drawn) and is what the sim calls `sim.rounds`; ask `sim.rounds` for what holds in both
  and `sim.sab` or `sim.one` for what one of them has alone. Both speak to the client in `sab` messages, and the
  client keeps either as `game.sab` (`game.sab.one` says which). **One life** (`shared/onelife.js`, `ONE`) is team
  deathmatch with the setting `oneLife`: no jobs, and its bots take orders only in a round's last seconds. sim-test
  plays five matches of bots alone on each level with the fewest players it suits and prints who won and how many
  rounds the clock ended. On screen: `node scripts/ui-shot.mjs out http://localhost:<port> onelife` (`LEVEL=<id>`).
- **Friendly fire** is a match option, `opts.ff`, off unless a match is opened with it. Two questions, two rules:
  who is an enemy (`GameSim.hostile`: what bots hunt, spawns keep away from, alarms sound for) and who a round can
  hit (`canHit` in `shared/friendly.js`: with the option, anyone but the shooter). Only the places that let a round
  land ask the second: `Game.tryFire` in the browser, `judge`, `botFire`, and a blast when it says whose it was.
  The rule knows no mode. A teammate killed is told as `own` in the `dmg` and `kill` messages and costs a kill
  (`GameSim.kill`). `node scripts/friendly.mjs` holds the rule, the score and that a match without the option is
  what it was; sim-test runs it too. Bots know the sides and, with the option, hold their fire twice over
  (`shared/bots.js`): while one of their own side stands within half a metre of the line to the target
  (`mateInLine`, `LINE`), and for any round their sights show on him (`mateInSights`, by where the bot last saw
  him, so who steps into its fire can still be hit). A bot's round meets its own side from the muzzle on (`MUZZLE`):
  bots walk through each other. Neither runs without the option. `node scripts/friendly-count.mjs` plays thirty
  seeded team deathmatches with and without it and twenty of Sabotage and fails when more than 3 deaths in 100 are
  by the own side (5 on one level), when the kills a match move by more than a fifth, or when a bot fired with a
  teammate in its line. A change to how bots aim, move or bunch up needs it run again. The page learns the option
  from the greeting (`ffSaid`), never from its own tick: a room keeps what it was opened with. The tick shows for
  Team deathmatch and Sabotage only (`data-if` in `client/index.html`, `ffTicked` in `client/src/main.js`) and is
  stored as `q.ff` and `m.ff`, where a missing field is off: no new form of a stored player for it. With a server
  running: `node scripts/friendly-shot.mjs out http://localhost:<port>` checks the tick and the screen's layout at
  three sizes, puts two pages on one side into a room, has one shoot the other and reads what both are told
  (`menu`, `told`, `rooms`, `start` run a part).
- **Dangerous goods** (`shared/goods.js`) is a match option, `opts.goods`, never a mission's. Which props are hazards
  is `hazard` in `PROP_DEFS` (`shared/props.js`); `levelHazards(level)` lists a level's, and a hazard's number in that
  list is how the sim and a client name it to each other. With the option the world is built from
  `levelColliders(level, true)`: a hazard's box carries its number (`World.raycast` gives it back as `hazard`), a fuel
  can, no solid otherwise, gets a box that stops bullets and nothing else, and a hazard that has gone off is taken out
  of the world (`World.switchBox`) until it is back. The bots' grid is not rebuilt for it. Without the option none of
  this is there: the colliders, and with them sim-test's seeded numbers, are what they were. A client names the
  hazard its shot ended on (`g` in the `fire` message) and the sim judges that as it judges a hit on a soldier
  (`Goods.claims`). sim-test plays the rules on a yard it builds for each case (`yard`) and then ten minutes of bots
  a level with the option on: after a change to a level's hazards, read that line. In such a test leave a second
  between two weapons of one shooter: the account that paces a player's fire (`pace`) is one for all their weapons,
  and a shot it holds back lands a few ticks later.
  A page draws what the `goods` messages say (`Game.onGoods`): a hazard that is gone is one instance of its model
  not drawn (`built.showProp`), with its box out of the page's own world too. Judge the looks with a server running:
  `node scripts/ui-shot.mjs out http://localhost:<port> goods` (`LEVEL=`, `KIND=gas|cart|can|drum`) breaks a hazard
  beside a bot and saves the hiss, the blast, the body thrown, the scorch mark and the hazard back, then a row going
  off where the level has one; `BASE=http://localhost:<port> node scripts/death-strip.mjs out.jpg weapon=blast`
  films a body thrown. Two things the pictures taught: one particle of `FX.emit` is a soft point, 255 pixels at the
  most on some chips and faint, so a ball of fire and smoke are a few sprites (`FX.puff`); and smoke has to be
  black, because a grey has the brightness of the ground behind it and cannot be seen on it. A script that puts a
  bot outside the level gives it a place that is no number, and the next sight line stops the match.
  On a level, the red barrel with the yellow mark (`Barrel_01`) is the fuel drum and a hazard; the blue ones are
  plain: `barrel_03` of steel, `Barrel_02` of plastic. (The names say nothing of the colours: look at a picture.)
  `node scripts/hazards.mjs <level>` lists a level's hazards place by place with the distance to the nearest spawn
  point or flag stand, and sim-test holds every match level to `RULES` there: ten or more, in four places or more,
  none within 6 m of a spawn point or a stand (on a level of several floors: on its own floor). Where a red barrel would stand nearer, a
  blue one stands: the box of `barrel_03` is `Barrel_01`'s to the last bit, so one made the other changes nothing
  for a match without the option, and the seeded checks stay as they were. Any other change to what stands on a level plays every seeded match of
  sim-test anew, and two of its checks rest on few matches: one bot match a level (a bot that stands still beside
  the grid while it sees someone trips it now and then; floor-test plays a hundred) and ten Sabotage matches a
  level (the attackers' share swings by six points either way; forty matches say what a change did).
- **Storeys.** A level of several floors lists their heights as `floors` (Highrise, `shared/levels/highrise.js`;
  Topside, `shared/levels/topside.js`, built with the slab, rail, screen and grating of `shared/levels/storeys.js`).
  What sim-test asks of each is one line of `STOREY_NEEDS` in `scripts/sim-test.mjs`.
  `node scripts/storeys.mjs <level>` counts what its plan gives: the floor of each storey, the ways and openings
  between each two, how open each floor is (the mean free line along it at chest height: a stack or a wall
  shortens it, and sim-test holds Highrise to 8 m), spawn points beside a fall that kills, and **traps**: places where a soldier fits and the grid
  has no cell (a slot a soldier wide between a stair and a rail holds whoever steps off the stair, bot or player).
  Keep a gap between two things under 0.5 m or over 1.6 m. And a soldier stands on any top, however thin: a
  12 cm wall, a rail, a slab's edge flush with a wall's face. Below a place to drop from, keep the floor clear for
  four metres or build what stands there up to the slab; let a hole reach 0.1 m under the wall it ends at; where a
  stair or a ramp climbs beside a rail, make the rail's solid 0.25 m thicker towards the climber (`rail(..., over)`
  in `shared/levels/highrise.js`), or the slab's edge behind the thin rail is a top he catches in a jump and stands
  on in the air: a soldier lands on any top within a step above his feet that he touches, and pressed against a
  thing he reaches a fifth of a metre past its face before he is pushed back; and close a
  stair's side with one screen as high as its head, never with a rail that follows its steps. `level-map` draws one plan a floor, `level-lines` the
  longest line on each floor and between floors. Whoever is above is quicker down than the other is up: a base on
  an upper floor wins more flags, and the plan has to give that back (D-143).
- **Stairs and the bots' grid.** The grid's cells are half a metre (`shared/nav.js`), and a flight is a way only if a
  bot finds a cell on its first steps. Three things keep a flight out of the grid without a word: a first step of
  exactly 0.3 m (neither ground nor a floor above it: give a flight thirteen steps, not twelve, for 3.6 m); a foot
  that lies so that the first cell is more than 0.75 m up (put the foot's edge 0.1 m before a cell's middle, as
  `FOOT` in `shared/levels/topside.js`); and less than 1 m clear between what closes its sides (a rail with `over`
  bulges 0.29 m into the stair: put walls and screens outside the flight's width). `node scripts/storeys.mjs
  <level>` counts the ways; a flight that is missing there is one of the three.
- **Grating** (`grating` in `shared/levels/storeys.js`) is a floor one sees and shoots through, and so do the bots: a
  blast goes through it too, so a hazard under a bay counts against the spawn points above. It is drawn bar by bar
  (`client/src/dressing-rig.js`), because the `grid` texture is opaque. Between two floors that share few openings
  it is what makes one fight of them: Topside's four bays took the kills between its two large floors from 6 of
  219 to 130 of 1250.
- **Platform.** Topside's scenery is the platform set (`client/src/dressing-rig.js`), and it fills the blocks the
  plan was played with. A block that is a house is `house(...)` in `shared/levels/topside.js`: the solid drawn as
  sheet, and `rigHouse` lays doors, vents, glass and names on its faces (lists of `[face, along, ...]`, faces
  `n`, `e`, `s`, `w`). What a builder draws whole is a solid with `visible: false`: the drill string under
  `riser`, a pipe rack under `pipeRack`, a `manifold`. `storeyKit(kit, { rail, screen })` gives every rail and
  screen of the level its look. A flight that stands free takes `treads` with `sides`: a stair's own flanks are
  plate pulled long and read as brick through a mesh. On a floor in low sun `paint` shines white as snow;
  `painted` stays dull. Nothing drawn comes within a stride of a rail at a floor's height: what looks like a
  place to step to is a solid, or it is not there. And the looks move no solid:
  `node scripts/solids.mjs <level> vs=<a copy of the repo before the change>` prints `same`
  (`git archive <commit> shared | tar -x -C <folder>` makes the copy).
- **Nets.** The net nobody leaves the map over (`net` in the level) is one solid with `visible: false` and cords drawn with
  `collide: false`: the sky and the daylight come through. To the grid it is a wall, where a rail is not: what
  stood 1.2 m from a rail now leaves a strip no bot walks, and `storeys.mjs` names it. `storeys.mjs` also gives each
  way's width as bots walk it (a ramp built 5 m wide reads 5.0; a stair 1.4 m wide 1.5). The grid keeps a place to
  stand on a slab inside a solid 0.6 to 1.1 m high that stands on it, such as a gentle stair's lower steps
  (irontide-cqy); `perch.mjs` skips a place where no soldier stands.
- **Bots' numbers.** sim-test holds the mean kills of five seeded matches a level (`BEFORE`). A change that is
  meant to move a bot's aim, sight or way moves them: write the new numbers there and say why in the commit. Any
  other change must leave them within a tenth.
- **Bots and weapons.** What bots carry is one table of shares (`BOT_WEAPONS` in `shared/bots.js`). A bot's aim
  error is multiplied by the drift of its weapon as it holds it, over the mean standing drift of what bots carry
  (`botHold`): so the weapons stand to each other as their sheets say, and the skill table still sets how good bots
  are on the whole. A bot stands; it counts as rested when it stands still with a top before it, and is never
  steadier than `BOT_BEST`. A weapon's sheet therefore moves the bots' numbers too. With the bolt rifle or the
  machine gun a standing bot lands few rounds, so a side of two or four that draws them loses its rounds: a check
  that asks whether a *level* favours a side deals both sides the same weapons (sim-test, "One life"). One match
  of bots is one throw: before a bar on a share of kills is called broken, count it over several seeds.
- **Perches.** `node scripts/perch.mjs <level>` lists the places a player reaches by a jump and a bot cannot. The
  game is to have no safe perch (D-117): after adding a crate, a stack or a roof, run it, and close a new perch off
  or give it a way up that a soldier walks.
- **`dress(type, {...})`** overwrites `type` with an option of that name; scenery options use `kind`. Every item takes
  `lift`: the whole of it that many metres up or down.
- **Nets and mesh** are see-through sheets with sky behind them. Drawn with the scene they take the haze of whatever
  lies behind them and fade out before the horizon; so a scenery builder asks for one with `k.veil(...)` and the
  engine draws it after the haze (`engine.veil`, `VEIL` in `client/src/dressing-site.js`). Such a sheet tests itself
  against the scene's depth, casts no shadow and takes no haze of its own. Its threads are worked out per pixel and
  go over into an even tone where a mesh is smaller than a pixel: keep that when changing the pattern, or it flickers.
- **Building site.** `client/src/dressing-site.js` holds the tower's scenery, and `ply` and `formply` in
  `client/src/materials.js` are painted on a canvas, not downloaded (`PAINTED`). A stack, a rail or a net on Highrise
  is one solid that is not drawn (`visible: false`) and the scenery that fills it: change the solid, and the look
  follows from the same call (`stack`, `rail`, `net` in `shared/levels/highrise.js`). A lamp there glows and is no
  light: a light under one slab would shine through it onto the soldiers above.
- **Looking at a level.** `client/dev.html?level=<id>&p=x,y,z&yaw=&pitch=` is a free camera;
  `node scripts/level-map.mjs out.png <id>` draws the plan.
- **Weapons** are modelled in code on one skeleton (`client/src/vmparts.js`). Keep a gun's pistol grip, trigger and
  fore-end where the skeleton puts them and the hand poses in `client/src/viewmodel.js` fit it. Judge them on the
  bench: `npx vite --port 5177`, then `node scripts/vm-lab.mjs out.jpg views <weapon>` (also `strip <weapon> reload`).
  A single-shot weapon fires once per trigger press, so a scripted match must release `fire` between shots.
  A weapon is all of these: its entry in `WEAPONS`, with its `sheet` and its `modes`, and its place in `WEAPON_ORDER`
  (`shared/weapons.js`; one that is in no place is put aside: nobody gets it), a model (`client/src/vm<name>.js`), its
  `DEFS` entry in `viewmodel.js` (grips, the reload clip, whose `cues` are sounds of `click` in
  `client/src/audio.js`), a shot sound in `audio.js`, `SHOVE` in `client/src/ragdoll.js`, a bot's distance and its
  share in `BOT_WEAPONS` in `shared/bots.js`, and the weapon lists of `scripts/vm-lab.mjs`, `vm-shot.mjs` and
  `death-strip.mjs`. The number keys follow `WEAPON_ORDER`, and a snapshot names a weapon by its place in it: a
  browser and a server on different orders show each other the wrong weapons. The machine gun's feed cover, box, belt and cocking
  handle move through `applyParts`; its sight and lens ride on the cover.
  The bench has a stand-in for the engine (`client/src/vmlab.js`): what `ViewModel` asks of the engine must be in it,
  or the bench page never becomes ready and `vm-lab.mjs` times out without a word.
  The pistol is silenced: `quiet` in its entry in `shared/weapons.js` decides who notices a shot (bots within that
  many metres, players within `CARRY` times as far, nobody's compass). `node scripts/quiet-test.mjs <url>` puts two
  players into a room on a server and checks what a shot of each kind gives away.
- **Players.** A setting is either the machine's or a player's (`FIELDS` and `cleanMachine` in
  `client/src/profiles.js`); a new one that is in neither is not stored at all. Every stored value is read through
  `cleanProfile`, which gives the default for what it cannot read: add the new setting there, with its range.
  Entries are written in one fixed order of keys, so the same settings always give the same stored text; the test
  compares texts. `window.__irontide.profiles` is the store in a page.
- **The reticle is drawn in two places.** The lens draws it (`lensMaterial` in `client/src/viewmodel.js`), at the size
  the picture is drawn at. With the sights up on a picture drawn smaller than the screen (the UHD 770 setting, or any
  setting once the governor shrinks it) `client/src/reticle.js` draws the same reticle over the picture, at the
  screen's own resolution, and the lens keeps its glass only. Change the shape in both, by the numbers in `RETICLE`.
  A script that reads the game's own canvas (`aim-lab sights`) sees only the lens's; a page screenshot sees both.
- **Weapon sheets.** What a weapon is stands in its `sheet` in `shared/weapons.js`: what it is for, good and bad at,
  and its numbers (weight, recoil energy, scatter, the drift of its sights standing, kneeling and rested), each marked
  `measured` or `derived` with where it comes from (`docs/sdlc/weapons-model/research.md`, by row; a sheet names no
  real weapon). `build()` fills what a sheet leaves out from the carbine's by weight and energy (`RULES`) and writes
  the numbers the game runs on: `sway`, `scatter`, `recoil`, `climb`. Change a sheet, not those. A card
  (`cardOf`, drawn by `client/src/weaponcards.js` in the menu's Weapons drawer and on the training range) shows only
  what the sheet and the table hold. `node scripts/ballistics.mjs` prints for every weapon, position and range the
  share of aimed rounds and of bursts that land on a plate of 0.5 by 1 m, and fails when a number leaves what was
  measured (`docs/sdlc/weapons-model/spec.md`, Acceptance 1 and 2); `node scripts/ballistics.mjs table` prints that
  part alone, and `WEAPONS=<file> node scripts/ballistics.mjs` judges another copy of the table. Two runs print the
  same: its random numbers are seeded. One rule of damage is held there too: a head shot from the bolt rifle kills a
  soldier at every distance the rifle reaches, in both ways of shooting, and a hit on the body or a limb never kills
  in one (D-224). Change its `dmg`, `head`, `legs` or `falloff` and that check says whether the rule still holds.
- **Aim.** A shot leaves the screen's centre along the view of the frame it is fired in. With the sights up the view
  itself wanders, by the weapon and by how it is held (`SWAY`, `swayOf`, `swayStep`): the camera is turned by the
  drift, so the rule holds, and what is left around the centre is the weapon's `scatter`. Without the sights there is
  a cone and no drift (`spreadOf`). The drift is full the moment the sights are up, or a quick shot would be steadier
  than an aimed one. One pull fires what the weapon's mode says (`modes`, `Game.modeOf`, the `mode` key; `me.burst`
  is what is left of three). Spread, sway, recoil and its way
  back are functions in `shared/weapons.js`, used by the client and by `node scripts/ballistics.mjs`, which prints
  what a weapon table does to a target and fails when a held trigger stops hitting or the view stops coming back.
  With `npx vite --port 5177`, `node scripts/aim-lab.mjs sway` measures each weapon's drift in the running game,
  standing, kneeling and rested, against its sheet. The test browser draws a few frames a second, so that script steps
  the game itself (`game.frame(1/60)`): do the same in any check that counts frames.
  A player's shots are tested against capsules on the soldier's bones (`HIT` in `client/src/characters.js`); bots
  shoot at three upright volumes (`hitCharacter`). The server only refuses what cannot be (`humanFire`). In the
  browser, with `npx vite --port 5177`: `node scripts/aim-lab.mjs volumes out.jpg` paints what a shot hits over
  the soldier, `sights out.png` shows each sight against the screen's centre, `lag` measures a shot trailing a
  turning view (0 is right).
- **Two ways of shooting.** A match is played `real` (everything under Weapons and Aim above) or `easy`: the
  shooting of release 0.1.0, with sights that stay where they point (`EASY` in `shared/weapons.js`). It is the
  match's option `aim`, set when the match is opened and told to every player by the greeting; a match that says
  nothing is real, and so is every start by `?auto=` without `&aim=easy`, so a check measures what it measured.
  A match takes its weapons once (`weaponsOf`: `GameSim.W`, `Game.W`), and `spreadOf`, `swayOf` and `kick` go by the
  weapon they are handed: write no `if (easy)` outside `shared/weapons.js`, hand the match's weapon on. What does not
  differ by the way (damage, rate, magazine, the ways to fire, reach) may be read from `WEAPONS`. A rifle's reach
  (`range`, `falloff`) is the same in both: the carbine's round ends at 500 m, the machine gun's at 600 m and the
  bolt rifle's at 1,100 m, as the manuals of the weapons they are modelled on have it. Whatever asks how far a round
  goes or what it takes there (`judge`, `botFire`, `claims` in `shared/goods.js`, the page's own shot, a weapon's
  card) still takes the match's weapon. Bots follow the match
  (`botHold`, `patternOf`). `node scripts/ballistics.mjs easy` fires the easy table beside the release's own file,
  kept word for word in `scripts/weapons-live.js`, and fails on any difference but the rifles' reach, which that
  release had shorter: change an easy number only if that file is wrong. `node scripts/aim-lab.mjs sway easy` (with `BASE=` a served build) measures in the running game
  that nothing drifts, and that the mode key still goes through a weapon's ways to fire.
  `node scripts/bot-kills.mjs <folder with shared/> [easy|real]` counts the kills of the seeded bot matches that
  sim-test holds, for any build's rules.
  A player chooses with the switch "Shooting" under the options (`settings.shooting`, stored with the player); a
  room that is open keeps its own way, and the player who asked for the other reads a line on entering
  (`client/src/shooting.js` holds the words). The setting is not named `aim`: that one is how the aim button works.
  `node scripts/shooting-test.mjs <free port>` (needs a build, starts its own server) clicks through it: each value
  for a quick match, the campaign and a new room, a room joined with the other value, and, with
  `OLD=<folder of an older build>`, a server that knows no way of shooting.
  The row of the switch is the last the opening screen has room for: `W=1280 H=720 node scripts/ui-shot.mjs out
  http://localhost:<port> fit` shows every row of options at once and says how many units are left above the title
  (2 in Multiplayer). One life and the time of its rounds share a line to make that room.
  A card is for a way (`cardOf(key, way)`): the easy one has the cone at 50 m where the real one has the wandering
  sights, the easy kick, and words of its own (`good`, `bad` in `EASY`) where the sheet's speak of wandering. The
  Weapons drawer shows the cards of the way the next match has; `ui-shot.mjs ... weapons` checks both, and
  ballistics holds the easy words to the easy numbers. Write an easy word for every sheet word that would be
  untrue without drift.
- **Rifle.** A soldier the others see does not carry his rifle in a swinging hand: it is placed before his right
  shoulder in one of three holds (at aim, ready, carried at a run; `HOLD` in `client/src/characters.js`) and both arms
  are bent to reach it. A bot shows "sights up" (bit 16 of the state flags) while it has someone in sight. A shot
  through an arm into the body is a body shot. With `npx vite --port 5177`: `node scripts/aim-lab.mjs rifle out.jpg`
  shows each hold from three sides and fails when the rifle of a soldier with his sights up is more than 3° off his
  view or a hand does not reach it. A change to a hold moves the arms' hit volumes: look at `volumes` too.
- **Resting.** Every long weapon rests (`rest` in its row of `WEAPONS`; the pistol does not), and one with a `bipod`
  (the machine gun, the bolt rifle) gains twice as much: the HUD says "Bipod set" for these and "Rested" for the
  others. It rests by itself, with no key: sights up, 0.3 s without a step, and the top of a solid before the player, 0.70 to 1.57 m
  over the floor (`REST`, `restAhead`, `restEye`, `restLean` in `shared/weapons.js`; the rule runs in the client,
  `client/src/game.js`). The weapon goes onto the top and the view with it; a turn past the arc costs the steadiness
  for a moment, not the place. `node scripts/rest-test.mjs out.jpg "http://localhost:<port>/?auto=range"` plays it on
  the range and prints `rest ok`; `node scripts/rest-look.mjs out "<url>"
  '[{"x":44.7,"z":30,"yaw":68,"crouch":true},{"yaw":150}]'` puts a player at a place, turns them and prints how high
  the view was. It is live as an experiment (D-188): the others still see a rested soldier crouched or standing, not
  where his view is (`docs/sdlc/rest-weapon/spec.md`, Q3).
- **Lean.** Q and E move a player's view to the side (`LEAN` in `shared/collision.js`) and bend the soldier the
  others see (`LEAN_POSE` in `client/src/characters.js`); the lean travels in the state flags (`leanBits`). His head
  must be where the leaning view is, or a player shoots from where nobody can hit him. With `npx vite --port 5177`:
  `node scripts/aim-lab.mjs lean out.jpg` shows the pose with what a shot hits and fails when head and view are more
  than 4 cm apart. Bots do not lean; their sight, their aim and `hitCharacter` follow a player who does.
- **Slide.** A crouch pressed in a sprint (`SLIDE` in `shared/collision.js`; the movement is in `client/src/game.js`)
  sits the soldier the others see down into `SLIDE_POSE` (`client/src/characters.js`); it travels in the state
  flags (`SLIDING`, with the crouch bit, so bots and the server take a slider for a crouching player). The pose is
  bent on top of the idle stance, so its angles are not what they look like: with `npx vite --port 5177`,
  `node scripts/aim-lab.mjs slide out.jpg` shows it, prints where each leg joint is and fails when his head is more
  than 6 cm from the sliding view or a foot is under the floor.
- **Bots** (`shared/bots.js`) look one way and go another when nobody is in sight: eyes on the corner ahead, a
  glance aside (`GAIT`). The soldier model has only forward strides, so the client turns his legs the way he
  travels and his waist to where he looks (`TWIST` in `client/src/characters.js`, players included); without that
  he walks like a crab. `node scripts/sim-test.mjs` checks the paces and that the view turns without a jolt.
- **Bots and the grid.** Bots walk on a grid of half-metre cells (`shared/nav.js`) that keeps a margin from every
  solid, so a bot whose route brushes a wall is beside the grid for a moment, and that is no fault. A fault is a bot
  that stays there or is far from it: `scripts/floor.mjs` says what counts (5 s, 1.5 m), sim-test judges one seeded
  match a level by it, and `node scripts/floor-test.mjs` plays a hundred. A failure names its seed, and
  `seeds=1 from=<seed> level=<id>` plays that match again. A bot that judges a step by the grid must also know what
  to do when it stands beside it: one that only refused steps stood still at a window for as long as it saw someone.
- **Flags.** Capture the flag is `shared/ctf.js`: the rules (`Flags.tick`) and where each bot of a side is wanted
  (`Flags.order`, which `botThink` follows). The client only draws what the `flag` messages say (`client/src/flags.js`,
  `Game.onFlag`). A level takes part by naming two stands (`flags`); without them a `ctf` room plays team deathmatch.
  `node scripts/sim-test.mjs` plays the rules through and a bot match on every level; a change to the bots' orders is
  judged by the takes and captures it prints, because bots that stop to fight never reach a flag.
- **Crews** (`shared/crews.js`) are looks only: the body texture repainted and kit hung on bones
  (`client/src/crewkit.js`). `node scripts/crew-sheet.mjs out.jpg` shows them all, front and back. BLUE's crews
  stay cold-coloured and RED's warm: that is how a team is told apart.
- **Room list.** The menu lists the server's open rooms from `GET /status` (`client/src/rooms.js`); what a room
  says of its match comes from `GameSim.status()`. Judge a change with a server running:
  `node scripts/ui-shot.mjs out http://localhost:<port> rooms` puts players into two rooms, saves the menu and
  joins one by a click. A server that may not be ours answers too: its text goes in as text, never as HTML.
  A room's row is a grid, and Join is tied to its rows (`button.room .join` in `client/src/ui.css`): a new line in
  the row is one column wide and moves Join's row with it, as `.aim` does. `rooms` fails when Join leaves a room's
  last line.
- **Training.** `shared/levels/range.js` is a level with `training: true` whose campaign is the course. Its
  `enemies` with `target` set are practice targets: they never shoot and get back up where they stood.
- **Coach.** A menu mode for everyone: `client/src/coachui.js` (the menu mode, the report), `coach.js` (the
  recorder: three hooks in `game.js`) and `coachrules.js` (what the record means; no DOM, so Node runs it). A coach
  session moves every bot's skill with `sim.setSkill(level)`. Other matches are only recorded, and only for a
  player who has finished a coach session (`Coach.trained()`): someone who never trains gets no report. Judge a change with
  `node scripts/coach-test.mjs rules`, then against a build: `play <url>` (scripted players with one flaw each must
  be named by the matching rule), `plain <url>` and `multi <url>`. A new rule needs a hand-made record in `rules`
  that trips it and one that does not.
- **Deaths** are a ragdoll (`client/src/ragdoll.js`): particles on the joints, which the skeleton follows. Judge a
  change on the bench: `npx vite --port 5177`, then `node scripts/death-strip.mjs out.jpg` films one death
  (`from=180 move=5 head=1 at=wall` and more, listed at the top of the script) and
  `node scripts/death-strip.mjs - trials=40` kills forty soldiers every which way and counts the odd ones: a foot
  thrown into the air, a body that never comes to rest. Forty deaths give 0 odd, now and then 1.
- **Assets.** `assets-src/` holds the downloads; the game ships what `npm run optimize` builds from them into
  `public/assets/`: AVIF textures, `.sky` skies (`client/src/sky.js` reads them) and `<id>.lod.gltf` props. Run it
  after adding a texture, model or sky, then rebuild. After a first build or a changed setting it rebuilds the whole
  folder: restart a running Vite, which lists `public/` when it starts.
- **Sound** is synthesised (`client/src/audio.js`). A one-shot is a voice: `out()` opens it, `noise()` and `tone()`
  play into it, and its nodes leave the audio graph when it ends. A node left connected costs audio time until the
  browser's next big garbage collection, and the sound of a busy match breaks up, but only after about 25 s: a
  short listen proves nothing, `node scripts/sound-test.mjs <url>` does.
- **Odd.** "My shots were swallowed" and "the sound broke up" are answered by the server's log. Every 10 s it
  prints a `!` line for each player something odd happened to, and a `sums for` line when they leave: shots that
  arrived in a bunch or were refused and hits refused (`e.odd`, counted by `humanFire` in `shared/sim.js`), messages
  dropped or kept back (`server/index.js`), and what the player's own client reports (`client/src/health.js`): sound
  not played, slow frames, late snapshots, ping. A new way for the server to drop something gets a counter there.
- **Loading.** A first visit costs megabytes and shader programs; `node scripts/load-test.mjs <url>` prints both.
  A lit program takes about 0.1 s to compile, so keep them few. A number written into shader text makes one program
  per value: pass it as a uniform (`uSurf` in `patchSurface`). A pass that draws the scene under other lights than
  the main pass compiles every lit material a second time: the mirror pass keeps the camera's light for that.
  `Engine.precompile` starts a frame's programs behind the loading screen through `draw()` and `pass()` in
  `render()`; draw a new pass through them.
- **Installer.** `install.sh` is POSIX `sh` (it runs under dash and BusyBox) and holds no list of valid settings:
  it asks the release's own server with `--check`. An installed copy runs the `install.sh` packed inside it, so
  repack before testing a change through `<folder>/app/install.sh`.
- **Pushing.** The repo is public, and a push sends the beads data with it, with its whole history. Before a push,
  search the commits and `bd export` for host names, addresses and e-mail addresses. A file's name counts: name a
  report by its session or its date, never by the machine it came from. `bd` writes a commit for every edit, so a name
  corrected in a note is still in the history that goes out; `bd memories beads-history-squash` says what to do then,
  and it starts with asking the owner.
- **Names** of shipping lines, vessels and weapons are fictional. Invent new ones the same way. A weapon modelled on
  a real gun may look like it; its name is still our own, and the line under the name says which type it follows
  ("AK-pattern rifle"), never the maker's product name (D-53).

## Reference

- **Configuration** — changing a default, limit or tuning value (server flags, room and address-bar parameters,
  player settings, quality presets, weapons, bots, match rules): [docs/configuration.md](docs/configuration.md) says
  where each one lives.
- **Installing** — putting a release on a machine, updating or removing one, building and publishing a release:
  [INSTALL.md](INSTALL.md).
- **Hosting** — hardware sizing for a player count, letting players in, HTTPS, limits:
  [docs/server-setup.md](docs/server-setup.md).

<!-- BEGIN BEADS INTEGRATION v:1 profile:minimal hash:1105d646 -->
## Beads Issue Tracker

This project uses **bd (beads)** for issue tracking. Run `bd prime` to see full workflow context and commands.

### Quick Reference

```bash
bd ready              # Find available work
bd show <id>          # View issue details
bd update <id> --claim  # Claim work
bd close <id>         # Complete work
```

### Rules

- Use `bd` for ALL task tracking — do NOT use TodoWrite, TaskCreate, or markdown TODO lists
- Run `bd prime` for detailed command reference and session close protocol
- Use `bd remember` for persistent knowledge — do NOT use MEMORY.md files

**Architecture in one line:** issues live in a local Dolt DB; sync uses `refs/dolt/data` on your git remote; `.beads/issues.jsonl` is a passive export. See https://github.com/gastownhall/beads/blob/main/docs/core-concepts/sync-concepts.md for details and anti-patterns.

## Agent Context Profiles

The managed Beads block is task-tracking guidance, not permission to override repository, user, or orchestrator instructions.

- **Conservative (default)**: Use `bd` for task tracking. Do not run git commits, git pushes, or Dolt remote sync unless explicitly asked. At handoff, report changed files, validation, and suggested next commands.
- **Minimal**: Keep tool instruction files as pointers to `bd prime`; use the same conservative git policy unless active instructions say otherwise.
- **Team-maintainer**: Only when the repository explicitly opts in, agents may close beads, run quality gates, commit, and push as part of session close. A current "do not commit" or "do not push" instruction still wins.

## Session Completion

This protocol applies when ending a Beads implementation workflow. It is subordinate to explicit user, repository, and orchestrator instructions.

1. **File issues for remaining work** - Create beads for anything that needs follow-up
2. **Run quality gates** (if code changed) - Tests, linters, builds
3. **Update issue status** - Close finished work, update in-progress items
4. **Handle git/sync by active profile**:
   ```bash
   # Conservative/minimal/default: report status and proposed commands; wait for approval.
   git status

   # Team-maintainer opt-in only, unless current instructions forbid it:
   git pull --rebase
   git push
   git status
   ```
5. **Hand off** - Summarize changes, validation, issue status, and any blocked sync/commit/push step

**Critical rules:**
- Explicit user or orchestrator instructions override this Beads block.
- Do not commit or push without clear authority from the active profile or the current user request.
- If a required sync or push is blocked, stop and report the exact command and error.
<!-- END BEADS INTEGRATION -->

<!-- BEGIN BEADS CODEX SETUP: generated by bd setup codex -->
## Beads Issue Tracker

Use Beads (`bd`) for durable task tracking in repositories that include it. Use the `beads` skill at `.agents/skills/beads/SKILL.md` (project install) or `~/.agents/skills/beads/SKILL.md` (global install) for Beads workflow guidance, then use the `bd` CLI for issue operations.

### Quick Reference

```bash
bd ready                # Find available work
bd show <id>            # View issue details
bd update <id> --claim  # Claim work
bd close <id>           # Complete work
bd prime                # Refresh Beads context
```

### Rules

- Use `bd` for all task tracking; do not create markdown TODO lists.
- Run `bd prime` when Beads context is missing or stale. Codex 0.129.0+ can load Beads context automatically through native hooks; use `/hooks` to inspect or toggle them.
- Keep persistent project memory in Beads via `bd remember`; do not create ad hoc memory files.

**Architecture in one line:** issues live in a local Dolt DB; sync uses `refs/dolt/data` on your git remote; `.beads/issues.jsonl` is a passive export. See https://github.com/gastownhall/beads/blob/main/docs/core-concepts/sync-concepts.md for details and anti-patterns.
<!-- END BEADS CODEX SETUP -->
