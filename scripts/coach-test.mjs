// The coach, checked. Exit code 1 if a check fails.
//   node scripts/coach-test.mjs rules                      the rules alone, no browser: hand-made records in, findings out
//   node scripts/coach-test.mjs play <base url> [players]  scripted players with one flaw each play a coach session;
//                                                          the report must name the flaw first. players: a comma list of
//                                                          statue, late, low, blind, good, passive (default: all)
//   node scripts/coach-test.mjs plain <base url>           the menu offers the coach to everyone; a player who has never
//                                                          trained gets nothing recorded, one who has gets a report
//   node scripts/coach-test.mjs multi <base url>           a trained player's match through the server: recorded, silent,
//                                                          reported after
// play, plain and multi save pictures as <OUT or /tmp/coach>-<name>.jpg: open them.
import { measure, judge, deathLine, rows, RULES } from '../client/src/coachrules.js';

const [what, base, pick] = process.argv.slice(2);
const fail = (msg) => { console.log('  FAIL', msg); process.exitCode = 1; };
const ok = (cond, msg) => { if (cond) console.log('  ok  ', msg); else fail(msg); };
const out = process.env.OUT || '/tmp/coach';

if (what === 'rules') {
  const first = (raw) => judge(measure(raw)).findings[0]?.id || null;
  const many = (n, o) => Array.from({ length: n }, (_, i) => (typeof o === 'function' ? o(i) : { ...o }));
  const shot = { up: 0, lag: 0, off: 0.6, first: false, hit: true, far: false, ads: true };
  const fine = { seen: true, react: 0.35, hitFirst: false, flick: 6, sprint: false, fight: 4, still: 0.4, won: 1 };
  const base0 = () => ({ contacts: many(8, fine), shots: [...many(10, { ...shot, first: true }), ...many(40, shot)], bursts: [4, 4, 5, 3, 4], rest: { sum: -60, n: 60 }, deaths: many(4, { seen: true, eyes: 1, shots: 6, hits: 3 }), kills: 8, wasted: 0 });

  console.log('Rules: hand-made records');
  { const e = judge(measure({})); ok(e.findings.length === 0 && e.well === null && rows(measure({})).length === 0, 'an empty record: no finding, no row, no error'); }
  { const j = judge(measure(base0())); ok(j.findings.length === 0 && !!j.well, `a player with no flaw: no finding, and one thing that went well ("${j.well}")`); }
  { const r = base0(); r.contacts = many(8, { ...fine, fight: 4, still: 3.4 }); const m = measure(r).m; ok(first(r) === 'still' && Math.abs(m.still - 0.85) < 0.01, `stands still for 85 % of the fights: "${first(r)}" first, measured ${m.still.toFixed(2)}`); }
  { const r = base0(); r.contacts = many(8, { ...fine, react: 0.9 }); ok(first(r) === 'react' && measure(r).m.react === 0.9, `fires 0.9 s late: "${first(r)}" first`); }
  { const r = base0(); r.shots = [...many(12, { ...shot, first: true, up: -3, hit: false }), ...many(40, shot)]; ok(first(r) === 'aimLow' && measure(r).m.up === -3, `first shots 3° low: "${first(r)}" first`); }
  { const r = base0(); r.contacts = many(8, { ...fine, react: 0.6 }); r.shots = many(52, { ...shot, first: true, up: -3, hit: true }); r.rest = { sum: -300, n: 60 }; const j = judge(measure(r)); ok(j.findings[0].id === 'aimLow' && !/chest height/.test(j.well || ''), `first shots low: what went well is not "first shots at chest height" (${j.well})`); }
  { const r = base0(); r.shots = [...many(12, { ...shot, first: true, up: 4, hit: false }), ...many(40, shot)]; ok(first(r) === 'aimHigh', `first shots 4° over the head: "${first(r)}" first`); }
  { const r = base0(); r.deaths = many(5, (i) => ({ seen: i === 0, eyes: 1, shots: 0, hits: 0 })); ok(first(r) === 'unseen', `4 of 5 deaths by someone never seen: "${first(r)}" first`); }
  { const r = base0(); r.deaths = many(4, (i) => ({ seen: true, reloading: i < 2, eyes: 1 })); ok(first(r) === 'reload', `2 of 4 deaths while reloading: "${first(r)}" first`); }
  { const r = base0(); r.shots = many(60, (i) => ({ ...shot, first: i % 5 === 0, hit: i % 12 === 0, off: 3.5 })); ok(first(r) === 'acc', `1 shot in 12 hits: "${first(r)}" first`); }
  { const r = base0(); r.shots = many(40, (i) => ({ ...shot, first: i % 5 === 0, lag: 2.5, hit: false })); r.shots.push(...many(30, shot)); const f = judge(measure(r)).findings.map((x) => x.id); ok(f.includes('lag'), `shots 2.5° behind moving enemies: "lag" among ${f.join(', ')}`); }
  { const r = base0(); r.bursts = [14, 16, 12, 15, 13, 14]; ok(first(r) === 'burst', `bursts of 14 at range: "${first(r)}" first`); }
  { const r = base0(); r.bursts = [6, 6, 6, 6, 6]; ok(first(r) === null, 'bursts of 6 at range are one over good: too light for a word'); }
  { const r = base0(); r.contacts = many(3, { ...fine, react: 2 }); ok(!judge(measure(r)).findings.some((f) => f.id === 'react'), 'three fights are too few for the reaction rule: it says nothing'); }
  { const r = base0(); r.contacts = many(8, { ...fine, react: 0.9, fight: 4, still: 3.8 }); r.deaths = many(5, { seen: false, eyes: 3 }); const f = judge(measure(r)).findings; ok(f.length >= 3 && f[0].weight >= f[1].weight && f[1].weight >= f[2].weight, `several flaws at once: ${f.slice(0, 4).map((x) => `${x.id} ${x.weight}`).join(', ')}, heaviest first`); }
  ok(RULES.every((r) => r.id && r.title && r.todo && r.well && r.good !== r.bad && r.min > 0 && typeof r.saw === 'function'), `${RULES.length} rules, each complete`);
  { // every rule's sentence can be written from a record that trips all of them
    const r = { contacts: many(10, { seen: true, react: 1.4, hitFirst: true, flick: 40, sprint: true, fight: 5, still: 4.5, won: 0 }), shots: many(80, (i) => ({ up: i % 2 ? -4 : -3, lag: 3, off: 5, first: i % 4 === 0, hit: i % 20 === 0, far: true, ads: false })), bursts: [15, 15, 15, 15, 15, 15], rest: { sum: -900, n: 60 }, deaths: many(6, { seen: false, reloading: true, eyes: 3 }), kills: 0, wasted: 9 };
    const f = judge(measure(r)).findings, bad = f.filter((x) => /undefined|NaN|null/.test(x.saw + x.todo));
    ok(f.length >= RULES.length - 1 && !bad.length, `a record that trips every rule: ${f.length} findings, every sentence whole${bad.length ? ' — not: ' + bad[0].saw : ''}`);
    console.log('       e.g.', f[0].saw);
  }
  console.log('Rules: the line after a death');
  const line = (d) => deathLine(d, 'Voss');
  ok(/never on your screen/.test(line({ seen: false, reloading: true, still: true })), 'never seen comes before everything else');
  ok(/was empty/.test(line({ seen: true, empty: true, reloading: true, late: true })), 'then an empty weapon');
  ok(/reloading/.test(line({ seen: true, reloading: true, busy: true, late: true, still: true })), 'then reloading');
  ok(/someone else/.test(line({ seen: true, busy: true, late: true, still: true })), 'then being busy with another enemy');
  ok(/1\.20 s before your first shot/.test(line({ seen: true, react: 1.2, still: true })), 'then a late first shot, with its time');
  ok(/did not fire/.test(line({ seen: true, late: true, react: null })), 'or no shot at all');
  ok(/stood still/.test(line({ seen: true, react: 0.3, still: true, shots: 9, hits: 0 })), 'then standing still');
  ok(/1 of 9 shots hit, most went low/.test(line({ seen: true, react: 0.3, shots: 9, hits: 1, up: -2.2, eyes: 3 })), 'then missing, with the direction');
  ok(/3 of them/.test(line({ seen: true, react: 0.3, shots: 6, hits: 3, eyes: 3 })), 'then outnumbered');
  ok(/fair fight/.test(line({ seen: true, react: 0.3, shots: 6, hits: 3, eyes: 1 })), 'otherwise a fair fight');
  ok(line({ self: true }) === '' && deathLine(null) === '', 'a fall says nothing');
  console.log(process.exitCode ? '\nFAILED' : '\nall checks passed');
  process.exit();
}

if (!['play', 'plain', 'multi'].includes(what) || !base) { console.log('usage: node scripts/coach-test.mjs rules | play <base url> [players] | plain <base url> | multi <base url>'); process.exit(2); }
const { launch } = await import('./browser.mjs');

/**
 * A scripted player, run inside the page. It knows where every enemy in sight is and turns to it at once, so on its
 * own it has no flaw; `kind` gives it one. statue: never moves. late: holds its fire for 0.9 s. low: aims 3 degrees
 * under the chest. blind: never turns to anyone outside its view. passive: never fires. good: none.
 * late counts from the moment the enemy is on its screen, as the coach does.
 */
const PLAYER = (kind) => {
  const { game: g, engine } = window.__irontide, D = Math.PI / 180, since = new Map();
  let heading = null, side = 'KeyA', sideAt = 0;
  const tick = () => {
    if (!g.active) return; requestAnimationFrame(tick);
    const me = g.me, now = performance.now() / 1000;
    if (!me || !me.alive || !g.world) { g.debugInput = { keys: [] }; since.clear(); return; }
    if (heading == null) heading = me.yaw;
    if (now > sideAt) { side = side === 'KeyA' ? 'KeyD' : 'KeyA'; sideAt = now + 0.8; }
    const keys = kind === 'statue' ? [] : [side], cam = engine.camera.position;
    let best = null, bd = 1e9, by = 0;
    for (const c of g.chars.map.values()) {
      if (!c.alive) continue;
      const dx = c.pos.x - cam.x, dz = c.pos.z - cam.z, d = Math.hypot(dx, dz), yaw = Math.atan2(-dx, -dz);
      const sees = g.world.los(cam.x, cam.y, cam.z, c.pos.x, c.pos.y + 1.22, c.pos.z) || g.world.los(cam.x, cam.y, cam.z, c.pos.x, c.pos.y + 1.64, c.pos.z);
      if (!sees) { since.delete(c.id); continue; }
      const aside = Math.abs(Math.atan2(Math.sin(yaw - heading), Math.cos(yaw - heading))), above = Math.abs(Math.atan2(c.pos.y + 1.22 - cam.y, d) - me.pitch);
      if (kind === 'blind' && aside > 40 * D) continue;
      if (aside < 50 * D && above < 35 * D) { if (!since.has(c.id)) since.set(c.id, now); } else since.delete(c.id);      // since when it has been on the screen
      if (d < bd) { bd = d; best = c; by = yaw; }
    }
    if (!best) { if (kind !== 'blind') heading += 1.4 / 60; g.debugInput = { yaw: heading, pitch: 0, keys }; return; }
    if (kind !== 'blind') heading = by;
    const pitch = Math.atan2(best.pos.y + 1.22 - cam.y, bd) - (kind === 'low' ? 3 * D : 0);
    const held = kind === 'passive' ? false : kind === 'late' ? now - (since.get(best.id) ?? now) >= 0.9 : kind === 'low' ? now % 0.9 < 0.35 : true;
    g.debugInput = { yaw: by, pitch, fire: held, ads: bd > 14, keys };
  };
  tick();
};

const WANT = {
  statue: { secs: 90, check: (s) => [s.find[0]?.id === 'still', `named first: "${s.find[0]?.id}" (stood still for ${Math.round((s.m.still ?? 0) * 100)} % of ${s.n.still} s)`] },
  late: { secs: 120, check: (s) => [s.find[0]?.id === 'react' && Math.abs(s.m.react - 0.9) <= 0.15, `named first: "${s.find[0]?.id}", first shot after ${s.m.react} s in ${s.n.react} fights (it waits 0.9 s)`] },
  low: { secs: 120, check: (s) => [s.find[0]?.id === 'aimLow' && Math.abs(s.m.up + 3) <= 1, `named first: "${s.find[0]?.id}", first shots ${s.m.up}° from the chest in ${s.n.up} bursts (it aims 3° low)`] },
  blind: { secs: 150, from: 8, check: (s) => [s.find[0]?.id === 'unseen', `named first: "${s.find[0]?.id}" (${Math.round((s.m.unseen ?? 0) * 100)} % of ${s.n.deaths} deaths by someone never seen)`] },
  good: { secs: 90, check: (s) => [s.lv1 > s.lv0, `the bots' level went from ${s.lv0} to ${s.lv1}; findings: ${s.find.map((f) => f.id).join(', ') || 'none'}`] },
  passive: { secs: 90, from: 8, check: (s) => [s.lv1 < s.lv0, `the bots' level went from ${s.lv0} to ${s.lv1}`] },
};

if (what === 'play') {
  for (const kind of (pick || Object.keys(WANT).join(',')).split(',')) {
    const w = WANT[kind]; if (!w) { fail(`no such player: ${kind}`); continue; }
    console.log(`Player "${kind}": a coach session of ${w.secs} s`);
    const { browser, page, errors } = await launch();
    if (w.from) await page.addInitScript((level) => { try { localStorage.setItem('irontide.coach', JSON.stringify({ v: 1, level, sessions: [] })); } catch { /* no storage */ } }, w.from);      // as if the last session had ended there: bots that can kill
    if (kind === 'statue') await page.addInitScript(() => { try { localStorage.setItem('irontide.coach', '{"v":0,broken'); } catch { /* no storage */ } });      // a broken record must not matter
    await page.goto(`${base}/?auto=coach&level=drydock&q=low`);
    await page.waitForFunction(() => window.__irontide?.game.me?.alive);
    const badge = await page.evaluate(() => document.querySelector('#coachLv b')?.textContent);
    await page.evaluate(`(${PLAYER})(${JSON.stringify(kind)})`);
    await page.evaluate(() => { const el = document.querySelector('#death p.tip'); window.__tips = []; new MutationObserver(() => { if (el.textContent) window.__tips.push(el.textContent); }).observe(el, { childList: true, characterData: true, subtree: true }); });      // every line the death screen gets
    let shot = false;
    for (let t = 0; t < w.secs; t += 2) { await page.waitForTimeout(2000); if (!shot && await page.evaluate(() => !!document.querySelector('#death:not(.hidden) p.tip')?.textContent)) { shot = true; await page.screenshot({ path: `${out}-${kind}-death.jpg`, type: 'jpeg', quality: 85 }); } }
    const tips = await page.evaluate(() => window.__tips), tip = tips[0] || '';
    await page.evaluate(() => window.__irontide.toMenu());
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${out}-${kind}-report.jpg`, type: 'jpeg', quality: 85 });
    const r = await page.evaluate(() => { const c = window.__irontide.coach.coach, s = c.store.sessions; window.__irontide.toMenu(); return { n: s.length, s: s[s.length - 1], open: !document.querySelector('#coach').classList.contains('hidden'), again: JSON.parse(localStorage.getItem('irontide.coach')).sessions.length, mode: JSON.parse(localStorage.getItem('irontide') || '{}').mode }; });
    if (!r.s) { fail('no record was stored'); await browser.close(); continue; }
    const [good, text] = w.check(r.s);
    ok(good, text);
    ok(r.open && r.n === 1 && r.again === 1, `the report opened; ${r.again} record stored, also after leaving a second time`);
    ok(/^Level \d/.test(badge || '') && (!w.from || badge === `Level ${(w.from - 0.5).toFixed(1)}`), `the level shows while it runs ("${badge}")${w.from ? `, half a level under the last session's ${w.from}` : ''}`);
    { const by = r.s.deaths.filter((d) => d.by).length; if (by) ok(tips.length === by && tips.every((t) => t.length > 10), `a line on the death screen at each of ${by} deaths, the first: "${tip}"`); }
    ok(errors.length === 0, `errors: ${errors.length}`);
    console.log(`       ${r.s.k} kills, ${r.s.d} deaths, ${r.s.dur} s; ${r.s.find.map((f) => `${f.id} ${f.weight}`).join(', ')}; pictures ${out}-${kind}-report.jpg${shot ? `, ${out}-${kind}-death.jpg` : ''}`);
    await browser.close();
  }
}

if (what === 'plain') {
  console.log('The coach in the menu, no parameter');
  const { browser, page, errors } = await launch();
  await page.goto(`${base}/`);
  await page.waitForSelector('#menu:not(.hidden)');
  const menu = await page.evaluate(() => ({ modes: [...document.querySelectorAll('.seg[data-opt="mode"] button')].map((b) => b.dataset.v) }));
  ok(menu.modes.join() === 'range,quick,campaign,multi,coach', `the menu has five modes (${menu.modes.join(', ')})`);
  await page.click('.seg[data-opt="mode"] button[data-v="coach"]');
  const panel = await page.evaluate(() => ({ shown: !document.querySelector('[data-mode="coach"]').classList.contains('hidden'), go: document.querySelector('#goLabel').textContent }));
  ok(panel.shown && panel.go === 'Start training', `choosing Coach shows its options and "${panel.go}"`);
  await page.screenshot({ path: `${out}-plain-menu.jpg`, type: 'jpeg', quality: 85 });
  await page.reload(); await page.waitForSelector('#menu:not(.hidden)');
  const kept = await page.evaluate(() => document.querySelector('.seg[data-opt="mode"] button.on')?.dataset.v);
  ok(kept === 'coach', `after a reload the menu is still on ${kept}`);
  // a player who has never trained: an ordinary match leaves nothing behind
  await page.goto(`${base}/?auto=dm&bots=5&level=drydock&q=low`);
  await page.waitForFunction(() => window.__irontide?.game.me?.alive);
  await page.evaluate(`(${PLAYER})("good")`);
  await page.waitForTimeout(70000);
  await page.evaluate(() => window.__irontide.toMenu()); await page.waitForTimeout(800);
  const after = await page.evaluate(() => ({ stored: localStorage.getItem('irontide.coach'), report: !document.querySelector('#coach').classList.contains('hidden') }));
  ok(after.stored === null && !after.report, 'never trained, a 70 s quick match: nothing stored, no report');
  // a player who has finished a coach session: the same match is recorded and reported
  await page.evaluate(() => localStorage.setItem('irontide.coach', JSON.stringify({ v: 1, level: 4, sessions: [] })));
  await page.goto(`${base}/?auto=dm&bots=5&level=drydock&q=low`);
  await page.waitForFunction(() => window.__irontide?.game.me?.alive);
  await page.evaluate(`(${PLAYER})("good")`);
  await page.waitForTimeout(70000);
  await page.evaluate(() => window.__irontide.toMenu()); await page.waitForTimeout(1200);
  await page.screenshot({ path: `${out}-plain-report.jpg`, type: 'jpeg', quality: 85 });
  const trained = await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('irontide.coach') || '{}').sessions || []; return { n: s.length, where: s[0]?.where, report: !document.querySelector('#coach').classList.contains('hidden'), badge: !document.querySelector('#coachLv').classList.contains('hidden') }; });
  ok(trained.n === 1 && trained.where === 'solo' && trained.report && !trained.badge, `trained, the same match: ${trained.n} record (${trained.where}), report ${trained.report ? 'opened' : 'NOT opened'}`);
  ok(errors.length === 0, `errors: ${errors.length}`);
  await browser.close();
}

if (what === 'multi') {
  console.log('A match through the server, by a player who has trained');
  const { browser, page, errors } = await launch();
  await page.addInitScript(() => { try { if (!localStorage.getItem('irontide.coach')) localStorage.setItem('irontide.coach', JSON.stringify({ v: 1, level: 4, sessions: [] })); } catch { /* no storage */ } });
  await page.goto(`${base}/?auto=multi&level=drydock&q=low`);
  await page.waitForFunction(() => window.__irontide?.game.me?.alive);
  await page.evaluate(`(${PLAYER})("good")`);
  let tip = '', badge = false;
  for (let t = 0; t < 80; t += 2) { await page.waitForTimeout(2000); const s = await page.evaluate(() => ({ tip: document.querySelector('#death p.tip')?.textContent || '', badge: !document.querySelector('#coachLv').classList.contains('hidden') })); tip ||= s.tip; badge ||= s.badge; }
  const local = await page.evaluate(() => window.__irontide.game.net.local);
  await page.evaluate(() => window.__irontide.toMenu()); await page.waitForTimeout(1200);
  await page.screenshot({ path: `${out}-multi-report.jpg`, type: 'jpeg', quality: 85 });
  const r = await page.evaluate(() => { const s = window.__irontide.coach.coach.store.sessions; return { s: s[s.length - 1], open: !document.querySelector('#coach').classList.contains('hidden') }; });
  ok(local === false, 'the match ran on the server');
  ok(!tip && !badge, 'nothing was shown while it ran: no level, no line on the death screen');
  ok(!!r.s && r.s.where === 'multi' && r.s.lv0 == null && r.open, `the report opened afterwards: ${r.s ? `${r.s.k} kills, ${r.s.d} deaths, ${r.s.n.acc} shots, findings ${r.s.find.map((f) => f.id).join(', ') || 'none'}` : 'no record'}`);
  ok(errors.length === 0, `errors: ${errors.length}`);
  await browser.close();
}
console.log(process.exitCode ? '\nFAILED' : '\nall checks passed');
