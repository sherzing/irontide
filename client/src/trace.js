// The trace: catches the moments a match stops for a moment and says where the time went, and keeps a record of the
// player's shots (shotlog.js). On with the option "Trace pauses and shots" or ?trace=1 (kept like any setting).
//   - A frame that comes more than LATE ms after the one before is a pause. The trace says how long each part of the
//     frame before took (laps: the sim, the soldiers, drawing ...), what changed in it (shaders compiled, textures
//     uploaded, the resolution stepped, memory freed) and the browser's long tasks (Chrome only). What the laps do not
//     cover went outside the game's code: the browser, the graphics driver, the system.
//   - The pause screen opening because the mouse was let go. A page is not told why a browser lets go, so the line says
//     what the page saw around that moment: the keys and buttons of the AROUND ms before and the AFTER ms after, what
//     was held, whether the window lost focus or the tab was hidden. Esc pressed on purpose leaves a line too: next to
//     it, the one nobody asked for shows what is different.
//   - The browser told to close or leave the page in a match (main.js makes it ask first): what was held. A key the
//     browser keeps to itself, as Ctrl+W, never reaches the page, so the held keys are all such a line can name.
//   - In multiplayer, a wait of more than DRY ms for a snapshot: the frames go on but the others stand still.
//   - The graphics driver taking the game's drawing away (WebGL context lost) and giving it back.
//   - Quietly, without a note on screen: at each match start the way of shooting it is played by (easy or real), how
//     many levels the page keeps built and how many textures and meshes are on the graphics card, and every RATE s
//     the frame rate and the slowest frame (sluggish).
//   - Every shot: where from, what it did, where the soldier nearest the aim stood, and why it passed him (shotlog.js).
//   - Quietly: what each load of a level cost (loadcost.js): the seconds and where they went, the megabytes downloaded,
//     the files taken from the browser's cache.
// Each event (but the quiet ones) shows for a few seconds under the frame-rate readout's place, and all go to the
// server that served the page (POST /trace, server/index.js), which writes them to its log. A line about a moment in
// a match ends with where the player stood and looked.
import { gpuName } from './perf.js';
import { inputName } from './binds.js';
import { wayOf, wayWords } from './shooting.js';

const AROUND = 1500;    // ms before the mouse is let go from which a key, a button or a change of the window is named
const AFTER = 700;      // ms the line waits for what follows: a key coming up, the window losing focus
const SEEN = 40;        // keys, buttons and changes of the window kept to look back on
const NAMED = [6, 3];   // of those, how many a line names before and after: the server keeps 400 characters of a line
const ESC = inputName('Escape'), UNFOCUS = 'the window lost focus', HID = 'the tab was hidden', LEAVE = 'the browser was told to close or leave the page';
const LATE = 80;        // ms between two frames from which a frame is a pause (at 60 a second a frame is 16.7)
const DRY = 250;        // ms without a snapshot from which multiplayer counts as stalled
const WARM = 4;         // s after a match starts that are marked: a level's first frames compile shaders
const SEND = 10;        // s between two posts to the server
const SOON = 1.1;       // s between two posts while FULL events or more wait: shots come faster than one post in 10 s takes
const FULL = 30, POST = 40, BYTES = 12000;      // events from which a post goes out early; events and characters a post holds at most (the server takes 40 and 16 KB)
const QUEUE = 240;      // events that wait for a post at most: the rest is dropped
const KEEP = 100;       // events kept in the page (window.__irontide.trace.log)
const SHOTS = 300;      // shots kept in the page (window.__irontide.trace.shots)
const PLACED = new Set(['frame', 'rate', 'net', 'pause', 'gpu', 'leave']);      // lines that end with where the player stood
const RATE = 10;        // s between two frame-rate summaries

const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100;
const ago = (ms) => `${(Math.abs(ms) / 1000).toFixed(2)} s`;

export class Trace {
  /** where(): what is being played, e.g. { level: 'ropewalk', mode: 'quick', online: false, kept: 2, match: <transport>, at: '1,0,2 looking 90°/0°' }:
   *  kept is the number of levels the page holds built, match changes with every new match, at is where the player stands. */
  constructor(engine, where) {
    this.engine = engine; this.where = where; this.on = false; this.onRate = null;      // onRate(): a frame-rate line was written
    this.log = []; this.shots = []; this.unsent = []; this.sid = Math.random().toString(36).slice(2, 8); this.sentT = 0; this.told = false;
    this.cur = {}; this.lapAt = 0; this.last = 0; this.t0 = 0; this.playing = false; this.state = null; this.match = null;
    this.hidden = false; this.escAt = -1e9; this.snapAt = 0; this.tasks = [];
    this.rateAt = 0; this.frames = 0; this.worst = 0; this.missed = 0; this.fps = 0;
    const cv = engine.renderer.domElement;
    cv.addEventListener('webglcontextlost', () => {
      if (!this.on) return;
      this.add('gpu', `the graphics driver took the drawing away (WebGL context lost)${this.fps ? `; the last ${RATE} s ran at ${Math.round(this.fps)} frames a second` : ''} | ${this.memory(this.measure())}`, {});
      this.send();                                                         // the page may not live to the next post
    });
    cv.addEventListener('webglcontextrestored', () => { if (this.on) this.add('gpu', 'the graphics driver gave the drawing back (WebGL context restored)', {}); });
    try {
      new PerformanceObserver((l) => { for (const e of l.getEntries()) this.tasks.push([e.startTime, e.duration]); if (this.tasks.length > 40) this.tasks.splice(0, this.tasks.length - 40); }).observe({ type: 'longtask' });
    } catch { /* Safari and Firefox have no long tasks: the laps still tell */ }
    // What the page sees of keys, buttons and its window, to look back on when the mouse is let go. Kept in the page;
    // only what lies around such a moment goes into its line. What is typed into a field is never kept.
    this.seen = []; this.down = new Set(); this.wasDown = []; this.lockAt = 0; this.pend = null;
    // run: what comes a hundred times in a row (a window dragged larger, a wheel rolled) is one entry, its text the latest.
    const see = this.see = (what, run = what) => {
      const now = performance.now(), l = this.seen[this.seen.length - 1];
      if (l && l[2] === run && now - l[0] < 500) { l[0] = now; l[1] = what; return; }
      this.seen.push([now, what, run]); if (this.seen.length > SEEN) this.seen.shift();
    };
    const input = (name, up) => { if (up) this.down.delete(name); else this.down.add(name); see(`${name} ${up ? 'up' : 'down'}`); };
    const key = (e, up) => {
      if (e.repeat || e.target?.matches?.('input, textarea')) return;
      if (!up && e.code === 'Escape') this.escAt = performance.now();
      input(inputName(e.code || e.key || 'a key'), up);
    };
    addEventListener('keydown', (e) => key(e, false), true); addEventListener('keyup', (e) => key(e, true), true);
    addEventListener('mousedown', (e) => input(inputName('Mouse' + e.button), false), true); addEventListener('mouseup', (e) => input(inputName('Mouse' + e.button), true), true);
    addEventListener('blur', () => { this.wasDown = [...this.down]; this.down.clear(); see(UNFOCUS); });      // their release goes to another window
    addEventListener('focus', () => see('the window has focus again'));
    addEventListener('visibilitychange', () => { if (document.hidden) this.hidden = true; see(document.hidden ? HID : 'the tab is shown again'); });
    // A change of size says what it was and is: a window resized, a page zoomed (its pixel ratio changes too) and a size
    // that is the same again (a window that only lost and got its place) are three different things.
    const dims = () => [innerWidth, innerHeight, devicePixelRatio], px = (s) => `${s[0]}x${s[1]}`;
    let size = dims(), sizeAt = -1e9, from = size;
    addEventListener('resize', () => {
      const now = performance.now(), d = dims();
      if (now - sizeAt > 500) from = size;                                  // a drag is one change, from where it began
      size = d; sizeAt = now;
      see(from[2] !== d[2] ? `the page's zoom or screen changed: ${px(from)} at ${r2(from[2])} -> ${px(d)} at ${r2(d[2])}`
        : from[0] === d[0] && from[1] === d[1] ? `the window changed its size: ${px(d)}, as it was` : `the window changed its size: ${px(from)} -> ${px(d)}`, 'size');
    });
    addEventListener('wheel', (e) => see(`wheel rolled${e.ctrlKey ? ' with Ctrl' : ''}`, 'wheel'), { capture: true, passive: true });
    document.addEventListener('fullscreenchange', () => see(document.fullscreenElement ? 'full screen began' : 'full screen ended'));
    document.addEventListener('pointerlockerror', () => see('the browser refused to hold the mouse'));
    document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) this.lockAt = performance.now(); });
    addEventListener('pagehide', () => { this.pend?.(); this.send(true); });
    this.el = document.createElement('div'); this.el.id = 'trace'; this.el.className = 'hidden'; document.body.appendChild(this.el);
  }
  show(on) { this.on = on; if (!on) this.el.classList.add('hidden'); }

  /** First thing in a frame, with the time requestAnimationFrame hands over. playing: a match is on screen. */
  frame(now, playing) {
    const gap = this.last ? now - this.last : 0, s = this.measure();
    if (playing && !this.playing) {                                         // a match starts, or goes on after the pause screen
      const w = this.where();
      if (w.match !== this.match) {
        this.match = w.match; this.t0 = now;
        if (this.on) this.add('match', `match starts | ${wayWords(w.way)} | ${w.kept} level${w.kept === 1 ? '' : 's'} kept built | ${this.memory(s)} | preset ${this.engine.qualityName}`, { way: wayOf(w.way), kept: w.kept, textures: s.textures, geos: s.geos }, 0, true);      // the way of shooting first: a trace is read by it
      }
      this.snapAt = 0; this.state = s; this.rateAt = now; this.frames = 0; this.worst = 0; this.missed = 0;
    } else if (this.on && playing && gap > LATE && !this.hidden) this.slow(now, gap, s);
    if (playing) {
      if (this.hidden || gap > 1000) { this.rateAt = now; this.frames = 0; this.worst = 0; this.missed = 0; }   // a hidden tab draws nothing: not slow
      else { this.frames++; this.worst = Math.max(this.worst, gap); if (gap > this.engine.gov.beat * 1400) this.missed++; }      // missed: frames that came a beat late or more, as the governor counts them
      if (now - this.rateAt >= RATE * 1000) this.rate(now, s);
    }
    this.playing = playing; this.last = now; this.hidden = document.hidden; this.state = s;
    this.cur = {}; this.lapAt = performance.now();
    if (this.unsent.length && now - this.sentT > (this.unsent.length >= FULL ? SOON : SEND) * 1000) this.send();
  }
  /** The time since the last lap (or the frame's start) went to `name`. A late frame is judged by the laps of the frame before it. */
  lap(name) { const t = performance.now(); this.cur[name] = (this.cur[name] || 0) + t - this.lapAt; this.lapAt = t; }
  /** A snapshot arrived (multiplayer). */
  snap(now) {
    const wait = this.snapAt ? now - this.snapAt : 0; this.snapAt = now;
    if (this.on && this.playing && this.where().online && wait > DRY && !this.hidden && !document.hidden) this.add('net', `no snapshot for ${Math.round(wait)} ms (ping ${this.where().ping ?? '?'} ms)`, { wait: Math.round(wait) });
  }
  /** The game showed its pause screen because the mouse was let go. Its line waits AFTER ms: what follows tells as much as what came before. */
  paused() {
    if (!this.on || !this.playing) return;
    const at = performance.now(), t = (at - this.t0) / 1000;
    const unfocused = this.seen.some(([ts, w]) => w === UNFOCUS && at - ts < AROUND);
    const held = this.down.size ? [...this.down] : unfocused ? this.wasDown : [];
    const was = { focus: document.hasFocus(), hidden: document.hidden, locked: this.lockAt ? Math.round((at - this.lockAt) / 1000) : null };
    this.pend?.();                                                          // two in a row: the first is written now
    const write = () => { this.pend = null; this.cause(at, t, held, was); }, timer = setTimeout(write, AFTER);
    this.pend = () => { clearTimeout(timer); write(); };
  }
  /** The browser was told to close or leave the page while a match is on. The key that told it (Ctrl+W) is the browser's and was never shown to the page: the line has what was held and what came before. */
  leaving() {
    const at = performance.now(), held = [...this.down];
    const before = this.seen.filter(([ts]) => ts >= at - AROUND && ts <= at).slice(-NAMED[0]).map(([ts, w]) => `${w} ${ago(at - ts)}`);
    this.see(LEAVE);
    if (!this.on) return;
    this.add('leave', [LEAVE, `before: ${before.join(', ') || `nothing in ${AROUND / 1000} s`}`, held.length ? `held: ${held.join(', ')}` : 'nothing held'].join(' | '),
      { before, held, note: `${LEAVE}${held.length ? ` (held: ${held.join(', ')})` : ''}` });
    this.send();                                                           // the page may not live to the next post
  }
  /** The line for a mouse let go at `at`: what the page saw around it, and the one reading it can be sure of. */
  cause(at, t, held, was) {
    const secs = (ms) => `${(Math.abs(ms) / 1000).toFixed(2)} s`, near = this.seen.filter(([ts]) => ts >= at - AROUND && ts <= at + AFTER);
    const before = near.filter(([ts]) => ts <= at).slice(-NAMED[0]).map(([ts, w]) => `${w} ${secs(at - ts)}`);
    const after = near.filter(([ts]) => ts > at).slice(0, NAMED[1]).map(([ts, w]) => `${w} ${secs(ts - at)}`);
    const has = (w, later) => near.some(([ts, x]) => x === w && (!later || ts > at));
    const esc = at >= this.escAt && at - this.escAt < 400, hidden = was.hidden || has(HID), unfocused = !was.focus || has(UNFOCUS);
    const why = esc ? 'Esc was pressed' : has(`${ESC} up`, true) ? 'Esc came up right after, and its press never reached the page'
      : hidden ? HID : unfocused ? UNFOCUS : 'the page saw no cause';
    const text = [`pause screen: the mouse was let go: ${why}`, `before: ${before.join(', ') || `nothing in ${AROUND / 1000} s`}`, `after: ${after.join(', ') || `nothing in ${AFTER / 1000} s`}`,
      held.length ? `held: ${held.join(', ')}` : '', was.locked != null ? `the mouse had been held for ${was.locked} s` : ''].filter(Boolean).join(' | ');
    this.add('pause', text, { esc, why, before, after, held, focus: was.focus && !has(UNFOCUS), hidden, note: `the mouse was let go: ${why}` }, t);
  }

  /** A level was loaded (loadLevel in main.js): what it cost (loadcost.js) and where its seconds went. */
  load(l) {
    if (!this.on) return;
    const s = (v) => `${v.toFixed(1)} s`, p = l.parts;
    const parts = p ? [p.code ? `the page and its code ${s(p.code)}` : '', `the level's files and build ${s(p.level)}`, `shaders and textures to the graphics card ${s(p.card)}`, `first frames ${s(p.frames)}`].filter(Boolean).join(', ') : '';
    this.add('load', [`load: ${l.text}`, parts, `preset ${l.quality}`].filter(Boolean).join(' | '),
      { level: l.level, how: l.kind, seconds: r1(l.seconds), mb: r1(l.bytes / 1e6), files: l.files, cache: l.cache, same: l.same, untold: l.untold, failed: !!l.failed }, 0, true);
    // Which files: on a visit that took some from the cache, the ones it downloaded all the same; and any the browser did not tell of.
    const some = (head, list) => { let s = ''; for (const x of list) { if (head.length + s.length + x.length > 380) break; s += (s ? ', ' : '') + x; } return s ? head + s : ''; };
    for (const text of [l.cache ? some('load, downloaded although files came from the cache: ', l.largest || []) : '', some('load, not told by the browser: ', l.notTold || [])]) if (text) this.add('load', text, { level: l.level, how: l.kind }, 0, true);
  }

  measure() {
    const r = this.engine.renderer, i = r.info;
    return { dyn: this.engine.dyn, shaders: i.programs?.length || 0, textures: i.memory.textures, geos: i.memory.geometries, heap: performance.memory?.usedJSHeapSize || 0 };
  }
  /** What is on the graphics card, as the renderer counts it. */
  memory(s) { return `${s.textures} textures, ${s.geos} meshes, ${s.shaders} shaders${s.heap ? `, page memory ${Math.round(s.heap / 1e6)} MB` : ''}`; }
  /** The frame rate since the last summary: a match that runs slowly all along has no single late frame. */
  rate(now, s) {
    const secs = (now - this.rateAt) / 1000; this.fps = this.frames / secs;
    const e = this.engine;
    // what the governor knows goes with it (Engine.governed): a picture that stays small is then explained by the line itself
    const g = e.gov, gov = e.governed();
    if (this.on) this.add('rate', `${Math.round(this.fps)} frames a second over ${Math.round(secs)} s, ${this.missed} late, slowest ${Math.round(this.worst)} ms | ${e.qualityName} at ${e.size.W}x${e.size.H}, ${Math.round(s.dyn * 100)}% of its size | ${gov} | ${this.memory(s)}`,
      { fps: r1(this.fps), worst: Math.round(this.worst), late: this.missed, dyn: s.dyn, size: [e.size.W, e.size.H], quality: e.qualityName, textures: s.textures, geos: s.geos, chip: g.gpuN ? r1(g.gpu) : null, page: r1(g.work), gov }, undefined, true);
    this.rateAt = now; this.frames = 0; this.worst = 0; this.missed = 0;
    if (this.on) this.onRate?.();
  }
  slow(now, gap, s) {
    const laps = Object.entries(this.cur).filter(([, ms]) => ms >= 0.5).sort((a, b) => b[1] - a[1]), js = Object.values(this.cur).reduce((a, b) => a + b, 0);
    const p = this.state, changed = [];
    if (s.dyn !== p.dyn) changed.push(`resolution ${Math.round(p.dyn * 100)}% -> ${Math.round(s.dyn * 100)}%`);
    if (s.shaders > p.shaders) changed.push(`${s.shaders - p.shaders} shaders compiled`);
    if (s.textures > p.textures) changed.push(`${s.textures - p.textures} textures uploaded`);
    if (s.geos > p.geos + 2) changed.push(`${s.geos - p.geos} meshes uploaded`);
    if (p.heap && p.heap - s.heap > 2e6) changed.push(`${Math.round((p.heap - s.heap) / 1e6)} MB memory freed`);
    const long = this.tasks.filter(([t, d]) => t + d > now - gap - 5).map(([, d]) => Math.round(d));
    if (long.length) changed.push(`browser long task ${long.join(' + ')} ms`);
    const t = (now - gap - this.t0) / 1000, text = [`frame ${Math.round(gap)} ms`, laps.map(([n, ms]) => `${n} ${r1(ms)}`).join(' · ') || 'no game code ran',
      `outside the game ${Math.round(Math.max(0, gap - js))}`, ...changed].join(' | ') + (t < WARM ? ' (start of the match)' : '');
    this.add('frame', text, { gap: Math.round(gap), js: r1(js), laps: Object.fromEntries(laps.map(([n, ms]) => [n, r1(ms)])), changed }, t);
  }
  /** t: seconds into the match when it began, by default now. quiet: to the log only, no note on screen. data.note: a shorter text for the screen. */
  add(kind, text, data, t = (performance.now() - this.t0) / 1000, quiet = false) {
    const w = this.where(), shot = kind === 'shot', note = data?.note || text;
    if (w.at && PLACED.has(kind)) text += ` | at ${w.at}`;
    const e = { kind, t: r1(t), level: w.level, mode: w.mode, online: !!w.online, ...data, text };
    if (shot) { this.shots.push(e); if (this.shots.length > SHOTS) this.shots.shift(); }      // shots apart: a burst must not push the pauses out of the log
    else { this.log.push(e); if (this.log.length > KEEP) this.log.shift(); }
    if (this.unsent.length < QUEUE) this.unsent.push(shot ? { kind, t: e.t, level: e.level, mode: e.mode, online: e.online, text } : e);      // the server logs the text only
    if (quiet) return;
    this.el.textContent = `${kind === 'frame' ? 'pause' : kind} at ${e.t} s: ${note}`; this.el.classList.remove('hidden');
    clearTimeout(this.hideT); this.hideT = setTimeout(() => this.el.classList.add('hidden'), 6000);
  }
  /** Posts what is new to the server that served the page, as much as one post holds. last: the page is going away. */
  send(last = false) {
    if (!this.unsent.length) return;
    let n = 0, size = 0;
    while (n < this.unsent.length && n < POST) { const l = JSON.stringify(this.unsent[n]).length + 1; if (n && size + l > BYTES) break; size += l; n++; }
    const events = this.unsent.splice(0, n), body = { sid: this.sid, events }, first = !this.told;
    if (first) { body.who = { browser: navigator.userAgent.slice(0, 160), gpu: gpuName(this.engine.renderer.getContext()), screen: `${innerWidth}x${innerHeight} at ${devicePixelRatio}`, quality: this.engine.qualityName }; this.told = true; }
    this.sentT = performance.now();
    const json = JSON.stringify(body);
    if (last && navigator.sendBeacon) navigator.sendBeacon('/trace', json);
    else fetch('/trace', { method: 'POST', body: json, headers: { 'content-type': 'application/json' }, keepalive: true })
      .then((r) => { if (r.status === 429) { this.unsent.unshift(...events); if (first) this.told = false; } })      // too many posts from this address just now (others share it): these wait for the next
      .catch(() => { /* not our server: the page keeps its log */ });
  }
}
