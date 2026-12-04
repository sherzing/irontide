# Office PCs: spec

status: accepted 2026-12-01 (D-60), then changed by D-61 (a setting of its own) and by what the build found (D-64 to D-69; D-69 waits for the owner); merged into `main` on the owner's word before the look on the UHD 770 PC (D-70) · bead irontide-qha · intent: [intent.md](intent.md) · numbers: [analysis.md](analysis.md), [built.md](built.md)

The bar is a UHD Graphics 770 under Linux at a 1920x1080 screen (D-56, D-59). Low, Medium, High and Ultra keep
their look.

## What changes

1. **Weathering is read, not computed.** The stains, streaks and puddle shapes every surface worked out per pixel
   (`fbm`, `vnoise` in `client/src/materials.js`) come from two textures the game draws once at start, with the
   same functions: they lie where they did. Every setting gets this.
2. **A setting of its own, "UHD 770"** (`uhd770` in `QUALITY`, `client/src/engine.js`), beside Low:
   - *Lamps from a map.* No lamp is a light the shader adds up for every pixel. A level draws a map of its ground
     once: where the lamps over each spot are and how much light they give it. A surface is lit by that one lamp,
     gloss included. The 14 most important lamps are in the map, the ones High keeps as lights. Bulbs and their
     glow stay; a muzzle flash or an explosion lights its surroundings matt.
   - *Size.* It draws at most 1536x864 pixels (a smaller screen is drawn in full, a larger one scaled up). The
     governor may draw it as small as 845x475, like Low: the draft's floor of 1280x720 held 45 frames a second
     on Drydock in a match, not 60 (D-69, [built.md](built.md)).
   - *Edges.* The last pass smooths edges and sharpens what is not an edge; the lens's colour fringe is left out.
   - *Smaller savings:* a 1024 shadow map redrawn every fourth frame (Low: 2048, every third), one layer of
     rain rings in a puddle (two), no blur pass for the lamps' glow.
3. **The frame-rate governor counts missed beats.** It learns the screen's rhythm from the frames it gets, but
   not from frames under the pause screen (D-131). When a
   tenth of the frames miss their beat for two seconds running, it first asks whether the drawing is what is
   late. Where some frames still come on the beat and little of a beat is gone before the drawing starts, it is.
   Otherwise four frames are left undrawn: if the next frame then comes within a beat, or half a beat sooner
   than the drawn ones, it is (D-112). If so, the drawn size steps down, to the setting's floor at most;
   at the floor and still late for 5 s, Auto steps the setting down (4). If not (a slow processor, a browser
   that shows 30 a second), nothing is drawn smaller; and where every frame comes on the same later beat, that
   beat is the one held from then on, at the size that held the screen's own beat before, until faster frames
   show again. After 10 s without late frames the size tries one step up; a step that fails is undone and not
   tried again for a minute, then two, up to eight. Each change of the size is a line in the trace.
4. **Graphics has "Auto", and Auto is the default.** It starts from the chip's name (`pickQuality`): Intel
   graphics built into the processor start on UHD 770 (the 96-unit kind on Low), an Apple M1 on Medium, everything
   else and every hidden name (Brave says "Brave") on High. The governor steps the setting down, one at a time,
   and the game says so once ("Graphics set to Medium for this machine. Change it in Settings.") and starts on it
   from then on. It never steps up by itself: choosing Auto again picks anew. A setting chosen by name is never
   changed.
5. **Stored settings.** A stored `high` from before there was an Auto counts as Auto: it was the default, and
   nothing recorded whether it was chosen. Any other stored setting is the player's choice.
6. **A level follows the setting.** Changed in the pause screen, the lamps a setting keeps as lights and the lamp
   map switch at once (before, a level kept the lamps of the setting it was loaded with).

## Acceptance

`<url>` is a game server with the build (`node server/index.js`). 1 and 2 run on the UHD 770.

1. **A whole match.** `node scripts/rate-test.mjs <url> level=all bar=1` prints `rate ok`: under a 60 Hz frame
   clock, 90 s of deathmatch with 9 bots while the player walks a round, each level holds 58 frames a second or
   more after its first 10 s, and no 10 s stretch falls under 45. This is the bar of the intent. A frame stays
   on the beat there when the chip needs about 9.5 ms for it with the limit lifted, not 16.7: the game's own
   work and the chip's take turns, and both are clocked down while they are not busy.
2. **Cost.** `node scripts/cost.mjs <url> level=all runs=uhd770,uhd770-floor bar=1` exits 0: what the chip can
   do with the frame-rate limit lifted, kept as a guard against a change that makes a frame dearer.
3. **The look.** `node scripts/look-test.mjs <url> out=<folder>` saves a sheet per level, High beside UHD 770.
   - By eye, once, each point on its own and never averaged: the sun's shadows fall where High's do; the sky is
     the same; a sign at 10 m can be read; lamps light the ground under them; Drydock's ground looks wet (a
     sheen, not High's mirror image); edges of containers and roofs do not crawl. The owner looks at the sheets.
   - By number, once accepted (`ref=write` keeps them in `scripts/look-ref.json`): `look ok`, every picture cut
     in 4x4 fields, no field's mean colour more than 12 % off and none flat black.
   - Changed mid-match: the same with `from=high`, and `run=high from=uhd770`: `look ok` both ways.
   - Weathering alone: `vs=high before=<url of the build before>` and `vs=low before=…`: no field more than 6 %
     off (two runs of one build differ by under 1 %).
4. **First start.** `node scripts/pick-test.mjs <url>` prints `pick ok`. Its cases: an empty storage with a UHD
   770 (by Windows' and by Mesa's name), a 96-unit Intel chip, an Apple M1, an M1 Pro, a graphics card, a hidden
   name; each a second time (the same, nothing said); `high` and `low` stored by an older version; `high` chosen
   since; a setting that no longer exists.
5. **Late frames and half-way states** (also in `pick-test`): Medium by name with 24 s of slow drawing is drawn
   as small as it goes and stays Medium; Auto on an unnamed chip steps one setting down in 16 s, says so once,
   and the next start is on that setting and says nothing; High chosen afterwards stays High; Auto chosen again
   picks anew; 16 s of a slow game with quick drawing changes nothing. A lost WebGL context still ends in the
   menu's "reload" message (`trace-test`: `trace ok`). Nothing is downloaded for the noise or the lamp map, so
   there is no file to fail.
6. **Nothing else moves.** `cost.mjs` on Drydock: Low, Medium and High are not slower than before. The repo's
   checks stay green: `play-test` on each level on UHD 770 and on High (`errors: 0`, every picture opened),
   `vram-test`, `trace-test`.
7. **The Mac case** (irontide-zve.7): the unnamed-chip case of 5 is its shape; on the Mac itself it is bead
   irontide-qha.11.

## Out of this slice

- Windows, older Intel graphics, phones (see the intent).
- Drawing depth first (`GAP:` irontide-qha.10) and a lighter soldier for the distance (`GAP:` irontide-qha.12):
  nine soldiers are 1.2 ms of a 16 ms frame on the UHD 770.
- A machine with one memory module, which costs built-in graphics a fifth to a quarter: the floor is the answer
  there, and it is not measured.
