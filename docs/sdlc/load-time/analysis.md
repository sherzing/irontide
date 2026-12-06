# Load time and size: what was measured, and what another game's write-up offers

2026-12-03 · bead irontide-cme · written for the [intent](intent.md)

## What was measured

Build `5905811`, Ropewalk (the heaviest level), `?auto=dm&bots=9`, headless Chromium on Intel Raptor Lake
graphics under Linux, the server on the same machine, so a download costs next to no time. The scripts are
`scripts/load-test.mjs` and two scratch scripts that are not in the repository yet (a repeat visit, and a
profile of one). Nothing here was measured on the owner's Mac.

| Visit | In the match after | Files | Over the wire |
| --- | --- | --- | --- |
| First, empty browser | 7.5 s | 175 downloaded | 56.8 MB |
| Again, same browser | 4.3 s | 170 from the cache | 0 MB |
| Again, browser closed and started anew | 4.6 s | 170 from the cache | 0 MB |
| Reload | 4.8 s | 170 from the cache | 0 MB |

The five files not from the cache are the page, two pictures that are packed inside the soldier's model, and
the server's `/status` and `/version`.

**The cache works.** The server has sent a tag with every file since 2026-11-25 (commit `2e0f3aa`): a hash of
the file's bytes, with which a browser asks "changed?" and gets a short "no". Code files carry their hash in
their name and are kept for a year; textures, models and skies are kept for a day and used for thirty more
while the browser asks in the background. Nothing in the client goes round it.

**What a first visit downloads:**

| | Ropewalk | Drydock |
| --- | --- | --- |
| Surface textures (2048², AVIF) | 34.3 MB in 40 files | 22.9 MB in 28 |
| Prop textures (1024², AVIF) | 11.2 MB in 70 | 15.1 MB in 89 |
| Sky (4096 × 2048, exact) | 8.1 MB | 6.0 MB |
| Models | 2.6 MB | 3.0 MB |
| Code and fonts | 0.5 MB | 0.5 MB |
| All | 56.8 MB | 47.6 MB |

**Where a repeat visit's 4.6 s go** (a profile of the page; on High it is 4.9 s with the same shares):

| | Seconds |
| --- | --- |
| Textures put on the graphics card | 1.1 |
| The browser's own work outside the game's functions (reading the code, unpacking pictures) | 0.9 |
| Waiting for the 60 shader programs | 0.5 |
| Soldiers' clothes painted in their crew's colours | 0.4 |
| Waiting for something else to finish | 0.4 |
| The weathering noise drawn | 0.3 |
| The sky read, and its light worked out | 0.3 |
| Geometry built, grey copies of five textures, the rest | 0.7 |

**What the code does** (read on 2026-12-03):

- Every setting loads the same 2048² textures, the UHD 770 setting too. A setting changes how they are
  filtered, not their size.
- A texture is unpacked to four bytes a pixel and its smaller copies are made in the page. None is kept packed
  on the graphics card. One level at High holds 2.2 to 3.1 GB there (`docs/product/architecture.md`).
- Going back to a level in the same visit keeps what was built and does again: the upload of every texture, the
  sky (fetched and read anew), the shader programs, the collision world and, alone against bots, the grid.
- Between visits nothing is kept but the browser's cache and the settings.
- The game asks the graphics card for every program's log (`checkShaderErrors` is left on), which waits for the
  program.

## The write-up, point by point

The write-up is a summary of a thread about a browser skating game made with three.js: under 20 MB, 120 frames
a second, phones included.

| What they did | IRONTIDE today | Would it help here |
| --- | --- | --- |
| **Textures packed for the graphics card (KTX2)**: "prevents hitches on load and lowers VRAM" | AVIF: small to download, then unpacked in full | **Yes, the largest single piece.** A packed texture goes onto the card as it is, with its smaller copies made ahead: it takes a quarter of the memory or less, and should take most of the 1.1 s away. The price: the file is larger than AVIF, so a first visit may grow. To be measured on three textures before anything is decided *(inferred from how the format works; not measured here)* |
| **Hardly any textures**, surfaces drawn by one shader | Photographed surfaces: 54 of 57 MB | **In part.** Not the look. But a smaller texture for the settings that cannot show the difference: 1024² on the UHD 770 setting and on Low is a quarter of the bytes to download, unpack and hold |
| **Under 20 MB in all** | 48 to 57 MB a level | The sky is the largest file, 6 to 8 MB, kept exact at 4096 × 2048. A sky to look at and a small one to light by would be about a third of that *(inferred)* |
| **Shaders trimmed and combined**, by agents in a loop | 60 programs, 0.5 s of waiting | **Yes, small.** Not asking for the logs is one line. Fewer programs is work with a check that exists (`load-test` counts them) |
| **Phones on the desk for measuring** | `load-test` (a first visit), `vram-test`, `rate-test` on the UHD 770 PC | **Yes: the first step.** No check measures a repeat visit, and nothing measures the owner's Mac. The game can count what came from the cache itself and say so |
| **One merged mesh for the level, no levels of detail** | Solids merged by material, props drawn as instances: 230 to 365 draw calls a frame on Ropewalk | Done already |
| **A character's parts merged into one mesh** | A soldier is six to seven pieces; nine soldiers cost 1.2 ms of a 16 ms frame on the UHD 770 | Not for loading. **For twenty soldiers, yes**: it is in [the high-rise's](../highrise-level/spec.md) spec as the means if the frame rate needs one |
| **The WebGPU renderer**, shadows by compute shaders | WebGL, with shaders patched by hand | **No.** Every shader and every pass would be written again, for a renderer that not every browser the game is played in has *(from memory, not checked)*. It makes no load shorter |
| **A physics library (Rapier)** | Own collision: boxes on a grid, 223 to 773 a level; a tick with 64 bots costs 0.30 ms | **No, not for speed or size.** Collision costs nothing worth saving, and the library is a megabyte or more to download *(from memory, not looked up)*. It would have to give the same result in the browser and on the server, and every check of the sim rests on today's code. What it offers is slopes and odd shapes: a reason to look again if ramps as fine steps do not do |
| **WebTransport** for the room's messages | WebSocket, text, 20 snapshots a second | **No.** It needs HTTPS and a server part Node does not bring *(from memory, not looked up)*, against "installs without a build". It pays when packets are lost, which no trace has shown yet |
| Toon shading, outlines, SMAA | Its own look; FXAA or MSAA by setting | Not a matter of speed |

## What follows for the slice

In the order of what they give for their work: measure on the owner's machine; stop asking for shader logs;
keep what a page has made (the soldiers' clothes, the noise, the sky) instead of making it again; smaller
textures on the settings that cannot show them; a smaller sky; then packed textures, tried on a few before
all.

## Added 2026-12-04: why files come again on the owner's Mac

Measured there (Brave, a normal window; the lines are in the preview's log, D-129):

| Visit | Downloaded | From the browser's cache |
| --- | --- | --- |
| Two days after the last one | 15.0 MB in 10 files | 170 of 180 files |
| Right after it | 4.1 MB in 8 files | 173 of 181 |
| The next day, a new build | 0.4 MB: the new code | 177 of 179 |
| Right after it | under 0.1 MB | 178 of 179 |
| Another level in the same page | 8.1 MB: its sky | 37 of 70 |

So the tags and the cache do their work, and what comes again are the largest files. That is how the browser's
cache makes room. In Chromium's source (`net/disk_cache/simple/simple_index.cc`, read on 2026-12-04), when the
cache is over 95% of its size, entries are dropped until it is at 90%, in the order of a score:
`sort_value = time_since_last_used` and then `sort_value *= i->second.GetEntrySize() + kEstimatedEntryOverhead`.
Old and large go first: an 8 MB sky leaves sixteen times sooner than a half-megabyte texture of the same age.
The cache is shared by every site the browser visits; on a desktop that is not Windows it is 320 MB by default
and 1.25 GB at most, less on a full disk (`net/disk_cache/cache_util.cc`). One level of this game is 48 to 57 MB.
Brave is built on Chromium; that it keeps this rule was not checked.

What follows: a tag cannot bring back a file the browser has dropped. Two things can. Smaller largest files:
the skies are 6 to 8 MB each and the first to go. And a store of the game's own for a level's files, in the
browser's storage for the site, which the browser does not empty to make room for other sites' files in this
way. Over plain HTTP that store can only be IndexedDB: the cache a page may fill itself, and the right to ask
the browser to keep it, need HTTPS *(from memory, not looked up)*.
