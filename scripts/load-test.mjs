// What a load costs, and whether the game says so truly (docs/sdlc/load-time/spec.md):
//   node scripts/load-test.mjs <url> [level] [Mbit/s]
// Opens the game three ways and prints a line for each: a first visit (a browser that holds nothing), a repeat visit
// (the page opened again in the same browser), and a return (a level the page built before, after another one).
// level: the level behind the menu (default: the game's own). Mbit/s: also slow the download to that rate, 100 ms away.
// Exits 1 when
//   - the count the game shows (client/src/loadcost.js) is wrong on made-up records, or disagrees with what the
//     browser's network record says of the same files;
//   - a first visit downloads more than BUDGET_MB, or more than LATE programs are compiled while the first frame is
//     drawn (each one stops the game until it is compiled; the rest compile behind the loading screen);
//   - a repeat visit downloads again what the browser holds;
//   - asking for the level on screen loads anything, or a load that fails is told as one that ended;
//   - anything is posted to the server's log, the trace being off;
//   - the page logs an error.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { launch } from './browser.mjs';
import { costOf, costLine, fileKind, named, ours } from '../client/src/loadcost.js';

const BUDGET_MB = 60, LATE = 8;                 // the heaviest level, Ropewalk, is 57 MB; a frame compiles 5 programs late
const AGREE = 0.02, SLACK = 30000;              // the game's megabytes and the network record's: within 2%, or 30 KB
const AGAIN_MB = 0.1, KEPT = 0.95;              // a repeat visit: at most this much downloaded, at least this share from the cache
const [base, level = '', mbit = '0'] = process.argv.slice(2);
if (!base) { console.error('usage: node scripts/load-test.mjs <url> [level] [Mbit/s]'); process.exit(1); }
const fails = [];

// ---- the count itself, on records made up here: no browser needed
{
  const full = { transferSize: 1300, encodedBodySize: 1000, decodedBodySize: 4000, responseStatus: 200 }, held = { transferSize: 0, encodedBodySize: 5000, decodedBodySize: 5000, responseStatus: 200 };
  const asked = { transferSize: 280, encodedBodySize: 9000, decodedBodySize: 9000, responseStatus: 304 }, askedOld = { transferSize: 280, encodedBodySize: 9000, decodedBodySize: 9000 };
  const blank = { transferSize: 0, encodedBodySize: 0, decodedBodySize: 0 }, none = {};
  const kinds = [full, held, asked, askedOld, blank, none].map(fileKind).join(' ');
  if (kinds !== 'down cache same same untold untold') fails.push(`made-up records are counted as "${kinds}"`);
  const c = costOf([full, held, held, asked]);
  if (c.files !== 4 || c.down !== 1 || c.cache !== 2 || c.same !== 1 || c.bytes !== 1580) fails.push(`four made-up records add up to ${JSON.stringify(c)}`);
  const line = (o) => costLine({ name: 'Ropewalk', kind: 'level', seconds: 4.26, ...o });
  const want = [
    [line(costOf([held, held])), "Ropewalk loaded in 4.3 s · 0 MB downloaded · 2 of 2 files from this browser's cache"],
    [line({ ...costOf([full]), kind: 'page' }), "Ropewalk loaded in 4.3 s from opening the page · under 0.1 MB downloaded · 0 of 1 files from this browser's cache"],
    [line({ ...costOf([held]), kind: 'return' }), "Ropewalk back in 4.3 s · 0 MB downloaded · 1 of 1 files from this browser's cache"],
    [line(costOf([blank, none])), 'Ropewalk loaded in 4.3 s · this browser does not tell what it downloaded'],      // a browser that does not tell: seconds, and no number made up
    [line(costOf([])), 'Ropewalk loaded in 4.3 s · this browser does not tell what it downloaded'],
    [line({ ...costOf([]), failed: true }), 'Ropewalk did not load: it failed after 4.3 s'],
  ];
  for (const [got, text] of want) if (got !== text) fails.push(`the line reads "${got}", not "${text}"`);
  const n = named([{ ...full, name: 'http://h:1/' }, { ...full, transferSize: 31000, name: 'http://h:1/assets/tex/a.avif' }, { ...full, transferSize: 2500000, name: 'http://h:1/assets/hdri/big.sky' }, { ...held, name: 'http://h:1/assets/tex/b.avif' }, { ...blank, name: 'http://h:1/assets/tex/c.avif', initiatorType: 'fetch', duration: 12.4 }]);
  if (n.largest.join('; ') !== 'big.sky 2.50 MB; a.avif 0.03 MB' || n.notTold.join('; ') !== 'c.avif (fetch, 12 ms)') fails.push(`the files worth naming come out as ${JSON.stringify(n)}`);
  if (!ours('http://h:1/assets/tex/a.avif', 'http://h:1') || ours('http://h:1/status', 'http://h:1') || ours('blob:http://h:1/x', 'http://h:1') || ours('http://else/assets/a', 'http://h:1')) fails.push('the page\'s own files are told apart wrongly');
}

// ---- the browser, with a profile on disk: a browser without one (a private window) keeps large files out of its cache
const profile = mkdtempSync(join(tmpdir(), 'irontide-load-'));
const { browser, page, errors } = await launch({ profile });
const cdp = await page.context().newCDPSession(page);
await cdp.send('Network.enable');
if (+mbit > 0) await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 100, downloadThroughput: (+mbit * 1e6) / 8, uploadThroughput: 1e6 });
const origin = new URL(base).origin;
let files = new Map(), posts = 0;
cdp.on('Network.requestWillBeSent', (e) => { if (new URL(e.request.url).pathname === '/trace') posts++; });
cdp.on('Network.requestWillBeSent', (e) => files.set(e.requestId, { url: e.request.url, path: new URL(e.request.url).pathname, at: e.wallTime * 1000 }));
cdp.on('Network.requestServedFromCache', (e) => { const f = files.get(e.requestId); if (f) f.cached = true; });
cdp.on('Network.responseReceived', (e) => { const f = files.get(e.requestId); if (f) { f.packed = e.response.headers['content-encoding'] || e.response.headers['Content-Encoding'] || ''; if (e.response.fromDiskCache || e.response.fromPrefetchCache) f.cached = true; } });
cdp.on('Network.loadingFinished', (e) => { const f = files.get(e.requestId); if (f) f.bytes = e.encodedDataLength; });

const kind = (p) => (p.includes('/hdri/') ? 'sky' : p.includes('/tex/') ? 'surface textures' : p.includes('/models/') ? (/\.(gltf|glb|bin)$/.test(p) ? 'models' : 'prop textures') : p.endsWith('.js') ? 'code' : p.endsWith('.woff2') ? 'fonts' : 'page');
const mb = (n) => (n / 1e6).toFixed(2) + ' MB';
const shown = () => page.waitForFunction(() => !document.querySelector('#menu').classList.contains('hidden') && document.querySelector('#loading').classList.contains('hidden'));
/** The game's last load, and what the network record says of the files asked for until it ended. */
async function told(label) {
  const s = await page.evaluate(() => ({ load: window.__irontide.loads.at(-1), origin: performance.timeOrigin, corner: document.querySelector('#loadCost').textContent, pause: document.querySelector('#pause [data-load]').textContent }));
  const net = [...files.values()].filter((f) => f.bytes != null && ours(f.url, origin) && f.at <= s.origin + s.load.at + 50), bytes = net.reduce((n, f) => n + f.bytes, 0), cached = net.filter((f) => f.cached).length;
  const l = s.load;
  console.log(`${label}: ${l.text}`);
  console.log(`  ${''.padEnd(label.length - 2)}the network record: ${net.length} files, ${mb(bytes)}, ${cached} from the cache`);
  if (Math.abs(l.bytes - bytes) > Math.max(SLACK, bytes * AGREE)) fails.push(`${label}: the game states ${mb(l.bytes)}, the network record ${mb(bytes)}`);
  if (l.cache !== cached) fails.push(`${label}: the game states ${l.cache} files from the cache, the network record ${cached}`);
  if (l.untold) fails.push(`${label}: ${l.untold} files this browser did not tell of`);
  const down = net.filter((f) => !f.cached && f.bytes > 2000);
  if (l.cache && down.length && down.length <= 12) console.log(`  ${''.padEnd(label.length - 2)}downloaded: ${down.map((f) => `${f.path.split('/').pop()} ${mb(f.bytes)}`).join(', ')}`);
  if (s.corner !== l.text || s.pause !== l.text) fails.push(`${label}: the menu's corner reads "${s.corner}" and the pause screen "${s.pause}", not the line`);
  return { ...s, net, bytes, cached };
}

// a first visit: this browser holds nothing
const url = `${base.replace(/\/$/, '')}/${level ? '?level=' + level : ''}`;
const t0 = Date.now();
await page.goto(url); await shown();
const seconds = (Date.now() - t0) / 1000;
const first = await told('first visit ');
await page.waitForTimeout(1000);                                         // fonts the canvas asks for late
const got = [...files.values()].filter((f) => f.bytes != null), total = got.reduce((n, f) => n + f.bytes, 0), by = {};
for (const f of got) { const k = kind(f.path); by[k] ||= { n: 0, bytes: 0 }; by[k].n++; by[k].bytes += f.bytes; }
const state = await page.evaluate(() => ({ level: document.querySelector('#tbLevel').textContent, marks: performance.getEntriesByType('measure').map((m) => [m.name, Math.round(m.duration)]), stats: window.__irontide.engine.stats }));
console.log(`  ${state.level}: the menu after ${seconds.toFixed(1)} s${+mbit ? ` at ${mbit} Mbit/s` : ''} · ${got.length} files, ${mb(total)}`);
for (const [k, v] of Object.entries(by).sort((a, b) => b[1].bytes - a[1].bytes)) console.log(`    ${k.padEnd(18)} ${String(v.n).padStart(4)} files ${mb(v.bytes).padStart(9)}`);
console.log('    largest: ' + got.sort((a, b) => b.bytes - a.bytes).slice(0, 5).map((f) => `${f.path.split('/').pop()} ${mb(f.bytes)}${f.packed ? ' (' + f.packed + ')' : ''}`).join(', '));
console.log('    ' + state.marks.map(([name, ms]) => `${name} ${(ms / 1000).toFixed(1)} s`).join(' · '));
const late = state.stats.late || [];
console.log(`    shader programs: ${state.stats.programs}, compiled while drawing: ${late.length}${late.length ? ' (' + [...new Set(late)].join(', ') + ')' : ''}`);
if (first.load.kind !== 'page' || first.load.failed) fails.push(`the first load is told as "${first.load.kind}"${first.load.failed ? ', failed' : ''}`);
if (first.load.cache) fails.push(`a first visit states ${first.load.cache} files from the cache`);
if (!/\.sky \d+\.\d\d MB$/.test(first.load.largest?.[0] || '') || first.load.largest.length !== 8) fails.push(`the largest files of a first visit are named as ${JSON.stringify(first.load.largest)}`);
if (total > BUDGET_MB * 1e6) fails.push(`the download is over ${BUDGET_MB} MB`);
if (late.length > LATE) fails.push(`${late.length} programs were compiled while drawing (${LATE} allowed)`);

// a repeat visit: the same browser opens the page again
await page.goto('about:blank'); files = new Map();
await page.goto(url); await shown();
const again = await told('repeat visit');
if (again.load.bytes > AGAIN_MB * 1e6) fails.push(`a repeat visit downloads ${mb(again.load.bytes)}`);
if (again.load.cache < again.load.files * KEPT) fails.push(`a repeat visit takes ${again.load.cache} of ${again.load.files} files from the cache`);

// a return: another level, then back
const here = first.load.level, other = here === 'drydock' ? 'ropewalk' : 'drydock';
const go = (id) => page.evaluate((l) => window.__irontide.ensureLevel(l).then(() => true, (e) => String(e?.message || e)), id);
files = new Map(); await go(other); await told(`then ${other}`.padEnd(12));
files = new Map(); await go(here); const back = await told('return      ');
if (back.load.kind !== 'return' || back.load.level !== here) fails.push(`the way back is told as "${back.load.kind}" of ${back.load.level}`);
const count = () => page.evaluate(() => window.__irontide.loads.length), before = await count();
for (let i = 0; i < 3; i++) await go(here);                              // the level on screen: nothing to load, nothing to tell
if (await count() !== before) fails.push(`asking for the level on screen added ${await count() - before} lines`);
if (await page.evaluate(() => !document.querySelector('#loading').classList.contains('hidden'))) fails.push('asking for the level on screen showed the loading screen');

// a load that fails: the sky of a third level cannot be fetched
const third = ['breakers', 'crosswind', 'ropewalk', 'drydock'].find((id) => id !== here && id !== other);
const seen = errors.length;
await page.route('**/*.sky', (r) => r.abort());
const failed = await go(third), bad = await page.evaluate(() => window.__irontide.loads.at(-1));
await page.unroute('**/*.sky');
errors.length = seen;                                                    // the browser's own complaint about the file it was refused
if (failed === true || !bad.failed || !/did not load: it failed after/.test(bad.text)) fails.push(`a level whose sky cannot be fetched is told as "${bad.text}"`);
console.log(`a failed load: ${bad.text}`);
const ok = await go(here), after = await page.evaluate(() => window.__irontide.loads.at(-1));
if (ok !== true || after.failed || after.level !== here || after === bad) fails.push(`after a failed load the level asked for next is not loaded: "${after.text}"`);
if (await page.evaluate(() => !document.querySelector('#loading').classList.contains('hidden'))) fails.push('after a failed load the loading screen stays');
console.log(`and after it: ${after.text}`);

if (posts) fails.push(`with the trace off, ${posts} posts went to the server's log`);
console.log('errors:', errors.length);
await browser.close();
rmSync(profile, { recursive: true, force: true });
if (errors.length) fails.push('the page logged an error');
if (fails.length) { console.error('FAILED: ' + fails.join('; ')); process.exit(1); }
