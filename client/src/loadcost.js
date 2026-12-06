// What a load cost (docs/sdlc/load-time/spec.md): the seconds, and from the browser's own record of every file it
// fetched for the page (Resource Timing) the bytes that came over the wire and the files it took from its cache.
// Shown in the menu's corner and on the pause screen; with the trace on, a line in the server's log (trace.js).
// The count itself needs no browser: scripts/load-test.mjs runs it on records it makes up.

const KEPT = 4000;                              // records kept to count from: a level is some 170 files
const API = new Set(['/status', '/version', '/trace']);      // the server's answers are not part of a load

/** Is this a file of the page: fetched over HTTP from where the page came from, and not one of the server's answers. */
export function ours(name, origin) {
  try { const u = new URL(name); return (u.protocol === 'http:' || u.protocol === 'https:') && u.origin === origin && !API.has(u.pathname); } catch { return false; }
}

/** How one record counts: 'down' (it came over the wire), 'cache' (the browser had it and did not ask), 'same' (the
 *  browser asked and the server said "not changed": only the answer's head came), 'untold' (this browser does not say). */
export function fileKind(e) {
  const wire = e.transferSize, body = Math.max(e.encodedBodySize || 0, e.decodedBodySize || 0);
  if (!Number.isFinite(wire)) return 'untold';
  if (e.responseStatus === 304) return 'same';
  if (wire === 0) return body > 0 || e.deliveryType === 'cache' ? 'cache' : 'untold';
  if (e.responseStatus == null && (e.encodedBodySize || 0) > wire) return 'same';      // a browser that names no status: less came than the file holds
  return 'down';
}

/** The cost of the files in `records`: how many of each kind, and the bytes over the wire (the answers' heads included). */
export function costOf(records) {
  const c = { files: 0, down: 0, cache: 0, same: 0, untold: 0, bytes: 0 };
  for (const e of records) { const k = fileKind(e); c.files++; c[k]++; if (k === 'down' || k === 'same') c.bytes += e.transferSize; }
  return c;
}

/** The files worth naming in a log: the largest that came over the wire (from 20 KB: a page that was only asked about
 *  is no download), and those the browser did not tell of. */
export function named(records, most = 8) {
  const file = (e) => { try { return decodeURIComponent(new URL(e.name).pathname.split('/').pop()) || 'the page'; } catch { return '?'; } };
  const largest = records.filter((e) => fileKind(e) === 'down' && e.transferSize >= 20000).sort((a, b) => b.transferSize - a.transferSize).slice(0, most).map((e) => `${file(e)} ${(e.transferSize / 1e6).toFixed(2)} MB`);
  const notTold = records.filter((e) => fileKind(e) === 'untold').slice(0, most)
    .map((e) => `${file(e)} (${e.initiatorType || 'unknown kind'}, ${Math.round(e.duration || 0)} ms${e.responseStatus != null ? `, status ${e.responseStatus}` : ''}${e.deliveryType ? `, ${e.deliveryType}` : ''})`);
  return { largest, notTold };
}

/** The line a player reads. kind: 'page' (the first load of a page, counted from when the page was asked for),
 *  'level' (a level this page had not built), 'return' (one it had). failed: the load did not end. */
export function costLine({ name, kind, seconds, failed, files, cache, same, untold, bytes }) {
  const s = `${seconds.toFixed(1)} s`;
  if (failed) return `${name} did not load: it failed after ${s}`;
  const head = kind === 'return' ? `${name} back in ${s}` : `${name} loaded in ${s}${kind === 'page' ? ' from opening the page' : ''}`;
  if (!files || untold === files) return `${head} · this browser does not tell what it downloaded`;
  const mb = bytes / 1e6, told = files - untold;
  return `${head} · ${bytes === 0 ? '0' : mb < 0.05 ? 'under 0.1' : mb.toFixed(1)} MB downloaded · ${cache} of ${told} files from this browser's cache`
    + (same ? ` · ${same} asked and not changed` : '') + (untold ? ` · ${untold} not told` : '');
}

/** Keeps the browser's records as they come, and counts the ones of a stretch of time. */
export class LoadCost {
  constructor(perf = globalThis.performance, origin = globalThis.location?.origin, Observer = globalThis.PerformanceObserver) {
    this.perf = perf; this.origin = origin; this.seen = []; this.obs = null;
    try { this.obs = new Observer((l) => this.take(l.getEntries())); this.obs.observe({ type: 'resource', buffered: true }); } catch { /* this browser keeps no record: the seconds are still told */ }
  }
  take(list) {
    for (const e of list) this.seen.push({ name: e.name, startTime: e.startTime, duration: e.duration, initiatorType: e.initiatorType, transferSize: e.transferSize, encodedBodySize: e.encodedBodySize, decodedBodySize: e.decodedBodySize, responseStatus: e.responseStatus, deliveryType: e.deliveryType });
    if (this.seen.length > KEPT) this.seen.splice(0, this.seen.length - KEPT);
  }
  /** The cost of the page's files asked for between `from` and `to` (ms on the page's clock), with the files worth naming. page: the page itself counts too. */
  between(from, to, page = false) {
    try { if (this.obs) this.take(this.obs.takeRecords()); } catch { /* nothing waiting */ }
    const records = this.seen.filter((e) => e.startTime >= from && e.startTime <= to && ours(e.name, this.origin));
    if (page) { try { const nav = this.perf.getEntriesByType('navigation')[0]; if (nav) records.push(nav); } catch { /* no record of the page */ } }
    return { ...costOf(records), ...named(records) };
  }
}
