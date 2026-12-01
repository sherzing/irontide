// A weapon's reload, in a match and by the clock:  node scripts/reload-test.mjs http://localhost:<port> [weapon=lmg]
// Needs a game server with a fresh build (npm run build; node server/index.js --port <port>). Prints "reload ok".
//   Whole      one round short, Reload: the rounds are in the weapon after the table's time, not before, and every step
//              of the reload gave its sound, in order, each a sound the game has
//   Half-way   a reload ended by changing weapon leaves the count as it was; the next one takes the whole time again
//   Empty      no round in the weapon and none spare: the trigger clicks, no reload starts
//   Full       Reload on a full weapon does nothing
//   Twice      Reload pressed again while reloading changes nothing
import { launch } from './browser.mjs';
import { WEAPONS, WEAPON_ORDER } from '../shared/weapons.js';

const [base = 'http://localhost:5179', weapon = 'lmg'] = process.argv.slice(2);
const W = WEAPONS[weapon], other = WEAPON_ORDER.find((k) => k !== weapon);
if (!W || !WEAPON_ORDER.includes(weapon)) { console.log(`no weapon "${weapon}" in the game`); process.exit(1); }
const fails = [], need = (ok, what) => { if (!ok) { fails.push(what); console.log('  FAILED ', what); } };
const say = (s) => console.log(s);
const { browser, page, errors } = await launch({ width: 1280, height: 720 });
try {
  await page.goto(`${base}/?auto=dm&bots=0&level=drydock&q=low`);
  await page.waitForFunction(() => window.__irontide?.game.me?.alive);
  await page.evaluate((w) => { const g = window.__irontide.game; g.audio.start(); g.switchWeapon(w); window.__cues = []; const click = g.audio.click.bind(g.audio); g.audio.click = (kind, d) => { window.__cues.push(kind); click(kind, d); }; }, weapon);
  await page.waitForTimeout(Math.ceil(W.drawTime * 1000) + 900);
  const set = (mag, res) => page.evaluate(([w, mag, res]) => { const a = window.__irontide.game.me.ammo[w]; a.mag = mag; a.res = res; }, [weapon, mag, res]);
  const ammo = () => page.evaluate((w) => { const g = window.__irontide.game, a = g.me.ammo[w]; return { mag: a.mag, res: a.res, reloading: !!g.me.reload, weapon: g.me.weapon }; }, weapon);
  /** Presses Reload and waits for it to end. Seconds it took by the page's clock, and the count seen a little before the end. */
  const reload = () => page.evaluate(([w, dur]) => new Promise((done) => {
    const g = window.__irontide.game, me = g.me, t0 = performance.now(); let early = null;
    g.startReload(); const began = !!me.reload;
    const tick = () => { const t = (performance.now() - t0) / 1000; if (early === null && t >= dur - 0.4) early = me.ammo[w].mag; if (me.reload && t < dur + 5) requestAnimationFrame(tick); else done({ began, took: t, early }); };
    requestAnimationFrame(tick);
  }), [weapon, W.reload]);
  const near = (took) => Math.abs(took - W.reload) <= 0.25;

  say('Whole');
  await set(W.mag - 1, W.reserve); await page.evaluate(() => { window.__cues.length = 0; });
  { const r = await reload(), a = await ammo();
    need(r.began, 'Reload starts a reload when a round is missing');
    need(near(r.took), `the reload takes ${W.reload} s, measured ${r.took.toFixed(2)} s`);
    need(r.early === W.mag - 1, `0.4 s before its end the rounds are not in the weapon yet, found ${r.early}`);
    need(a.mag === W.mag && a.res === W.reserve - 1, `afterwards the weapon is full and one spare round is gone, found ${a.mag} / ${a.res}`);
    const got = await page.evaluate(() => { const g = window.__irontide.game, F = g.audio.constructor.FOLEY; return { cues: window.__cues.filter((k) => k !== 'draw' && k !== 'dry'), want: g.vm.reloadCues().map((c) => c[1]), known: F ? Object.keys(F) : null }; });
    need(got.cues.join() === got.want.join(), `every step gives its sound, in order: wanted ${got.want.join(' ')}, heard ${got.cues.join(' ')}`);
    if (got.known) need(got.want.every((k) => got.known.includes(k)), `each of those is a sound the game has; missing: ${got.want.filter((k) => !got.known.includes(k)).join(' ')}`);
    else say('  (the browser gave no sound output: whether each cue has a sound of its own was not checked)');
    say(`  ${r.took.toFixed(2)} s, sounds: ${got.cues.join(' ')}`); }

  say('Half-way');
  await set(W.mag - 10 > 0 ? W.mag - 10 : 0, W.reserve);
  { const left = (await ammo()).mag, wait = Math.min(3, W.reload * 0.45);
    await page.evaluate(() => window.__irontide.game.startReload()); await page.waitForTimeout(wait * 1000);
    need((await ammo()).reloading, `${wait.toFixed(1)} s into the reload it is still going`);
    await page.evaluate((o) => window.__irontide.game.switchWeapon(o), other); await page.waitForTimeout(300);
    let a = await ammo(); need(!a.reloading && a.mag === left && a.res === W.reserve, `changing weapon ends it and leaves ${left} / ${W.reserve}, found ${a.mag} / ${a.res}`);
    await page.evaluate((w) => window.__irontide.game.switchWeapon(w), weapon); await page.waitForTimeout(Math.ceil((WEAPONS[other].drawTime + W.drawTime) * 1000) + 600);
    a = await ammo(); need(a.weapon === weapon && !a.reloading && a.mag === left, `back in the hands it still holds ${left} and is not reloading by itself`);
    const r = await reload(); a = await ammo();
    need(near(r.took), `the next reload takes the whole ${W.reload} s again, measured ${r.took.toFixed(2)} s`);
    need(a.mag === W.mag, `and fills the weapon, found ${a.mag}`);
    say(`  ended after ${wait.toFixed(1)} s with ${left} rounds; the next reload ${r.took.toFixed(2)} s`); }

  say('Twice');
  await set(W.mag - 1, W.reserve);
  { const r = await page.evaluate(([w]) => new Promise((done) => {
      const g = window.__irontide.game, me = g.me, t0 = performance.now(); g.startReload(); const first = me.reload;
      setTimeout(() => { g.startReload(); g.startReload(); const same = me.reload === first; const tick = () => { if (me.reload) requestAnimationFrame(tick); else done({ same, took: (performance.now() - t0) / 1000, mag: me.ammo[w].mag, res: me.ammo[w].res }); }; requestAnimationFrame(tick); }, 500);
    }), [weapon]);
    need(r.same && near(r.took), `Reload pressed twice more during a reload changes nothing: it ended after ${r.took.toFixed(2)} s`);
    need(r.mag === W.mag && r.res === W.reserve - 1, `and took one spare round, found ${r.mag} / ${r.res}`); }

  say('Empty');
  await set(0, 0); await page.evaluate(() => { window.__cues.length = 0; });
  { await page.evaluate(() => { const g = window.__irontide.game; g.firePressed = true; g.debugInput = { yaw: g.me.yaw, pitch: 0, keys: [], fire: true }; });
    await page.waitForTimeout(700);
    const a = await ammo(), dry = await page.evaluate(() => { const g = window.__irontide.game; g.debugInput = null; return window.__cues.filter((k) => k === 'dry').length; });
    need(!a.reloading && a.mag === 0 && a.res === 0, `with nothing in the weapon and nothing spare no reload starts, found ${JSON.stringify(a)}`);
    need(dry >= 1, `the trigger clicks, heard ${dry} clicks`);
    await page.evaluate(() => window.__irontide.game.startReload());
    need(!(await ammo()).reloading, 'Reload does nothing either'); }

  say('Full');
  await set(W.mag, W.reserve);
  { await page.evaluate(() => window.__irontide.game.startReload()); await page.waitForTimeout(200);
    const a = await ammo(); need(!a.reloading && a.mag === W.mag && a.res === W.reserve, `Reload on a full weapon does nothing, found ${JSON.stringify(a)}`); }

  need(errors.length === 0, `no errors, found ${errors.length}: ${errors.slice(0, 3).join(' | ')}`);
} catch (e) { fails.push(`the script stopped: ${e.message}`); console.log(e.stack || e.message); }
await browser.close();
if (fails.length) { console.log(`\n${fails.length} failed:\n- ${fails.join('\n- ')}`); process.exit(1); }
console.log(`reload ok (${weapon}, ${W.reload} s)`);
