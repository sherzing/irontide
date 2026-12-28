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
 * menu(t): at second t the menu is up and its backdrop is what is drawn (main.js tells the engine: Engine.book)
 */
function run(name, { cost = COST, fixed = 0.3, shows = () => 1, before = 1, timer = false, start = 'high', secs = 120, hz = 60, clear = () => true, over = 0, auto = true, stall = () => 0, menu = () => false, reads = (ms) => ms, heat = () => 1, free = false }) {
  const e = Object.create(Engine.prototype), beat = 1000 / hz;
  Object.assign(e, { gov: newGov(), dyn: 1, dynMin: 0.55, dynamic: true, time: 0, said: [], books: {}, bookName: 'match', timerLies: false });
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
    // free: a test browser with the frame-rate limit lifted. A frame is shown as it comes, and timed as it comes.
    T = Math.max(T + before + drawn + stall(e.time), free ? 0 : (Math.floor(was / period + 1e-6) + 1) * period) + rnd() * 0.2;
    ts = free ? T : Math.floor(T / beat + 1e-6) * beat;
    const gap = ts - was, playing = clear(e.time);
    e.watching = playing;
    e.book?.(menu(e.time) ? 'menu' : 'match');
    e.adapt(gap / 1000, ts);
    const g = e.gov;
    const empty = e.undrawn();                                                // the governor asks: nothing is drawn this frame
    if (empty && !wasEmpty) { asks++; askedAt.push(e.time); }
    wasEmpty = empty;
    drawn = empty ? 0 : cost[setting] * heat(e.time) * (fixed + (1 - fixed) * e.dyn * e.dyn);      // this frame, at the size the governor has just set
    if (over && !playing && rnd() < 0.25) drawn += over;                      // the screen over the picture: the browser's work, whatever the game draws
    if (!empty) { g.before += (before - g.before) * 0.1; g.work += (before - g.work) * 0.1; if (timer && !e.timerLies) { const told = reads(drawn); g.gpu = g.gpuN++ ? g.gpu + (told - g.gpu) * 0.1 : told; } }
    e.time += gap / 1000;
    frames++; if (gap > beat * 1.4) late++;
    if (e.time >= sec + 1) { rows.push({ t: ++sec, setting, dyn: e.dyn, late: late / frames, fps: frames, beat: g.beat * 1000 }); late = frames = 0; }
  }
  if (show) { console.log(`\n-- ${name}`); for (const r of rows) console.log(`   ${String(r.t).padStart(4)} s ${r.setting.padEnd(7)} ${String(Math.round(r.dyn * 100)).padStart(3)} %  ${String(r.fps).padStart(2)} frames, ${String(Math.round(r.late * 100)).padStart(3)} % late, beat ${r.beat.toFixed(1)} ms`); for (const s of e.said) console.log('   said:', s); }
  const span = (a, b) => rows.filter((r) => r.t > a && r.t <= b);
  return { setting, dyn: e.dyn, went, asks, rows, said: e.said, beat: e.gov.beat * 1000, lies: e.timerLies,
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

// The owner's Mac, 2026-12-26 and 2026-12-28 (irontide-oo3.10): Sharp at 3420x1984. In three sessions the picture was
// made smaller in the menu, before a match was drawn (to 55 % in one of them, within a minute of opening the page):
// panels blurred over the picture and a level loading held frames back there. The match then began at that size, and
// in 230 s at a flat 60 a second it was not once drawn larger.
/** Work that is not the drawing holds a share of the frames back by ms each, between two seconds (the same every run): 30 ms is a frame that misses one beat. */
const now_and_then = (from, to, share = 0.15, ms = 30) => { let seed = 99; return (t) => (t >= from && t < to && (seed = (seed * 16807) % 2147483647) / 2147483647 < share ? ms : 0); };
console.log('\nThe menu is slow for reasons of its own, then a match on a machine with room (irontide-oo3.10)');
for (const timer of [false, true]) {
  const r = run(`slow menu, timer ${timer}`, { cost: { ...COST, high: 9 }, before: 2, timer, menu: (t) => t < 40, stall: now_and_then(2, 40, 0.5, 12), secs: 120 });
  ok(r.at(46).dyn === 1 && r.dyn === 1, `${timer ? 'with' : 'without'} the chip's timer: the match is drawn at full size from its start (${pc(r.at(46).dyn)} six seconds in, ${pc(r.dyn)} at the end; the menu ended at ${pc(r.at(40).dyn)})`);
}
{ const r = run('menu, match, menu, match', { timer: true, menu: (t) => (t >= 60 && t < 80), stall: now_and_then(60, 80, 0.5, 12), secs: 140 });      // the machine that holds High at 81 %
  const held = r.at(59).dyn;
  ok(held < 0.9 && r.at(86).dyn === held, `a match goes on at the size the match before held, whatever the menu between them did: ${pc(held)} before, ${pc(r.at(86).dyn)} six seconds into the next`); }

console.log('\nWork that is not the drawing holds frames back now and then (a fight, memory freed, a busy laptop)');
// The governor cannot tell such frames from a drawing that is late (it has no measure of them that every browser
// gives truly): the picture may go smaller while they last. What it must do is come back.
{ const r = run('room to spare, held back for good', { cost: { ...COST, high: 6 }, timer: true, auto: false, stall: now_and_then(10, 1e9), secs: 90 });
  const least = Math.min(...r.rows.map((x) => x.dyn));
  ok(least >= 0.8, `the chip says a frame takes it 6 ms, and frames are held back for good: the picture goes no smaller than two steps (${pc(least)})`); }
{ const r = run('little room, held back for 20 s', { cost: { ...COST, high: 12 }, timer: true, auto: false, stall: now_and_then(20, 40), secs: 160 });
  const least = Math.min(...r.rows.map((x) => x.dyn));
  ok(r.at(150).dyn === 1, `a chip that takes 12 ms a frame, held back for 20 s: the picture is back at full size 110 s after (${pc(r.at(150).dyn)}; it had gone down to ${pc(least)}, full again in second ${r.rows.findIndex((x, i) => i > 40 && x.dyn === 1)})`); }
{ const r = run('no timer, held back for 20 s', { cost: { ...COST, high: 12 }, auto: false, stall: now_and_then(20, 40), secs: 140 });
  ok(r.at(130).dyn === 1, `without the chip's timer it is back at full size 90 s after (${pc(r.at(130).dyn)}; it had gone down to ${pc(Math.min(...r.rows.map((x) => x.dyn)))}, full again in second ${r.rows.findIndex((x, i) => i > 40 && x.dyn === 1)})`); }
{ const r = run('a size learnt wrongly', { cost: { ...COST, high: 12 }, before: 2, timer: true, auto: false, stall: now_and_then(20, 40, 0.3, 30), secs: 170 });
  ok(r.at(160).dyn === 1, `held back harder (three frames in ten): two minutes of frames on the beat bring the full size back (${pc(r.at(160).dyn)} at 160 s; smallest ${pc(Math.min(...r.rows.map((x) => x.dyn)))}, full again in second ${r.rows.findIndex((x, i) => i > 40 && x.dyn === 1)})`); }

console.log('\nA browser that tells the time it takes to hand the drawing over, not the chip\'s: 6 ms whatever the picture\'s size');
{ const r = run('timer that does not grow, too dear at full size', { cost: { ...COST, high: 24 }, timer: true, reads: () => 6, auto: false, secs: 120 });
  ok(r.at(30).dyn <= 0.75 && r.late(30, 40) < 0.1, `a machine that holds High only below its full size is still taken there (${pc(r.at(30).dyn)} after 30 s, ${Math.round(r.late(30, 40) * 100)} % late then)`);
  ok(r.late(60, 120) < 0.1, `and holds 60 a second there (${Math.round(r.late(60, 120) * 100)} % late in the last minute, ${pc(r.dyn)})`); }
{ const r = run('timer that does not grow, held back for 20 s', { cost: { ...COST, high: 12 }, timer: true, reads: () => 6, auto: false, stall: now_and_then(20, 40), secs: 200 });
  ok(r.at(190).dyn === 1, `a machine with room, held back for 20 s: back at full size 150 s after (${pc(r.at(190).dyn)}; it had gone down to ${pc(Math.min(...r.rows.map((x) => x.dyn)))}, full again in second ${r.rows.findIndex((x, i) => i > 40 && x.dyn === 1)})`); }

// The owner's MacBook in Brave, 2026-12-28 (reports/detail-level/size/preview-5187-bffc877.log): the timer told 18 to
// 28 ms a frame while every frame came on the beat of 16.7 ms, at every size, and 40 to 70 ms when frames were late.
// So it tells about how long a frame waits to be shown. Believed, no step up ever fits: the picture stayed at 73 %
// on Ropewalk and at 66 % on Drydock for the rest of the match.
console.log('\nA browser whose timer tells more than a beat while every frame is on the beat (the owner\'s MacBook)');
const waits = (ms) => Math.max(ms, 1000 / 60) + ms * 0.35;
{ const r = run('timer that tells the wait, held back for 20 s', { cost: { ...COST, high: 12 }, timer: true, reads: waits, auto: false, stall: now_and_then(20, 40), secs: 200 });
  ok(r.lies, `a timer that tells more than a beat for a frame that came on the beat is believed no more (${r.said.find((t) => /believed/.test(t)) || 'nothing said'})`);
  ok(r.at(190).dyn === 1, `a machine with room, held back for 20 s: back at full size 150 s after (${pc(r.at(190).dyn)}; it had gone down to ${pc(Math.min(...r.rows.map((x) => x.dyn)))}, full again in second ${r.rows.findIndex((x, i) => i > 40 && x.dyn === 1)})`); }
{ const r = run('timer that tells the wait, a machine that warms up', { cost: { ...COST, high: 14 }, timer: true, reads: waits, auto: false, heat: (t) => (t < 60 ? 1 : 1.45), secs: 600 });
  const ups = r.said.filter((t) => /drawn larger/.test(t)).length, downs = r.said.filter((t) => /drawn smaller/.test(t)).length;
  ok(r.at(55).dyn === 1, `a machine that holds full size while cool stays there (${pc(r.at(55).dyn)} after 55 s)`);
  ok(r.at(590).dyn >= 0.8 && r.at(590).dyn < 0.95, `warm, when a frame takes it 20 ms at full size, it is drawn at the largest size that holds (${pc(r.at(590).dyn)} at the end; 81 % holds, 90 % does not)`);
  ok(r.late(120, 600) < 0.03 && ups <= 6, `and tries a larger one seldom: ${ups} steps up and ${downs} down in ten minutes, ${(r.late(120, 600) * 100).toFixed(1)} % of the frames late after the second minute`); }
{ const r = run('timer that tells the truth, held back for 20 s', { cost: { ...COST, high: 12 }, timer: true, auto: false, stall: now_and_then(20, 40), secs: 160 });
  ok(!r.lies, 'a timer that tells the chip\'s time is believed as before'); }
{ const r = run('timer that tells the truth, a later beat held', { cost: { ...COST, high: 20 }, fixed: 1, shows: () => 2, timer: true, auto: false, secs: 60 });
  ok(!r.lies, `also where a frame takes the chip more than the screen's beat and every second beat is held (${pc(r.dyn)}, a frame every ${r.beat.toFixed(1)} ms)`); }
{ const r = run('timer that tells the truth, frames shown as they come', { cost: { ...COST, high: 18.6 }, fixed: 1, free: true, before: 0.3, timer: true, auto: false, secs: 60 });
  ok(!r.lies, `and where a browser shows frames as they come: a frame every 19 ms is not late, and a timer that tells 18.6 ms for it tells the truth (${r.at(50).fps} frames a second, ${pc(r.dyn)})`); }

console.log('\nWhat the governor knows, in words for the trace\'s ten-second line');
{ const e = Object.create(Engine.prototype); Object.assign(e, { gov: newGov(), dyn: 0.55, dynMin: 0.55, dynamic: true, time: 100, books: {}, bookName: 'match' });
  Object.assign(e.gov, { gpu: 7.9, gpuN: 50, work: 2.1, clean: 4 });
  const said = e.governed?.() || '';
  ok(/chip 7\.9 ms/.test(said) && /page 2\.1 ms/.test(said), `it names the chip's time and the page's for a frame (${said || 'nothing said'})`);
  ok(/not larger/.test(said) && /4 s/.test(said), 'and why the picture is not drawn larger: only 4 s without late frames');
  e.gov.gpuN = 0; ok(/does not tell/.test(e.governed?.() || ''), `where the browser does not tell the chip's time it says so (${e.governed?.() || 'nothing said'})`);
  e.timerLies = true; ok(/not believed/.test(e.governed?.() || ''), `and where its timer is not believed, that (${e.governed?.() || 'nothing said'})`); e.timerLies = false;
  e.dyn = 1; ok(!/not larger/.test(e.governed?.() || 'not larger'), 'and at full size there is no why'); }

console.log('\nEvery change of the picture\'s size is said, for the trace');
{ const r = run('said', { shows: (t) => t < 40 ? 1 : 2, secs: 120 });
  const steps = r.rows.filter((row, i) => i && row.dyn !== r.rows[i - 1].dyn).length;
  ok(r.said.filter((s) => /drawn (smaller|larger)/.test(s)).length >= steps && steps > 0, `${steps} seconds saw the size change, ${r.said.filter((s) => /drawn (smaller|larger)/.test(s)).length} lines say so`);
  ok(r.said.some((s) => /30 a second/.test(s)), 'and one says that only 30 a second are shown'); }

console.log(failed ? `\n${failed} FAILED` : '\ngovernor ok');
process.exit(failed ? 1 : 0);
