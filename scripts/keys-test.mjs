// Assignable controls (client/src/binds.js, bindui.js, the input code of game.js):  node scripts/keys-test.mjs [port=5178]
// Needs a build (npm run build). It starts its own server and a headless browser that has a page to go back to, and
// presses real keys and mouse buttons. The side buttons go through the browser's debugging interface, because
// Playwright's own mouse knows only left, right and middle. In a match the bot stands still, so nobody shoots the
// player while the checks run. Each case is one of docs/sdlc/mouse-buttons/spec.md, Acceptance 2; the last section is
// about the keys a browser keeps to itself (Ctrl+W closes the tab, Ctrl and the wheel zoom) and about full screen in
// a match, where the game gets them. Prints "keys ok".
import { spawn } from 'node:child_process';
import { launch } from './browser.mjs';

const port = +(process.argv[2] || 5178), base = `http://localhost:${port}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const server = spawn('node', ['server/index.js', '--port', String(port)], { stdio: ['ignore', 'pipe', 'pipe'] });
let out = ''; server.stdout.on('data', (d) => { out += d; }); server.stderr.on('data', (d) => { out += d; });
for (let i = 0; i < 100 && !out.includes('server on'); i++) await sleep(100);

const fails = []; let section = '';
const need = (ok, what) => { if (!ok) { fails.push(`${section}: ${what}`); console.log(`  FAILED  ${what}`); } };
const say = (name) => { section = name; console.log(name); };
// The spec's table, written out again here so that a slip in binds.js shows: what each slot reads, and the default input.
const TABLE = { forward: ['W', '—', 'KeyW'], back: ['S', '—', 'KeyS'], left: ['A', '—', 'KeyA'], right: ['D', '—', 'KeyD'], sprint: ['Left Shift', '—', 'ShiftLeft'],
  jump: ['Space', '—', 'Space'], crouch: ['Left Ctrl', 'C', 'ControlLeft'], leanL: ['Q', '—', 'KeyQ'], leanR: ['E', '—', 'KeyE'], fire: ['Left button', '—', 'Mouse0'],
  aim: ['Right button', '—', 'Mouse2'], reload: ['R', '—', 'KeyR'], mode: ['B', 'V', 'KeyB'], carbine: ['1', '—', 'Digit1'], lmg: ['2', '—', 'Digit2'], shotgun: ['3', '—', 'Digit3'],
  marksman: ['4', '—', 'Digit4'], smg: ['5', '—', 'Digit5'], pistol: ['6', '—', 'Digit6'], next: ['—', '—', null], prev: ['—', '—', null], use: ['F', '—', 'KeyF'], scores: ['Tab', '—', 'Tab'], chat: ['Enter', '—', 'Enter'] };
const HELD = ['forward', 'back', 'left', 'right', 'sprint', 'jump', 'crouch', 'leanL', 'leanR', 'fire', 'use', 'scores'];      // on for as long as the input is down
const BTN = { Mouse0: ['left', 1], Mouse1: ['middle', 4], Mouse2: ['right', 2], Mouse3: ['back', 8], Mouse4: ['forward', 16] };

let browser, errors = [];
try {
  if (!out.includes('server on')) throw new Error(`the server did not start on port ${port}: ${out.slice(0, 300)}`);
  let page; ({ browser, page, errors } = await launch({ width: 1600, height: 900 }));
  const cdp = await page.context().newCDPSession(page);
  // In a match a wait is also a few frames of the game, so that a slow machine has drawn what the check then reads.
  let inMatch = false; const wait = page.waitForTimeout.bind(page);
  page.waitForTimeout = async (ms) => { await wait(ms); if (inMatch) await page.evaluate(() => new Promise((res) => { const f0 = window.__frames, tick = () => (window.__frames - f0 >= 3 ? res() : setTimeout(tick, 15)); tick(); })).catch(() => {}); };
  const at = { x: 300, y: 320 };                              // where the mouse is for a pretended button: left of the panel
  const down = (i) => (BTN[i] ? cdp.send('Input.dispatchMouseEvent', { type: 'mousePressed', ...at, button: BTN[i][0], buttons: BTN[i][1], clickCount: 1 }) : page.keyboard.down(i));
  const up = (i) => (BTN[i] ? cdp.send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...at, button: BTN[i][0], buttons: 0, clickCount: 1 }) : page.keyboard.up(i));
  const tap = async (i, ms = 70) => { await down(i); await page.waitForTimeout(ms); await up(i); await page.waitForTimeout(50); };
  const href = () => page.evaluate(() => location.href);
  const ready = () => page.waitForFunction(() => window.__irontide && !document.querySelector('#menu.hidden'), null, { timeout: 180000 });
  const openMenu = async () => { await page.goto(`${base}/`); await ready(); };
  const stored = () => page.evaluate(() => localStorage.getItem('irontide.p.' + window.__irontide.profiles.id));      // the active player's entry (profiles.js): the controls are theirs
  const keys = async () => JSON.parse((await stored()) || '{}').keys;
  const slot = (a, s) => `#binds .slot[data-action="${a}"][data-slot="${s}"]`;
  const panelOpen = () => page.evaluate(() => document.querySelector('#drawer-controls').classList.contains('open'));
  const openPanel = async () => { if (!(await panelOpen())) { await page.click('#controlsBtn'); await page.waitForTimeout(400); } };
  const closePanel = async () => { if (await panelOpen()) { await page.click('#drawer-controls .x'); await page.waitForTimeout(400); } };
  const text = (a, s) => page.textContent(slot(a, s));
  const line = () => page.evaluate(() => document.querySelector('#binds .said')?.textContent || '');
  const waiting = () => page.evaluate(() => document.querySelectorAll('#binds .slot.wait').length);
  const assign = async (a, s, input) => { await openPanel(); await page.click(slot(a, s)); await tap(input); };
  const empty = async (a, s) => { await openPanel(); await page.click(`#binds .clr[data-action="${a}"][data-slot="${s}"]`); };
  const table = () => page.evaluate(() => { const t = {}; for (const b of document.querySelectorAll('#binds .slot')) (t[b.dataset.action] ||= [])[+b.dataset.slot] = b.textContent; return t; });
  const marked = () => page.evaluate(() => [...document.querySelectorAll('#binds .a.warn span')].map((e) => e.textContent));
  const st = () => page.evaluate(() => { const g = window.__irontide.game, me = g.me; return { weapon: me.weapon, reload: !!me.reload, aim: g.aimOn, y: me.pos.y, air: me.airT, lean: me.lean, crouch: !!me.crouch, mag: me.ammo[me.weapon].mag, use: !!me.use, alive: me.alive, paused: g.paused, x: me.pos.x, z: me.pos.z, yaw: me.yaw }; });
  const acts = () => page.evaluate((list) => list.filter((a) => window.__irontide.game.act(a)), HELD);
  let pretended = false;                                      // this browser gave the page no pointer lock: the script says it has it
  /** A match from the menu, in the same page: one bot that stands still, and the mouse taken as a click takes it. */
  const match = async (opts = { mode: 'dm', level: 'drydock', fill: 2, skill: 'easy' }) => {
    await closePanel(); inMatch = false;
    await page.evaluate((o) => { window.__irontide.playLocal(o); }, opts);
    await page.waitForFunction(() => { const g = window.__irontide.game; return g.active && g.me?.alive && document.querySelector('#loading').classList.contains('hidden'); }, null, { timeout: 180000 });
    await page.waitForTimeout(600);
    await page.evaluate(() => { const g = window.__irontide.game; g.net.paused = true; g.me.vel.set(0, 0, 0); });
    if (!pretended) {
      await tap('Mouse0');
      const got = await page.waitForFunction(() => document.pointerLockElement === window.__irontide.engine.canvas, null, { timeout: 4000 }).then(() => true, () => false);
      if (!got) { pretended = true; console.log('  note: this browser gives no pointer lock; the script pretends the game has it'); }
    }
    if (pretended) await page.evaluate(() => { const c = window.__irontide.engine.canvas; Object.defineProperty(document, 'pointerLockElement', { configurable: true, get: () => c }); });
    await page.evaluate(() => { const g = window.__irontide.game; g.held.clear(); g.aimOn = false; g.firePressed = false; });
    inMatch = true;
  };
  const toMenu = async () => { inMatch = false; await page.evaluate(() => { window.__irontide.toMenu(); document.exitPointerLock?.(); }); await page.waitForSelector('#menu:not(.hidden)'); await page.waitForTimeout(200); };
  const low = () => page.evaluate(() => { const me = window.__irontide.game.me; me.reload = null; me.ammo[me.weapon].mag = 3; });      // room in the magazine: a reload can start
  const reloads = async (i) => { await low(); await tap(i); return (await st()).reload; };
  const seen = () => page.evaluate(() => window.__seen.splice(0));
  const watch = () => page.evaluate(() => { window.__mark = 1; if (!window.__seen) { window.__seen = []; for (const t of ['mousedown', 'mouseup', 'auxclick']) addEventListener(t, (e) => window.__seen.push([t, e.button, e.defaultPrevented])); } });

  // ------------------------------------------------------------ the guard is real
  say('The guard is real');
  // Does this browser go back on a pretended side button at all? Asked on two plain pages, where nothing holds the button.
  let goesBack;
  { const p2 = await browser.newPage(), c2 = await p2.context().newCDPSession(p2), ev = { ...at, button: 'back', clickCount: 1 };
    await p2.goto(`${base}/status`); await p2.goto(`${base}/status?again`);
    await c2.send('Input.dispatchMouseEvent', { type: 'mousePressed', buttons: 8, ...ev }); await c2.send('Input.dispatchMouseEvent', { type: 'mouseReleased', buttons: 0, ...ev });
    goesBack = await p2.waitForFunction(() => !location.search, null, { timeout: 8000 }).then(() => true, () => false);
    await p2.close(); }
  console.log(goesBack ? '  a pretended back button takes this browser back on a page that does not hold it: the checks below can fail'
    : '  note: this browser never goes back on a pretended button; below, only each event\'s default is checked');
  await page.goto(`${base}/status`); await openMenu(); errors.length = 0;      // a page to go back to; the status page has no icon, which is not the game's error

  // ------------------------------------------------------------ defaults
  say('Defaults');
  need(!(await keys()), `nothing is stored at first, found ${JSON.stringify(await keys())}`);
  await openPanel();
  { const t = await table(), ids = Object.keys(TABLE);
    need(Object.keys(t).length === 24 && ids.every((a) => t[a]), `the panel lists the 24 actions, found ${Object.keys(t).length}`);
    for (const a of ids) need(t[a]?.[0] === TABLE[a][0] && t[a]?.[1] === TABLE[a][1], `${a} reads ${TABLE[a].slice(0, 2).join(' / ')}, found ${t[a]?.join(' / ')}`);
    need((await marked()).length === 0, `no action is marked, found ${await marked()}`); }
  const start = { href: await href(), n: await page.evaluate(() => history.length) };
  await match(); await watch();
  for (const a of HELD) {
    const input = TABLE[a][2]; await down(input); await page.waitForTimeout(90);
    const on = await acts(); need(on.length === 1 && on[0] === a, `${input} holds ${a} and nothing else, found ${on.join(',') || 'nothing'}`);
    if (a === 'scores') need(await page.evaluate(() => !document.querySelector('#scoreboard').classList.contains('hidden')), 'Tab shows the scoreboard');
    await up(input); await page.waitForTimeout(60); need((await acts()).length === 0, `${a} is off once ${input} is up`);
  }
  await page.evaluate(() => window.__irontide.game.held.clear());
  { await down('KeyC'); await page.waitForTimeout(350); need((await st()).crouch, 'C crouches too'); await up('KeyC'); await page.waitForTimeout(500); }
  { const a = await st(); await down('KeyW'); await page.waitForTimeout(600); await up('KeyW'); const b = await st();
    const fwd = -(b.x - a.x) * Math.sin(a.yaw) - (b.z - a.z) * Math.cos(a.yaw); need(fwd > 0.3, `W walks forward, moved ${fwd.toFixed(2)} m`); }
  { await down('Space'); await page.waitForTimeout(140); const s = await st(); await up('Space'); need(s.air > 0, 'Space jumps'); await page.waitForTimeout(900); }
  { await down('KeyE'); await page.waitForTimeout(450); const r = (await st()).lean; await up('KeyE'); await page.waitForTimeout(450);
    await down('KeyQ'); await page.waitForTimeout(450); const l = (await st()).lean; await up('KeyQ'); await page.waitForTimeout(300);
    need(r * l < 0 && Math.abs(r) > 0.2 && Math.abs(l) > 0.2, `Q and E lean to two sides, found ${l.toFixed(2)} and ${r.toFixed(2)}`); }
  { const m0 = (await st()).mag; await down('Mouse0'); await page.waitForTimeout(450); await up('Mouse0'); need((await st()).mag < m0, 'the left button fires'); }
  { await tap('Mouse2'); const on = (await st()).aim; await tap('Mouse2'); need(on && !(await st()).aim, 'the right button raises the sights, and lowers them again'); }
  need(await reloads('KeyR'), 'R reloads');
  for (const w of ['pistol', 'smg', 'marksman', 'shotgun', 'lmg', 'carbine']) { await tap(TABLE[w][2]); need((await st()).weapon === w, `${TABLE[w][2]} takes the ${w}`); }
  // what one pull fires (docs/sdlc/weapons-model/spec.md, Acceptance 5): B and V go through the weapon's ways, the HUD names the one that is set
  { const says = () => page.textContent('#ammo .mode'), set = () => page.evaluate(() => window.__irontide.game.modeOf(window.__irontide.game.me.weapon));
    const fill = () => page.evaluate(() => { const me = window.__irontide.game.me; me.reload = null; me.ammo[me.weapon].mag = 30; });
    const pull = async (ms) => { await fill(); await page.waitForTimeout(700); const a = (await st()).mag; await down('Mouse0'); await page.waitForTimeout(ms); await up('Mouse0'); await page.waitForTimeout(900); return a - (await st()).mag; };
    await page.waitForTimeout(700); const first = [await says(), await set()];
    await tap('KeyB'); await page.waitForTimeout(150); const second = [await says(), await set()];
    need(first.join() === 'Auto,auto' && second.join() === 'Three,three', `the carbine starts on Auto, and B sets three rounds; the HUD says so (found ${first[0]}, then ${second[0]})`);
    const three = await pull(1100); need(three === 3, `one long pull in "three" fires three rounds, found ${three}`);
    await page.evaluate(() => { const me = window.__irontide.game.me; me.reload = null; me.ammo[me.weapon].mag = 2; }); await page.waitForTimeout(500);
    await down('Mouse0'); await page.waitForTimeout(900); await up('Mouse0'); await page.waitForTimeout(300);
    need((await st()).mag === 0 || (await st()).reload, 'with two rounds left a pull in "three" fires the two'); await fill(); await page.waitForTimeout(400);
    await tap('KeyV'); await page.waitForTimeout(150); const third = [await says(), await set()]; const one = await pull(1100);
    need(third.join() === 'Single,one' && one === 1, `V, the second key, sets one round a pull (found ${third[0]}, ${one} fired in a long pull)`);
    await tap('Digit2'); await page.waitForTimeout(900); const mg = await says(); await tap('KeyB'); await page.waitForTimeout(150);
    need(mg === 'Auto' && (await says()) === 'Auto', 'the machine gun fires automatic only: B changes nothing');
    await tap('Digit1'); await page.waitForTimeout(900); need((await says()) === 'Single', `back at the carbine its mode is as it was left, found ${await says()}`);
    // a death: the match runs for it, and the bots fall with the player, so that none is near when they are all back
    await page.evaluate(() => { const g = window.__irontide.game, sim = g.net.sim; for (const e of [...sim.ents.values()]) sim.kill(e, null, 'fall', false); g.net.paused = false; });
    await page.waitForFunction(() => !window.__irontide.game.me.alive, null, { timeout: 8000 }).catch(() => {}); await page.waitForFunction(() => window.__irontide.game.me.alive, null, { timeout: 40000 }).catch(() => {});
    await page.evaluate(() => { const g = window.__irontide.game; g.net.paused = true; g.me.vel.set(0, 0, 0); g.held.clear(); g.aimOn = false; g.firePressed = false; });
    await page.waitForTimeout(900); { const s = await st(); need(s.alive && s.weapon === 'carbine' && (await says()) === 'Single', `and after a death too, found ${await says()} on the ${s.weapon}${s.alive ? '' : ', and the player did not come back'}`); }
    await tap('KeyB'); await page.waitForTimeout(150); need((await says()) === 'Auto', 'B once more: automatic again');
    await tap('Digit5'); await page.waitForTimeout(900); const s1 = await says(); await tap('KeyB'); await page.waitForTimeout(150); const s2 = await says(); await tap('KeyB'); await page.waitForTimeout(150);
    need(s1 === 'Auto' && s2 === 'Single' && (await says()) === 'Auto', `the submachine gun fires automatic or one round (found ${s1}, ${s2}, ${await says()})`);
    await tap('Digit1'); await page.waitForTimeout(600); }
  await tap('Enter'); need(!(await page.evaluate(() => window.__irontide.game.chatting)), 'Enter opens no chat in a match without a server');
  { await low(); const a = await st(); for (const i of ['Mouse1', 'Mouse3', 'Mouse4']) await tap(i); await page.waitForTimeout(700);
    const b = await st(), ev = await seen();
    need(b.weapon === a.weapon && !b.reload && !b.aim && (await acts()).length === 0, 'the side buttons and the wheel click trigger nothing');
    need((await href()) === start.href && (await page.evaluate(() => history.length)) === start.n && (await page.evaluate(() => window.__mark)) === 1, `the address stays, found ${await href()}`);
    const loose = ev.filter(([, b2, kept]) => [1, 3, 4].includes(b2) && !kept);
    need(ev.filter(([, b2]) => [1, 3, 4].includes(b2)).length >= 6 && loose.length === 0, `in a match every event of a side button or the wheel click is kept from the browser, loose: ${JSON.stringify(loose)}`); }
  await toMenu();

  // ------------------------------------------------------------ assign, each on its own
  say('Assign');
  await assign('reload', 1, 'Mouse3');
  need((await text('reload', 1)) === 'Mouse 4', `Reload's second slot reads Mouse 4, found ${await text('reload', 1)}`);
  need((await text('reload', 0)) === 'R' && (await line()) === '', `R stays and no line is shown, found "${await line()}"`);
  need(JSON.stringify(await keys()) === '{"reload":["KeyR","Mouse3"]}', `only Reload is stored, found ${JSON.stringify(await keys())}`);
  need((await href()) === start.href, 'assigning a side button leaves the address');
  say('Each on its own');
  await assign('leanL', 0, 'KeyZ');
  await match(); await watch();
  need(await reloads('Mouse3'), 'Mouse 4 reloads'); need(await reloads('KeyR'), 'R still reloads');
  need((await href()) === start.href && (await page.evaluate(() => history.length)) === start.n && (await page.evaluate(() => window.__mark)) === 1, 'address and history are what they were');
  { await page.evaluate(() => { window.__irontide.game.me.reload = null; });
    await down('KeyZ'); await page.waitForTimeout(450); const z = (await st()).lean; await up('KeyZ'); await page.waitForTimeout(450);
    await down('KeyQ'); await page.waitForTimeout(450); const q = (await st()).lean, held = await acts(); await up('KeyQ'); await page.waitForTimeout(100);
    await down('KeyE'); await page.waitForTimeout(450); const e = (await st()).lean; await up('KeyE'); await page.waitForTimeout(300);
    need(Math.abs(z) > 0.2 && z * e < 0, `Z leans left and E still leans right, found ${z.toFixed(2)} and ${e.toFixed(2)}`);
    need(Math.abs(q) < 0.05 && held.length === 0, `Q does nothing any more, lean ${q.toFixed(2)}`); }
  await toMenu();

  // ------------------------------------------------------------ kept, twice
  say('Kept');
  await openMenu(); await openPanel();
  need((await text('reload', 1)) === 'Mouse 4' && (await text('leanL', 0)) === 'Z', `after reloading the page the slots read Mouse 4 and Z, found ${await text('reload', 1)} and ${await text('leanL', 0)}`);
  await match(); need(await reloads('Mouse3'), 'Mouse 4 still reloads after reloading the page'); await toMenu();
  say('Twice');
  { const before = await stored(); await assign('reload', 1, 'Mouse3');
    need((await stored()) === before && (await line()) === '' && (await waiting()) === 0, `the same input in the same slot again stores the same and shows no line, line "${await line()}"`); }

  // ------------------------------------------------------------ taken
  say('Taken');
  await assign('aim', 1, 'Mouse3');
  need((await text('reload', 1)) === '—' && (await text('aim', 1)) === 'Mouse 4', `Mouse 4 left Reload for Aim, found ${await text('reload', 1)} and ${await text('aim', 1)}`);
  need(/Reload/.test(await line()) && /keeps R/.test(await line()), `the line names Reload and what it keeps, found "${await line()}"`);
  await assign('use', 0, 'KeyR');
  need(/Reload has no key now/.test(await line()) && (await marked()).includes('Reload'), `taking R says that Reload has no key now and marks it, found "${await line()}"`);
  need(await page.evaluate(() => document.querySelector('#controlsBtn').classList.contains('warn')), 'the menu\'s Controls button is marked');
  await assign('reload', 0, 'KeyR'); await assign('use', 0, 'KeyF');
  need((await marked()).length === 0 && !(await page.evaluate(() => document.querySelector('#controlsBtn').classList.contains('warn'))), 'the marks go when every action has a key again');
  await match();
  { await tap('Mouse3'); const on = (await st()).aim; await tap('Mouse3'); need(on && !(await st()).aim, 'Mouse 4 aims');
    need(!(await reloads('Mouse3')), 'Mouse 4 no longer reloads'); await tap('Mouse3'); }
  await toMenu();

  // ------------------------------------------------------------ empty
  say('Empty');
  await empty('jump', 0);
  need((await text('jump', 0)) === '—' && (await marked()).includes('Jump'), `Jump without a key is marked, marked: ${await marked()}`);
  need(await page.evaluate(() => document.querySelector('#controlsBtn').classList.contains('warn')), 'the Controls button is marked for Jump');
  need(!(await marked()).some((n) => /weapon/i.test(n)), 'Next and Previous weapon, empty by default, are not marked');
  await match();
  { await down('Space'); await page.waitForTimeout(160); const s = await st(); await up('Space'); need(s.air === 0 && s.alive, 'the match runs and Space jumps no more'); }
  await toMenu();

  // ------------------------------------------------------------ half-way, refused
  say('Half-way');
  { const before = await stored(); await openPanel();
    await page.click(slot('sprint', 1)); need((await waiting()) === 1 && /Sprint/.test(await line()), 'a clicked slot waits and says for what');
    await page.keyboard.press('Escape'); need((await waiting()) === 0 && (await panelOpen()), 'Esc ends the wait and leaves the panel open');
    // elsewhere: a place on the menu that is no button, row or panel, wherever the menu's rows lie today (a fixed place was the Drop in button once the menu grew a row)
    const empty = await page.evaluate(() => { for (let y = 60; y < innerHeight - 20; y += 30) for (let x = 20; x < innerWidth - 20; x += 30) { const el = document.elementFromPoint(x, y); if (el && !el.closest('button, a, input, select, label, .seg, .row, .drawer, [data-opt], #drawer-controls')) return [x, y]; } return [5, 5]; });
    await page.click(slot('sprint', 1)); await page.mouse.click(...empty); await page.waitForTimeout(400);
    need((await waiting()) === 0, 'a click elsewhere ends the wait');
    await openPanel(); await page.click(slot('sprint', 1)); await page.click('#drawer-controls .x'); await page.waitForTimeout(400); need((await waiting()) === 0, 'closing the panel ends the wait');
    await openPanel(); await page.click(slot('sprint', 1)); await page.evaluate(() => window.dispatchEvent(new Event('blur'))); need((await waiting()) === 0, 'leaving the window ends the wait');
    await page.click(slot('sprint', 1)); await page.click(slot('use', 1)); need((await waiting()) === 1 && /Interact/.test(await line()), 'a click on another slot moves the wait there');
    await page.keyboard.press('Escape');
    need((await stored()) === before, 'none of the ended waits stored anything'); }
  say('Refused');
  { const before = await stored(), perf = await page.evaluate(() => window.__irontide.settings.perf);
    await page.click(slot('sprint', 1)); await page.keyboard.press('KeyP');
    need(/P stays/.test(await line()) && (await waiting()) === 1, `P is refused with a line and the slot goes on waiting, found "${await line()}"`);
    need((await page.evaluate(() => window.__irontide.settings.perf)) === perf, 'P pressed for a slot does not switch the frame rate readout');
    await page.keyboard.press('MetaLeft'); need(/system/.test(await line()) && (await waiting()) === 1, `the system's key is refused, found "${await line()}"`);
    await page.keyboard.press('Escape'); need((await text('sprint', 1)) === '—' && (await stored()) === before, 'Esc is not assigned either, and nothing was stored');
    await page.click(slot('sprint', 1)); await page.click(slot('sprint', 1));
    need((await text('sprint', 1)) === 'Left button' && /Fire has no key now/.test(await line()), `a left click on the waiting slot assigns the left button, found ${await text('sprint', 1)}, "${await line()}"`);
    await page.click(slot('fire', 1)); await tap('Mouse0'); need((await waiting()) === 0 && (await text('fire', 1)) === '—', 'a left click beside the waiting slot assigns nothing');
    await page.waitForTimeout(400); await openPanel();      // that click, on the menu, also closed the panel
    await page.click(slot('fire', 0)); await page.click(slot('fire', 0));
    need((await text('sprint', 1)) === '—' && (await text('fire', 0)) === 'Left button', `the left button goes back to Fire, found ${await text('fire', 0)}`); }
  say('Half-way: a held button and the pause');
  await assign('use', 1, 'Mouse3'); await match();
  { await down('Mouse3'); await page.waitForTimeout(120); const on = await acts();
    if (pretended) await page.evaluate(() => { window.__irontide.game.setPaused(true); document.querySelector('#pause').classList.remove('hidden'); });
    else await page.evaluate(() => document.exitPointerLock());
    await page.waitForFunction(() => window.__irontide.game.paused, null, { timeout: 5000 }).catch(() => {});
    const paused = (await st()).paused, during = await acts();
    await page.click('#resume'); await page.waitForTimeout(300); const after = await acts(), resumed = !(await st()).paused; await up('Mouse3');
    need(on.join() === 'use', `Mouse 4 holds Interact, found ${on.join(',') || 'nothing'}`);
    need(paused && during.length === 0, 'the action stops when the pause opens');
    need(resumed && after.length === 0, 'and is off after Resume, though the button never came up'); }
  await toMenu();

  // ------------------------------------------------------------ Sabotage: Interact sets the charge, from either slot
  say('Sabotage: Interact sets the charge');
  await match({ mode: 'sab', level: 'drydock', fill: 2, skill: 'easy' });
  for (const input of ['KeyF', 'Mouse3']) {
    // a new match with the player attacking and carrying, the one bot standing at its base, and the player inside site A
    await page.evaluate(() => { const g = window.__irontide.game, sim = g.net.sim, sab = sim.sab; sab.reset(); sab.attack = sim.ents.get(g.me.id).team; sab.hand(); for (const b of sim.ents.values()) if (b.ai) b.ai.mode = 'hold'; g.net.paused = false; });
    await page.waitForFunction(() => window.__irontide.game.sab.stage === 'freeze', null, { timeout: 5000 }).catch(() => {});      // the new round has reached the page: the stage of the one before is not taken for its own
    await page.waitForFunction(() => window.__irontide.game.sab.stage === 'live', null, { timeout: 10000 });
    await page.evaluate(() => { const g = window.__irontide.game, a = g.sab.sites[0]; g.me.pos.set(a.x, a.y, a.z); g.me.vel.set(0, 0, 0); });
    await page.waitForFunction(() => !!window.__irontide.game.sabAsk, null, { timeout: 3000 }).catch(() => {});
    const asked = await page.evaluate(() => window.__irontide.game.sabAsk || '');
    await down(input);
    const set = await page.waitForFunction(() => window.__irontide.game.sab.charge.at === 3, null, { timeout: 8000 }).then(() => true, () => false);
    await up(input);
    need(/set the charge/.test(asked), `inside a site the carrier is asked to hold Interact, found "${asked}"`);
    need(set, `${input === 'KeyF' ? 'F' : 'Mouse 4'}, held, sets the charge`);
  }
  need((await table()).use.join() === 'F,Mouse 4', `Interact still reads F and Mouse 4, found ${(await table()).use.join()}`);
  await toMenu();

  // ------------------------------------------------------------ restore
  say('Restore');
  await assign('reload', 1, 'Mouse3'); await assign('pistol', 1, 'KeyG');
  await page.evaluate(() => { const i = document.querySelector('#drawer-settings input[data-opt="sens"]'); i.value = 22; i.dispatchEvent(new Event('input', { bubbles: true })); });
  { const before = await stored(); await openPanel();
    need(JSON.parse(before).sens === 22 && (await text('jump', 0)) === '—' && (await text('pistol', 1)) === 'G' && (await text('reload', 1)) === 'Mouse 4', 'set up: Reload on Mouse 4, the sidearm on G, Jump empty, sensitivity 22');
    await page.click('#bindReset'); need(await page.isVisible('#bindAsk'), 'Restore defaults asks first');
    await page.click('#bindNo'); need((await stored()) === before && (await text('pistol', 1)) === 'G' && !(await page.isVisible('#bindAsk')), '"Keep mine" changes nothing');
    await page.click('#bindReset'); await page.click('#bindYes');
    const t = await table(), s = JSON.parse(await stored());
    need(Object.keys(TABLE).every((a) => t[a][0] === TABLE[a][0] && t[a][1] === TABLE[a][1]), `all 22 rows read the table's inputs again, found ${JSON.stringify(t)}`);
    need((await marked()).length === 0 && !(await page.evaluate(() => document.querySelector('#controlsBtn').classList.contains('warn'))), 'every mark is gone');
    need(!('keys' in s) && s.sens === 22, `no keys are stored and the sensitivity is still 22, found keys ${JSON.stringify(s.keys)}, sens ${s.sens}`);
    const once = await stored(); await page.click('#bindReset'); await page.click('#bindYes');
    need((await stored()) === once, 'restoring again changes nothing'); }
  await match();
  { await down('Space'); await page.waitForTimeout(140); const s = await st(); await up('Space'); need(s.air > 0, 'Space jumps again'); await page.waitForTimeout(900);
    await tap('KeyG'); need((await st()).weapon === 'carbine', 'G does nothing any more'); need(!(await reloads('Mouse3')), 'Mouse 4 does nothing any more'); }
  await toMenu(); await openMenu(); await openPanel();
  { const t = await table(); need(Object.keys(TABLE).every((a) => t[a][0] === TABLE[a][0] && t[a][1] === TABLE[a][1]), 'the defaults are there after reloading the page'); }

  // ------------------------------------------------------------ names
  say('Names');
  await assign('reload', 0, 'Mouse3'); await assign('pistol', 0, 'KeyG');
  { const legend = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('#legend span')].map((s) => [s.querySelector('em').textContent, [...s.querySelectorAll('kbd')].map((k) => k.textContent).join(' ')])));
    need(legend.Reload === 'M4', `the menu's legend names Mouse 4 for Reload, found ${legend.Reload}`);
    need(/G/.test(legend.Weapons) && !/6/.test(legend.Weapons), `and G among the weapons in place of 6, found ${legend.Weapons}`);
    need(legend['Fire mode'] === 'B', `and B for the fire mode, found ${legend['Fire mode']}`); }
  await match({ mode: 'campaign', level: 'range' });
  { const r = await page.evaluate(() => {
      const { game, binds } = window.__irontide, lines = game.level.campaign.stages.map((s) => s.say).filter(Boolean);
      const reload = lines.find((l) => l[1].includes('{reload}')); game.onMessage({ t: 'say', who: reload[0], s: reload[1] });
      return { shown: document.querySelector('#subtitle')?.textContent || '', marks: lines.filter((l) => /[{}]/.test(binds.fill(l[1]))).length, n: lines.length, others: [...document.querySelectorAll('#ammo .others span')].map((s) => s.textContent.trim()) };
    });
    need(/Mouse 4 reloads/.test(r.shown) && !/\bR reloads|\{/.test(r.shown), `the training officer names Mouse 4 where he named R, found "${r.shown}"`);
    need(r.n >= 6 && r.marks === 0, `every line of the course fills its marks, ${r.marks} of ${r.n} left one`);
    need(r.others.some((s) => /^G\s*P-9/.test(s)), `the weapon bar shows G for the sidearm, found ${r.others.join(' | ')}`); }
  await toMenu(); await openPanel(); await page.click('#bindReset'); await page.click('#bindYes');

  // ------------------------------------------------------------ no store
  say('No store');
  { const before = await stored();
    await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('no room', 'QuotaExceededError'); }; });
    await assign('pistol', 1, 'KeyG'); need((await text('pistol', 1)) === 'G', 'with storing refused the slot still takes G');
    await match(); await tap('KeyG'); need((await st()).weapon === 'pistol', 'and G takes the sidearm until the page is closed'); await toMenu();
    need((await stored()) === before, 'nothing reached the store'); }
  need(errors.length === 0, `no errors so far, found ${errors.length}: ${errors.slice(0, 3).join(' | ')}`);

  // ------------------------------------------------------------ broken store
  say('Broken store');
  for (const [what, bad, check] of [
    ['keys as a number', 7, (b) => b.reload.join() === 'KeyR,'],
    ['an action that is not a list of two', { reload: 'x', aim: ['Mouse3'], use: ['KeyF', 'KeyT', 'KeyY'] }, (b) => b.reload.join() === 'KeyR,' && b.aim.join() === 'Mouse2,' && b.use.join() === 'KeyF,'],
    ['an unknown input', { reload: ['Escape', null], jump: [12, null], use: ['<img>', null] }, (b) => b.reload.join() === 'KeyR,' && b.jump.join() === 'Space,' && b.use.join() === 'KeyF,'],
    ['one input on two actions', { reload: ['KeyG', null], use: ['KeyG', 'KeyT'] }, (b) => b.reload.join() === 'KeyG,' && b.use.join() === ',KeyT'],
    ['an unknown action', { fly: ['KeyG', null], reload: ['KeyR', 'KeyT'] }, (b) => b.reload.join() === 'KeyR,KeyT' && !('fly' in b)],
    ['a key given to the submachine gun', { smg: ['KeyG', 'Mouse3'] }, (b) => b.smg.join() === 'KeyG,Mouse3' && b.lmg.join() === 'Digit2,'],      // it is a weapon of its own again (D-198)
    ['a sidearm kept on 5, from before the submachine gun had that key', { pistol: ['Digit5', 'KeyG'] }, (b) => b.pistol.join() === 'Digit5,KeyG' && b.smg.join() === 'Digit6,'],      // the player's choice stays; the new weapon takes the next free number
    ['a carbine moved to 6', { carbine: ['Digit6', null] }, (b) => b.carbine.join() === 'Digit6,' && b.smg.join() === 'Digit5,' && b.pistol.join() === 'Digit1,'],
  ]) {
    errors.length = 0;
    // the store of before there were players, with the broken controls in it: the first load makes the first player of it
    await page.evaluate((k) => { Storage.prototype.clear.call(localStorage); Storage.prototype.setItem.call(localStorage, 'irontide', JSON.stringify({ v: 2, sens: 22, keys: k })); }, bad).catch(() => {});
    await page.goto(`${base}/?x=${encodeURIComponent(what)}`); await ready();
    if ((await page.evaluate(() => window.__irontide.settings.sens)) !== 22) {      // the page before had storing switched off: write again on this fresh one
      await page.evaluate((k) => { localStorage.clear(); localStorage.setItem('irontide', JSON.stringify({ v: 2, sens: 22, keys: k })); }, bad); await page.goto(`${base}/?y=${encodeURIComponent(what)}`); await ready(); }
    const b = await page.evaluate((ids) => Object.fromEntries(ids.map((a) => [a, window.__irontide.binds.inputs(a)])), Object.keys(TABLE));
    const all = Object.values(b).flat().filter(Boolean);
    need(errors.length === 0, `${what}: the page loads without an error, found ${errors.slice(0, 2).join(' | ')}`);
    need(new Set(all).size === all.length, `${what}: no input is on two actions`);
    need(check(b), `${what}: what could not be read has its defaults, found ${JSON.stringify({ reload: b.reload, aim: b.aim, use: b.use, jump: b.jump })}`);
  }
  await page.evaluate(() => localStorage.clear());

  // ------------------------------------------------------------ chat
  say('Chat');
  await page.evaluate(() => localStorage.setItem('irontide', JSON.stringify({ v: 2, m: { server: '', room: 'keys-test', mode: 'dm', level: 'drydock', fill: 0 }, keys: { pistol: ['Digit5', 'KeyG'] } })));
  errors.length = 0;
  await page.goto(`${base}/?auto=multi&q=low`);
  await page.waitForFunction(() => { const g = window.__irontide?.game; return g?.active && g.me?.alive && !g.net.local; }, null, { timeout: 180000 });
  await page.waitForTimeout(800);
  { await low(); const a = await st();
    await page.keyboard.press('Enter'); await page.waitForTimeout(250);
    const open = await page.evaluate(() => window.__irontide.game.chatting && !document.querySelector('#chatin').classList.contains('hidden'));
    await page.keyboard.type('rig 2 g'); await page.waitForTimeout(150);
    const typed = await page.inputValue('#chatin'), b = await st();
    await page.keyboard.press('Enter'); await page.waitForTimeout(400);
    need(open, 'Enter opens the chat in a multiplayer room');
    need(typed === 'rig 2 g', `the keys type, found "${typed}"`);
    need(b.weapon === a.weapon && !b.reload, `a typed line with R, G and 2 in it changes no weapon and starts no reload, weapon ${b.weapon}`);
    need(!(await page.evaluate(() => window.__irontide.game.chatting)), 'Enter sends the line and closes the chat');
    need(/rig 2 g/.test(await page.textContent('#chatlog')), 'the line is in the chat'); }

  // ------------------------------------------------------------ the browser's own keys
  // Ctrl is crouch, and Ctrl+W, Ctrl+Shift+W and Ctrl+Shift+Q close the tab, the window and the browser on Linux and
  // Windows: keys a page in a window is never shown, so it cannot keep them. In a match the page therefore asks before
  // it goes. And Ctrl with the wheel zooms a page that does not take the roll for itself.
  say('The browser\'s own keys');
  { const asks = () => page.evaluate(() => { const e = new Event('beforeunload', { cancelable: true }); window.dispatchEvent(e); return e.defaultPrevented; });
    await openMenu();
    need(!(await asks()), 'on the menu the page goes without a question');
    await match();
    need(await asks(), 'in a match the page asks before it is closed or left');
    const a = await st();
    await page.keyboard.down('ControlLeft');
    const kept = await page.evaluate(() => { const e = new WheelEvent('wheel', { deltaY: 120, ctrlKey: true, cancelable: true, bubbles: true }); window.__irontide.engine.canvas.dispatchEvent(e); return e.defaultPrevented; });
    await page.waitForTimeout(250); const b = await st();
    await page.keyboard.up('ControlLeft'); await page.waitForTimeout(100);
    need(kept, 'a roll of the wheel with Ctrl held is the game\'s: the browser is not left to zoom the page');
    need(b.weapon !== a.weapon, `and it cycles the weapon as without Ctrl, ${a.weapon} -> ${b.weapon}`);
    await page.evaluate(() => { window.__irontide.game.ended = true; });
    need(!(await asks()), 'once the match is over the page goes without a question');
    await page.evaluate(() => { window.__irontide.game.ended = false; });
    // Full screen in a match (the setting, on where Ctrl with a letter is a browser's key): the click that starts a match
    // takes the whole screen; in it a browser shows the page Ctrl+W and Ctrl+T before it acts, and the game keeps both;
    // on the menu the window is a window again; with the setting off a match is played in the window.
    await toMenu();
    const dropIn = async () => {
      await page.evaluate(() => { const s = window.__irontide.settings; s.mode = 'quick'; s.q.mode = 'dm'; s.q.level = 'drydock'; s.q.bots = 1; });
      await page.click('#go');
      await page.waitForFunction(() => { const g = window.__irontide.game; return g.active && g.me?.alive && document.querySelector('#loading').classList.contains('hidden'); }, null, { timeout: 180000 });
      await page.waitForTimeout(500);
    };
    const full = () => page.evaluate(() => !!document.fullscreenElement);
    need((await page.evaluate(() => window.__irontide.settings.full)) === 'on', 'Full screen in a match starts on in a browser on Linux');
    await dropIn();
    need(await full(), 'a match started by a click takes the whole screen');
    await page.evaluate(() => { window.__kept = {}; addEventListener('keydown', (e) => { if (e.ctrlKey) window.__kept[e.code] = e.defaultPrevented; }); });
    await page.keyboard.down('ControlLeft'); await page.keyboard.press('KeyW'); await page.keyboard.press('KeyT'); await page.keyboard.up('ControlLeft');
    const keptKeys = await page.evaluate(() => window.__kept);
    need(keptKeys.KeyW === true && keptKeys.KeyT === true, `in a match the game keeps a key pressed with Ctrl, its own (W) and any other (T): ${JSON.stringify(keptKeys)}`);
    await toMenu();
    need(!(await full()), 'back on the menu the window is a window again');
    await page.evaluate(() => { window.__irontide.settings.full = 'off'; });
    await dropIn();
    need(!(await full()), 'with the setting off a match is played in the window');
    // The browser itself, told to load the page anew: it asks, and "stay" keeps the match. Closing a tab asks the same
    // question by the same rule, but this headless browser closes a page without it, so the reload stands for both.
    await tap('Mouse0');                                        // a browser asks only on a page that has been used
    let asked = ''; page.once('dialog', (d) => { asked = d.type(); d.dismiss().catch(() => {}); });
    page.reload({ timeout: 5000 }).catch(() => {});
    await sleep(1500);
    need(asked === 'beforeunload', `told to load the page anew in a match, the browser asks first${asked ? `, found a ${asked}` : ': it did not'}`);
    need(!page.isClosed() && await page.evaluate(() => window.__irontide.game.active).catch(() => false), 'and after "stay" the match is still there');
  }
  need(errors.length === 0, `no errors at the end, found ${errors.length}: ${errors.slice(0, 3).join(' | ')}`);
} catch (e) { fails.push(`${section}: the script stopped: ${e.message.split('\n')[0]}`); console.log(e.stack.split('\n').slice(0, 4).join('\n')); }
await browser?.close(); server.kill();
if (fails.length) { console.log(`\n${fails.length} failed:\n- ${fails.join('\n- ')}`); process.exit(1); }
console.log('keys ok');
