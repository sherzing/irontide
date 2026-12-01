// Pause trace: catches the moments a match stops for a moment and says where the time went. On with the option
// "Trace pauses" or ?trace=1 (kept like any setting).
//   - A frame that comes more than LATE ms after the one before is a pause. The trace says how long each part of the
//     frame before took (laps: the sim, the soldiers, drawing ...), what changed in it (shaders compiled, textures
//     uploaded, the resolution stepped, memory freed) and the browser's long tasks (Chrome only). What the laps do not
//     cover went outside the game's code: the browser, the graphics driver, the system.
//   - The pause screen opening without Esc: the browser let go of the mouse.
//   - In multiplayer, a wait of more than DRY ms for a snapshot: the frames go on but the others stand still.
//   - The graphics driver taking the game's drawing away (WebGL context lost) and giving it back.
//   - Quietly, without a note on screen: at each match start how many levels the page keeps built and how many
//     textures and meshes are on the graphics card, and every RATE s the frame rate and the slowest frame (sluggish).
// Each event (but the quiet ones) shows for a few seconds under the frame-rate readout's place, and all go to the
// server that served the page (POST /trace, server/index.js), which writes them to its log.
import { gpuName } from './perf.js';

const LATE = 80;        // ms between two frames from which a frame is a pause (at 60 a second a frame is 16.7)
const DRY = 250;        // ms without a snapshot from which multiplayer counts as stalled
const WARM = 4;         // s after a match starts that are marked: a level's first frames compile shaders
const SEND = 10;        // s between two posts to the server
const KEEP = 100;       // events kept in the page (window.__irontide.trace.log)
const RATE = 10;        // s between two frame-rate summaries

const r1 = (v) => Math.round(v * 10) / 10;

export class Trace {
  /** where(): what is being played, e.g. { level: 'ropewalk', mode: 'quick', online: false, kept: 2, match: <transport> }:
   *  kept is the number of levels the page holds built, match changes with every new match. */
  constructor(engine, where) {
    this.engine = engine; this.where = where; this.on = false;
    this.log = []; this.unsent = []; this.sid = Math.random().toString(36).slice(2, 8); this.sentT = 0; this.told = false;
    this.cur = {}; this.lapAt = 0; this.last = 0; this.t0 = 0; this.playing = false; this.state = null; this.match = null;
    this.hidden = false; this.escAt = -1e9; this.snapAt = 0; this.tasks = [];
    this.rateAt = 0; this.frames = 0; this.worst = 0; this.fps = 0;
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
    addEventListener('visibilitychange', () => { if (document.hidden) this.hidden = true; });
    addEventListener('keydown', (e) => { if (e.code === 'Escape') this.escAt = performance.now(); }, true);
    addEventListener('pagehide', () => this.send(true));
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
        if (this.on) this.add('match', `match starts | ${w.kept} level${w.kept === 1 ? '' : 's'} kept built | ${this.memory(s)} | preset ${this.engine.qualityName}`, { kept: w.kept, textures: s.textures, geos: s.geos }, 0, true);
      }
      this.snapAt = 0; this.state = s; this.rateAt = now; this.frames = 0; this.worst = 0;
    } else if (this.on && playing && gap > LATE && !this.hidden) this.slow(now, gap, s);
    if (playing) {
      if (this.hidden || gap > 1000) { this.rateAt = now; this.frames = 0; this.worst = 0; }   // a hidden tab draws nothing: not slow
      else { this.frames++; this.worst = Math.max(this.worst, gap); }
      if (now - this.rateAt >= RATE * 1000) this.rate(now, s);
    }
    this.playing = playing; this.last = now; this.hidden = document.hidden; this.state = s;
    this.cur = {}; this.lapAt = performance.now();
    if (this.unsent.length && now - this.sentT > SEND * 1000) this.send();
  }
  /** The time since the last lap (or the frame's start) went to `name`. A late frame is judged by the laps of the frame before it. */
  lap(name) { const t = performance.now(); this.cur[name] = (this.cur[name] || 0) + t - this.lapAt; this.lapAt = t; }
  /** A snapshot arrived (multiplayer). */
  snap(now) {
    const wait = this.snapAt ? now - this.snapAt : 0; this.snapAt = now;
    if (this.on && this.playing && this.where().online && wait > DRY && !this.hidden && !document.hidden) this.add('net', `no snapshot for ${Math.round(wait)} ms (ping ${this.where().ping ?? '?'} ms)`, { wait: Math.round(wait) });
  }
  /** The game showed its pause screen because the mouse was let go. */
  paused() {
    if (!this.on || !this.playing) return;
    const esc = performance.now() - this.escAt < 400;
    this.add('pause', esc ? 'pause screen: Esc' : `pause screen without Esc: the browser let go of the mouse${document.hasFocus() ? '' : ', the window lost focus'}${document.hidden ? ', the tab was hidden' : ''}`, { esc });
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
    if (this.on) this.add('rate', `${Math.round(this.fps)} frames a second over ${Math.round(secs)} s, slowest ${Math.round(this.worst)} ms | ${e.qualityName} at ${e.size.W}x${e.size.H}, ${Math.round(s.dyn * 100)}% of its size | ${this.memory(s)}`,
      { fps: r1(this.fps), worst: Math.round(this.worst), dyn: s.dyn, size: [e.size.W, e.size.H], quality: e.qualityName, textures: s.textures, geos: s.geos }, undefined, true);
    this.rateAt = now; this.frames = 0; this.worst = 0;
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
  /** t: seconds into the match when it began, by default now. quiet: to the log only, no note on screen. */
  add(kind, text, data, t = (performance.now() - this.t0) / 1000, quiet = false) {
    const w = this.where(), e = { kind, t: r1(t), level: w.level, mode: w.mode, online: !!w.online, text, ...data };
    this.log.push(e); if (this.log.length > KEEP) this.log.shift();
    if (this.unsent.length < 40) this.unsent.push(e);
    if (quiet) return;
    this.el.textContent = `${kind === 'frame' ? 'pause' : kind} at ${e.t} s: ${text}`; this.el.classList.remove('hidden');
    clearTimeout(this.hideT); this.hideT = setTimeout(() => this.el.classList.add('hidden'), 6000);
  }
  /** Posts what is new to the server that served the page. last: the page is going away. */
  send(last = false) {
    if (!this.unsent.length) return;
    const body = { sid: this.sid, events: this.unsent };
    if (!this.told) { body.who = { browser: navigator.userAgent.slice(0, 160), gpu: gpuName(this.engine.renderer.getContext()), screen: `${innerWidth}x${innerHeight} at ${devicePixelRatio}`, quality: this.engine.qualityName }; this.told = true; }
    this.unsent = []; this.sentT = performance.now();
    const json = JSON.stringify(body);
    if (last && navigator.sendBeacon) navigator.sendBeacon('/trace', json);
    else fetch('/trace', { method: 'POST', body: json, headers: { 'content-type': 'application/json' }, keepalive: true }).catch(() => { /* not our server: the page keeps its log */ });
  }
}
