# Office PCs: spec

status: draft — needs my review · bead irontide-qha · intent: [intent.md](intent.md) · numbers: [analysis.md](analysis.md)

The bar is a UHD Graphics 770 under Linux at a 1920x1080 screen (D-56, D-59). "Low" below is the setting this
slice rebuilds; Medium, High and Ultra keep their look.

## What changes

1. **Weathering is read, not computed.** The stains, streaks and puddle shapes every surface works out per pixel
   (`fbm`, `vnoise` in `client/src/materials.js`) come from a noise texture that tiles. Every setting gets this;
   the surfaces look as before.
2. **Low lights its lamps from a map.** On Low a level's lamps are no longer lights the shader adds up for every
   pixel. Their pools of light are drawn once per level into a map seen from above, and a surface reads its lamp
   light there. Bulbs, their glow and muzzle flashes stay. Medium and up keep real lamps.
3. **Low draws smaller and sharpens.** At a 1920x1080 screen Low draws 1536x864, and no smaller than 1280x720
   (today the floor is 845x475). The last pass scales up with sharpening and smooths edges; Low has no edge
   smoothing today.
4. **The frame-rate governor knows the screen.** It takes the screen's rhythm from the frames it gets and counts
   missed beats instead of averaging. When frames miss, the drawn size steps down to the setting's floor. At the
   floor and still missing for 5 s, it steps the setting down one (see 5) or, if the player chose the setting,
   stays. After 10 s without a miss it tries one step up, and a step that fails is not tried again for a minute.
5. **Graphics has "Auto", and Auto is the default.** Auto starts from the chip's name: built-in Intel graphics
   start on Low, an Apple M1 on Medium, everything else and every unreadable name on High. From there the
   governor may step the setting down, says so once on the screen ("Graphics set to Low for this machine. Change
   it in Settings."), and remembers it. A setting the player picks by name is never changed.
6. **Stored settings.** A stored `high` from before this slice counts as Auto: it was the default, and nothing
   records whether it was chosen. Any other stored setting counts as the player's choice.

## Acceptance

Run on the UHD 770; `<url>` is a server with the build.

1. **Cost.** `node scripts/cost.mjs <url> level=<id> runs=low-floor` (Low at 1280x720, frame-rate limit lifted),
   for all five levels: the worst of the four places is 67 frames a second or more (15 ms: a tenth under a 60 Hz
   beat). `runs=low` (1536x864): the four places average 60 or more on every level.
2. **A whole match.** `node scripts/rate-test.mjs <url> level=<id>` (new): Low under a 60 Hz frame clock, dynamic
   resolution on, 90 s of deathmatch with 9 bots, the player walked along a route through the level. On every
   level: 58 frames a second or more over the match, no 10 s stretch under 45, and the drawn size never under
   1280x720. It reads the pause trace's rate lines.
3. **The look.** `node scripts/look-test.mjs <url>` (new) takes the four places of each level on Low and on High.
   - By eye, once, each point judged on its own and never averaged: the sun's shadows fall where High's do; the
     sky is the same; a sign at 10 m can be read; lamps light the ground under them; Drydock's ground looks wet
     (a sheen, not High's mirror image); edges of containers and roofs do not crawl. The owner looks at the same
     sheets and accepts them or not.
   - By number, from then on: the accepted pictures are kept as numbers (each picture in 4x4 fields, a mean
     colour per field, `scripts/look-ref.json`), and a later run fails when a field is more than 12 % off or
     flat black. A missing shadow, sky or lamp pool fails this.
   - Weathering alone: the same pictures on High before and after change 1 differ by under 6 % per field.
4. **First start.** `node scripts/pick-test.mjs <url>` (new), each case with a named chip handed to the page:
   - empty storage, "Intel(R) UHD Graphics 770": Low before the first match, shown as "Auto (Low)";
   - empty storage, "Apple M1": Medium; a discrete card or no name: High;
   - stored `quality: "medium"`: Medium, and a match that misses its beats for 30 s leaves it Medium;
   - stored `quality: "high"` from an old version, on the UHD 770: Auto, steps to Low in the first match, says so
     once;
   - a second start after any of these picks the same and says nothing (run twice: same result);
   - Auto stepped down, then the player picks High: it stays High.
5. **Failure and half-way states.**
   - The noise texture or a lamp map fails to load: the level still draws (plain surfaces, no lamp light), the
     console names the file, and the match is not held up.
   - The setting is changed in the pause screen during a match, in both directions: the picture follows without
     a reload and `play-test` prints `errors: 0`.
   - A lost WebGL context while the governor changes the setting still ends in the menu's "reload" message.
6. **Nothing else moves.**
   - `cost.mjs` for Medium and High on Drydock, before and after: not slower (within 3 %).
   - Draw distance, rain, smoke and shadows are the same on every setting: `look-test` compares a soldier at
     60 m and a smoke cloud on Low and High and finds both in each.
   - The repo's checks stay green on Low and High: `play-test` on each level, `vram-test`, `trace-test`.
7. **The Mac case** (irontide-zve.7): under a 60 Hz frame clock, a chip slowed so that High misses its beats at
   the floor moves to Medium under Auto within 30 s and then holds 58 or more. Today it stays at about 30.

## Out of this slice

- Windows, older Intel graphics, phones (see the intent).
- Drawing depth first, which cuts a fifth off the worst place with full lighting ([analysis.md](analysis.md)).
  It helps Medium and High on middling machines, not Low. `GAP:` bead.
- A machine with one memory module, which costs built-in graphics a fifth to a quarter. The governor's floor is
  the answer there; it is not measured.

## Plan

Child beads of irontide-qha, in this order: checks first (`cost.mjs` thresholds, `rate-test`, `look-test`,
`pick-test`), then 1, 2, 3, 4, 5 with 6. Each closes on its acceptance point above.
