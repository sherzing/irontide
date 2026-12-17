// Protocol smoke test against a running server: node scripts/net-test.mjs [ws://localhost:8090]
import WebSocket from 'ws';
import { MAX_PLAYERS } from '../shared/sim.js';
import { World, PLAYER, leanBits, leanOf, SLIDING } from '../shared/collision.js';
import { LEVELS } from '../shared/levels/index.js';
import { levelColliders, levelHazards } from '../shared/props.js';
import { GOODS } from '../shared/goods.js';
import { blastAt } from '../shared/blast.js';
import { crewsOf } from '../shared/crews.js';
const base = process.argv[2] || 'ws://localhost:8090';
const connect = (name, room = 'test', mode = 'tdm', fill = 6, more = '') => new Promise((res, rej) => {
  const ws = new WebSocket(`${base}/ws?name=${name}&room=${room}&mode=${mode}&fill=${fill}${more}`), c = { ws, name, msgs: {}, hi: null, snap: null, closed: null, flag: [], sab: [], goods: [], dmg: [], spawns: 0 };
  ws.on('message', (d) => { const m = JSON.parse(d); c.msgs[m.t] = (c.msgs[m.t] || 0) + 1; if (m.t === 'hi') { c.hi = m; res(c); } if (m.t === 'snap') c.snap = m; if (m.t === 'flag') c.flag.push(m); if (m.t === 'sab') c.sab.push(m); if (m.t === 'goods') c.goods.push(m); if (m.t === 'dmg') c.dmg.push(m); if (m.t === 'spawn' && c.hi && m.id === c.hi.id) c.spawns++; if (m.t === 'full') { c.full = true; res(c); } });
  ws.on('close', (code, reason) => { c.closed = `${code} ${reason}`; }); ws.on('error', rej);
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const a = await connect('Alice'), b = await connect('Bob');
console.log('hi:', a.hi.mode, a.hi.level, 'roster', a.hi.ents.length, '| teams', a.hi.ents.find((e) => e.id === a.hi.id).team, b.hi.ents.find((e) => e.id === b.hi.id).team);
a.ws.send(JSON.stringify({ t: 'st', p: [1, 0, 2], yw: 0.5, pt: 0, f: 2 | leanBits(-1), w: 'pistol' }));      // walking, leaning all the way left
a.ws.send(JSON.stringify({ t: 'chat', s: 'hello' }));
await sleep(700);
const sa = b.snap.s.find((s) => s[0] === a.hi.id);
console.log('bob sees alice at', sa.slice(1, 4), 'weapon', sa[7], '| leaning left:', leanOf(sa[6]) === -1 && (sa[6] & 2) === 2, '| entities in snapshot', b.snap.s.length, '| bob msgs', JSON.stringify(b.msgs));
a.ws.send(JSON.stringify({ t: 'st', p: [1, 0, 2], yw: 0.5, pt: 0, f: 3 | SLIDING, w: 'pistol' })); await sleep(200);      // sliding
console.log('bob sees alice slide:', (b.snap.s.find((s) => s[0] === a.hi.id)[6] & (SLIDING | 1)) === (SLIDING | 1));
const status = await (await fetch(base.replace('ws', 'http') + '/status')).json(); console.log('status', JSON.stringify(status), '| names its players:', status.find((r) => r.room === 'test')?.names?.join() === 'Alice,Bob');
// capture the flag: one player takes the other side's flag and carries it home; the other player is told both
{
  const c = await connect('Carol', 'flagtest', 'ctf', 0), d = await connect('Dave', 'flagtest', 'ctf', 0), [blue, red] = c.hi.flags;
  const at = (f) => JSON.stringify({ t: 'st', p: [f[2], 0.02, f[4]], yw: 0, pt: 0, f: 0, w: 'carbine' });
  c.ws.send(at(red)); await sleep(300); c.ws.send(at(blue)); await sleep(300);
  const seen = d.flag.map((m) => `${m.ev} ${m.f} by ${m.by === c.hi.id ? 'Carol' : m.by}`).join(', '), st = (await (await fetch(base.replace('ws', 'http') + '/status')).json()).find((r) => r.room === 'flagtest');
  console.log('flag room:', c.hi.mode, '| both flags in hi:', c.hi.flags.length === 2, '| dave is told:', seen, '| score', JSON.stringify(st?.score), '| capture counted:', seen === 'take 2 by Carol, cap 2 by Carol' && st?.score?.join() === '1,0' && d.flag[1].ts[1] === 1);
  c.ws.close(); d.ws.close();
}
// a crew this build does not know (a player of another build, or one stored with a crew that is gone): they are dealt one
// of their side's, and every soldier of the room wears a crew of their own side
{
  const c = await connect('Erin', 'crewtest', 'tdm', 6, '&look=divers,wreckers,nobody'), me = c.hi.ents.find((e) => e.id === c.hi.id);
  console.log('a crew the server does not know:', me.crew, 'on side', me.team, '| one of their side\'s:', crewsOf(me.team).includes(me.crew), '| every soldier wears a crew of their side:', c.hi.ents.length === 6 && c.hi.ents.every((e) => crewsOf(e.team).includes(e.crew)));
  c.ws.close();
}
// Sabotage: the attacker sets the charge and the defender is told and sees the fuse; the defender disarms it and the round
// is theirs; a third player who joins during the round is not in it, and is in the next
{
  const until = async (ok, ms) => { for (let i = 0; i < ms / 50 && !ok(); i++) await sleep(50); return !!ok(); };
  const e = await connect('Erin', 'sabtest', 'sab', 0, '&round=120'), f = await connect('Finn', 'sabtest', 'sab', 0);
  const team = (c) => c.hi.ents.find((x) => x.id === c.hi.id)?.team ?? f.hi.ents.find((x) => x.id === c.hi.id)?.team, last = (c, ev) => c.sab.filter((m) => m.ev === ev).pop();
  const live = await until(() => last(e, 'live') && last(f, 'live'), 8000), st0 = last(e, 'live') || e.hi.sab;
  const [att, def] = team(e) === st0.attack ? [e, f] : [f, e], [, ax, ay, az] = st0.sites[0];
  const at = (c, x, y, z) => c.ws.send(JSON.stringify({ t: 'st', p: [x, y, z], yw: 0, pt: 0, f: 0, w: 'carbine' }));
  at(att, ax, ay, az); at(def, ax + 20, ay, az); att.ws.send(JSON.stringify({ t: 'use', on: true }));
  const set = await until(() => last(att, 'set') && last(def, 'set'), 6000), told = last(def, 'set'); att.ws.send(JSON.stringify({ t: 'use', on: false }));
  const g = await connect('Gus', 'sabtest', 'sab', 0);
  const ticking = () => def.sab.filter((m) => m.ev === 'clock').pop(), ran = await until(() => ticking()?.left < 40, 3000);      // the clock is said once a second, in whole seconds
  const clock = ticking(), fuse = told?.left === 40 && told.charge[0] === 3 && told.charge[5] === 'A' && ran && clock.left > 30;
  const [, , cx, cy, cz] = told?.charge || [0, 0, ax, ay, az];
  at(att, cx + 30, cy, cz); at(def, cx + 0.5, cy, cz); def.ws.send(JSON.stringify({ t: 'use', on: true }));
  const over = await until(() => last(att, 'over'), 9000), end = last(att, 'over'), watched = g.spawns === 0;
  const status = (await (await fetch(base.replace('ws', 'http') + '/status')).json()).find((r) => r.room === 'sabtest');
  const want = st0.attack === 1 ? '0,1' : '1,0', next = await until(() => g.spawns > 0, 9000);
  console.log('sabotage room:', e.hi.mode, '| a round of', e.hi.sab.time, 's | went live:', live, '| set, and both told:', !!set, '| the defender sees the fuse:', !!fuse, fuse ? '' : JSON.stringify({ left: told?.left, charge: told?.charge, clock }),
    '| disarmed, the round to the defenders:', !!over && end?.winner === 3 - st0.attack && /disarmed/.test(end.why), '| status', JSON.stringify({ round: status?.round, score: status?.score, limit: status?.limit }), status?.score?.join() === want,
    '| a third player watches the round, then plays the next:', watched && next);
  for (const c of [e, f, g]) c.ws.close();
}
// Dangerous goods: in a room opened with the option one player breaks a gas cylinder with one round of the marksman's
// rifle, and another, 3 m from it, is told of the hiss, of the blast and of the damage it does them; /status names the
// option; a third who asks for a room without it joins the room as it is and is told the cylinder is gone
{
  const until = async (ok, ms) => { for (let i = 0; i < ms / 50 && !ok(); i++) await sleep(50); return !!ok(); };
  const level = LEVELS.drydock, world = new World(levelColliders(level, true)), h = levelHazards(level).find((x) => x.kind === 'gas'), [hx, hy, hz] = h.c;
  const ring = (r) => Array.from({ length: 32 }, (_, i) => [hx + Math.sin(i / 32 * 6.2832) * r, hz + Math.cos(i / 32 * 6.2832) * r]).filter(([x, z]) => !world.blocked(x, 0.02, z, PLAYER.height) && Math.abs((world.floorAt(x, 1, z) ?? 9)) < 0.05);
  // the shooter stands 9 m off, where the first thing a bullet towards the cylinder's middle meets is the cylinder
  const sees = ([x, z]) => { const d = Math.hypot(hx - x, hy - PLAYER.eye, hz - z), hit = world.raycast(x, PLAYER.eye, z, (hx - x) / d, (hy - PLAYER.eye) / d, (hz - z) / d, d + 1, 'bullet'); return hit && hit.hazard === h.k ? hit.t : 0; };
  const from = ring(9).find(sees), box = world.boxes.find((b) => b.hazard === h.k);
  world.switchBox(box.i, false);                          // as the blast finds it: the cylinder gone
  const near = ring(3).find(([x, z]) => world.los(hx, hy, hz, x, 1.2, z, 'bullet') && world.los(hx, hy, hz, x, 1.58, z, 'bullet'));
  if (!from || !near) console.log('goods room: found no place on Drydock to shoot the cylinder from, or to stand 3 m from it: false');
  else {
    const a = await connect('Hana', 'goodstest', 'tdm', 0, '&level=drydock&goods=1'), b = await connect('Ivo', 'goodstest', 'tdm', 0), plain = await connect('Jo', 'plaintest', 'tdm', 0);
    const st = (c, x, z) => c.ws.send(JSON.stringify({ t: 'st', p: [x, 0.02, z], yw: 0, pt: 0, f: 0, w: 'marksman' }));
    st(a, ...from); st(b, ...near); await sleep(200);
    const t = sees(from) || Math.hypot(hx - from[0], hy - PLAYER.eye, hz - from[1]), o = [from[0], 0.02 + PLAYER.eye, from[1]], d = Math.hypot(hx - o[0], hy - o[1], hz - o[2]), end = [o[0] + (hx - o[0]) / d * t, o[1] + (hy - o[1]) / d * t, o[2] + (hz - o[2]) / d * t];
    const fire = () => a.ws.send(JSON.stringify({ t: 'fire', w: 'marksman', o, e: [end], hits: [], g: [[h.k, 0]] }));
    fire();
    const blast = () => b.goods.find((m) => m.ev === 'blast' && m.k === h.k), went = await until(blast, 3000), hiss = b.goods.find((m) => m.ev === 'hiss' && m.k === h.k);
    const want = blastAt(Math.hypot(near[0] - hx, 0.02 + 1.2 - hy, near[1] - hz), GOODS.full, GOODS.reach), got = blast()?.hit.find((x) => x[0] === b.hi.id)?.[1], hurt = b.dmg.find((m) => m.id === b.hi.id);
    const rooms = await (await fetch(base.replace('ws', 'http') + '/status')).json(), named = rooms.find((r) => r.room === 'goodstest')?.goods === true && rooms.find((r) => r.room === 'plaintest')?.goods === false;
    const c = await connect('Kit', 'goodstest', 'tdm', 0, '&goods=0');
    await sleep(2500); const n = b.goods.length; fire(); await sleep(300);      // the marksman's rifle fires again, at a cylinder that is gone: refused, and the server's log says so
    console.log('goods room: opened with the option:', a.hi.opts.goods === true && a.hi.goods?.length === levelHazards(level).length, '| a room opened without it has none:', plain.hi.opts.goods === false && plain.hi.goods === undefined,
      '| the hiss is said:', hiss?.by === a.hi.id && hiss.left === GOODS.hiss, '| the blast, to the one 3 m from it:', !!went && blast().by === a.hi.id, '| its damage:', got, 'of', want, got === want && want > 50 && hurt?.amt === want && hurt.by === a.hi.id,
      '| status names the option:', named, '| a third who asks for it off joins the room as it is:', c.hi.opts.goods === true && c.hi.goods?.[h.k] === -1, '| a hit on a hazard that is gone changes nothing:', b.goods.length === n);
    for (const x of [a, b, c, plain]) x.ws.close();
  }
}
// fill the room to the cap and try one more
const more = await Promise.all(Array.from({ length: MAX_PLAYERS - 2 }, (_, i) => connect('P' + i)));
await sleep(500);
const last = await connect('Late'); await sleep(300);
console.log(`${MAX_PLAYERS} connected:`, more.every((m) => m.hi), `| player ${MAX_PLAYERS + 1} rejected:`, !!last.full, last.closed, `| snapshot ents with ${MAX_PLAYERS} humans:`, a.snap.s.length);
const t0 = a.msgs.snap; await sleep(2000); console.log('snapshots/s:', (a.msgs.snap - t0) / 2);
for (const c of [a, b, ...more]) c.ws.close();
await sleep(300); console.log('rooms after leave:', JSON.stringify(await (await fetch(base.replace('ws', 'http') + '/status')).json()));
process.exit(0);
