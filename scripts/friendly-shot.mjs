// Friendly fire in the browser (docs/sdlc/friendly-fire/spec.md, Acceptance 6, 8 and 11): the tick on the opening
// screen at three sizes, what both are told when one shoots a soldier of their own side, the room list and a
// scripted start.
//   node scripts/friendly-shot.mjs <out folder> <base url> [menu] [told] [rooms] [start]      (default: all four)
// Needs a build and a game server behind <base url>: `told` and `rooms` open rooms on it.
// Prints FAIL for a check that does not hold and exits 1. Open every picture it saves.
import WebSocket from 'ws';
import { mkdirSync } from 'node:fs';
import { launch } from './browser.mjs';
import { GameSim } from '../shared/sim.js';
import { WEAPONS, damageAt } from '../shared/weapons.js';
import { openLine } from './friendly.mjs';

const [out, base, ...groups] = process.argv.slice(2);
if (!out || !base) { console.log('usage: node scripts/friendly-shot.mjs <out folder> <base url> [menu] [told] [rooms] [start]'); process.exit(2); }
mkdirSync(out, { recursive: true });
const want = (g) => !groups.length || groups.includes(g);
const SIZES = [[1280, 720], [1600, 900], [1710, 992]];
const FF_ON = 'Friendly fire is on';      // what a match with it says under the sights on entering (client/src/game.js, case 'spawn')
let failed = 0;
const need = (ok, what) => { if (!ok) { failed++; console.log('  FAIL', what); } else console.log('  ok  ', what); return ok; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const { browser, page, errors } = await launch({ width: 1280, height: 720 });
const watch = (p) => { p.setDefaultTimeout(240000); p.on('pageerror', (e) => { errors.push(e.message); console.log('[pageerror]', e.message.slice(0, 400)); }); p.on('console', (m) => { if (m.type() === 'error') { errors.push(m.text()); console.log('[error]', m.text().slice(0, 300)); } }); return p; };
const shot = async (p, name) => { await p.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 90 }); console.log('  saved', `${out}/${name}.jpg`); };
const menu = async (p, url = '/?q=low') => { await p.goto(base + url); await p.waitForFunction(() => window.__irontide && !document.querySelector('#menu').classList.contains('hidden'), null, { timeout: 240000 }); };
const fresh = async (p) => { await menu(p); await p.evaluate(() => localStorage.clear()); await menu(p); };
const seg = (p, opt, v) => p.click(`.hero .seg[data-opt="${opt}"] button[data-v="${v}"]`);
const tick = (p, opt, on) => p.evaluate(([opt, on]) => { const i = document.querySelector(`[data-opt="${opt}"]`); if (i.checked !== on) i.click(); }, [opt, on]);
/** A tick: does it show, and is it ticked? */
const row = (p, opt) => p.evaluate((opt) => { const i = document.querySelector(`[data-opt="${opt}"]`); return { shown: i.closest('label').getClientRects().length > 0, ticked: i.checked }; }, opt);
const summary = (p) => p.evaluate(() => document.querySelector('#summary').textContent);
const alive = (p) => p.waitForFunction(() => { const g = window.__irontide?.game; return g?.active && g.me?.alive; });
const wsBase = base.replace(/^http/, 'ws');
/** A player without a page, in a room. home: where the match put them · dmg: the hits they took · to(p): they stand at p. */
const join = (name, room, more = {}) => new Promise((res, rej) => {
  const ws = new WebSocket(`${wsBase}/ws?${new URLSearchParams({ name, room, mode: 'tdm', fill: 0, level: 'drydock', ...more })}`);
  const c = { ws, dmg: [], home: null, to: (p) => ws.send(JSON.stringify({ t: 'st', p, yw: 0, pt: 0, f: 0, w: 'carbine' })) };
  ws.on('message', (d) => { const m = JSON.parse(d); if (m.t === 'hi') { c.hi = m; res(c); } else if (m.t === 'spawn' && m.id === c.hi?.id) c.home = m.p; else if (m.t === 'dmg' && m.id === c.hi?.id) c.dmg.push(m); });
  ws.on('error', rej); setTimeout(() => rej(new Error(`no greeting for ${name}`)), 8000);
});

/**
 * The opening screen as it lies: the blocks of the screen by what they hold (a row's label, control and hint, not the
 * empty rest of its line), which of them reach out of the window, which pairs lie over each other, what scrolls and
 * which text is cut short.
 */
const layout = (p) => p.evaluate(() => {
  const m = document.querySelector('#menu'), seen = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
  const rect = (e) => { const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, r: b.right, b: b.bottom }; };
  const held = (e) => { const all = [...e.children].filter(seen).map(rect); return all.length ? { x: Math.min(...all.map((a) => a.x)), y: Math.min(...all.map((a) => a.y)), r: Math.max(...all.map((a) => a.r)), b: Math.max(...all.map((a) => a.b)) } : rect(e); };
  const name = (e) => e.id ? '#' + e.id : `${e.className.split(' ')[0] || e.tagName.toLowerCase()} "${(e.querySelector('label')?.textContent || e.textContent).trim().slice(0, 18)}"${e.querySelector('[data-opt]') ? ' ' + e.querySelector('[data-opt]').dataset.opt : ''}`;
  const rows = [...m.querySelectorAll('.opts .row')].filter(seen);
  const blocks = [...rows.map((e) => [e, held(e)]), ...['.topbar', '.kicker', '.brand', '#pitch', '.actions', '#summary', '#rooms', '#side', '#legend'].map((q) => m.querySelector(q)).filter(seen).map((e) => [e, e.matches('.topbar, .actions, #summary, #legend') ? held(e) : rect(e)])];
  const over = [];
  for (let i = 0; i < blocks.length; i++) for (let j = i + 1; j < blocks.length; j++) {
    const [a, A] = blocks[i], [b, B] = blocks[j]; if (a.contains(b) || b.contains(a)) continue;
    const w = Math.min(A.r, B.r) - Math.max(A.x, B.x), h = Math.min(A.b, B.b) - Math.max(A.y, B.y);
    if (w > 1 && h > 1) over.push(`${name(a)} and ${name(b)} by ${Math.round(w)} × ${Math.round(h)} px`);
  }
  const outside = blocks.filter(([, B]) => B.x < -0.5 || B.y < -0.5 || B.r > innerWidth + 0.5 || B.b > innerHeight + 0.5).map(([e, B]) => `${name(e)} to ${Math.round(B.r)}, ${Math.round(B.b)}`);
  // a control another thing lies over: what is on top at its middle is not it
  const covered = [...m.querySelectorAll('.opts .row label.check, .opts .row .seg button, .opts .row input, .actions button')].filter(seen).filter((e) => { const b = e.getBoundingClientRect(), t = document.elementFromPoint((b.left + b.right) / 2, (b.top + b.bottom) / 2); return !t || !(e.contains(t) || t.contains(e)); }).map(name);
  // what scrolls: the page, or a part of the screen made to scroll that has more than it shows (a closed drawer waits beside the screen, cut off: that is none)
  const can = (e) => e === document.scrollingElement || /auto|scroll/.test(getComputedStyle(e).overflowX + getComputedStyle(e).overflowY);
  const scrolls = [document.scrollingElement, m, ...m.querySelectorAll('.hero, .opts, .opts [data-mode], .summary')].filter((e) => e === document.scrollingElement || seen(e)).filter(can).filter((e) => e.scrollHeight - e.clientHeight > 1 || e.scrollWidth - e.clientWidth > 1).map((e) => `${e === document.scrollingElement ? 'the page' : name(e)} by ${e.scrollWidth - e.clientWidth} × ${e.scrollHeight - e.clientHeight} px`);
  // the row with the two ticks is one line: no text in it breaks in two, and it is no higher than a row of one tick
  const lines = (e) => { const r = document.createRange(); r.selectNodeContents(e); return new Set([...r.getClientRects()].filter((q) => q.width > 1).map((q) => Math.round(q.top))).size; };
  const one = rows.find((e) => e.querySelector('[data-opt$=".onelife"]')), two = rows.find((e) => e.querySelector('[data-opt$=".ff"]'));
  const broken = two ? [...[...two.querySelectorAll('span')].filter(seen).filter((e) => lines(e) > 1).map((e) => `"${e.textContent.trim().slice(0, 24)}" in ${lines(e)} lines`), ...(one && two.getBoundingClientRect().height > one.getBoundingClientRect().height + 1 ? [`the row is ${Math.round(two.getBoundingClientRect().height)} px high, a row of one tick ${Math.round(one.getBoundingClientRect().height)}`] : [])] : [];
  const cut = rows.flatMap((e) => [...e.children]).filter(seen).filter((e) => e.scrollWidth - e.clientWidth > 1 && getComputedStyle(e).overflow !== 'visible').map(name);
  const last = Math.max(...blocks.map(([, B]) => B.b));
  return { rows: rows.length, over, outside, covered, scrolls, cut, broken, room: Math.round(innerHeight - last), win: `${innerWidth} × ${innerHeight}` };
});
const lies = (l) => !l.over.length && !l.outside.length && !l.covered.length && !l.scrolls.length && !l.cut.length && !l.broken.length;
const told = (l) => [l.over.length ? `over each other: ${l.over.join('; ')}` : '', l.outside.length ? `out of the window: ${l.outside.join('; ')}` : '', l.covered.length ? `covered: ${l.covered.join('; ')}` : '', l.scrolls.length ? `scrolls: ${l.scrolls.join('; ')}` : '', l.cut.length ? `cut short: ${l.cut.join('; ')}` : '', l.broken.length ? `the row of the two ticks: ${l.broken.join('; ')}` : ''].filter(Boolean).join(' | ');

// ---------------------------------------------------------------- the tick on the opening screen (Acceptance 8 and 11)
if (want('menu')) {
  console.log('The tick');
  await fresh(page);
  { const q = await row(page, 'q.ff'), stored = await page.evaluate(() => { const s = window.__irontide.settings; return `${s.q.ff}/${s.m.ff}`; });
    need(!q.ticked && stored === 'off/off', `a new player finds it unticked, and stored so; found ticked ${q.ticked}, stored ${stored}`); }
  await seg(page, 'mode', 'quick');
  { const shown = {}; for (const m of ['dm', 'tdm', 'ctf', 'sab']) { await seg(page, 'q.mode', m); shown[m] = (await row(page, 'q.ff')).shown; }
    need(!shown.dm && shown.tdm && !shown.ctf && shown.sab, `a quick match shows it for Team deathmatch and Sabotage and for nothing else; found ${JSON.stringify(shown)}`); }
  await seg(page, 'mode', 'multi');
  { const shown = {}; for (const m of ['dm', 'tdm', 'ctf', 'sab', 'campaign']) { await seg(page, 'm.mode', m); shown[m] = (await row(page, 'm.ff')).shown; }
    need(!shown.dm && shown.tdm && !shown.ctf && shown.sab && !shown.campaign, `a new room shows it for Team deathmatch and Sabotage and for nothing else; found ${JSON.stringify(shown)}`); }
  for (const m of ['range', 'campaign']) { await seg(page, 'mode', m); const a = await row(page, 'q.ff'), b = await row(page, 'm.ff'); need(!a.shown && !b.shown, `${m === 'range' ? 'Training' : 'the campaign'} shows no tick`); }
  // ticked: the summary names it where it shows, and not where the tick is hidden
  await seg(page, 'mode', 'quick'); await seg(page, 'q.mode', 'tdm'); await tick(page, 'q.ff', true);
  need(/ · friendly fire( · |$)/.test(await summary(page)), `ticked for a quick match of Team deathmatch, the summary names it: "${await summary(page)}"`);
  await seg(page, 'q.mode', 'ctf'); need(!/friendly fire/.test(await summary(page)), `Capture the flag chosen, the summary says nothing of it: "${await summary(page)}"`);
  await seg(page, 'q.mode', 'sab'); need(/friendly fire/.test(await summary(page)), `Sabotage chosen, it names it again: "${await summary(page)}"`);
  await seg(page, 'mode', 'multi'); await seg(page, 'm.mode', 'tdm'); need(!/friendly fire/.test(await summary(page)), 'a new room has its own tick: unticked, its summary says nothing');
  await tick(page, 'm.ff', true); need(/friendly fire/.test(await summary(page)), `ticked for a new room, the summary names it: "${await summary(page)}"`);
  // kept over a reload
  await menu(page);
  { const q = await row(page, 'q.ff'), m = await row(page, 'm.ff'); need(q.ticked && m.ticked, `both ticks are there after a reload; found ${q.ticked}, ${m.ticked}`); }
  // the layout, every tick showing: Team deathmatch with One life, dangerous goods and friendly fire, at three sizes
  console.log('The layout (Acceptance 11)');
  for (const [w, h] of SIZES) {
    await page.setViewportSize({ width: w, height: h }); await menu(page);
    await seg(page, 'mode', 'quick'); await seg(page, 'q.mode', 'tdm'); for (const o of ['q.onelife', 'q.goods', 'q.ff']) await tick(page, o, true);
    await page.waitForTimeout(300);
    { const l = await layout(page), shown = await Promise.all(['q.onelife', 'q.goods', 'q.ff'].map((o) => row(page, o)));
      need(shown.every((s) => s.shown && s.ticked) && lies(l), `${w} × ${h}, quick match, Team deathmatch, every tick showing: ${l.rows} rows, nothing covers anything, nothing scrolls, ${l.room} px to the window's foot${lies(l) ? '' : ' | ' + told(l)}`);
      await shot(page, `menu-quick-${w}x${h}`); }
    await seg(page, 'mode', 'multi'); await seg(page, 'm.mode', 'tdm'); for (const o of ['m.onelife', 'm.goods', 'm.ff']) await tick(page, o, true);
    await page.waitForTimeout(300);
    { const l = await layout(page), shown = await Promise.all(['m.onelife', 'm.goods', 'm.ff'].map((o) => row(page, o)));
      need(shown.every((s) => s.shown && s.ticked) && lies(l), `${w} × ${h}, a new room, Team deathmatch, every tick showing: ${l.rows} rows, nothing covers anything, nothing scrolls, ${l.room} px to the window's foot${lies(l) ? '' : ' | ' + told(l)}`);
      await shot(page, `menu-room-${w}x${h}`); }
    await seg(page, 'm.mode', 'sab'); await seg(page, 'mode', 'quick'); await seg(page, 'q.mode', 'sab'); await page.waitForTimeout(300);
    { const l = await layout(page); need(lies(l), `${w} × ${h}, quick match, Sabotage: ${l.rows} rows lie as they should${lies(l) ? '' : ' | ' + told(l)}`); await shot(page, `menu-quick-sab-${w}x${h}`); }
    await seg(page, 'mode', 'multi'); await seg(page, 'm.mode', 'tdm'); await seg(page, 'mode', 'quick'); await seg(page, 'q.mode', 'tdm');
  }
  await page.setViewportSize({ width: 1280, height: 720 });
}

// ---------------------------------------------------------------- told to both (Acceptance 6)
if (want('told')) {
  console.log('Told to both');
  const l = openLine(new GameSim({ level: 'drydock', mode: 'tdm', fill: 0 }, { send() {}, broadcast() {} }));
  if (!need(!!l, 'Drydock has 12 m of open floor in a line')) { /* nothing to stand on */ } else {
    const room = 'ff told ' + (Date.now() % 100000), W = WEAPONS.pistol;      // the pistol: one pull, one round
    // Sides are dealt in the order of coming, the first side on a tie. Cas opens the room with friendly fire and has the
    // first side; Ann's page comes second and has the other; Dan, who only stands where the match put him, the first
    // again; so Bo's page, the fourth, is with Ann. Cas and Dan have no page.
    const cas = await join('Cas', room, { ff: 1 });
    const enter = async (p, name) => {
      await fresh(p); await seg(p, 'mode', 'multi');
      await p.fill('.hero [data-opt="name"]', name); await p.fill('.hero [data-opt="m.room"]', room); await p.waitForTimeout(200);
      await p.goto(`${base}/?auto=multi&q=low`); await alive(p);
      // watched from here on: every state of the mark and the words, and every line of the list of kills, with its time
      return p.evaluate(() => {
        const g = window.__irontide.game, said = document.querySelector('#ownside'), log = window.__ff = { mark: [], own: [], kills: [], line: said.classList.contains('hidden') ? '' : said.textContent };
        const mark = document.querySelector('#hitmarker'), own = document.querySelector('#ownside'), kills = document.querySelector('#killfeed');
        const see = () => { const m = `${mark.className}|${mark.style.opacity}`; if (log.mark.at(-1)?.[1] !== m) log.mark.push([performance.now(), m]); const o = own.classList.contains('hidden') ? '' : own.textContent; if (log.own.at(-1)?.[1] !== o) log.own.push([performance.now(), o, g.me.hp]); requestAnimationFrame(see); };      // with what the player had left at that moment: it comes back by itself after a while
        // for a picture: while __hold is set, what the hud is told of a hit on the own side stays on screen
        const h = g.hud, mk = h.hitmarker.bind(h), os = h.ownSide.bind(h);
        h.hitmarker = (kill, own) => { mk(kill, own); if (own && window.__hold) h.hitT = 600; }; h.ownSide = (...a) => { os(...a); if (window.__hold && a[0]) h.ownT = 600; };
        // how long the words stand, by the game's own clock: a browser that draws in software runs it slower than the wall's
        const up = h.update.bind(h); log.stood = 0; h.update = (dt, ...a) => { if (!own.classList.contains('hidden')) log.stood += dt; return up(dt, ...a); };
        see(); new MutationObserver((list) => { for (const x of list) for (const n of x.addedNodes) log.kills.push([n.className, n.textContent]); }).observe(kills, { childList: true });
        return { id: g.me.id, team: g.me.team, name: g.roster.get(g.me.id).name, ff: g.ff, room: g.net.local ? '' : 'online', line: log.line };
      });
    };
    const pageB = watch(await browser.newPage({ viewport: { width: 1280, height: 720 } }));
    const A = await enter(page, 'Ann'), dan = await join('Dan', room), B = await enter(pageB, 'Bo');
    const other = await page.evaluate((id) => window.__irontide.game.roster.get(id)?.team, cas.hi.id);
    need(A.room === 'online' && A.team !== 0 && A.team === B.team && other !== A.team && A.ff === true && B.ff === true, `two pages are in one room on one side, Cas on the other (${other}), and their greeting says friendly fire, though neither page asked for it; found ${JSON.stringify([A, B])}`);
    need(A.line === FF_ON && B.line === FF_ON, `on entering, "${FF_ON}" stands under the sights of both; found "${A.line}" and "${B.line}"`);
    for (const p of [page, pageB]) await p.waitForFunction(() => window.__ff.own.at(-1)[1] === '', null, { timeout: 60000 }).catch(() => {});      // and goes by itself
    need(await page.evaluate(() => window.__ff.own.at(-1)[1] === '') && await pageB.evaluate(() => window.__ff.own.at(-1)[1] === ''), 'and is gone after a while');
    // Ann at the line's start, Bo 5 m ahead of her with his back to her
    const yaw = Math.atan2(-l.dx, -l.dz), stand = (p, at, pitch = 0) => p.evaluate(([x, y, z, yaw, pitch]) => { const g = window.__irontide.game; g.me.pos.set(x, y, z); g.me.vel.set(0, 0, 0); g.debugInput = { yaw, pitch, keys: [], fire: false, ads: true }; }, [l.x + l.dx * at, l.y, l.z + l.dz * at, yaw, pitch]);
    await stand(pageB, 5); await stand(page, 0, Math.atan2(1.15 - 1.62, 5));
    const there = await page.waitForFunction(([id, x, z]) => { const c = window.__irontide.game.chars.get(id); return c && c.alive && Math.hypot(c.pos.x - x, c.pos.z - z) < 0.2; }, [B.id, l.x + l.dx * 5, l.z + l.dz * 5], { timeout: 30000 }).then(() => true, () => false);
    need(there, 'Ann\'s page sees Bo 5 m ahead of her');
    // Cas of the other side 10 m ahead in the same line, behind Bo: three in a line (Acceptance 2, a player's round in the browser)
    const sees = (at) => page.waitForFunction(([id, x, z]) => { const c = window.__irontide.game.chars.get(id); return c && c.alive && Math.hypot(c.pos.x - x, c.pos.z - z) < 0.2; }, [cas.hi.id, at[0], at[2]], { timeout: 30000 }).then(() => true, () => false);
    const behind = [l.x + l.dx * 10, l.y, l.z + l.dz * 10]; cas.to(behind);
    need(await sees(behind), 'and Cas of the other side 10 m ahead, behind him in the same line');
    await page.waitForTimeout(600); await shot(page, 'told-before');
    const fire = (on) => page.evaluate((on) => { window.__irontide.game.debugInput.fire = on; }, on);
    const hp = () => pageB.evaluate(() => window.__irontide.game.me.hp);
    // one pull, one round: the pistol (the carbine fires on while the trigger is held)
    await page.evaluate(() => window.__irontide.game.switchWeapon('pistol')); await page.waitForTimeout(800);
    const pull = async () => {      // the trigger down until a round has left, then up until the page has seen it up
      const mag = await page.evaluate(() => { const g = window.__irontide.game; return g.me.ammo[g.me.weapon].mag; });
      await fire(true); await page.waitForFunction((mag) => { const g = window.__irontide.game; return g.me.ammo[g.me.weapon].mag < mag; }, mag, { timeout: 8000 }).catch(() => {});
      await fire(false); await page.waitForFunction(() => !window.__irontide.game._dbgFire, null, { timeout: 8000 }).catch(() => {});
    };
    // held for the picture: the mark and the words stay until both pages are saved
    await Promise.all([page, pageB].map((p) => p.evaluate(() => { window.__hold = true; })));
    let hit = false; for (let i = 0; i < 8 && !hit; i++) { await pull(); hit = await pageB.waitForFunction(() => window.__ff.own.some((o) => o[1].startsWith('Hit by your own side')), null, { timeout: 3000 }).then(() => true, () => false); }
    await page.waitForFunction(() => window.__ff.own.some((o) => o[1] === 'Own side'), null, { timeout: 3000 }).catch(() => {});
    await page.waitForTimeout(400); await shot(page, 'told-shooter'); await shot(pageB, 'told-hit');
    await Promise.all([page, pageB].map((p) => p.evaluate(() => { window.__hold = false; const h = window.__irontide.game.hud; h.hitT = 0.01; h.ownT = 0.01; })));
    const a1 = await page.evaluate(() => window.__ff), b1 = await pageB.evaluate(() => window.__ff), left = await hp();
    need(hit && a1.mark.some((m) => /\bown\b/.test(m[1]) && m[1].endsWith('|1')) && !a1.mark.some((m) => /\bkill\b/.test(m[1])), `the one who fired sees the mark of a hit on the own side, and no kill's mark; found ${JSON.stringify(a1.mark.map((m) => m[1]))}`);
    need(a1.own.some((o) => o[1] === 'Own side'), `and "Own side" under the sights; found ${JSON.stringify(a1.own.map((o) => o[1]))}`);
    need(b1.own.some((o) => o[1] === `Hit by your own side${A.name}`) && left < 100, `the one hit reads "Hit by your own side" with the name ${A.name}; found ${JSON.stringify(b1.own.map((o) => o[1]))}`);
    need(!b1.mark.some((m) => /\bown\b/.test(m[1])) && !b1.own.some((o) => o[1] === 'Own side'), 'the one hit sees no mark of having fired');
    { const took = 100 - (b1.own.find((o) => o[1].startsWith('Hit by your own side'))?.[2] ?? 100), zone = ['body', 'legs', 'head'].find((z) => damageAt(W, 5, z) === took);
      await sleep(500); need(cas.dmg.length === 0 && !!zone, `the round stopped at the first soldier it met: the teammate took ${took}, what the pistol does at 5 m to ${zone ? 'the ' + zone : 'no part of a body'}, and the enemy behind him nothing (${cas.dmg.length} hits)`); }
    // a second round, left alone: how long the words stand
    await page.waitForFunction(() => window.__ff.own.at(-1)[1] === ''); await pageB.waitForFunction(() => window.__ff.own.at(-1)[1] === '');
    { const n = await page.evaluate(() => { window.__ff.stood = 0; return window.__ff.own.length; }); let again = false; for (let i = 0; i < 8 && !again; i++) { await pull(); again = await page.waitForFunction((n) => window.__ff.own.length > n, n, { timeout: 3000 }).then(() => true, () => false); }
      await page.waitForFunction((n) => window.__ff.own.length > n + 1 && window.__ff.own.at(-1)[1] === '', n, { timeout: 60000 }).catch(() => {});
      const { own, stood } = await page.evaluate(() => window.__ff), o = own.slice(n), wall = o.length >= 2 ? (o.at(-1)[0] - o[0][0]) / 1000 : 0;
      need(again && o.length === 2 && stood >= 1.95 && stood < 2.4, `"Own side" stands for 2 s after a round on him, and goes: ${stood.toFixed(2)} s by the game's clock (${wall.toFixed(1)} s by the wall's, in this browser)`); }
    // Cas goes back to where he was put, out of the line: what follows is between the two
    if (cas.home) { cas.to(cas.home); need(await sees(cas.home), 'Cas is back at his base'); } else need(false, 'the match never said where it put Cas');
    // until he is down: the list of kills on both pages, the line that names the killer, the score
    let down = false; for (let i = 0; i < 10 && !down; i++) { await pull(); down = await pageB.waitForFunction(() => !window.__irontide.game.me.alive, null, { timeout: 1500 }).then(() => true, () => false); }
    need(down, 'Bo goes down by her rounds');
    await pageB.waitForFunction(() => !document.querySelector('#death').classList.contains('hidden'), null, { timeout: 5000 }).catch(() => {});
    const death = await pageB.evaluate(() => document.querySelector('#death p').textContent); await shot(pageB, 'told-killed'); await shot(page, 'told-kill-list');
    need(death.startsWith(`Killed by your own side: ${A.name}`), `the line that names the killer says it was his own side: "${death}"`);
    const a2 = await page.evaluate(() => window.__ff), b2 = await pageB.evaluate(() => window.__ff), marked = (k) => k[0] === 'own' && k[1].startsWith(`${A.name} own side · ${W.name.split(' ')[0]}`) && k[1].endsWith(` ${B.name}`);      // the list writes a weapon's short name
    need(a2.kills.some(marked) && b2.kills.some(marked), `the list of kills marks it on both pages, as "${A.name} own side · <weapon> ${B.name}" in a row of its own kind; found ${JSON.stringify(a2.kills)} and ${JSON.stringify(b2.kills)}`);
    need(await pageB.evaluate(() => document.querySelector('#ownside').classList.contains('hidden')), 'down, the words under his sights make room for the line that names the killer');
    need(!a2.mark.some((m) => /\bkill\b/.test(m[1])), 'no kill\'s mark for it');
    // the scoreboard: its head says friendly fire, and the kill is one less
    await page.evaluate(() => { window.__irontide.game.debugInput.keys = ['Tab']; }); await page.waitForFunction(() => !document.querySelector('#scoreboard').classList.contains('hidden'));
    const board = await page.evaluate(([a]) => { const g = window.__irontide.game; return { sub: document.querySelector('#scoreboard .sub').textContent, kills: g.roster.get(a).k, ts: g.match?.ts }; }, [A.id]);
    await shot(page, 'told-scoreboard'); await page.evaluate(() => { window.__irontide.game.debugInput.keys = []; });
    need(/friendly fire/.test(board.sub), `the scoreboard's head says it: "${board.sub}"`);
    need(board.kills === -1 && board.ts && board.ts[1] === 0 && board.ts[2] === 0, `she has a kill less and no side a point: ${JSON.stringify(board)}`);
    await pageB.close(); cas.ws.close(); dan.ws.close();
  }
}

// ---------------------------------------------------------------- the room list (Acceptance 8)
if (want('rooms')) {
  console.log('The room list');
  const n = Date.now() % 100000, room = `ff room ${n}`, plain = `ff plain ${n}`;
  const eve = await join('Eve', room, { ff: 1 }), dee = await join('Dee', plain);
  await fresh(page); await seg(page, 'mode', 'multi'); await page.waitForSelector(`button.room[data-room="${room}"]`); await page.waitForSelector(`button.room[data-room="${plain}"]`);
  const marks = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('button.room')].map((b) => [b.dataset.room, b.querySelector('.goods').textContent])));
  need(marks[room] === '◆ Friendly fire' && marks[plain] === '', `the list names it for the room that has it and not for the one without: ${JSON.stringify(marks)}`);
  // the summary is of the room named in the Room field (a click on a room in the list joins it)
  await tick(page, 'm.ff', true); await page.fill('.hero [data-opt="m.room"]', plain); await page.waitForTimeout(400);
  need(!/friendly fire/.test(await summary(page)), `the summary of the open room without says nothing of it, the player's own tick set or not: "${await summary(page)}"`);
  await tick(page, 'm.ff', false); await page.fill('.hero [data-opt="m.room"]', room); await page.waitForTimeout(400);
  need(/ · friendly fire( · |$)/.test(await summary(page)), `the summary of the open room with it names it, the player's own tick unset: "${await summary(page)}"`);
  await shot(page, 'rooms'); eve.ws.close(); dee.ws.close();
}

// ---------------------------------------------------------------- a scripted start (Acceptance 8)
if (want('start')) {
  console.log('A scripted start');
  const ff = async (url) => { await page.goto(base + url); await alive(page); return page.evaluate(() => { const g = window.__irontide.game; return { page: g.ff, sim: g.net.sim?.ff ?? null }; }); };
  { const a = await ff('/?auto=tdm&bots=3&q=low&level=drydock&ff=1'); need(a.page === true && a.sim === true, `&ff=1 beside ?auto=tdm starts a match with it; found ${JSON.stringify(a)}`); }
  { const a = await ff('/?auto=tdm&bots=3&q=low&level=drydock'); need(a.page === false && a.sim === false, `nothing said is off; found ${JSON.stringify(a)}`); }
  { const a = await ff('/?auto=sab&bots=3&q=low&level=drydock&ff=1'); need(a.page === true && a.sim === true, `&ff=1 beside ?auto=sab likewise; found ${JSON.stringify(a)}`); }
  { const a = await ff('/?auto=dm&bots=3&q=low&level=drydock&ff=1'); need(a.page === false && a.sim === false, `a deathmatch has no sides and none; found ${JSON.stringify(a)}`); }
  // from the menu, by the tick: a quick match, and a room it opens
  console.log('By the tick');
  const drop = async () => { await page.click('#go'); await alive(page); return page.evaluate(() => { const g = window.__irontide.game; return { page: g.ff, sim: g.net.sim?.ff ?? null, online: !g.net.local, mode: g.mode }; }); };
  const back = async () => { await page.evaluate(() => window.__irontide.toMenu()); await page.waitForFunction(() => !document.querySelector('#menu').classList.contains('hidden')); };
  await fresh(page); await seg(page, 'mode', 'quick'); await seg(page, 'q.mode', 'tdm'); await tick(page, 'q.ff', true);
  { const a = await drop(); need(a.mode === 'tdm' && a.page === true && a.sim === true, `ticked, a quick match of Team deathmatch is played with it; found ${JSON.stringify(a)}`); await back(); }
  await seg(page, 'q.mode', 'ctf');
  { const a = await drop(), kept = await page.evaluate(() => window.__irontide.settings.q.ff); need(a.mode === 'ctf' && a.page === false && a.sim === false && kept === 'on', `the tick still stored (${kept}), a quick match of Capture the flag is played without: the tick counts where it shows; found ${JSON.stringify(a)}`); await back(); }
  { const room = `ff own ${Date.now() % 100000}`; await seg(page, 'mode', 'multi'); await seg(page, 'm.mode', 'tdm'); await page.fill('.hero [data-opt="m.room"]', room); await tick(page, 'm.ff', true); await page.waitForTimeout(300);
    const a = await drop(), listed = (await (await fetch(`${base}/status`)).json()).find((r) => r.room === room);
    need(a.online && a.page === true && listed?.ff === true, `ticked, the room the page opens is played with it, and the server's list says so; found ${JSON.stringify(a)}, listed ${JSON.stringify(listed?.ff)}`); await back(); }
}

await browser.close();
if (errors.length) { failed++; console.log(`  FAIL ${errors.length} errors on the pages`); }
console.log(failed ? `friendly fire in the browser: ${failed} failed` : 'friendly fire in the browser: OK');
process.exit(failed ? 1 : 0);
