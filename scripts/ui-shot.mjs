// Captures every menu / HUD state for visual review: node scripts/ui-shot.mjs <outPrefix> <baseUrl> [group ...]
// groups: menu, rooms, campaign, states, dm, tdm, ctf, sab (default: all). W/H env set the viewport.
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

if (want('rooms')) {
  const join = (name, room, mode, level) => new Promise((res, rej) => { const ws = new WebSocket(`${base.replace('http', 'ws')}/ws?${new URLSearchParams({ name, room, mode, level, fill: 8 })}`); ws.on('message', (d) => { if (JSON.parse(d).t === 'hi') res(ws); }); ws.on('error', rej); });
  const there = await Promise.all([join('Alice', 'ui-shot quay', 'tdm', 'ropewalk'), join('Bob', 'ui-shot quay', 'tdm', 'ropewalk'), join('Kim', 'ui-shot pier', 'dm', 'breakers'), join('Lou', 'ui-shot yard', 'sab', 'drydock')]).catch(() => null);
  if (!there) console.log('rooms: no game server behind', base, '- skipped');
  else {
    await page.goto(base + '/?q=medium'); await page.waitForFunction(() => !document.querySelector('#menu').classList.contains('hidden'));
    await page.click('[data-opt="mode"] [data-v="multi"]'); await page.waitForSelector('button.room[data-room="ui-shot pier"]'); await frames(4);
    console.log('rooms listed:', JSON.stringify(await G(() => [...document.querySelectorAll('button.room')].map((b) => [...b.children].map((c) => c.textContent).filter(Boolean).join(' | ')))));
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
console.log('errors:', errors.length);
await browser.close();
