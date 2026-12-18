// Player profiles (client/src/profiles.js, profileui.js):  node scripts/profiles-test.mjs [port=5182]
// Needs a build (npm run build). It starts its own server and a headless browser whose pages share one store, as the
// tabs of a browser do, and clicks through the Players panel; files go in through the panel's file input and come out
// as downloads. Each case is one of docs/sdlc/player-profiles/spec.md, Acceptance 2. Prints "profiles ok".
// One case plays a coach session for a minute, so the whole run takes about five minutes.
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { launch } from './browser.mjs';
import { crewsOf } from '../shared/crews.js';

const port = +(process.argv[2] || 5182), base = `http://localhost:${port}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const server = spawn('node', ['server/index.js', '--port', String(port)], { stdio: ['ignore', 'pipe', 'pipe'] });
let out = ''; server.stdout.on('data', (d) => { out += d; }); server.stderr.on('data', (d) => { out += d; });
for (let i = 0; i < 100 && !out.includes('server on'); i++) await sleep(100);

const fails = []; let section = '';
const need = (ok, what) => { if (!ok) { fails.push(`${section}: ${what}`); console.log(`  FAILED  ${what}`); } };
const say = (name) => { section = name; console.log(name); };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// A coach session as coach.js stores one, for records made by hand.
const session = (i) => ({ at: 1764000000000 + i * 86400000, where: 'coach', mode: 'dm', place: 'Drydock', dur: 480, k: 9 + i, d: 5, lv0: 3, lv1: 3.4, path: [[0, 3], [61, 3.4]],
  m: { acc: 0.31, first: 0.42 }, n: { shots: 180, contacts: 14 }, find: [], well: null, deaths: [{ t: 12, by: 'Voss', line: 'He saw you first.' }] });
const record = (n, from = session) => JSON.stringify({ v: 1, level: 3.4, sessions: Array.from({ length: n }, (_, i) => from(i)) });
// The store of before there were players: everything in `irontide`, and the coach's record beside it.
const OLD = { irontide: JSON.stringify({ v: 2, mode: 'quick', quality: 'low', auto: null, dynres: 'on', perf: 'off', trace: 'off', sens: 22, invertY: 'off', aim: 'hold', fov: 84, volume: 55, name: 'One',
  q: { mode: 'tdm', level: 'drydock', bots: 4, skill: 'easy' }, c: { skill: 'normal' }, m: { server: '', room: 'profiles-test', mode: 'dm', level: 'drydock', fill: 0 }, look: { b: crewsOf(1)[0], r: crewsOf(2)[0], d: 'b' } }), 'irontide.coach': record(3) };
/** Run in a page before the game: storing fails from the (n+1)th write on, as when the page is closed there or the browser refuses. */
const cut = (n) => { let left = n; const S = Storage.prototype, set = S.setItem, del = S.removeItem;
  S.setItem = function (k, v) { if (this === localStorage && left-- <= 0) throw new DOMException('no room', 'QuotaExceededError'); return set.call(this, k, v); };
  S.removeItem = function (k) { if (this === localStorage && left-- <= 0) throw new DOMException('no room', 'QuotaExceededError'); return del.call(this, k); }; };

let browser; const errors = [];
try {
  if (!out.includes('server on')) throw new Error(`the server did not start on port ${port}: ${out.slice(0, 300)}`);
  let first; ({ browser, page: first } = await launch({ width: 1280, height: 720 })); await first.close();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, acceptDownloads: true });
  const watch = (p) => { p.on('console', (m) => { if (m.type() === 'error') { errors.push(m.text()); console.log('  [error]', m.text().slice(0, 300)); } }); p.on('pageerror', (e) => { errors.push(e.message); console.log('  [pageerror]', e.message.slice(0, 300)); }); p.setDefaultTimeout(240000); return p; };
  const ready = (p) => p.waitForFunction(() => window.__irontide && !document.querySelector('#menu').classList.contains('hidden'), null, { timeout: 240000 });
  /** A new tab on the game's menu. init: [function, argument] run in it before the game. */
  const tab = async (url = '/?q=low', init) => { const p = watch(await ctx.newPage()); if (init) await p.addInitScript(init[0], init[1]); await p.goto(base + url); await ready(p); await p.waitForTimeout(300); return p; };
  const bare = await ctx.newPage(); await bare.goto(`${base}/status`);             // a page of the same origin without the game: to read and set the store
  const store = () => bare.evaluate(() => Object.fromEntries(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));
  const put = (entries) => bare.evaluate((e) => { localStorage.clear(); for (const [k, v] of Object.entries(e)) localStorage.setItem(k, v); }, entries);
  const who = (p) => p.evaluate(() => { const w = window.__irontide, s = w.settings; return { id: w.profiles.id, name: w.profiles.name(), list: w.profiles.list.map((x) => x.name), label: document.querySelector('#whoName').textContent,
    callsign: s.name, sens: s.sens, crew: s.look.b, reload: w.binds.inputs('reload').join(), volume: s.volume, matches: w.profiles.matches(w.profiles.id), legend: document.querySelector('#legend').textContent }; });
  const isOpen = (p, id) => p.evaluate((id) => document.querySelector('#drawer-' + id).classList.contains('open'), id);
  const panel = async (p) => { if (!(await isOpen(p, 'players'))) { await p.click('#who'); await p.waitForTimeout(350); } };
  const said = (p) => p.evaluate(() => { const e = document.querySelector('#playerSaid'); return e.classList.contains('hidden') ? '' : e.textContent; });
  const refused = (p) => p.evaluate(() => { const e = document.querySelector('#playerSaid'); return !e.classList.contains('hidden') && e.classList.contains('no'); });
  const asked = (p) => p.evaluate(() => { const e = document.querySelector('#playerAsk'); return e.classList.contains('hidden') ? '' : e.querySelector('p')?.textContent || ''; });
  const answer = async (p, label) => { await p.locator('#playerAsk button', { hasText: new RegExp(`^${label}$`, 'i') }).click(); await p.waitForTimeout(300); };
  const rows = (p) => p.evaluate(() => [...document.querySelectorAll('#players .player')].map((r) => ({ name: r.querySelector('.pick b')?.textContent, sub: r.querySelector('.pick span')?.textContent, on: r.classList.contains('on'), acts: [...r.querySelectorAll('[data-act]')].map((b) => b.dataset.act) })));
  const row = (p, name) => p.locator('#players .player').filter({ has: p.locator('.pick b', { hasText: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }) });
  // the name is set past the input's own limit of 16 characters, so that the game's rule is what refuses a longer one
  const add = async (p, name) => { await panel(p); await p.evaluate((n) => { document.querySelector('#playerNew').value = n; }, name); await p.click('#playerAdd'); await p.waitForTimeout(350); };
  const playAs = async (p, name) => { await panel(p); await row(p, name).locator('.pick').click(); await p.waitForTimeout(400); };
  const act = async (p, name, what) => { await panel(p); await row(p, name).locator(`[data-act="${what}"]`).click(); await p.waitForTimeout(300); };
  const rename = async (p, name, to) => { await act(p, name, 'rename'); need(await isOpen(p, 'players'), `the panel stays open for renaming ${name}`); await p.fill('#players .player input', to, { timeout: 15000 }); await p.locator('#players .player button', { hasText: /^Save name$/i }).click(); await p.waitForTimeout(300); };
  const slide = (p, opt, v) => p.evaluate(([opt, v]) => { const i = document.querySelector(`#drawer-settings input[data-opt="${opt}"]`); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); }, [opt, v]);
  const fromFile = async (p, text, name = 'player.json') => { await panel(p); await p.setInputFiles('#playerPick', { name, mimeType: 'application/json', buffer: Buffer.from(text) }); await p.waitForTimeout(450); };
  const toFile = async (p, name) => { await panel(p); const [d] = await Promise.all([p.waitForEvent('download'), row(p, name).locator('[data-act="file"]').click()]); return { name: d.suggestedFilename(), text: readFileSync(await d.path(), 'utf8') }; };
  const clean = () => need(errors.length === 0, `no errors, found ${errors.length}: ${errors.slice(0, 2).join(' | ')}`);

  // ------------------------------------------------------------ alone
  say('Alone');
  await put({});
  let a = await tab();
  { const w = await who(a), s = await store(); await panel(a); const r = await rows(a);
    need(w.list.length === 1 && /^Player\d+$/.test(w.name) && w.label === w.name && w.callsign === w.name, `with nothing stored there is one player with a default name, found ${JSON.stringify(w.list)} as ${w.callsign}`);
    need(same(Object.keys(s), ['irontide', 'irontide.p.p1']), `the store holds the list and that player, found ${Object.keys(s).join(' ')}`);
    need(r.length === 1 && r[0].on && !r[0].acts.includes('remove'), `the last player has no Remove, found ${JSON.stringify(r[0]?.acts)}`);
    await a.evaluate(() => window.__irontide.playLocal({ mode: 'dm', level: 'drydock', fill: 2, skill: 'easy' }));
    await a.waitForFunction(() => { const g = window.__irontide.game; return g.active && g.me?.alive; });
    need(await a.evaluate(() => window.__irontide.game.me.alive), 'a match starts'); clean(); }
  await a.close();

  // ------------------------------------------------------------ moved
  say('Moved');
  await put(OLD);
  a = await tab('/');
  const moved = await store();
  { const w = await who(a), root = JSON.parse(moved.irontide);
    need(same(w.list, ['One']) && w.callsign === 'One' && w.sens === 22 && w.matches === 3 && w.volume === 55, `today's store becomes one player One with sensitivity 22 and 3 matches, found ${JSON.stringify(w)}`);
    need(same(Object.keys(moved), ['irontide', 'irontide.coach.p1', 'irontide.p.p1']), `the old record is gone and the player has two entries, found ${Object.keys(moved).join(' ')}`);
    need(!('sens' in root) && !('name' in root) && !('moving' in root) && root.volume === 55 && root.quality === 'low' && root.last === 'p1', `irontide keeps the machine's settings and the list only, found ${moved.irontide}`);
    need(moved['irontide.coach.p1'] === OLD['irontide.coach'], 'the coach record is the same text under the player');
    const p = JSON.parse(moved['irontide.p.p1']); need(p.aim === 'hold' && p.fov === 84 && p.q.bots === 4 && p.m.room === 'profiles-test' && !('server' in p.m) && !('volume' in p), `the player's entry holds what is theirs, found ${moved['irontide.p.p1']}`); }
  await a.close(); a = await tab('/');
  need(same(await store(), moved), 'after a second load the stored text is the same'); clean();
  await a.close();

  // ------------------------------------------------------------ half moved
  say('Half moved');
  for (const n of [0, 1, 2, 3, 4]) {
    await put(OLD);
    const half = await tab('/', [cut, n]), w = await who(half), mid = await store(); await half.close();
    need(same(w.list, ['One']) && w.sens === 22, `cut off after ${n} writes, the page plays on as One with 22, found ${JSON.stringify(w.list)} ${w.sens}`);
    const whole = await tab('/'), end = await store(), w2 = await who(whole); await whole.close();
    need(same(end, moved), `cut off after ${n} writes (${Object.keys(mid).join(' ')}), the next load ends with one player and one record: ${Object.keys(end).join(' ')}`);
    need(w2.matches === 3 && same(w2.list, ['One']), `and One has 3 matches, found ${w2.matches}`);
  }
  clean();

  // ------------------------------------------------------------ add
  say('Add');
  await put(OLD); a = await tab('/');
  const one = (await store())['irontide.p.p1'];
  await add(a, 'Two');
  { const w = await who(a), s = await store();
    need(same(w.list, ['One', 'Two']) && w.name === 'Two' && w.label === 'Two' && w.callsign === 'Two' && w.sens === 14 && w.matches === 0, `Two is added, active, with defaults and the callsign Two, found ${JSON.stringify(w)}`);
    need(s['irontide.p.p1'] === one, 'One\'s stored settings have not changed');
    need(JSON.parse(s.irontide).last === 'p2' && !!s['irontide.p.p2'], 'Two is in the store and played last'); }

  // ------------------------------------------------------------ apart
  say('Apart');
  { await a.click('#who'); await a.waitForTimeout(200);       // closes the panel
    await slide(a, 'sens', 30);
    await a.evaluate((crew) => document.querySelector(`.seg[data-opt="look.b"] button[data-v="${crew}"]`).click(), crewsOf(1)[1]);
    await a.click('#controlsBtn'); await a.waitForTimeout(350); await a.click('#binds .slot[data-action="reload"][data-slot="0"]'); await a.keyboard.press('KeyG'); await a.waitForTimeout(250);
    let w = await who(a); need(w.sens === 30 && w.crew === crewsOf(1)[1] && w.reload === 'KeyG,', `as Two: 30, another crew, Reload on G, found ${w.sens} ${w.crew} ${w.reload}`);
    await playAs(a, 'One'); w = await who(a);
    need(await isOpen(a, 'players'), 'the list stays open when a player is picked');
    need(w.name === 'One' && w.sens === 22 && w.crew === crewsOf(1)[0] && w.reload === 'KeyR,' && /R\s*Reload/i.test(w.legend), `as One again: 22, the first crew, R reloads, found ${w.sens} ${w.crew} ${w.reload}`);
    need(await a.evaluate(() => +document.querySelector('#drawer-settings input[data-opt="sens"]').value === 22 && document.querySelector('#binds .slot[data-action="reload"][data-slot="0"]').textContent === 'R'), 'the Settings and Controls panels show One\'s at once');
    await playAs(a, 'Two'); w = await who(a);
    need(w.name === 'Two' && w.sens === 30 && w.crew === crewsOf(1)[1] && w.reload === 'KeyG,' && /G\s*Reload/i.test(w.legend), `as Two again: 30, G, found ${w.sens} ${w.crew} ${w.reload}`); clean(); }

  // ------------------------------------------------------------ kept
  say('Kept');
  await a.reload(); await ready(a);
  need((await who(a)).name === 'Two', 'after reloading the page Two is active');
  { const b = await tab('/'); need((await who(b)).name === 'Two', 'a new tab opens as Two'); await b.close(); }

  // ------------------------------------------------------------ coach apart
  say('Coach apart (a coach session of a minute)');
  await a.goto(`${base}/?auto=coach`); await a.waitForFunction(() => { const g = window.__irontide?.game; return g?.active && g.me; });
  await a.waitForTimeout(63000);
  await a.evaluate(() => window.__irontide.toMenu()); await a.waitForTimeout(700);
  { const s = await store(), two = JSON.parse(s['irontide.coach.p2'] || 'null');
    need(two?.sessions.length === 1 && two.sessions[0].where === 'coach', `a match finished as Two is in Two's record, found ${s['irontide.coach.p2']?.slice(0, 80)}`);
    need(s['irontide.coach.p1'] === OLD['irontide.coach'], 'One\'s record still holds its 3 matches and its level');
    need(!('irontide.coach' in s), 'and nothing is written where the record used to be');
    need(await a.evaluate(() => { const c = document.querySelector('#coach'); return !!c && !c.classList.contains('hidden') && /report 1 of 1/i.test(c.textContent); }), 'the coach\'s report opens for a player with a record');
    await a.evaluate(() => window.__irontide.coach.hide()); clean(); }

  // ------------------------------------------------------------ names
  say('Names');
  await a.goto(`${base}/`); await ready(a);
  for (const [bad, what] of [['', 'an empty name'], ['   ', 'a name of spaces'], ['Seventeen letters', 'a name of 17 characters'], ['one', '"one" while One exists']]) {
    await add(a, bad); const w = await who(a);
    need((await refused(a)) && same(w.list, ['One', 'Two']) && w.name === 'Two', `${what} is refused with a line and the list is unchanged, found "${await said(a)}" ${JSON.stringify(w.list)}`);
  }
  await a.fill('#playerNew', '');
  await rename(a, 'One', 'two'); need((await refused(a)) && same((await who(a)).list, ['One', 'Two']), `renaming One to "two" is refused, found "${await said(a)}"`);
  await a.locator('#players .player button', { hasText: /^Cancel$/i }).click(); await a.waitForTimeout(200);
  await rename(a, 'Two', 'Deux');
  { const w = await who(a); need(same(w.list, ['One', 'Deux']) && w.label === 'Deux' && w.callsign === 'Two', `renaming Two leaves its callsign, found ${JSON.stringify(w.list)} callsign ${w.callsign}`); }
  await a.evaluate(() => { const i = document.querySelector('#drawer-settings input[data-opt="name"]'); i.value = 'One'; i.dispatchEvent(new Event('input', { bubbles: true })); });
  { const w = await who(a); await panel(a); const r = await rows(a); need(w.callsign === 'One' && r.every((x) => x.sub === 'Callsign One'), `two players with the same callsign are accepted, found ${JSON.stringify(r.map((x) => x.sub))}`); }
  await a.evaluate(() => { const i = document.querySelector('#drawer-settings input[data-opt="name"]'); i.value = 'Two'; i.dispatchEvent(new Event('input', { bubbles: true })); });
  await rename(a, 'Deux', 'Two'); clean();

  // ------------------------------------------------------------ remove
  say('Remove');
  await add(a, 'Three'); await playAs(a, 'Two');
  { const before = await store();
    await act(a, 'Three', 'remove'); const q = await asked(a);
    need(/^Remove Three\? This player's settings and coach record \(0 matches\) are deleted\. Save them to a file first to keep them\.$/.test(q), `removing asks once and says what goes, found "${q}"`);
    await answer(a, 'Keep'); need(same(await store(), before) && (await asked(a)) === '', '"Keep" changes nothing');
    await act(a, 'One', 'remove'); need(/\(3 matches\)/.test(await asked(a)), `the question counts the matches of One's record, found "${await asked(a)}"`); await answer(a, 'Keep');
    const b = await tab('/');
    await act(a, 'Three', 'remove'); await answer(a, 'Remove');
    const s = await store(), w = await who(a);
    need(!('irontide.p.p3' in s) && !('irontide.coach.p3' in s) && s['irontide.p.p1'] === before['irontide.p.p1'] && s['irontide.coach.p1'] === before['irontide.coach.p1'] && s['irontide.p.p2'] === before['irontide.p.p2'], '"Remove" deletes Three\'s entries and nothing of the others');
    need(same(w.list, ['One', 'Two']) && w.name === 'Two', `the list is One and Two and Two plays on, found ${JSON.stringify(w.list)} as ${w.name}`);
    const again = await b.evaluate(() => { try { return JSON.stringify(window.__irontide.profiles.remove('p3')); } catch (e) { return 'threw ' + e.message; } });
    need(again === '{"moved":false}' && same(await store(), s), `removing in a second tab a player who is gone already gives no error and changes nothing, found ${again}`);
    await b.close(); clean(); }

  // ------------------------------------------------------------ two tabs, and a player removed under a match
  say('Two tabs');
  const file = await toFile(a, 'Two'), before = await store();      // Two as a file, for the cases after this one
  { await playAs(a, 'One');
    const b = await tab('/'); await playAs(b, 'Two');               // a: One, b: Two
    const s0 = await store(); await slide(b, 'sens', 33);
    const s1 = await store(), wa = await who(a);
    need(wa.name === 'One' && wa.sens === 22 && s1['irontide.p.p1'] === s0['irontide.p.p1'] && JSON.parse(s1['irontide.p.p2']).sens === 33, `Two's sensitivity changed in its tab leaves One's alone, in the game and in the store, found ${wa.sens}`);
    await slide(b, 'sens', 30);
    await b.click('#who').catch(() => {}); await b.evaluate(() => window.__irontide.playLocal({ mode: 'dm', level: 'drydock', fill: 2, skill: 'easy' }));
    await b.waitForFunction(() => { const g = window.__irontide.game; return g.active && g.me?.alive; });
    await a.bringToFront(); await act(a, 'Two', 'remove'); await answer(a, 'Remove');
    await b.bringToFront(); await b.waitForTimeout(1200);
    const mid = await b.evaluate(() => ({ active: window.__irontide.game.active, as: window.__irontide.profiles.id }));
    need(mid.active && mid.as === 'p2', `Two, removed in the other tab, plays on in its match, found ${JSON.stringify(mid)}`);
    await b.evaluate(() => { const i = document.querySelector('.card input[data-opt="sens"]') || document.querySelector('input[data-opt="sens"]'); i.value = 12; i.dispatchEvent(new Event('input', { bubbles: true })); });
    await b.evaluate(() => window.__irontide.toMenu()); await b.waitForTimeout(700);
    const wb = await who(b), msg = await b.textContent('#menuMsg'), s2 = await store();
    need(wb.name === 'One' && wb.label === 'One' && same(wb.list, ['One']), `at its menu the tab is One, found ${wb.name} ${JSON.stringify(wb.list)}`);
    need(msg === 'Two was removed in another window. Playing as One.', `and a line says so, found "${msg}"`);
    need(!('irontide.p.p2' in s2) && !('irontide.coach.p2' in s2) && s2['irontide.p.p1'] === s0['irontide.p.p1'], `the removed player is not written back, found ${Object.keys(s2).join(' ')}`);
    await b.close(); clean(); }

  // ------------------------------------------------------------ there and back
  say('There and back');
  { need(file.name === 'irontide-Two.json', `the file is called irontide-Two.json, found ${file.name}`);
    const f = JSON.parse(file.text); need(f.irontide === 'profile' && f.name === 'Two' && f.settings.sens === 30 && !('volume' in f.settings) && !('server' in f.settings.m) && !('quality' in f), 'it holds the player and nothing of the machine');
    await fromFile(a, file.text, file.name);
    const s = await store(), w = await who(a), id = w.id, p = JSON.parse(s[`irontide.p.${id}`] || '{}'), was = JSON.parse(before['irontide.p.p2']);
    need(same(w.list, ['One', 'Two']) && w.name === 'Two' && (await asked(a)) === '', `Two is back from the file and active, without a question, found ${JSON.stringify(w.list)} as ${w.name}`);
    need(w.callsign === 'Two' && w.sens === 30 && w.crew === crewsOf(1)[1] && w.reload === 'KeyG,', `with the callsign, 30, the crew and G, found ${w.callsign} ${w.sens} ${w.crew} ${w.reload}`);
    need(same({ ...p, profile: 0 }, { ...was, profile: 0 }), 'the stored settings are what they were');
    need(s[`irontide.coach.${id}`] === before['irontide.coach.p2'], 'the coach record\'s stored text is what it was'); clean(); }

  // ------------------------------------------------------------ the file again
  say('The file again');
  { const s0 = await store(), id = (await who(a)).id;
    await fromFile(a, file.text, file.name);
    need(/^Two is a player here already\. Should the file replace Two's settings and coach record\?$/.test(await asked(a)), `adding it a second time asks, found "${await asked(a)}"`);
    await answer(a, 'Cancel'); need(same(await store(), s0), 'a closed question changes nothing');
    await panel(a); await a.evaluate(() => document.querySelector('#playerPick').dispatchEvent(new Event('change'))); await a.waitForTimeout(200);
    need(same(await store(), s0) && (await asked(a)) === '', 'a closed file dialog changes nothing');
    await slide(a, 'sens', 9);
    await fromFile(a, file.text, file.name); await answer(a, 'Replace'); const once = await store(), w = await who(a);
    need(w.sens === 30 && w.name === 'Two' && same(w.list, ['One', 'Two']), `"Replace" gives Two the file's settings at once, found ${w.sens}`);
    await fromFile(a, file.text, file.name); await answer(a, 'Replace');
    need(same(await store(), once) && once[`irontide.coach.${id}`] === before['irontide.coach.p2'], '"Replace", done twice, leaves the same stored text as done once');
    await fromFile(a, file.text, file.name); await answer(a, 'Add as a new player');
    const w2 = await who(a); need(same(w2.list, ['One', 'Two', 'Two 2']) && w2.name === 'Two 2' && w2.callsign === 'Two' && w2.matches === 1, `"Add as a new player" gives "Two 2", found ${JSON.stringify(w2.list)}`); clean(); }

  // ------------------------------------------------------------ bad files
  say('Bad files');
  { const s0 = await store(), good = JSON.parse(file.text);
    for (const [what, text] of [['text that is not JSON', 'callsign: Two\n'], ['JSON that is not a player', JSON.stringify({ name: 'Two', settings: {} })], ['a list', '[1, 2]'],
      ['a newer version\'s mark', JSON.stringify({ ...good, v: 99 })], ['a file of 2 MB', JSON.stringify({ ...good, pad: 'x'.repeat(2 << 20) })]]) {
      await fromFile(a, text);
      need((await refused(a)) && same(await store(), s0) && (await asked(a)) === '', `${what} is refused with a line and nothing changes, found "${await said(a)}"`);
    }
    await fromFile(a, JSON.stringify({ ...good, name: '<b>x</b>', settings: { ...good.settings, sens: 'fast', fov: 9999, look: { b: 'nobody' }, q: 7 }, coach: { v: 1, level: 'high', sessions: [{ where: '<i>' }, 5] } }));
    const w = await who(a), r = await rows(a);
    need(w.name === '<b>x</b>' && w.label === '<b>x</b>' && r.some((x) => x.name === '<b>x</b>') && await a.evaluate(() => !document.querySelector('#players .pick b b, #whoName b')), `a name of <b>x</b> shows as those characters, found ${w.label}`);
    need(w.sens === 14 && w.crew === crewsOf(1)[0] && w.matches === 0, `a good file with sensitivity "fast" gives the default sensitivity, found ${w.sens} ${w.crew} ${w.matches}`);
    need(await a.evaluate(() => { const s = window.__irontide.settings; return s.fov === 100 && s.q.bots === 9 && s.q.mode === 'dm'; }), 'and every other field it cannot read gets its default or its nearest');
    await act(a, '<b>x</b>', 'remove'); await answer(a, 'Remove'); clean(); }
  await a.close();

  // ------------------------------------------------------------ many
  say('Many');
  { // a record as large as it gets: 30 matches, each a whole session's worth of deaths and level changes on top of what the one-minute session above stored
    const one1 = JSON.parse(before['irontide.coach.p2']).sessions[0], real = { ...one1, dur: 480, deaths: Array.from({ length: 40 }, (_, k) => ({ t: 11 * k, by: 'Kessler', line: 'He was behind you: you were looking 140 degrees away from him.' })), path: Array.from({ length: 60 }, (_, k) => [8 * k, 3 + (k % 7) / 10]) };
    const full = record(30, (i) => ({ ...real, at: real.at + i })), e = {}, list = [];
    for (let i = 1; i <= 20; i++) { list.push({ id: 'p' + i, name: 'Player ' + i }); e['irontide.p.p' + i] = JSON.stringify({ v: 1, profile: 'Player ' + i, ...JSON.parse(before['irontide.p.p2']), name: 'Call ' + i }); e['irontide.coach.p' + i] = full; }
    e.irontide = JSON.stringify({ v: 2, quality: 'low', auto: null, dynres: 'on', perf: 'off', trace: 'off', volume: 80, server: '', players: list, last: 'p20' });
    await put(e); a = await tab('/');
    let w = await who(a); need(w.list.length === 20 && w.name === 'Player 20' && w.matches === 30, `twenty players with 30 matches each load, found ${w.list.length} as ${w.name} with ${w.matches}`);
    await slide(a, 'sens', 31); await playAs(a, 'Player 7'); await slide(a, 'sens', 17); await a.reload(); await ready(a); w = await who(a);
    const s = await store(); need(w.name === 'Player 7' && w.sens === 17 && JSON.parse(s['irontide.p.p20']).sens === 31 && w.matches === 30, 'and store: each keeps what was set as them');
    const bytes = 2 * (s['irontide.p.p7'].length + s['irontide.coach.p7'].length), all = 2 * Object.entries(s).reduce((n, [k, v]) => n + k.length + v.length, 0);
    console.log(`  one player with a full coach record takes ${(bytes / 1024).toFixed(0)} KB of the browser's room; twenty take ${(all / 1024).toFixed(0)} KB (Chromium gives a site about 10 MB, other browsers 5)`);
    await a.close(); clean();
    const full2 = await tab('/', [cut, 0]), s0 = await store();
    await add(full2, 'Late');
    const w2 = await who(full2); need((await refused(full2)) && /could not be saved/.test(await said(full2)) && w2.list.length === 20 && same(await store(), s0), `with storing made to fail "Add player" says so and the list is as before, found "${await said(full2)}" ${w2.list.length}`);
    await full2.close(); clean(); }

  // ------------------------------------------------------------ broken store
  say('Broken store');
  { const good = moved, p1 = good['irontide.p.p1'], root = JSON.parse(good.irontide);
    for (const [what, entries, check] of [
      ['the list as a number', { ...good, irontide: JSON.stringify({ ...root, players: 7 }) }, (w) => same(w.list, ['One']) && w.sens === 22 && w.matches === 3],
      ['a listed id without entries', { ...good, irontide: JSON.stringify({ ...root, players: [...root.players, { id: 'p5', name: 'Ghost' }] }) }, (w) => same(w.list, ['One', 'Ghost'])],
      ['a player entry that is not JSON', { ...good, 'irontide.p.p1': '{not json', 'irontide.p.p9': 'x' }, (w) => same(w.list, ['One']) && w.sens === 14 && w.callsign === 'One' && w.matches === 3],
      ['a "played last" nobody has', { ...good, irontide: JSON.stringify({ ...root, last: 'p77' }) }, (w) => same(w.list, ['One']) && w.name === 'One' && w.sens === 22],
      ['no list and no player that can be read', { irontide: '[]', 'irontide.p.p1': '{not json' }, (w) => w.list.length === 1 && w.id === 'p2'],
      ['a list of things that are no players', { ...good, irontide: JSON.stringify({ ...root, players: [null, 4, { id: '../x', name: 'Bad' }, { id: 'p1' }] }) }, (w) => w.list.length === 1 && w.id === 'p1' && w.sens === 22],
    ]) {
      await put(entries); errors.length = 0;
      const p = await tab('/'), w = await who(p), s = await store();
      if (what === 'a listed id without entries') { await playAs(p, 'Ghost'); const g = await who(p); need(g.name === 'Ghost' && g.sens === 14 && g.callsign === 'Ghost', `${what}: that player has default settings, found ${JSON.stringify(g)}`); }
      need(errors.length === 0, `${what}: the page loads without an error, found ${errors.slice(0, 2).join(' | ')}`);
      need(check(w), `${what}: every listed player has settings, found ${JSON.stringify(w)}`);
      need(Object.keys(entries).every((k) => k === 'irontide' || s[k] === entries[k]), `${what}: no entry was deleted or written over, found ${Object.keys(s).join(' ')}`);
      await p.close();
    }
    void p1; }

  // ------------------------------------------------------------ no store
  say('No store');
  { await put({}); errors.length = 0;
    const p = await tab('/?q=low', [() => { const S = Storage.prototype, no = () => { throw new DOMException('denied', 'SecurityError'); }; for (const k of ['getItem', 'setItem', 'removeItem', 'key', 'clear']) S[k] = no; Object.defineProperty(S, 'length', { get: no }); }]);
    const w = await who(p); need(w.list.length === 1 && w.sens === 14, `with a store that refuses everything there is one player to play as, found ${JSON.stringify(w.list)}`);
    await p.evaluate(() => window.__irontide.playLocal({ mode: 'dm', level: 'drydock', fill: 2, skill: 'easy' }));
    await p.waitForFunction(() => { const g = window.__irontide.game; return g.active && g.me?.alive; });
    need(await p.evaluate(() => window.__irontide.game.me.alive), 'a match plays');
    await p.evaluate(() => window.__irontide.toMenu()); await p.waitForTimeout(400);
    await add(p, 'Nobody'); need((await refused(p)) && (await who(p)).list.length === 1, `adding says the player could not be saved and leaves no half player, found "${await said(p)}"`);
    await p.close(); clean(); }

  // ------------------------------------------------------------ online
  say('Online');
  { const root = JSON.parse(moved.irontide), p1 = JSON.parse(moved['irontide.p.p1']);
    await put({ irontide: JSON.stringify({ ...root, players: [...root.players, { id: 'p2', name: 'Second' }], last: 'p2' }), 'irontide.p.p1': moved['irontide.p.p1'], 'irontide.p.p2': JSON.stringify({ ...p1, profile: 'Second', name: 'Echo-2' }) });
    errors.length = 0;
    const p = watch(await ctx.newPage()); await p.goto(`${base}/?auto=multi`);
    await p.waitForFunction(() => { const g = window.__irontide?.game; return g?.active && g.me?.alive && !g.net.local; });
    await p.waitForTimeout(600);
    const mine = await p.evaluate(() => { const g = window.__irontide.game; return g.roster.get(g.me.id)?.name; });
    need(mine === 'Echo-2', `in a multiplayer room the scoreboard shows the active player's callsign, found ${mine}`);
    await p.close(); clean(); }

  // ------------------------------------------------------------ friendly fire: unticked until ticked, stored with the player (docs/sdlc/friendly-fire/spec.md, Acceptance 8)
  say('Friendly fire');
  { const boxes = (p) => p.evaluate(() => ({ quick: document.querySelector('[data-opt="q.ff"]').checked, room: document.querySelector('[data-opt="m.ff"]').checked }));
    const entry = async () => JSON.parse((await store())['irontide.p.p1']);
    const set = (p, opt, on) => p.evaluate(([opt, on]) => { const i = document.querySelector(`[data-opt="${opt}"]`); i.checked = on; i.dispatchEvent(new Event('input', { bubbles: true })); }, [opt, on]);
    await put({}); errors.length = 0;
    let p = await tab();
    { const b = await boxes(p), e = await entry(); need(!b.quick && !b.room && e.q.ff === 'off' && e.m.ff === 'off' && e.v === 1, `a new player finds it unticked and is stored so, in the form of before (1), found ${JSON.stringify(b)}, ${e.q.ff}/${e.m.ff}, form ${e.v}`); }
    await p.close();
    await put(OLD); p = await tab('/');                                       // a player stored before there was a tick, with a team deathmatch chosen
    { const b = await boxes(p), shown = await p.evaluate(() => document.querySelector('[data-opt="q.ff"]').closest('label').getClientRects().length > 0);
      need(!b.quick && !b.room && shown, `a player stored before there was a tick finds it unticked, and showing for their team deathmatch, found ${JSON.stringify(b)}, showing ${shown}`); }
    await set(p, 'q.ff', true); await p.waitForTimeout(300);
    { const e = await entry(); need(e.q.ff === 'on' && e.m.ff === 'off' && e.v === 1, `a tick is stored with the player, the room's box as it was, found ${e.q.ff}/${e.m.ff}, form ${e.v}`); }
    await p.reload(); await ready(p);
    { const b = await boxes(p); need(b.quick && !b.room, `and kept over a reload, found ${JSON.stringify(b)}`); }
    const f = await toFile(p, 'One'), kept = JSON.parse(f.text).settings;
    need(kept.q.ff === 'on' && kept.m.ff === 'off', `the player's file carries it, found ${kept.q.ff}/${kept.m.ff}`);
    await p.close(); await put({}); p = await tab('/');                       // another browser: no such player there
    await fromFile(p, f.text, f.name);
    { const b = await boxes(p); need((await who(p)).name === 'One' && b.quick && !b.room, `added from the file in a browser without them, the player has it ticked, found ${(await who(p)).name} ${JSON.stringify(b)}`); }
    const odd = JSON.parse(f.text); let n = 0;                                // nonsense in the stored field is off
    for (const junk of ['yes', 1, true, null, ['on'], { on: 'on' }, '<b>on</b>']) {
      await fromFile(p, JSON.stringify({ ...odd, name: `Odd ${++n}`, settings: { ...odd.settings, q: { ...odd.settings.q, ff: junk }, m: { ...odd.settings.m, ff: junk } } }));
      const b = await boxes(p);
      need((await who(p)).name === `Odd ${n}` && !b.quick && !b.room && !(await refused(p)), `a file whose tick is ${JSON.stringify(junk)} adds the player with it off and no refusal, found ${(await who(p)).name} ${JSON.stringify(b)} "${await said(p)}"`);
    }
    await p.close(); clean(); }

  // ------------------------------------------------------------ the way of shooting (docs/sdlc/shooting-choice/spec.md, Acceptance 6)
  say('Shooting');
  { const sw = (p) => p.evaluate(() => ({ on: document.querySelector('#shootSeg button.on')?.dataset.v, set: window.__irontide.settings.shooting }));
    const entry = async (id = 'p1') => JSON.parse((await store())['irontide.p.' + id]);
    const REAL = { on: 'real', set: 'real' }, EASY = { on: 'easy', set: 'easy' };
    await put({}); errors.length = 0;
    let p = await tab();
    { const s = await sw(p), e = await entry(); need(same(s, REAL) && e.shooting === 'real' && e.v === 2, `a new player finds the switch on Real, stored so in form 2, found ${JSON.stringify(s)}, "${e.shooting}", form ${e.v}`); }
    await p.click('#shootSeg [data-v="easy"]'); await p.waitForTimeout(300);
    { const e = await entry(); need(e.shooting === 'easy' && e.v === 2, `Easy is stored with the player, found "${e.shooting}", form ${e.v}`); }
    await p.reload(); await ready(p);
    need(same(await sw(p), EASY), `and is there after a reload, found ${JSON.stringify(await sw(p))}`);
    const me = (await who(p)).name, f = await toFile(p, me), file = JSON.parse(f.text);
    need(file.settings.shooting === 'easy', `the player's file carries it, found ${JSON.stringify(file.settings.shooting)}`);
    await p.close(); await put({}); p = await tab('/');                      // another browser: no such player there
    await fromFile(p, f.text, f.name);
    need((await who(p)).name === me && same(await sw(p), EASY), `added from the file in a browser without them, the player is on Easy, found ${(await who(p)).name} ${JSON.stringify(await sw(p))}`);
    let n = 0;
    for (const junk of [undefined, 'EASY', 7, { a: 1 }, null, '<b>easy</b>']) {      // a file from before the switch has no such field at all
      const settings = { ...file.settings }; if (junk === undefined) delete settings.shooting; else settings.shooting = junk;
      await fromFile(p, JSON.stringify({ ...file, name: `Way ${++n}`, settings }));
      need((await who(p)).name === `Way ${n}` && same(await sw(p), REAL) && !(await refused(p)), `a file whose way of shooting is ${junk === undefined ? 'missing' : JSON.stringify(junk)} adds the player on Real and no refusal, found ${(await who(p)).name} ${JSON.stringify(await sw(p))} "${await said(p)}"`);
    }
    await p.close();
    // a player stored before the switch: an entry of this form without the field; then one that holds nonsense
    for (const junk of [undefined, 'hard', 3]) {
      await put({}); p = await tab(); await p.close();
      { const st = await store(), e = JSON.parse(st['irontide.p.p1']); if (junk === undefined) delete e.shooting; else e.shooting = junk; await put({ ...st, 'irontide.p.p1': JSON.stringify(e) }); }
      p = await tab();
      need(same(await sw(p), REAL), `a stored player whose way of shooting is ${junk === undefined ? 'missing' : JSON.stringify(junk)} finds the switch on Real, found ${JSON.stringify(await sw(p))}`);
      await p.close();
    }
    // the store of before there were players never held the setting
    await put(OLD); p = await tab();
    { const e = await entry(); need(same(await sw(p), REAL) && e.shooting === 'real' && e.q.bots === 4, `the store of before there were players: Real, and the rest as it was, found ${JSON.stringify(await sw(p))}, ${e.q.bots} bots`); }
    await p.close(); clean(); }
} catch (e) { fails.push(`${section}: the script stopped: ${e.message.split('\n')[0]}`); console.log(e.stack.split('\n').slice(0, 5).join('\n')); }
await browser?.close(); server.kill();
if (fails.length) { console.log(`\n${fails.length} failed:\n- ${fails.join('\n- ')}`); process.exit(1); }
console.log('profiles ok');
