// The silenced pistol between two players. Exit code 1 if a check fails.
//   node scripts/quiet-test.mjs <base url>
// Two browsers join one deathmatch room on the server. One fires into the air, the other is asked what it got: a
// carbine shot must put a mark on its compass and be heard, from near and from far; a pistol shot must put no mark
// on it, and be heard from near and not from far.
import { launch } from './browser.mjs';
const [base] = process.argv.slice(2);
if (!base) { console.log('usage: node scripts/quiet-test.mjs <base url>'); process.exit(2); }
const fail = (msg) => { console.log('  FAIL', msg); process.exitCode = 1; };
const ok = (cond, msg) => { if (cond) console.log('  ok  ', msg); else fail(msg); };
const room = 'quiet' + (Date.now() % 100000);

async function join(name) {
  const b = await launch({ width: 960, height: 540 });
  await b.page.addInitScript(([room, name]) => { localStorage.setItem('irontide', JSON.stringify({ name, m: { server: '', room, mode: 'dm', level: 'breakers', fill: 2 } })); }, [room, name]);
  await b.page.goto(`${base}/?auto=multi&q=low`);
  await b.page.waitForFunction(() => window.__irontide?.game.me?.alive);
  await b.page.evaluate(() => { const g = window.__irontide.game; g.me.hp = 1e9; g.debugInput = { pitch: 1.3, keys: [] }; });      // looks up: nobody is shot
  return b;
}
const shooter = await join('Shooter'), ear = await join('Ear');
await ear.page.waitForFunction(() => window.__irontide.game.chars.map.size === 1);
// the listener counts what reaches it: shots told by the server, marks on the compass, and sounds placed in the world
await ear.page.evaluate(() => { const g = window.__irontide.game, out = g.audio.out.bind(g.audio), mark = g.hud.gunfire.bind(g.hud); window.__got = { shots: 0, marks: 0, sounds: 0 };
  const fire = g.remoteFire.bind(g); g.remoteFire = (m) => { window.__got.shots++; return fire(m); };
  g.audio.out = (pos, ...r) => { if (pos) window.__got.sounds++; return out(pos, ...r); }; g.hud.gunfire = (...a) => { window.__got.marks++; return mark(...a); }; });
const where = await ear.page.evaluate(() => { const p = window.__irontide.game.me.pos; return [p.x, p.y, p.z]; });

/** The shooter stands `dist` m from the listener, fires `weapon` once into the air; what the listener got of it. */
async function shot(weapon, dist) {
  const at = await shooter.page.evaluate(async ([weapon, dist, w]) => {
    const g = window.__irontide.game, me = g.me; let at = null;
    // a place at that distance inside the level, with floor under it and room to stand
    const b = g.level.bounds, floor = (x, z) => x > b.minX + 2 && x < b.maxX - 2 && z > b.minZ + 2 && z < b.maxZ - 2 && !g.world.blocked(x, w[1] + 0.05, z, 1.8) && !!g.world.raycast(x, w[1] + 0.4, z, 0, -1, 0, 0.9, 'solid');
    for (let k = 0; k < 48 && !at; k++) { const x = w[0] + Math.sin(k * Math.PI / 24) * dist, z = w[2] + Math.cos(k * Math.PI / 24) * dist; if (floor(x, z)) at = [x, z]; }
    if (!at) return null;
    me.pos.set(at[0], w[1] + 0.05, at[1]); me.vel.set(0, 0, 0); g.switchWeapon(weapon);
    await new Promise((r) => setTimeout(r, 900));           // the weapon is drawn, and the place has reached the others
    return me.alive && Math.hypot(me.pos.x - at[0], me.pos.z - at[1]) < 1.5 ? at : null;      // still standing there
  }, [weapon, dist, where]);
  if (!at) return null;
  await ear.page.waitForTimeout(2200);                       // earlier marks have faded
  await ear.page.evaluate(() => { window.__got.shots = window.__got.marks = window.__got.sounds = 0; });
  await shooter.page.evaluate(() => { const g = window.__irontide.game; g.debugInput = { pitch: 1.3, fire: true, keys: [] }; setTimeout(() => { g.debugInput = { pitch: 1.3, keys: [] }; }, 250); });
  await ear.page.waitForTimeout(900);
  return ear.page.evaluate(() => ({ ...window.__got }));
}
console.log('Two players in one room: what a shot gives away');
const want = [['carbine', 6, true, true], ['carbine', 40, true, true], ['pistol', 6, false, true], ['pistol', 40, false, false]];
for (const [weapon, dist, mark, sound] of want) {
  const got = await shot(weapon, dist);
  if (!got) { fail(`the shooter found no place to stand ${dist} m from the listener`); continue; }
  ok(got.shots > 0 && (got.marks > 0) === mark && (got.sounds > 0) === sound, `${weapon} from ${dist} m: ${got.shots ? 'the shot arrived' : 'NO SHOT ARRIVED'}, ${got.marks ? 'a mark on the compass' : 'no mark'}, ${got.sounds ? 'heard' : 'not heard'}`);
}
ok(shooter.errors.length + ear.errors.length === 0, `errors: ${shooter.errors.length + ear.errors.length}`);
await shooter.browser.close(); await ear.browser.close();
console.log(process.exitCode ? '\nFAILED' : '\nall checks passed');
