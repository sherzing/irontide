# Load time: spec

status: draft 2026-12-03, written after the grill's one round (D-127). Stage 1 is built on the owner's word
("can you start meassuring to have real numbers"); the bars of stages 2 to 5 are set once its numbers are in ·
bead irontide-cme · the [intent](intent.md) · the facts: [analysis](analysis.md)

## Words

- **First visit** — a level opened by a browser that holds none of its files.
- **Repeat visit** — the page opened again by a browser that holds them.
- **Return** — a level opened again by a page that has built it before, in the same visit.
- **Load cost** — what one load took: the seconds, the megabytes downloaded, and for the files how many were
  downloaded, how many came from the browser's cache, and how many were asked about and had not changed.

## What changes

1. **The load cost** (stage 1). Each time the loading screen shows, the page measures the load behind it:
   - the seconds: for the first load of a page from the moment the page was asked for, so that the code and
     the menu count; for every later one from the loading screen showing to its going;
   - the files and bytes, from the browser's own record of each file it fetched for the page. A file that cost
     no bytes on the wire came from the cache. A file the server answered with "not changed" is counted
     apart. Where a browser does not tell, the line says so and gives no number;
   - its kind: the page's first load, a level this page has not built, or a return.

   It is shown in the menu's corner, under the build, and on the pause screen, to everybody. With the trace
   on, each load is a line in the log of the server that served the page, with the setting, the graphics chip
   and where the seconds went (the level built, shaders and textures to the graphics card, the first frames).
2. **`load-test` measures all three**: a first visit, a repeat visit and a return, on one level, and prints a
   line for each. It fails when the page's own count and what the browser's network record says differ.
3. **Bars from numbers** (after stage 1). The table below is filled in from the owner's Mac, the PC with the
   UHD Graphics 770 and this project's machine, and the bars are written beside it.
4. **Cheap first** (stage 2). The game stops asking the graphics card for every shader program's log. What a
   page has made once it keeps for the visit: the soldiers' clothes in their crews' colours, the weathering
   noise, a sky it has read.
5. **Half-size textures** (stage 3) on the UHD 770 setting and on Low; High and Ultra keep today's. A smaller
   sky: one to look at and a small one to light by.
6. **Packed textures, tried on three** (stage 4): the file's size, the time to the graphics card, the memory
   held and a picture beside today's go to the owner, who decides.
7. **A return within a second** (stage 5). A level left behind stays on the graphics card while the card has
   room for two, which stages 3 and 4 decide; D-54 freed it because six levels at High were 10 GB.

Code, stage 1: a new `client/src/loadcost.js` (the count, no browser needed to test it); `loadLevel` in
`client/src/main.js`; a line kind `load` in `client/src/trace.js`; `client/index.html` for the two places it
shows; `scripts/load-test.mjs`, `scripts/trace-test.mjs`.

## The numbers

Ropewalk, the heaviest level. Seconds until the level is on screen; megabytes over the wire. Measured on
2026-12-03 by `load-test` in a headless browser with a profile on disk, build `0d210fe`.

| Machine, setting | First visit | Repeat visit | Return |
| --- | --- | --- | --- |
| This project's machine (Intel Raptor Lake-P), Auto | 6.9 s, 56.8 MB | 4.2 s, under 0.1 MB | 1.2 s, 0 MB |
| PC with the UHD Graphics 770, Auto, over the local network | 6.3 s, 57.3 MB | 4.0 s, under 0.1 MB | 1.1 s, 0 MB |
| The owner's Mac (M5), in their browser, Drydock, High | not measured: the browser held most files | 1.8 to 2.0 s, under 0.1 to 0.4 MB; two days after a visit 2.2 s with 15.0 MB | 0.4 s, 0 MB |

Stage 1 also showed, on this project's machine: a second level in the same page (Drydock after Ropewalk) takes
2.1 s and 18.9 MB, because the levels share textures; and a browser that keeps no profile on disk, as a private
window does, downloads 13.5 MB of Ropewalk again on a repeat visit and the 8 MB sky on every return.

Drydock on the same two machines: 6.1 and 5.4 s, 3.5 and 3.3 s, 0.9 and 1.0 s.

**The Mac, 2026-12-04** (D-129). The page's own work is short there: 1.8 s from asking for the page to the menu,
0.7 s of it shaders and textures. But the browser held 170 and then 173 of the level's files and still
downloaded 15.0 MB and 4.1 MB. On that machine the wait is the download, and it is long when the Mac is away
from home. What comes again are the largest files: opened right after a visit, nothing; another level, its
8.1 MB sky though 37 smaller files of it were held; two days after a visit, 15.0 MB in ten files.

Bars, until the table says otherwise: a repeat visit in half of today's seconds; a return within one second;
a first visit to the heaviest level under 40 MB on High and under 25 MB on the UHD 770 setting and on Low.

## Acceptance, stage 1

1. **`node scripts/load-test.mjs <url> ropewalk` exits 0** and prints three lines: first visit, repeat visit,
   return. For each, the megabytes the page states are within 2% of the network record's, and the number of
   files from the cache is the same. The first visit states no file from the cache; the repeat visit states
   less than 0.1 MB downloaded and at least 95% of its files from the cache.
2. **Nothing twice.** Asking for the level that is on screen shows no loading screen and adds no line: the
   check asks three times and counts one.
3. **A browser that does not tell.** With the browser's record of sizes taken away, the line gives the seconds
   and says that this browser does not tell the sizes; it states no megabytes and no files. `load-test` checks
   this on the count itself, with records that carry no sizes.
4. **A load that fails.** A level whose file cannot be fetched leaves no line that reads as a load done: the
   line says after how many seconds it failed, and the menu says what it says today.
5. **`node scripts/trace-test.mjs <url>` prints `trace ok`**, with one `load` line posted that names the level,
   the seconds and the megabytes, and is no longer than the 400 characters a server keeps.
6. **The trace off**: no load line is posted; the menu's corner and the pause screen still show the cost.
7. **The browser.** `play-test` on Ropewalk and Drydock prints `errors: 0`; the menu's and the pause screen's
   pictures are opened and show the line. `vram-test` prints `vram ok`: measuring holds nothing on the card.
8. **Measuring costs nothing in a match**: the count runs when a load ends, never in a frame.
9. **The owner opens Ropewalk twice on the Mac** from the preview and reads two lines in the menu's corner.
   With the trace on, the same lines are in the preview's log, and the table above gets its row.

## Not in this slice

A new renderer, a physics library, another way to carry a room's messages ([analysis](analysis.md)). Keeping
files in the browser beyond its own cache (a service worker): the cache works, and a second store would have
to be emptied by hand after every release. The frame rate in a match.
