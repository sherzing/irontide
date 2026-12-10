// The frame-rate governor (Engine.adapt in client/src/engine.js) against machines made of numbers: it gets the frames
// such a machine would show, on a clock of its own, and the test says where it must end. Exit code 1 if a check fails.
//   node scripts/governor-test.mjs [show=1]
// show=1 prints each run second by second. No browser and no server: a run of two minutes takes a few milliseconds.
// A machine here is: what a frame costs to draw at full size on each setting (ms), how that goes with the picture's
// size, how many ms of a frame are gone before the drawing starts, and on which beats of the screen its browser shows
// a frame. It feeds the governor what Engine.render feeds it: the time before the drawing and, where the browser
// tells it, the chip's own time; and it leaves a frame undrawn when the governor asks for that (Engine.undrawn).
import { Engine, QUALITY_ORDER, newGov } from '../client/src/engine.js';

const show = process.argv.includes('show=1');
const COST = { ultra: 26, high: 20, medium: 14, low: 9, uhd770: 5 };      // a machine that holds High at 60 a second only at 81 % of each side
let failed = 0;
const ok = (cond, msg) => { console.log(`  ${cond ? 'ok  ' : 'FAIL'} ${msg}`); if (!cond) failed++; };

/**
 * cost: ms a frame takes to draw at full size, by setting · fixed: the share of it that does not grow with the picture
 * shows(t): at second t the browser shows a frame on every n-th beat of the screen · before: ms gone before the drawing
 * timer: the browser tells the chip's own time · start: the setting Auto begins on · hz: the screen
 * clear(t): at second t nothing lies over the match; false while the pause screen is up (main.js tells the engine: Engine.watching)
 * over: ms that the pause screen, lying over the picture, adds to one frame in four, drawn or not
 * auto: false for a setting chosen by name, which the game never changes · stall(t): ms a frame at second t takes on
 * top of everything, drawn or not (a shader compiled, a texture went to the chip)
 */
function run(name, { cost = COST, fixed = 0.3, shows = () => 1, before = 1, timer = false, start = 'high', secs = 120, hz = 60, clear = () => true, over = 0, auto = true, stall = () => 0 }) {
  const e = Object.create(Engine.prototype), beat = 1000 / hz;
  Object.assign(e, { gov: newGov(), dyn: 1, dynMin: 0.55, dynamic: true, time: 0, said: [] });
  let setting = start, asks = 0, seed = 7, drawn = 0, sec = 0, late = 0, frames = 0, wasEmpty = false;
  const went = [], rows = [], askedAt = [];
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  e.fit = () => { e.dyn = Math.max(e.dynMin, Math.min(1, e.dyn)); };
  e.onGovern = (text) => { e.said.push(`${e.time.toFixed(1)} s ${text}`); };
  // as main.js does under Auto, and Engine.setQuality after it
  e.onStruggle = () => { const at = QUALITY_ORDER.indexOf(setting); if (!auto || at <= 0) return; setting = QUALITY_ORDER[at - 1]; went.push(setting); e.dyn = 1; e.settle(2); };
  // As a browser does it: a frame starts when the work of the one before is done, and not before the next beat the
  // browser shows; what the page is told as the frame's time is the screen's beat before that, so frames that come
  // every 26 ms read 33, 17, 33 on the frame clock.
  let T = 1000, ts = Math.floor(T / beat) * beat;
  e.wallNow = () => T;
  while (e.time < secs) {
    const period = shows(e.time) * beat, was = ts;
    T = Math.max(T + before + drawn + stall(e.time), (Math.floor(was / period + 1e-6) + 1) * period) + rnd() * 0.2;
    ts = Math.floor(T / beat + 1e-6) * beat;
    const gap = ts - was, playing = clear(e.time);
    e.watching = playing;
    e.adapt(gap / 1000, ts);
    const g = e.gov;
    const empty = e.undrawn();                                                // the governor asks: nothing is drawn this frame
    if (empty && !wasEmpty) { asks++; askedAt.push(e.time); }
    wasEmpty = empty;
    drawn = empty ? 0 : cost[setting] * (fixed + (1 - fixed) * e.dyn * e.dyn);      // this frame, at the size the governor has just set
    if (over && !playing && rnd() < 0.25) drawn += over;                      // the screen over the picture: the browser's work, whatever the game draws
    if (!empty) { g.before += (before - g.before) * 0.1; if (timer) g.gpu = g.gpuN++ ? g.gpu + (drawn - g.gpu) * 0.1 : drawn; }
    e.time += gap / 1000;
    frames++; if (gap > beat * 1.4) late++;
    if (e.time >= sec + 1) { rows.push({ t: ++sec, setting, dyn: e.dyn, late: late / frames, fps: frames, beat: g.beat * 1000 }); late = frames = 0; }
  }
  if (show) { console.log(`\n-- ${name}`); for (const r of rows) console.log(`   ${String(r.t).padStart(4)} s ${r.setting.padEnd(7)} ${String(Math.round(r.dyn * 100)).padStart(3)} %  ${String(r.fps).padStart(2)} frames, ${String(Math.round(r.late * 100)).padStart(3)} % late, beat ${r.beat.toFixed(1)} ms`); for (const s of e.said) console.log('   said:', s); }
  const span = (a, b) => rows.filter((r) => r.t > a && r.t <= b);
  return { setting, dyn: e.dyn, went, asks, rows, said: e.said, beat: e.gov.beat * 1000,
    at: (t) => rows[Math.min(rows.length, t) - 1],
    left: (name) => rows.find((r, i) => i > 0 && r.setting !== name && rows[i - 1].setting === name)?.t ?? Infinity,      // the second in which that setting was given up
    late: (a, b) => { const s = span(a, b); return s.reduce((n, r) => n + r.late, 0) / s.length; },
    asksIn: (a, b) => askedAt.filter((t) => t > a && t <= b).length };
}
const pc = (d) => `${Math.round(d * 100)} %`;

console.log('The frame-rate governor against machines made of numbers');

console.log('\nA machine with room to spare');
{ const r = run('room to spare', { cost: { ...COST, high: 8 }, secs: 60 });
  ok(r.setting === 'high' && r.dyn === 1 && r.asks === 0, `stays on High at full size, and no frame is left undrawn (${r.setting}, ${pc(r.dyn)}, asked ${r.asks} times)`); }

console.log('\nA machine too weak for High');
for (const timer of [false, true]) {
  const r = run(`too weak for High, timer ${timer}`, { cost: { ultra: 60, high: 44, medium: 36, low: 20, uhd770: 10 }, timer, secs: 150 });
  ok(r.went.join() === 'medium,low' && r.setting === 'low', `${timer ? 'with' : 'without'} the chip's timer: Auto steps down to the setting it holds: Low (went ${r.went.join(', ') || 'nowhere'})`);
  ok(r.dyn > 0.56 && r.late(110, 150) < 0.15, `and holds 60 a second there above its smallest size: ${pc(r.dyn)} (${Math.round(r.late(110, 150) * 100)} % of the frames late in the last 40 s)`);
}

// The owner's second machine, 2026-12-06 (irontide-ddk): a small workstation card on a 4K screen under Auto, which
// started it on High. Its trace: a frame every 270 ms on High at full size, about 80 ms on Medium at its smallest
// size, 60 a second on Low at its smallest. A frame of over a quarter of a second counted as a pause, so nothing was
// judged: 3 frames a second for 34 s, and Low only after 53 s.
const FAR = { ultra: 400, high: 270, medium: 150, low: 26, uhd770: 9 };
console.log('\nA setting far too dear: every frame takes over a quarter of a second (irontide-ddk)');
for (const timer of [false, true]) {
  const r = run(`far too dear, timer ${timer}`, { cost: FAR, timer, secs: 90 });
  ok(r.left('high') <= 8, `${timer ? 'with' : 'without'} the chip's timer: High is given up within 8 s (in second ${r.left('high')})`);
  ok(r.went.join() === 'medium,low' && r.left('medium') <= 14, `and Low is the setting within 14 s (went ${r.went.join(', ') || 'nowhere'}, Medium given up in second ${r.left('medium')})`);
  ok(r.late(60, 90) < 0.15, `where 60 a second are held (${Math.round(r.late(60, 90) * 100)} % of the frames late in the last 30 s, at ${pc(r.dyn)})`);
}
{ const r = run('far too dear, chosen by name', { cost: FAR, auto: false, secs: 30 });
  ok(r.setting === 'high' && r.at(8).dyn <= 0.56, `High chosen by name stays, and is drawn at its smallest size within 8 s (${r.setting} at ${pc(r.at(8).dyn)})`); }
{ const r = run('slower than one frame a second', { cost: { ...FAR, high: 1500, medium: 800 }, secs: 60 });
  ok(r.setting === 'low' && r.left('high') <= 20, `a machine that shows a frame every 1.5 s leaves High too (${r.setting}, High given up in second ${r.left('high')})`); }

console.log('\nFrames that stall, on a machine with room to spare');
{ const r = run('one long frame', { cost: { ...COST, high: 8 }, stall: (t) => (t >= 20 && t < 20.02 ? 1800 : 0), secs: 60 });
  ok(r.setting === 'high' && r.dyn === 1 && r.asks === 0, `one frame of 1.8 s (shaders compiled) changes nothing (${r.setting}, ${pc(r.dyn)}, asked ${r.asks} times)`); }
{ const r = run('a second of long frames', { cost: { ...COST, high: 8 }, stall: (t) => (t >= 20 && t < 21 ? 300 : 0), secs: 60 });
  ok(r.setting === 'high' && r.dyn === 1 && r.asks === 0, `a second of frames of 300 ms each (textures to the chip) changes nothing (${r.setting}, ${pc(r.dyn)}, asked ${r.asks} times)`); }
{ const r = run('long frames outside the drawing', { cost: { ...COST, high: 8 }, stall: (t) => (t >= 20 ? 300 : 0), secs: 60 });
  ok(r.setting === 'high' && r.dyn === 1, `frames of 300 ms each that no drawing causes leave the picture as it is (${r.setting}, ${pc(r.dyn)})`); }

console.log('\nA quick machine whose browser shows 30 a second from the start (D-68)');
{ const r = run('30 from the start', { cost: { ...COST, high: 4 }, shows: () => 2, secs: 90 });
  ok(r.setting === 'high' && r.dyn === 1, `stays on High at full size (${r.setting}, ${pc(r.dyn)})`);
  ok(r.asksIn(30, 90) === 0, `and no frame is left undrawn once that is known (asked ${r.asksIn(30, 90)} times in the last minute)`); }

console.log('\nThe game\'s own work takes more than a beat (a slow processor)');
{ const r = run('slow game', { cost: { ...COST, high: 4 }, before: 20, secs: 90 });
  ok(r.setting === 'high' && r.dyn === 1, `the picture stays as it is: High at full size (${r.setting}, ${pc(r.dyn)})`); }

console.log('\nHigh held at 81 % of its size, then the browser shows only 30 a second (irontide-qha.14)');
for (const [fixed, timer] of [[0.3, false], [0.3, true], [0.15, false], [0.5, false], [0.5, true]]) {
  const r = run(`the cap arrives, fixed ${fixed}, timer ${timer}`, { fixed, timer, shows: (t) => t < 40 ? 1 : 2, secs: 120 });
  const was = r.at(39);
  console.log(`  a frame's fixed share ${fixed}, ${timer ? 'with' : 'without'} the chip's timer: before the cap High at ${pc(was.dyn)}`);
  ok(was.setting === 'high' && was.dyn < 0.95 && was.late < 0.1, 'the machine holds 60 a second on High below its full size before the cap');
  ok(r.went.length === 0 && r.setting === 'high', `60 s into the cap the setting is still High (went ${r.went.join(', ') || 'nowhere'})`);
  ok(r.dyn >= was.dyn * 0.9 - 0.001, `and the picture is no more than one step smaller than before the cap: ${pc(r.dyn)}`);
  ok(r.asksIn(80, 120) === 0, `and no frame is left undrawn any more (asked ${r.asksIn(80, 120)} times in the last 40 s)`);
}

console.log('\nA machine too weak for High in a browser that shows 30 a second');
{ const r = run('weak and capped', { cost: { ultra: 60, high: 44, medium: 36, low: 20, uhd770: 10 }, shows: () => 2, secs: 120 });
  ok(r.went.length === 0 && r.setting === 'high', `no setting is given up for frames the browser would not show anyway (went ${r.went.join(', ') || 'nowhere'})`);
  ok(Math.abs(r.beat - 2000 / 60) < 2 && r.at(120).fps >= 29, `30 a second is what is held, and what comes: ${r.at(120).fps} frames in the last second at ${pc(r.dyn)}`); }

console.log('\nThe same, and then the browser shows 60 a second again');
{ const r = run('the cap arrives and leaves', { shows: (t) => t >= 40 && t < 120 ? 2 : 1, secs: 200 });
  ok(r.went.length === 0 && r.setting === 'high', `the setting is High all along (went ${r.went.join(', ') || 'nowhere'})`);
  ok(Math.abs(r.beat - 1000 / 60) < 1, `the beat held is the screen's again (${r.beat.toFixed(1)} ms)`);
  ok(r.late(170, 200) < 0.1 && r.dyn >= 0.7, `and 60 a second is held again, at ${pc(r.dyn)} (${Math.round(r.late(170, 200) * 100)} % late in the last 30 s)`); }

console.log('\nThe cap comes twice');
{ const r = run('twice', { shows: (t) => (t >= 40 && t < 80) || (t >= 120 && t < 160) ? 2 : 1, secs: 200 });
  ok(r.went.length === 0 && r.setting === 'high', `the setting is High all along (went ${r.went.join(', ') || 'nowhere'})`);
  ok(r.late(180, 200) < 0.1, `and 60 a second is held at the end (${Math.round(r.late(180, 200) * 100)} % late in the last 20 s)`); }

console.log('\nThe pause screen lies over the picture and costs frames of its own');
{ const r = run('paused', { cost: { ...COST, high: 12 }, clear: (t) => t < 40 || t >= 50, over: 8, secs: 90 });
  ok(r.at(50).dyn === 1 && r.dyn === 1, `ten seconds of the pause screen leave the size as it was: ${pc(r.at(50).dyn)} at its end, ${pc(r.dyn)} after the match went on`);
  ok(r.asksIn(40, 52) === 0, `and no frame is left undrawn to ask why (${r.asksIn(40, 52)})`); }
{ const r = run('paused while too slow', { clear: (t) => t < 40 || t >= 50, over: 8, secs: 120 });      // the machine that holds High at 81 %
  const before = r.at(40).dyn;
  ok(before < 0.9 && r.at(50).dyn === before && !r.said.some((s) => /^4\d\.\d s drawn/.test(s)), `a size the match had come down to stays through the pause: ${pc(before)} before, ${pc(r.at(50).dyn)} at its end`);
  ok(r.late(100, 120) < 0.1 && r.setting === 'high', `and the match holds 60 a second on High afterwards (${Math.round(r.late(100, 120) * 100)} % late in the last 20 s, ${pc(r.dyn)})`); }

console.log('\nEvery change of the picture\'s size is said, for the trace');
{ const r = run('said', { shows: (t) => t < 40 ? 1 : 2, secs: 120 });
  const steps = r.rows.filter((row, i) => i && row.dyn !== r.rows[i - 1].dyn).length;
  ok(r.said.filter((s) => /drawn (smaller|larger)/.test(s)).length >= steps && steps > 0, `${steps} seconds saw the size change, ${r.said.filter((s) => /drawn (smaller|larger)/.test(s)).length} lines say so`);
  ok(r.said.some((s) => /30 a second/.test(s)), 'and one says that only 30 a second are shown'); }

console.log(failed ? `\n${failed} FAILED` : '\ngovernor ok');
process.exit(failed ? 1 : 0);
