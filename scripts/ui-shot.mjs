// Captures every menu / HUD state for visual review: node scripts/ui-shot.mjs <outPrefix> <baseUrl> [group ...]
// groups: menu, fit, weapons, rooms, campaign, states, dm, tdm, ctf, sab, onelife, goods (default: all). W/H env set the viewport.
// weapons checks as well as it shows (docs/sdlc/weapons-model/spec.md, Acceptance 7): six cards in the menu and the one of
// the weapon in hand on the training range, each saying what its sheet says, inside the screen. Exit code 1 if not.
// fit checks the opening screen with every row of options that can show at once (team deathmatch with One life, in a quick
// match and for a new room; the campaign): nothing above the hero is covered, no row leaves the screen, breaks in two or
// runs under the room list, nothing scrolls. Run it at each screen size that matters: W=1280 H=720, 1600 x 900, 1710 x 992.
// rooms needs a game server behind <baseUrl>: it puts players into two rooms and joins one from the menu's list.
import WebSocket from 'ws';
import { launch } from './browser.mjs';
const [prefix, base, ...groups] = process.argv.slice(2);
const want = (g) => !groups.length || groups.includes(g);
const { browser, page, errors } = await launch();
const shot = async (n) => { await page.screenshot({ path: `${prefix}-${n}.jpg`, type: 'jpeg', quality: 90 }); console.log('saved', `${prefix}-${n}.jpg`); };
const frames = (n = 8) => page.waitForFunction((k) => { window.__f0 ??= window.__frames || 0; return (window.__frames || 0) - window.__f0 > k; }, n).then(() => page.evaluate(() => { window.__f0 = undefined; }));
const alive = () => page.waitForFunction(() => window.__irontide?.game.me?.alive);
const G = (fn, arg) => page.evaluate(fn, arg);

if (want('menu')) {
  await page.goto(base + '/?q=medium', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(350); await shot('loading');
  await page.waitForFunction(() => !document.querySelector('#menu').classList.contains('hidden'));
  await G(() => { localStorage.removeItem('irontide'); }); await page.reload();
  await page.waitForFunction(() => !document.querySelector('#menu').classList.contains('hidden'));
  await frames(20); await shot('menu-quick');
  await page.click('[data-opt="mode"] [data-v="campaign"]'); await frames(4); await shot('menu-campaign');
  await page.click('[data-opt="mode"] [data-v="multi"]'); await frames(4); await shot('menu-multi');
  await page.click('[data-opt="mode"] [data-v="quick"]');
  await page.click('[data-drawer="settings"]'); await page.waitForTimeout(450); await shot('menu-settings');
  await page.click('[data-drawer="controls"]'); await page.waitForTimeout(450); await shot('menu-controls');
  await page.keyboard.press('Escape'); await page.waitForTimeout(350);
  console.log('drawers closed:', await G(() => !document.querySelector('.drawer.open')));
}

if (want('fit')) {
  const size = page.viewportSize(), bad = [];
  await page.goto(base + '/?q=low', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !document.querySelector('#menu').classList.contains('hidden'));
  await G(() => { localStorage.removeItem('irontide'); }); await page.reload();
  await page.waitForFunction(() => !document.querySelector('#menu').classList.contains('hidden'));
  await frames(10);
  const tick = async (sel) => { if (!(await G((s) => document.querySelector(s).checked, sel))) await page.click(sel); };
  const CASES = [['quick', async () => { await page.click('[data-opt="q.mode"] [data-v="tdm"]'); await tick('[data-opt="q.onelife"]'); }], ['campaign', async () => {}],
    ['multi', async () => { await page.click('[data-opt="m.mode"] [data-v="tdm"]'); await tick('[data-opt="m.onelife"]'); }],
    // the longest summary line there is: a room name of 24 wide letters, the level with the longest name, the longest round
    ['multi-long', async () => { await page.click('[data-opt="mode"] [data-v="multi"]'); await page.fill('[data-opt="m.room"]', 'W'.repeat(24)); await page.click('[data-opt="m.level"] [data-v="crosswind"]'); await page.click('[data-opt="m.lifeRound"] [data-v="360"]'); }]];
  for (const [mode, set] of CASES) {
    await page.click(`[data-opt="mode"] [data-v="${mode.split('-')[0]}"]`); await set(); await frames(6);
    const m = await G(() => {
      const box = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; }, seen = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
      const hero = document.querySelector('.hero'), top = box(document.querySelector('.topbar')), rooms = document.querySelector('.rooms'), rb = rooms && seen(rooms) ? box(rooms) : null;
      const px = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--px')) || innerWidth / 1600;
      const lines = (el) => { const r = document.createRange(); r.selectNodeContents(el); return new Set([...r.getClientRects()].filter((q) => q.width > 1 && q.height > 1).map((q) => Math.round(q.top / 4))).size; };
      const rows = [...hero.querySelectorAll('.opts .row')].filter(seen).map((row) => {
        const b = box(row), kids = [...row.children].filter(seen), right = Math.max(...kids.map((k) => box(k).r)), name = row.textContent.trim().replace(/\s+/g, ' ').slice(0, 28);
        const texts = [...row.querySelectorAll('label:not(.check), .seg button, .check span')].filter(seen);      // a row's small words (.lbl) may fold inside its height: the Level row's do
        return { name, h: b.h / px, right, past: Math.max(right - innerWidth, 0), two: texts.filter((e) => lines(e) > 1).map((e) => e.textContent.trim().slice(0, 24)),
          under: rb ? kids.some((k) => { const q = box(k); return q.r > rb.l && q.l < rb.r && q.b > rb.t && q.t < rb.b; }) : false,
          over: kids.some((k, i) => kids.slice(i + 1).some((o) => { const a = box(k), c = box(o); return a.r > c.l + 1 && a.l < c.r - 1 && a.b > c.t + 1 && a.t < c.b - 1; })) };
      });
      const sum = document.querySelector('#summary');
      return { px, topbar: top.b, hero: box(hero), rows, summary: { lines: lines(sum), text: sum.textContent.trim(), right: box(sum).r }, legend: box(document.querySelector('#legend')).l, scroll: [document.documentElement.scrollHeight - innerHeight, document.querySelector('#menu').scrollHeight - document.querySelector('#menu').clientHeight] };
    });
    const room = (m.hero.t - m.topbar) / m.px, faults = [];
    if (room < 0) faults.push(`the hero reaches ${(-room).toFixed(0)} units under the top bar`);
    if (m.hero.b > size.height + 0.5) faults.push('the hero leaves the screen at the bottom');
    for (const r of m.rows) {
      if (r.h > 47) faults.push(`the row "${r.name}" is ${r.h.toFixed(0)} units high, not one line of 46`);
      if (r.two.length) faults.push(`in two lines: ${r.two.join(', ')}`);
      if (r.past > 0.5) faults.push(`the row "${r.name}" leaves the screen by ${r.past.toFixed(0)} px`);
      if (r.under) faults.push(`the row "${r.name}" runs under the room list`);
      if (r.over) faults.push(`in the row "${r.name}" one thing covers another`);
    }
    if (m.scroll[0] > 1 || m.scroll[1] > 1) faults.push(`the page scrolls (${m.scroll.join(', ')} px)`);
    if (m.summary.lines > 2) faults.push(`the summary line takes ${m.summary.lines} lines`);
    if (m.summary.right > m.legend - 4) faults.push('the summary line reaches the legend of keys');
    console.log(`${faults.length ? 'fit FAILED' : 'fit ok'}: ${mode} at ${size.width} x ${size.height}: ${m.rows.length} rows of options, ${room.toFixed(0)} units of room left above the hero${m.summary.lines > 1 ? `, the summary in ${m.summary.lines} lines` : ''}${faults.length ? ': ' + faults.join('; ') : ''}`);
    console.log(`  summary: ${m.summary.text}`);
    if (faults.length) { bad.push(mode); process.exitCode = 1; }
    await shot(`fit-${mode}-${size.width}`);
  }
  await page.click('[data-opt="mode"] [data-v="quick"]');
}

if (want('weapons')) {
  const { WEAPON_ORDER, cardOf } = await import('../shared/weapons.js'), bad = [], need = (ok, what) => { console.log((ok ? '  ok   ' : '  FAIL ') + what); if (!ok) bad.push(what); };
  /** What a card on the page says and where it lies: its texts in the order cardOf gives them, the tags it is made of, its box. */
  const read = (sel) => G((sel) => [...document.querySelectorAll(sel)].map((c) => { const r = c.getBoundingClientRect(), t = (q) => [...c.querySelectorAll(q)].map((e) => e.textContent); return {
    key: c.dataset.weapon, name: t('header b')[0], is: t('header .lbl')[0], digit: t('header kbd')[0] ?? null, words: t('.words p span'), rows: t('dt').map((d, i) => [d, t('dd')[i]]),
    tags: [...new Set([...c.querySelectorAll('*')].map((e) => e.tagName))].sort().join(' '), box: [r.left, r.top, r.right, r.bottom], seen: getComputedStyle(c).visibility !== 'hidden' && r.width > 0 }; }), sel);
  const same = (c, way = 'real') => { const w = cardOf(c.key, way); return c.name === w.name && c.is === w.is && c.words.join('|') === [w.for, w.good, w.bad].join('|') && JSON.stringify(c.rows) === JSON.stringify(w.rows); };
  const size = page.viewportSize(), inside = (c) => c.box[0] >= 0 && c.box[1] >= 0 && c.box[2] <= size.width + 0.5 && c.box[3] <= size.height + 0.5;
  await page.goto(base + '/?q=low', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !document.querySelector('#menu').classList.contains('hidden'));
  await G(() => { localStorage.removeItem('irontide'); }); await page.reload();
  await page.waitForFunction(() => !document.querySelector('#menu').classList.contains('hidden'));
  await frames(10); await page.click('[data-drawer="weapons"]'); await page.waitForTimeout(600); await shot('weapons-menu');
  { const cards = await read('#weaponCards .wcard'), scroll = await G(() => { const d = document.querySelector('#drawer-weapons'); return d.scrollHeight - d.clientHeight; });
    need(cards.length === 6 && cards.map((c) => c.key).join() === WEAPON_ORDER.join(), `the Weapons drawer shows six cards in the order of their keys (${cards.map((c) => c.key).join(', ')})`);
    need(cards.every(same), 'each card says what its sheet says: its name, what it is for, good at and bad at, and the table\'s numbers');
    need(cards.every((c, i) => c.digit === String(i + 1)), `each card names its key (${cards.map((c) => c.digit).join(' ')})`);
    need(cards.every((c) => c.seen && inside(c)) && scroll <= 1, `all six lie inside a screen of ${size.width} x ${size.height} with nothing to scroll (${Math.max(0, scroll)} px over)`);
    need(cards.every((c) => c.tags === 'B DD DIV DL DT HEADER I KBD P SPAN'), `a card is made of its own parts only: its texts went in as text (${[...new Set(cards.map((c) => c.tags))].join(' / ')})`); }
  // The cards are for the way of shooting the next match has (docs/sdlc/shooting-choice/spec.md, Acceptance 8): with the
  // switch on Real they and the line under the heading are as they were; on Easy neither speaks of sights that wander.
  const drawer = () => G(() => ({ sub: document.querySelector('#weaponsSub').textContent, all: document.querySelector('#drawer-weapons').innerText, ways: [...new Set([...document.querySelectorAll('#weaponCards .wcard')].map((c) => c.dataset.way))].join() }));
  { const d = await drawer(); need(d.ways === 'real' && /sights wander/.test(d.sub) && /Sights wander at/i.test(d.all), `with the switch on Real the cards and the line under the heading speak of sights that wander ("${d.sub.slice(0, 60)}…")`); }
  await page.keyboard.press('Escape'); await page.waitForTimeout(300);
  await page.click('#shootSeg [data-v="easy"]'); await frames(4); await page.click('[data-drawer="weapons"]'); await page.waitForTimeout(600); await shot('weapons-menu-easy');
  { const cards = await read('#weaponCards .wcard'), d = await drawer(), scroll = await G(() => { const e = document.querySelector('#drawer-weapons'); return e.scrollHeight - e.clientHeight; });
    need(cards.length === 6 && d.ways === 'easy' && cards.every((c) => same(c, 'easy')), 'with the switch on Easy each card says what the easy way\'s card says: its words, its cone in place of the wandering sights, its kick');
    need(!/wander|drift|sway|stead/i.test(d.all), `and nothing in the drawer speaks of sights that wander: the line under the heading reads "${d.sub}"`);
    need(cards.every((c) => c.seen && inside(c)) && scroll <= 1, `the easy cards lie inside a screen of ${size.width} x ${size.height} with nothing to scroll (${Math.max(0, scroll)} px over)`);
    await page.keyboard.press('Escape'); await page.waitForTimeout(200); await page.click('[data-opt="mode"] [data-v="range"]'); await frames(4); await page.click('[data-drawer="weapons"]'); await page.waitForTimeout(600);
    const r = await drawer(); need(r.ways === 'real' && /sights wander/.test(r.sub), 'with Training chosen the cards are the real way\'s, whatever the switch says');
    await page.keyboard.press('Escape'); await page.waitForTimeout(200); await page.click('[data-opt="mode"] [data-v="quick"]'); await page.click('#shootSeg [data-v="real"]'); await frames(4); }
  await page.goto(base + '/?auto=range&q=low'); await alive(); await frames(30);
  for (const w of ['carbine', 'smg']) {
    await G((k) => { const g = window.__irontide.game; g.debugInput = { yaw: 0, pitch: 0, keys: [] }; g.switchWeapon(k); }, w); await page.waitForTimeout(900);
    const [c] = await read('#wcard .wcard'), others = await G(() => document.querySelectorAll('#wcard .wcard').length);
    need(!!c && others === 1 && c.key === w && same(c), `on the training range the card of the weapon in hand stands at the lane: ${w}`);
    need(!!c && c.seen && inside(c) && c.box[2] < size.width * 0.36, `and it lies inside the screen, clear of the middle (to ${c ? Math.round(c.box[2]) : '-'} px of ${size.width})`);
    await shot('weapons-range-' + w);
  }
  await G(() => window.__irontide.toMenu()); await page.waitForTimeout(600);
  await page.goto(base + '/?auto=dm&bots=2&level=drydock&q=low'); await alive(); await frames(20);
  need((await G(() => document.querySelector('#wcard').classList.contains('hidden') && !document.querySelector('#wcard .wcard'))), 'in a match there is no card on the screen');
  if (bad.length) { console.log('weapons FAILED: ' + bad.join('; ')); process.exitCode = 1; } else console.log('weapons ok');
}

if (want('rooms')) {
  const join = (name, room, mode, level, more = {}) => new Promise((res, rej) => { const ws = new WebSocket(`${base.replace('http', 'ws')}/ws?${new URLSearchParams({ name, room, mode, level, fill: 8, ...more })}`); ws.on('message', (d) => { if (JSON.parse(d).t === 'hi') res(ws); }); ws.on('error', rej); });
  const there = await Promise.all([join('Alice', 'ui-shot quay', 'tdm', 'ropewalk'), join('Bob', 'ui-shot quay', 'tdm', 'ropewalk'), join('Kim', 'ui-shot pier', 'dm', 'breakers'), join('Lou', 'ui-shot yard', 'sab', 'drydock'), join('Ned', 'ui-shot lives', 'tdm', 'drydock', { onelife: 1 })]).catch(() => null);      // the last: team deathmatch with One life
  if (!there) console.log('rooms: no game server behind', base, '- skipped');
  else {
    await page.goto(base + '/?q=medium'); await page.waitForFunction(() => !document.querySelector('#menu').classList.contains('hidden'));
    await page.click('[data-opt="mode"] [data-v="multi"]'); await page.waitForSelector('button.room[data-room="ui-shot pier"]'); await frames(4);
    console.log('rooms listed:', JSON.stringify(await G(() => [...document.querySelectorAll('button.room')].map((b) => [...b.children].map((c) => c.textContent).filter(Boolean).join(' | ')))));
    // A room's row: its lines stand close under one another, and Join ends at the right on the last of them
    const rowFaults = await G(() => {
      const u = Math.min(innerWidth / 1600, innerHeight / 900), out = [];
      for (const b of document.querySelectorAll('button.room')) {
        const box = (q) => { const x = b.querySelector(q)?.getBoundingClientRect(); return x && x.height ? x : null; };
        const lines = ['.who', '.aim', '.goods', '.names', '.state'].map(box).filter(Boolean), join = box('.join'), last = lines[lines.length - 1];
        const gap = Math.max(0, ...lines.slice(1).map((x, i) => x.top - lines[i].bottom));
        if (gap > 8 * u) out.push(`${b.dataset.room}: ${Math.round(gap / u)} units of nothing between two of its lines`);
        if (join && Math.abs(join.bottom - last.bottom) > 6 * u) out.push(`${b.dataset.room}: Join ends ${Math.round((last.bottom - join.bottom) / u)} units above its last line`);
      }
      return out;
    });
    console.log(rowFaults.length ? 'room rows FAILED: ' + rowFaults.join('; ') : 'room rows ok: the lines of each room stand close under one another and Join ends on the last');
    if (rowFaults.length) process.exitCode = 1;
    console.log('on the Multiplayer button:', await G(() => document.querySelector('#playing').textContent), '| the button reads:', await G(() => document.querySelector('#goLabel').textContent));
    await shot('menu-rooms');
    await page.click('button.room[data-room="ui-shot pier"]'); await alive();
    console.log('joined by a click:', JSON.stringify(await G(() => { const g = window.__irontide.game; return { level: g.level.id, mode: g.mode, players: [...g.roster.values()].filter((r) => !r.bot).map((r) => r.name) }; })));
    await G(() => window.__irontide.toMenu()); for (const ws of there) ws.close();
    await page.waitForFunction(() => !document.querySelector('button.room[data-room^="ui-shot"]')); console.log('rooms listed after everyone left:', await G(() => document.querySelectorAll('button.room[data-room^="ui-shot"]').length));
  }
}

if (want('campaign')) {
  await page.goto(base + '/?auto=campaign&q=medium'); await alive();
  await G(() => { window.__irontide.game.debugInput = { keys: [] }; });
  await page.waitForTimeout(1800); await shot('camp-start');
  // compass check: face north / east / toward the objective
  for (const [name, yaw] of [['north', 0], ['east', -Math.PI / 2], ['south', Math.PI], ['west', Math.PI / 2]]) {
    await G((y) => { window.__irontide.game.debugInput = { keys: [], yaw: y, pitch: 0 }; }, yaw); await frames(4);
    console.log(name, JSON.stringify(await G(() => { const h = window.__irontide.game.hud.cmp; return { heading: +h.heading.toFixed(1), markers: h.markers.map((m) => `${m.kind}@${m.bearing.toFixed(0)}/${Math.round(m.dist)}m`) }; })));
    if (name === 'east') await shot('camp-east');
  }
}

if (want('states')) {
  await page.goto(base + '/?auto=dm&bots=0&q=medium'); await alive();
  await G(() => { const g = window.__irontide.game; g.debugInput = { keys: [], yaw: -2.2, pitch: -0.04, fire: true }; });
  await page.waitForTimeout(1300); await G(() => { window.__irontide.game.debugInput.fire = false; }); await frames(3); await shot('st-fired');
  await G(() => { window.__irontide.game.startReload(); }); await page.waitForTimeout(900); await shot('st-reload');
  await page.waitForTimeout(2200);
  await G(() => { const g = window.__irontide.game, p = g.me.pos; g.me.ammo.carbine.mag = 4; g.hud.setHealth(28); g.hud.setHealth = () => {};
    g.obj = { i: 2, n: 6, kind: 'interact', text: 'Shut down the generator', at: [p.x + 40, 0.6, p.z], prompt: 'Hold F to kill the generator' }; g.hud.setObjective(g.obj); g.hud.objProgress('interact', 0.4, 0, 3);
    g.hud.subtitle('OVERWATCH', 'Generator is north-east, behind the sheet-metal screens. Kill it and their floodlights go.');
    g.hud.killfeed('You', 'Kessler', 'carbine', true, true, false); g.hud.killfeed('Marek', 'Ito', 'marksman', false, false, false);
    g.hud.chat('Voss', 'push the quay, I have the crane'); g.hud.damageFrom(1.2); });
  for (const [name, yaw] of [['objEast-faceEast', -Math.PI / 2], ['objEast-faceNorth', 0], ['objEast-faceWest', Math.PI / 2]]) {
    await G((y) => { const g = window.__irontide.game; g.debugInput = { keys: [], yaw: y, pitch: 0 }; g.hud.gunfire(g.me.pos.x + 12, g.me.pos.z - 20); g.hud.gunfire(g.me.pos.x - 30, g.me.pos.z - 4); }, yaw); await frames(4);
    console.log(name, JSON.stringify(await G(() => { const h = window.__irontide.game.hud.cmp; return { heading: +h.heading.toFixed(1), obj: h.markers.filter((m) => m.kind === 'obj').map((m) => +m.bearing.toFixed(1)) }; })));
    await shot('st-' + name);
  }
  await G(() => { const g = window.__irontide.game; g.switchWeapon('marksman'); }); await page.waitForTimeout(900); await shot('st-rifle');
  await G(() => { const g = window.__irontide.game; g.switchWeapon('pistol'); g.hud.prompt = ((f) => (t, p) => f.call(g.hud, 'Hold F to kill the generator', 0.55))(g.hud.prompt); }); await page.waitForTimeout(700); await shot('st-pistol-prompt');
  await G(() => { const g = window.__irontide.game; g.hud.death('Killed by Kessler — redeploying…'); }); await frames(2); await shot('st-death');
  await G(() => { const g = window.__irontide.game; g.hud.death(null); g.hud.banner('Mission complete', 'Time 6:42', 'Press Esc to return to the menu'); }); await frames(2); await shot('st-banner');
  await G(() => { const g = window.__irontide.game; g.hud.banner(null); g.setPaused(true); document.querySelector('#pause').classList.remove('hidden'); }); await frames(2); await shot('st-pause');
}

for (const mode of ['dm', 'tdm', 'ctf']) {
  if (!want(mode)) continue;
  await page.goto(`${base}/?auto=${mode}&bots=11&q=medium`); await alive();
  await G(() => { window.__irontide.game.debugInput = { keys: ['KeyW'], pitch: 0 }; });
  await page.waitForTimeout(5000); await shot(mode + '-hud');
  await G(() => { window.__irontide.game.debugInput = { keys: ['Tab'] }; }); await frames(4); await shot(mode + '-scores');
}
// Sabotage: a round played by the script from its start to the blast, then the next one watched from behind a mate.
// The match runs in the page, so the script reaches into its sim to put the player where a picture needs them.
if (want('sab')) {
  // the menu with the mode chosen: a quick match, and a new room
  await page.goto(base + '/?q=medium'); await page.waitForFunction(() => !document.querySelector('#menu').classList.contains('hidden'));
  await G(() => { localStorage.removeItem('irontide'); }); await page.reload(); await page.waitForFunction(() => !document.querySelector('#menu').classList.contains('hidden'));
  await page.click('[data-opt="mode"] [data-v="quick"]'); await page.click('[data-opt="q.mode"] [data-v="sab"]'); await page.click('[data-opt="q.round"] [data-v="120"]'); await frames(6);
  console.log('menu, quick match:', JSON.stringify(await G(() => ({ button: document.querySelector('[data-opt="q.mode"] [data-v="sab"]').textContent, round: !document.querySelector('[data-if="q.mode=sab"]').classList.contains('hidden'), summary: document.querySelector('#summary').textContent })))); await shot('sab-menu');
  await page.click('[data-opt="q.mode"] [data-v="tdm"]'); await frames(3); console.log('the round row is gone with another game type:', await G(() => document.querySelector('[data-if="q.mode=sab"]').classList.contains('hidden')));
  await page.click('[data-opt="mode"] [data-v="multi"]'); await page.click('[data-opt="m.mode"] [data-v="sab"]'); await frames(6);
  console.log('menu, a new room:', JSON.stringify(await G(() => ({ button: document.querySelector('[data-opt="m.mode"] [data-v="sab"]').textContent, round: !document.querySelector('[data-if="m.mode=sab"]').classList.contains('hidden'), summary: document.querySelector('#summary').textContent })))); await shot('sab-menu-room');
  await page.goto(base + '/?auto=sab&bots=9&q=medium&level=' + (process.env.LEVEL || 'drydock')); await alive();
  const state = () => G(() => { const g = window.__irontide.game, s = g.sab; return { stage: s.stage, round: s.round, at: s.charge.at, left: Math.round(g.sabLeft()), job: g.sabJob, ask: g.sabAsk, p: g.sabP, won: s.won.join(':'), watch: document.querySelector('#watch').textContent, banner: document.querySelector('#banner h1').textContent + ' / ' + document.querySelector('#banner p').textContent }; });
  // the player attacks and carries the charge; the bots stand where they start until the pictures of this round are taken
  await G(() => {
    const g = window.__irontide.game, sim = g.net.sim, sab = sim.sab, e = sim.ents.get(g.me.id);
    if (e.team !== sab.attack) {                            // onto the attackers' side, for a bot of theirs, and the round begins again
      const b = [...sim.ents.values()].find((x) => x.bot && x.team === sab.attack); b.team = e.team; e.team = sab.attack;
      for (const x of [e, b]) sim.out.broadcast({ t: 'side', id: x.id, team: x.team, crew: x.crew });
      sab.round--; sab.begin();
    }
    for (const b of sim.ents.values()) if (b.ai) b.ai.mode = 'hold';
  });
  await frames(6); console.log('start', JSON.stringify(await state())); await shot('sab-start');
  await page.waitForFunction(() => window.__irontide.game.sab.stage === 'live');
  await G(() => { const g = window.__irontide.game, a = g.sab.sites[0], b = g.sab.sites[1]; g.me.pos.set(a.x - 9, a.y, a.z + 1.5); g.me.vel.set(0, 0, 0); g.debugInput = { yaw: Math.atan2(-(a.x - g.me.pos.x), -(a.z - g.me.pos.z)), pitch: -0.12, keys: [] }; });
  await frames(12); console.log('site', JSON.stringify(await state())); await shot('sab-site');
  await G(() => { const g = window.__irontide.game, a = g.sab.sites[0]; g.me.pos.set(a.x - 1, a.y, a.z + 0.5); g.me.vel.set(0, 0, 0); g.debugInput = { yaw: g.me.yaw, pitch: -0.5, keys: ['KeyF'] }; });
  await page.waitForFunction(() => window.__irontide.game.sabP > 0.45); console.log('bar', JSON.stringify(await state())); await shot('sab-bar');
  await page.waitForFunction(() => window.__irontide.game.sab.charge.at === 3);
  await G(() => { const g = window.__irontide.game, c = g.sab.charge; g.me.pos.set(c.x - 5, c.y, c.z + 2); g.me.vel.set(0, 0, 0); g.debugInput = { yaw: Math.atan2(-(c.x - g.me.pos.x), -(c.z - g.me.pos.z)), pitch: -0.2, keys: [] }; });
  await frames(20); console.log('set', JSON.stringify(await state())); await shot('sab-set');
  await G(() => { const g = window.__irontide.game, c = g.sab.charge; g.me.pos.set(c.x - 24, c.y, c.z + 3); g.debugInput = { yaw: Math.atan2(-(c.x - g.me.pos.x), -(c.z - g.me.pos.z)), pitch: 0, keys: [] }; g.net.sim.sab.left = 1.2; });
  await page.waitForFunction(() => window.__irontide.game.sab.stage === 'over'); await frames(5); console.log('over', JSON.stringify(await state())); await shot('sab-over');
  await G(() => { window.__irontide.game.debugInput = { keys: ['Tab'] }; }); await frames(4); await shot('sab-scores');
  // the next round: the bots play, the player goes down and watches
  await G(() => { const g = window.__irontide.game; g.debugInput = { keys: [] }; for (const b of g.net.sim.ents.values()) if (b.ai) b.ai.mode = 'roam'; });
  await page.waitForFunction(() => { const s = window.__irontide.game.sab; return s.round === 2 && s.stage === 'live'; }, null, { timeout: 20000 });
  await G(() => { const g = window.__irontide.game, sim = g.net.sim; sim.kill(sim.ents.get(g.me.id), null, 'fall', false); });
  await page.waitForTimeout(700); await shot('sab-down');
  await page.waitForFunction(() => window.__irontide.game.watchOn, null, { timeout: 8000 }); await page.waitForTimeout(1500);
  console.log('watch', JSON.stringify(await state())); await shot('sab-watch');
  const first = await G(() => window.__irontide.game.watchId); await G(() => { window.__irontide.game.down('Mouse0'); }); await frames(6);
  console.log('watching another after fire:', first !== await G(() => window.__irontide.game.watchId)); await shot('sab-watch-next');
}
// One life (team deathmatch in rounds). The menu: the checkbox and the round's time show with team deathmatch only.
// Then a quick match with it (LEVEL picks the level): a round's start, the round running, its last seconds with
// everyone on the compass, the player down and watching, a round won, a drawn round, the scores.
if (want('onelife')) {
  await page.goto(base + '/?q=medium'); await page.waitForFunction(() => !document.querySelector('#menu').classList.contains('hidden'));
  await G(() => { localStorage.removeItem('irontide'); }); await page.reload(); await page.waitForFunction(() => !document.querySelector('#menu').classList.contains('hidden'));
  const rows = (k) => G((k) => ({ box: !document.querySelector(`[data-if="${k}.mode=tdm"]`).classList.contains('hidden'), ticked: document.querySelector(`[data-opt="${k}.onelife"]`).checked, time: !document.querySelector(`[data-if="${k}.mode=tdm&${k}.onelife=on"]`).classList.contains('hidden'), summary: document.querySelector('#summary').textContent }), k);
  await page.click('[data-opt="mode"] [data-v="quick"]'); await page.click('[data-opt="q.mode"] [data-v="dm"]'); await frames(3); console.log('menu, deathmatch:', JSON.stringify(await rows('q')));
  await page.click('[data-opt="q.mode"] [data-v="tdm"]'); await frames(3); console.log('menu, team deathmatch:', JSON.stringify(await rows('q')));
  await page.click('[data-opt="q.onelife"]'); await page.click('[data-opt="q.lifeRound"] [data-v="240"]'); await frames(6); console.log('menu, with One life:', JSON.stringify(await rows('q'))); await shot('one-menu');
  await page.reload(); await page.waitForFunction(() => !document.querySelector('#menu').classList.contains('hidden')); await frames(3); console.log('kept over a reload:', JSON.stringify(await rows('q')));
  await page.click('[data-opt="mode"] [data-v="multi"]'); await page.click('[data-opt="m.mode"] [data-v="tdm"]'); await page.click('[data-opt="m.onelife"]'); await frames(6); console.log('menu, a new room:', JSON.stringify(await rows('m'))); await shot('one-menu-room');
  await page.goto(base + '/?auto=tdm&onelife=1&bots=9&q=medium&level=' + (process.env.LEVEL || 'drydock')); await alive();
  const state = () => G(() => { const g = window.__irontide.game, s = g.sab; return { stage: s.stage, round: s.round, left: Math.round(g.sabLeft()), job: g.sabJob, won: s.won.join(':'), shown: s.shown, marks: (g.compassMk || []).filter((m) => m.kind === 'obj' && m.team).length, header: document.querySelector('#match').textContent.replace(/\s+/g, ' ').trim(), watch: document.querySelector('#watch').textContent, banner: document.querySelector('#banner').classList.contains('hidden') ? '' : document.querySelector('#banner h1').textContent + ' / ' + document.querySelector('#banner p').textContent + ' / ' + document.querySelector('#banner .s').textContent }; });
  const hold = (on) => G((on) => { for (const b of window.__irontide.game.net.sim.ents.values()) if (b.ai) b.ai.mode = on ? 'hold' : 'roam'; }, on);
  const liveIn = (round) => page.waitForFunction((r) => { const s = window.__irontide.game.sab; return s.round === r && s.stage === 'live'; }, round, { timeout: 20000 });
  await hold(true); await frames(6); console.log('start', JSON.stringify(await state())); await shot('one-start');
  await liveIn(1); await frames(20); console.log('live', JSON.stringify(await state())); await shot('one-live');
  await G(() => { window.__irontide.game.net.sim.one.left = 31.5; }); await page.waitForFunction(() => window.__irontide.game.sab.shown); await frames(12);
  console.log('the last seconds', JSON.stringify(await state())); await shot('one-shown');
  // the player goes down and watches; then the other side goes down: a round won while down
  await G(() => { const g = window.__irontide.game, sim = g.net.sim; sim.kill(sim.ents.get(g.me.id), null, 'fall', false); });
  await page.waitForFunction(() => window.__irontide.game.watchOn, null, { timeout: 8000 }); await page.waitForTimeout(1500); console.log('watch', JSON.stringify(await state())); await shot('one-watch');
  await G(() => { const g = window.__irontide.game, sim = g.net.sim, mine = sim.ents.get(g.me.id).team; for (const e of [...sim.ents.values()]) if (e.alive && e.team !== mine) sim.kill(e, null, 'test', false); });
  await page.waitForFunction(() => window.__irontide.game.sab.stage === 'over'); await frames(8); console.log('won', JSON.stringify(await state())); await shot('one-won');
  // the next round runs to the clock with the same number up on both sides: a drawn round; the player is back
  await liveIn(2); console.log('back in the next round:', await G(() => { const g = window.__irontide.game; return g.me.alive && g.me.hp === 100; }));
  await G(() => { window.__irontide.game.net.sim.one.left = 0.3; }); await page.waitForFunction(() => window.__irontide.game.sab.stage === 'over'); await frames(8); console.log('drawn', JSON.stringify(await state())); await shot('one-drawn');
  await G(() => { window.__irontide.game.debugInput = { keys: ['Tab'] }; }); await frames(4); console.log('scores:', await G(() => document.querySelector('#scoreboard')?.textContent.replace(/\s+/g, ' ').slice(0, 60))); await shot('one-scores');
  // the match: with five rounds won, the next one won ends it
  await G(() => { const g = window.__irontide.game, sim = g.net.sim, mine = sim.ents.get(g.me.id).team; g.debugInput = { keys: [] }; sim.one.won[mine] = 5; });
  await liveIn(3);
  await G(() => { const g = window.__irontide.game, sim = g.net.sim, mine = sim.ents.get(g.me.id).team; for (const e of [...sim.ents.values()]) if (e.alive && e.team !== mine) sim.kill(e, null, 'test', false); });
  await page.waitForFunction(() => window.__irontide.game.ended, null, { timeout: 8000 }); await frames(8); console.log('match', JSON.stringify(await state())); await shot('one-match');
}
// Dangerous goods. First the menu: the checkbox with a quick match's options and with what a new room is opened with,
// unticked until it is ticked and kept over a reload; then, with a game server behind <baseUrl>, the room list's mark
// on a room opened with it, a join by a click that gets the room's setting, and a hazard broken in that room.
// Then a quick match opened with the option (LEVEL picks the level, KIND the kind of hazard: gas, cart, can,
// drum). The player stands 7.5 m from a hazard with a bot beside it and breaks it with the carbine: the hiss, the
// blast with the bot thrown, the smoke, the scorch mark, and the hazard back. Then, where the level has a row of them,
// the row going off. The match runs in the page, so the script reaches into its sim to put the two where a picture needs them.
if (want('goods')) {
  const menu = () => page.waitForFunction(() => !document.querySelector('#menu').classList.contains('hidden'));
  const ticks = () => G(() => ({ quick: document.querySelector('[data-opt="q.goods"]').checked, room: document.querySelector('[data-opt="m.goods"]').checked, summary: document.querySelector('#summary').textContent, stored: window.__irontide.settings.q.goods + '/' + window.__irontide.settings.m.goods }));
  await page.goto(base + '/?q=medium'); await menu(); await G(() => { localStorage.clear(); sessionStorage.clear(); }); await page.reload(); await menu();
  await page.click('[data-opt="mode"] [data-v="quick"]'); await frames(4); console.log('menu, at first:', JSON.stringify(await ticks()));
  await page.click('[data-opt="q.goods"]'); await frames(6); console.log('menu, quick match ticked:', JSON.stringify(await ticks())); await shot('goods-menu-quick');
  await page.click('[data-opt="mode"] [data-v="multi"]'); await frames(4); await page.click('[data-opt="m.goods"]'); await frames(6);
  console.log('menu, a new room ticked:', JSON.stringify({ ...(await ticks()), shown: await G(() => !document.querySelector('[data-opt="m.goods"]').closest('.row').classList.contains('hidden')) })); await shot('goods-menu-room');
  await page.click('[data-opt="m.mode"] [data-v="campaign"]'); await frames(4); console.log('co-op has no such row:', await G(() => document.querySelector('[data-opt="m.goods"]').closest('.row').classList.contains('hidden')));
  await page.click('[data-opt="m.mode"] [data-v="tdm"]'); await page.reload(); await menu(); console.log('after a reload:', JSON.stringify(await ticks()));
  await page.click('[data-opt="m.goods"]'); await frames(4);      // unticked again: the page will ask for a room without it
  const join = (name, room, more) => new Promise((res, rej) => { const ws = new WebSocket(`${base.replace('http', 'ws')}/ws?${new URLSearchParams({ name, room, mode: 'dm', fill: 1, ...more })}`); ws.on('message', (d) => { if (JSON.parse(d).t === 'hi') res(ws); }); ws.on('error', rej); });
  const there = await Promise.all([join('Kim', 'ui-shot goods', { level: process.env.LEVEL || 'drydock', goods: 1 }), join('Lou', 'ui-shot plain', { level: 'breakers' })]).catch(() => null);
  if (!there) console.log('goods rooms: no game server behind', base, '- skipped');
  else {
    await page.click('[data-opt="mode"] [data-v="multi"]'); await page.waitForSelector('button.room[data-room="ui-shot goods"]'); await frames(4);
    console.log('rooms listed:', JSON.stringify(await G(() => [...document.querySelectorAll('button.room[data-room^="ui-shot"]')].map((b) => [b.dataset.room, b.querySelector('.goods').textContent || 'no mark'].join(': '))))); await shot('goods-menu-rooms');
    await page.click('button.room[data-room="ui-shot goods"]'); await alive();
    // the page asked for a room without the option and is in a room that has it; it breaks a hazard there, and the server's blast comes back
    const k = await G(() => {
      const g = window.__irontide.game, me = g.me, eye = 1.62; if (!g.goods) return -1;
      for (const h of g.goods) for (let i = 0; i < 48; i++) {
        const a = i / 48 * 6.2832, x = h.at.x + Math.sin(a) * 7.5, z = h.at.z + Math.cos(a) * 7.5, d = Math.hypot(h.at.x - x, h.at.y - eye, h.at.z - z);
        if (h.at.y > 1 || g.world.blocked(x, 0.02, z, 1.8) || Math.abs(g.world.floorAt(x, 1, z, 2) ?? 9) > 0.05) continue;
        const hit = g.world.raycast(x, eye, z, (h.at.x - x) / d, (h.at.y - eye) / d, (h.at.z - z) / d, d + 1, 'bullet'); if (!hit || hit.hazard !== h.k) continue;
        me.pos.set(x, 0.02, z); me.vel.set(0, 0, 0); g.debugInput = { yaw: Math.atan2(-(h.at.x - x), -(h.at.z - z)), pitch: Math.atan2(h.at.y - eye, 7.5), keys: [], fire: true }; return h.k;
      }
      return -1;
    });
    const gone = k >= 0 && await page.waitForFunction((k) => window.__irontide.game.goods[k].gone, k, { timeout: 20000 }).then(() => true, () => false);
    await G(() => { window.__irontide.game.debugInput = { keys: [] }; }); await page.waitForTimeout(250);
    console.log('joined by a click:', JSON.stringify(await G(() => { const g = window.__irontide.game; return { level: g.level.id, online: !g.net.local, hazards: g.goods ? g.goods.length : 'none' }; })), '| a hazard broken in the room is gone on the page:', gone); await shot('goods-room-blast');
    await G(() => window.__irontide.toMenu()); for (const ws of there) ws.close();
  }
  await page.goto(`${base}/?auto=dm&bots=1&q=medium&goods=1&trace=1&level=${process.env.LEVEL || 'drydock'}`); await alive();
  /** Stands the player r m from a hazard of the kind asked for (or of the row asked for), looking at it, and the bot 2.2 m beside it. */
  const stand = (o) => G(({ kind, row, r, not }) => {
    const g = window.__irontide.game, sim = g.net.sim, H = sim.goods.list, me = g.me, eye = 1.62;
    const sees = (x, z, h) => { const d = Math.hypot(h.x - x, h.y - eye, h.z - z), hit = g.world.raycast(x, eye, z, (h.x - x) / d, (h.y - eye) / d, (h.z - z) / d, d + 1, 'bullet'); return !!hit && hit.hazard === h.k; };
    const near = (h) => H.filter((o) => o !== h && Math.hypot(o.x - h.x, o.z - h.z) < 2.6).length;
    for (const h of H) {
      if (h.at !== 0 || h.k === not || h.y > 1 || (kind && h.kind !== kind) || (row ? near(h) < 3 : near(h) > 1)) continue;
      for (let i = 0; i < 48; i++) {
        const a = i / 48 * 6.2832, x = h.x + Math.sin(a) * r, z = h.z + Math.cos(a) * r;
        if (!sim.nav.walkable(x, z) || !sees(x, z, h)) continue;
        const bx = h.x + Math.cos(a) * 2.2, bz = h.z - Math.sin(a) * 2.2, room = sim.nav.walkable(bx, bz);      // beside the line of fire
        if (!row && !room) continue;
        me.pos.set(x, 0.02, z); me.vel.set(0, 0, 0);
        g.debugInput = { yaw: Math.atan2(-(h.x - x), -(h.z - z)), pitch: Math.atan2(h.y - eye, r), keys: [], fire: false };
        for (const b of sim.ents.values()) if (b.ai && room) { b.ai.mode = 'hold'; b.ai.reloadUntil = 1e9; b.alive = true; b.hp = 100; b.y = 0.02; b.x = bx; b.z = bz; b.vx = b.vz = 0; b.yaw = Math.atan2(-(x - b.x), -(z - b.z)); }
        return { k: h.k, kind: h.kind, name: h.name, at: [h.x, h.y, h.z].map((v) => +v.toFixed(1)), from: [+x.toFixed(1), +z.toFixed(1)], others: near(h) };
      }
    }
    return null;
  }, o);
  const facts = (k) => G((k) => { const g = window.__irontide.game, h = g.goods[k], s = g.net.sim.goods.list[k], t = window.__irontide.trace;
    return { sim: ['there', 'hissing', 'gone'][s.at], drawn: !h.gone, solid: !g.world.boxes.find((b) => b.hazard === k).off, hp: Math.round(g.me.hp), feed: [...document.querySelectorAll('#killfeed div')].map((d) => d.textContent).join(' / '),
      shotsOnIt: t.shots.filter((e) => e.why === 'hazard' && e.hazard === k).length, trace: t.log.filter((e) => e.kind === 'blast').map((e) => e.text).slice(-2) }; }, k);
  const one = await stand({ kind: process.env.KIND || '', r: 7.5 });
  if (!one) console.log('goods: no hazard on this level to stand in front of');
  else {
    await frames(30); console.log('before', JSON.stringify({ ...one, ...(await facts(one.k)) })); await shot('goods-before');
    await G(() => { window.__irontide.game.debugInput.fire = true; });
    await page.waitForFunction((k) => window.__irontide.game.goods[k].hiss > 0, one.k, { timeout: 15000 });
    await G(() => { const g = window.__irontide.game; g.debugInput.fire = false; }); await page.waitForTimeout(200);
    await G(() => { window.__irontide.game.net.paused = true; }); await frames(4); console.log('hiss', JSON.stringify(await facts(one.k))); await shot('goods-hiss');      // the match stands still for the picture; the flame burns on
    await G(() => { window.__irontide.game.net.paused = false; });
    await page.waitForFunction((k) => window.__irontide.game.goods[k].gone, one.k); await page.waitForTimeout(50); await shot('goods-blast');
    await page.waitForTimeout(350); await shot('goods-thrown');
    await page.waitForTimeout(900); console.log('gone', JSON.stringify(await facts(one.k))); await shot('goods-smoke');
    await page.waitForTimeout(2400);
    await G(([x, , z]) => { const g = window.__irontide.game, me = g.me, dx = x - me.pos.x, dz = z - me.pos.z, l = Math.hypot(dx, dz); me.pos.set(x - dx / l * 4.5, 0.02, z - dz / l * 4.5); g.debugInput = { yaw: g.me.yaw, pitch: -0.36, keys: [] }; }, one.at);
    await frames(12); await shot('goods-scorch');
    // back: its 90 s are up, and nobody is within 12 m (the bot leaves the match)
    await G(({ k, at: [x, , z] }) => { const g = window.__irontide.game, sim = g.net.sim, me = g.me, dx = x - me.pos.x, dz = z - me.pos.z, l = Math.hypot(dx, dz); sim.goods.list[k].until = sim.time; me.pos.set(x - dx / l * 13, 0.02, z - dz / l * 13); sim.opts.fill = 1; sim.balanceBots(0); g.debugInput = { yaw: g.me.yaw, pitch: -0.08, keys: [] }; }, one);
    await page.waitForFunction((k) => !window.__irontide.game.goods[k].gone, one.k, { timeout: 8000 }); await frames(10); console.log('back', JSON.stringify(await facts(one.k))); await shot('goods-back');
  }
  const row = await stand({ row: true, r: 9, not: one?.k ?? -1 });
  if (!row) console.log('goods: this level has no row of hazards');
  else {
    await frames(30); await shot('goods-row-before');
    await G(() => { window.__irontide.game.debugInput.fire = true; });
    await page.waitForFunction((k) => window.__irontide.game.goods[k].hiss > 0, row.k, { timeout: 15000 });
    await G(() => { window.__irontide.game.debugInput.fire = false; });
    await page.waitForFunction((k) => window.__irontide.game.goods[k].gone, row.k); await page.waitForTimeout(120); await shot('goods-row-first');
    await page.waitForTimeout(210); await shot('goods-row-rest');
    await page.waitForTimeout(1600);
    console.log('row', JSON.stringify({ ...row, gone: await G(() => window.__irontide.game.goods.filter((h) => h.gone).length), of: await G(() => window.__irontide.game.goods.length) })); await shot('goods-row-after');
  }
}
console.log('errors:', errors.length);
await browser.close();
