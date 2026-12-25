// Bot AI. Runs inside GameSim (browser for solo play, Node for multiplayer).
import { PLAYER, LEAN, leanShift } from './collision.js';
import { WEAPONS, REST, restAhead, positionOf, patternOf } from './weapons.js';
import { hitCharacter, CROUCH_SCALE } from './collision.js';      // friendly fire: a bot's line and its sights (mateInLine, mateInSights)
import { ownSide, MUZZLE } from './friendly.js';

// react: seconds from seeing someone to the first shot · err: aim error in degrees · turn: rad/s the view turns on a target
// dmg: share of a weapon's damage · burst: shots in a burst · pause: seconds between bursts · head: chance to aim at the head
export const SKILLS = {
  easy: { react: 0.6, err: 5.2, turn: 4.0, dmg: 0.55, burst: [2, 4], pause: [0.6, 1.2], head: 0 },
  normal: { react: 0.38, err: 3.2, turn: 6.5, dmg: 0.8, burst: [3, 6], pause: [0.4, 0.9], head: 0 },
  hard: { react: 0.22, err: 1.9, turn: 9.5, dmg: 1.0, burst: [4, 8], pause: [0.25, 0.6], head: 0.25 },
};
/**
 * Skill as one number, 1 to 10, for a match whose bots follow the player (the coach, client/src/coach.js).
 * 3, 5 and 7 are easy, normal and hard as above; between two rungs the values are mixed, 1 is below easy, 10 above hard.
 */
export const LEVEL = { min: 1, max: 10 };
const RUNGS = [
  [1, { react: 0.95, err: 8, turn: 3, dmg: 0.4, burst: [1, 3], pause: [0.9, 1.6], head: 0 }],
  [3, SKILLS.easy], [5, SKILLS.normal], [7, SKILLS.hard],
  [10, { react: 0.15, err: 1.1, turn: 12, dmg: 1, burst: [5, 9], pause: [0.15, 0.4], head: 0.45 }],
];
export function skillAt(level) {
  const l = Math.max(LEVEL.min, Math.min(LEVEL.max, +level || LEVEL.min));
  let i = 1; while (i < RUNGS.length - 1 && l > RUNGS[i][0]) i++;
  const [l0, a] = RUNGS[i - 1], [l1, b] = RUNGS[i], k = (l - l0) / (l1 - l0), mix = (x, y) => x + (y - x) * k;
  if (k === 0) return a; if (k === 1) return b;
  return { react: mix(a.react, b.react), err: mix(a.err, b.err), turn: mix(a.turn, b.turn), dmg: mix(a.dmg, b.dmg), burst: [mix(a.burst[0], b.burst[0]), mix(a.burst[1], b.burst[1])], pause: [mix(a.pause[0], b.pause[0]), mix(a.pause[1], b.pause[1])], head: mix(a.head, b.head) };
}
/** A skill by its name, as a coach level (a number), or as the values themselves. */
export const skillOf = (skill) => (typeof skill === 'number' ? skillAt(skill) : skill && typeof skill === 'object' ? skill : SKILLS[skill] || SKILLS.normal);
export const BOT_NAMES = ['Harlow', 'Voss', 'Kessler', 'Marek', 'Ito', 'Brandt', 'Okafor', 'Reyes', 'Lindqvist', 'Novak', 'Tamsin', 'Dray',
  'Castell', 'Yun', 'Abara', 'Moreau', 'Stroud', 'Petrov', 'Hale', 'Quint', 'Sorrel', 'Vance', 'Idris', 'Brooke', 'Aziz', 'Fenn', 'Garza', 'Holt',
  'Juno', 'Kade', 'Lark', 'Mako', 'Nash', 'Orrin', 'Pryce', 'Rook', 'Sable', 'Tolan', 'Ulrich', 'Varga', 'Wren', 'Xavi', 'Yates', 'Zeller',
  'Ames', 'Boone', 'Cray', 'Dunne', 'Eze', 'Falk', 'Grieve', 'Hobbs', 'Imani', 'Jarrah', 'Kowal', 'Lund', 'Mbeki', 'Nilsen', 'Oduya', 'Pike',
  'Ramos', 'Santos', 'Thorne', 'Usman', 'Vidal', 'Weir'];      // at least MAX_PLAYERS of them

/**
 * How a bot moves while it has nobody in sight. walk, jog, sprint: its paces in m/s (a soldier on screen walks below
 * 3.4 m/s and runs above it, so no pace sits near that; a player sprints at 6.7); only bots of a match sprint.
 * accel, brake: m/s² to speed up and to slow down. grip: m/s² sideways, which sets how tight a turn it can make at a
 * speed (radius = speed² / grip): it slows for a corner and rounds it, swinging at most `wide` m off its route. reach: how far ahead on its route it steers
 * for, m, plus `lead` s of travel. look: how far ahead on the route its eyes are, m: into a corner before it turns.
 * ease, spin: how its view turns: `ease` times the angle left, per second, and that speed changes by at most `spin`
 * rad/s². glance: every so many seconds it looks to one side for `glanceFor` s by up to `glanceBy` rad.
 * rest: the chance that it stands and looks about when it gets where it was going, and for how many seconds.
 */
export const GAIT = { walk: 2.9, jog: 4.4, sprint: 6.3, accel: 9, brake: 11, grip: 16, wide: 0.4, reach: 1.2, lead: 0.3, look: 6, ease: 6, spin: 30,
  glance: [2, 5.5], glanceFor: [0.45, 0.9], glanceBy: [0.5, 1.1], rest: 0.35, restFor: [0.8, 2.4] };

/** A bot that sees someone and has no floor to close in on: after `after` s it takes its route to them for `for` s, then judges again. */
export const BOT_ROUND = { after: 1.2, for: 3 };

const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** The point m metres from a towards b: b itself if that is nearer. */
const toward = (a, b, m) => { const d = Math.hypot(b.x - a.x, b.z - a.z); return d <= m ? b : { x: a.x + (b.x - a.x) / d * m, z: a.z + (b.z - a.z) / d * m }; };
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 0.75;
const wrap = (a) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const TICKS_APART = 0.11;      // s since a bot last steered along a route after which it is setting off anew

export function makeAI(skill, mode = 'roam', post = null) {
  return {
    skill: skillOf(skill), mode, post, target: null, visible: false, peek: false, seenAt: -99, lastSeen: null,
    reactAt: 0, engageAt: 0, alertUntil: 0, nextSee: Math.random() * 0.3, path: null, pi: 0, repathAt: 0, goal: null,
    strafe: 0, strafeUntil: 0, burst: 0, pauseUntil: 0, nextShot: 0, ammo: 30, reloadUntil: 0,
    stuckT: 0, stuckX: 0, stuckZ: 0,
    // on a route (GAIT): where this stretch of it began, the way and the speed it is going, its pace for this route and whether it sprints this stretch, when it last steered
    sx: 0, sz: 0, sy: 0, head: 0, v: 0, pace: GAIT.jog, dash: false, steered: -9, own: rnd(0.93, 1.07),
    yawV: 0, glance: 0, glanceAt: rnd(1, 4), glanceUntil: 0, restUntil: 0, lookYaw: 0, lookAt: 0,
    held: 0, roundUntil: 0,      // s it has wanted to close in on whoever it sees and had no floor to do it on; until when it goes round by its route instead
    order: null, orderAt: 0, gx: 0, gz: 0,      // capture the flag and Sabotage: where it is wanted (their order()) and when it asks again; gx, gz: where its route leads
  };
}

export function botAlert(e, from, now) {
  const ai = e.ai; if (!ai) return;
  ai.alertUntil = now + 4;
  if (!ai.visible) { ai.lastSeen = { x: from.x, z: from.z, y: from.y }; ai.seenAt = now; ai.path = null; }
}

/** A practice target (mode 'target'): stands on its post, or walks between the post and post.to. It never looks for anyone. */
function targetThink(e, dt) {
  const ai = e.ai, p = ai.post, low = p.crouch ? 1 : 0;
  if (!p.to) { e.vx = e.vz = 0; e.flags = low; return; }
  const tx = ai.back ? p.x : p.to[0], tz = ai.back ? p.z : p.to[1], dx = tx - e.x, dz = tz - e.z, d = Math.hypot(dx, dz), sp = p.speed || 1.7;
  if (d < 0.1) { ai.back = !ai.back; return; }
  const step = Math.min(d, sp * dt);
  e.x += (dx / d) * step; e.z += (dz / d) * step; e.vx = (dx / d) * sp; e.vz = (dz / d) * sp;
  e.yaw = Math.atan2(-dx, -dz); e.flags = low | 2 | (sp > 3.8 ? 4 : 0);
}

/**
 * For a bot that stands beside the grid: the middle of the nearest grid cell its body can reach in a straight line at
 * the height it stands at. The nearest cell of all will not always do: from the top of a crate under an aircraft's wing
 * the cell beside it is under the wing, where a soldier fits on the ground and not from 0.4 m up.
 */
function backOnGrid(world, nav, e) {
  const i0 = nav.ci(e.x), j0 = nav.cj(e.z); let best = null, bd = 1e9;
  for (let j = j0 - 3; j <= j0 + 3; j++) for (let i = i0 - 3; i <= i0 + 3; i++) {
    const k = nav.cellIn(i, j, e.y);                          // of the floor it stands on, not of one above or below
    if (k < 0) continue;
    const c = nav.center(k), dx = c.x - e.x, dz = c.z - e.z, d = Math.hypot(dx, dz);
    if (d >= bd) continue;
    let free = true;
    for (let s = 1, n = Math.ceil(d / 0.25); s <= n && free; s++) free = !world.blocked(e.x + dx * s / n, e.y, e.z + dz * s / n, PLAYER.height, PLAYER.radius, PLAYER.step + 0.02);
    if (free) { best = c; bd = d; }
  }
  return best;
}

/** What bots carry, as shares of them: GameSim.addBot draws from it. */
export const BOT_WEAPONS = [['carbine', 0.36], ['lmg', 0.18], ['shotgun', 0.12], ['marksman', 0.12], ['smg', 0.12], ['pistol', 0.1]];
const MEAN_DRIFT = BOT_WEAPONS.reduce((sum, [k, share]) => sum + WEAPONS[k].sway.stand * share, 0);
/** The least a bot's error is multiplied by, however steady its weapon lies: a rest takes the drift, not the bot's own slowness in following a man. It is what the bolt rifle had before the weapons model. */
export const BOT_BEST = 0.45;
/**
 * What a bot's aim error is multiplied by for its weapon and the way it holds it (the weapons model, D-198): the
 * drift of that position against the mean standing drift of what bots carry. So the weapons stand to each other as
 * their sheets say, and the skill table still says how good bots are on the whole. Rested: the bot stands still, and
 * the top of something is before it; no steadier than BOT_BEST. Bots do not kneel. w: the weapon as the match has it
 * (GameSim.W): in an easy match there is no drift to go by, and a bot shoots as it did before the weapons model.
 */
export function botHold(world, e, w, speed) {
  if (w.easy) return w.easy.bot ?? 1;                      // an easy match: as before the weapons model, one error for every weapon but the bolt rifle (EASY in weapons.js)
  const rested = !!w.rest && speed < REST.slow && restAhead(world, e.x, e.y, e.z, e.yaw, PLAYER.radius) > 0;
  return Math.max(BOT_BEST, w.sway[positionOf(w, false, rested)] / MEAN_DRIFT);
}
/**
 * Friendly fire, what a bot minds before it fires (docs/sdlc/friendly-fire/spec.md, point 6). near: m from its line
 * within which a soldier of its own side holds its fire. ahead: m he must be ahead of the bot to count: a soldier
 * shoulder to shoulder with it is beside its muzzle, not before it. pad: m its sights keep clear of him.
 */
export const LINE = { near: 0.5, ahead: MUZZLE, pad: 0.1 };
/**
 * The soldier of e's own side who stands in e's line, or null: living, a player or a bot, within LINE.near m of the
 * line from o (e's eye) to the middle of its target's chest, more than LINE.ahead m along it and nearer than the
 * target. The line is measured to his middle from feet to head, so one a floor above or below is not in it. A bot
 * knows the sides: it never takes him for an enemy, and with him there it does not fire.
 */
export function mateInLine(sim, e, o, tgt) {
  const dx = tgt.x - o[0], dy = tgt.y + (tgt.flags & 1 ? 0.85 : 1.22) - o[1], dz = tgt.z - o[2], a = dx * dx + dy * dy + dz * dz, len = Math.sqrt(a);
  if (len <= LINE.ahead) return null;
  for (const m of sim.ents.values()) {
    if (!m.alive || !ownSide(e, m)) continue;
    // the nearest points of two stretches: the line, o + s (dx, dy, dz), and his middle, (m.x, m.y + u h, m.z), s and u from 0 to 1
    const h = PLAYER.height * (m.flags & 1 ? CROUCH_SCALE : 1), rx = o[0] - m.x, ry = o[1] - m.y, rz = o[2] - m.z;
    const c = dx * rx + dy * ry + dz * rz, b = dy * h, f = h * ry, ee = h * h, den = a * ee - b * b;
    let s = den > 1e-9 ? clamp((b * f - c * ee) / den, 0, 1) : 0, u = (b * s + f) / ee;
    if (u < 0) { u = 0; s = clamp(-c / a, 0, 1); } else if (u > 1) { u = 1; s = clamp((b - c) / a, 0, 1); }
    if (s * len <= LINE.ahead || s >= 1) continue;          // beside its muzzle or behind it; at the target or beyond him
    if (Math.hypot(rx + dx * s, ry + dy * s - u * h, rz + dz * s) < LINE.near) return m;
  }
  return null;
}
/** Where a bot last saw the soldiers of its own side: taken with each look (botThink), so up to a quarter of a second old. */
function matesSeen(sim, e) {
  const list = [];
  for (const m of sim.ents.values()) if (m.alive && ownSide(e, m)) list.push({ m, x: m.x, y: m.y, z: m.z, flags: m.flags, yaw: m.yaw });
  return list;
}
/**
 * The soldier of e's own side its sights are on, or null: the round it is about to fire along d from o, with weapon
 * w, would meet him before it met an enemy or a wall. A bot sees where its sights are when it presses the trigger,
 * so it does not fire that round. It goes by where it last saw him (matesSeen): who steps into its fire since its
 * last look can still be hit. A shotgun's pellets go where they will inside their pattern: with it the whole pattern
 * must be clear of him.
 */
export function mateInSights(sim, e, o, d, w) {
  const seen = e.ai?.mates; if (!seen || !seen.length) return null;
  const wh = sim.world.raycast(o[0], o[1], o[2], d[0], d[1], d[2], w.range, 'bullet');
  let reach = wh ? wh.t : w.range;
  if (!(w.pellets > 1)) for (const t of sim.ents.values()) {      // an enemy the round meets first takes it
    if (!t.alive || !sim.hostile(e, t)) continue;
    const lean = leanShift(t.yaw, t.flags), h = hitCharacter(o[0], o[1], o[2], d[0], d[1], d[2], reach, t.x, t.y, t.z, t.flags & 1, lean[0], lean[1]);
    if (h) reach = h.t;
  }
  if (reach <= MUZZLE) return null;
  const wide = w.pellets > 1 ? Math.tan(patternOf(w)) : 0, mx = o[0] + d[0] * MUZZLE, my = o[1] + d[1] * MUZZLE, mz = o[2] + d[2] * MUZZLE;
  for (const s of seen) {
    if (!s.m.alive) continue;
    if (wide) {                                             // the pattern: a cone round the aim, as wide at his distance as the pellets scatter
      for (const up of [0.3, 0.9, 1.5]) {
        const vx = s.x - o[0], vy = s.y + up * (s.flags & 1 ? CROUCH_SCALE : 1) - o[1], vz = s.z - o[2], along = vx * d[0] + vy * d[1] + vz * d[2];
        if (along <= MUZZLE || along >= reach) continue;
        if (Math.sqrt(Math.max(0, vx * vx + vy * vy + vz * vz - along * along)) < along * wide + 0.3 + LINE.pad) return s.m;
      }
      continue;
    }
    const lean = leanShift(s.yaw, s.flags);
    for (const [sx, sy] of [[0, 0], [LINE.pad, 0], [-LINE.pad, 0], [0, LINE.pad], [0, -LINE.pad]]) {      // the round, and one a hand's breadth to each side of it
      const px = -d[2] * sx, pz = d[0] * sx;
      if (hitCharacter(mx + px, my + sy, mz + pz, d[0], d[1], d[2], reach - MUZZLE, s.x, s.y, s.z, s.flags & 1, lean[0], lean[1])) return s.m;
    }
  }
  return null;
}
export function botThink(sim, e, dt, now) {
  if (e.ai.mode === 'target') return targetThink(e, dt);
  const ai = e.ai, sk = ai.skill, world = sim.world, nav = sim.nav;
  const w = sim.W[e.weapon];
  const eyeY = e.y + PLAYER.eye;

  // ---------------- perception
  if (now >= ai.nextSee) {
    ai.nextSee = now + 0.14 + Math.random() * 0.1;
    if (sim.ff) ai.mates = matesSeen(sim, e);                 // friendly fire: where its own side stands, as of this look
    let best = null, bd = 1e9, peek = false;                  // peek: only his head shows, and that is what to shoot at
    const fx = -Math.sin(e.yaw), fz = -Math.cos(e.yaw);
    for (const t of sim.ents.values()) {
      if (t === e || !t.alive || !sim.hostile(e, t)) continue;
      const dx = t.x - e.x, dz = t.z - e.z, d = Math.hypot(dx, dz);
      if (d > 70 || d >= bd) continue;
      const inFov = d < 5 || (dx * fx + dz * fz) / (d || 1) > 0.25 || ai.alertUntil > now || ai.target === t.id;
      if (!inFov) continue;
      // his chest or his head must be in sight. A player who leans (Q, E) has both to the side of his feet.
      const [lx, lz] = leanShift(t.yaw, t.flags), c = LEAN.chest, ty = t.y + (t.flags & 1 ? 0.8 : 1.2);
      const chest = world.los(e.x, eyeY, e.z, t.x + lx * c, ty, t.z + lz * c);
      if (!chest && !world.los(e.x, eyeY, e.z, t.x + lx, t.y + (t.flags & 1 ? 1.1 : 1.6), t.z + lz)) continue;
      best = t; bd = d; peek = !chest;      // only his head shows: over a crate, over the edge of a floor above, or because he leans out of cover
    }
    if (best) {
      if (!ai.visible || ai.target !== best.id) { ai.reactAt = now + sk.react * rnd(0.7, 1.3) + (w.slow || 0); ai.engageAt = now; }      // a heavy weapon comes up later (w.slow)
      ai.target = best.id; ai.visible = true; ai.seenAt = now; ai.lastSeen = { x: best.x, z: best.z, y: best.y }; ai.peek = peek;
    } else {
      ai.visible = false;
      if (ai.mode === 'hunt' && now - ai.seenAt > 2.5) {
        let near = null, nd = 1e9;
        for (const t of sim.ents.values()) if (t.alive && sim.hostile(e, t)) { const d = Math.hypot(t.x - e.x, t.z - e.z); if (d < nd) { nd = d; near = t; } }
        if (near) { ai.lastSeen = { x: near.x, z: near.z, y: near.y }; ai.seenAt = now - 1; }
      }
    }
  }
  const tgt = ai.visible ? sim.ents.get(ai.target) : null;
  if (ai.visible && (!tgt || !tgt.alive)) { ai.visible = false; ai.target = null; ai.lastSeen = null; }

  // ---------------- movement intent
  let wx = 0, wz = 0, speed = 0, faceYaw = e.yaw, facePitch = 0;
  const hold = ai.mode === 'hold';
  // A mode with jobs (capture the flag, Sabotage) says where this bot is wanted. With `press` it keeps going there while
  // it shoots at whoever it sees; with `keep` it does not leave its way to look where it last saw someone.
  const game = sim.ctf || sim.sab || (sim.one?.orders ? sim.one : null);      // One life gives orders only in a round's last seconds
  if (game && now >= ai.orderAt) { const o = game.order(e); if (o.key !== ai.order?.key) { ai.path = null; ai.goal = null; } ai.order = o; ai.orderAt = now + rnd(0.3, 0.5); }
  const order = game ? ai.order : null, press = !!order?.press;
  // `use`: a spot to stand on and hold Interact (to set a charge, to disarm one), as a player does. It holds while no
  // enemy within `calm` m is in its sight and nothing has hit it for a moment, or, with `rush`, whatever happens. It
  // does not fire while it holds.
  const u = order?.use, ud = u ? Math.hypot(e.x - u.x, e.z - u.z) : 1e9;
  const free = !!u && (u.rush || !((tgt && ai.visible && Math.hypot(tgt.x - e.x, tgt.z - e.z) < u.calm) || now - (e.lastHurt ?? -99) < 1.5));
  const work = !!u && free && e.grounded && ud <= u.r;
  e.use = work;
  if (work) {                                               // over the charge: it stands and looks about
    ai.path = null; ai.goal = null;
    if (now > ai.lookAt) { ai.lookYaw = e.yaw + rnd(-1.6, 1.6); ai.lookAt = now + rnd(0.6, 1.3); }
    faceYaw = ai.lookYaw;
  } else if (u && free && ud < 2.5 && nav.clear(e.x, e.z, u.x, u.z, e.y)) {      // the last steps: straight for the spot, which a route's end, the middle of a cell, may miss
    wx = (u.x - e.x) / ud; wz = (u.z - e.z) / ud; speed = Math.min(2.6, ud * 4 + 0.5); faceYaw = Math.atan2(-wx, -wz); ai.path = null;
  } else if (tgt && ai.visible && !press && now >= ai.roundUntil) {
    const dx = tgt.x - e.x, dz = tgt.z - e.z, d = Math.hypot(dx, dz) || 1;
    const nx = dx / d, nz = dz / d;
    const pref = { marksman: 30, pistol: 8, shotgun: 6, smg: 10, lmg: 20 }[e.weapon] || 15;
    if (now > ai.strafeUntil) { ai.strafe = Math.random() < 0.2 ? 0 : Math.random() < 0.5 ? -1 : 1; ai.strafeUntil = now + rnd(0.5, 1.6); }
    let fwd = d > pref * 1.4 ? 1 : d < pref * 0.45 ? -0.8 : 0;
    if (fwd > 0 && order?.stay && Math.hypot(e.x - order.patrol.x, e.z - order.patrol.z) > order.r) fwd = 0;      // it holds a place: it does not go after someone far off
    // It wants to close in and the floor ends before it (a hole, an edge, a floor above or below): after a moment it
    // stops standing there and goes round by its route, eyes and weapon on whoever it sees.
    if (fwd > 0 && !hold && !nav.walkable(e.x + nx * 0.7, e.z + nz * 0.7, e.y)) { ai.held += dt; if (ai.held > BOT_ROUND.after) { ai.held = 0; ai.roundUntil = now + BOT_ROUND.for; } } else ai.held = Math.max(0, ai.held - dt);
    wx = nx * fwd + -nz * ai.strafe; wz = nz * fwd + nx * ai.strafe;
    const l = Math.hypot(wx, wz);
    if (l > 0.01 && !hold) {
      wx /= l; wz /= l; speed = 3.1;
      if (!nav.walkable(e.x + wx * 0.7, e.z + wz * 0.7, e.y)) { ai.strafe = -ai.strafe; wx = wz = 0; speed = 0; }
    } else { wx = wz = 0; }
    // Beside the grid (the bend of a route took it past the grid's edge along a wall, or a step took it onto a low
    // crate, and there it saw someone): back onto the grid first. From where it stands every step it tries is judged
    // off the grid, so it would stand there for as long as it sees its target.
    if (!hold && !nav.walkable(e.x, e.z, e.y)) {
      const c = backOnGrid(world, nav, e);
      if (c) { const bx = c.x - e.x, bz = c.z - e.z, bl = Math.hypot(bx, bz); if (bl > 0.01) { wx = bx / bl; wz = bz / bl; speed = Math.min(3.1, bl * 8); } }
    }
    ai.path = null;
    const ty = tgt.y + (tgt.flags & 1 ? 0.85 : 1.25);
    faceYaw = Math.atan2(-dx, -dz);
    facePitch = Math.atan2(ty - eyeY, d);
  } else if (!hold) {
    let goal = null, moving = false;                          // moving: after someone it saw or heard, not just on its round
    if (press) { goal = order; moving = true; }
    else if (ai.lastSeen && !order?.keep && (now - ai.seenAt < 8 || ai.mode === 'hunt')) { goal = ai.lastSeen; moving = true; }
    else if (order && !order.patrol) { goal = order; moving = true; }
    else if (ai.mode === 'guard' && ai.post) { if (Math.hypot(e.x - ai.post.x, e.z - ai.post.z) > 2.5) goal = ai.post; }
    else if (ai.mode !== 'guard' && now >= ai.restUntil) { if (!ai.goal) ai.goal = order ? game.near(order.patrol, order.r) : nav.randomPoint(); goal = ai.goal; }
    if (goal) {
      if (!ai.path || (moving && now > ai.repathAt && (goal !== order || Math.hypot(goal.x - ai.gx, goal.z - ai.gz) > 1.5))) {      // an order that has not moved needs no new route
        const fresh = !ai.path;
        ai.path = nav.path(e.x, e.z, goal.x, goal.z, e.y, goal.y); ai.pi = 0; ai.sx = e.x; ai.sz = e.z; ai.sy = e.y; ai.gx = goal.x; ai.gz = goal.z; ai.repathAt = now + rnd(1.2, 2.2);
        if (!ai.path) { ai.goal = null; ai.lastSeen = null; }
        else if (fresh) { ai.pace = (Math.random() < 0.25 ? GAIT.walk : GAIT.jog) * ai.own; ai.dash = Math.random() < 0.4; }
      }
      if (ai.path) {
        // Along the route: each stretch runs from (sx, sz) to a point of the path. The bot steers for a spot a little
        // ahead of itself on the route, round the next corner if the way there is open, and has its eyes further ahead.
        const P = ai.path; let wp = P[ai.pi], lx = wp.x - ai.sx, lz = wp.z - ai.sz, len = Math.hypot(lx, lz) || 1e-6;
        let t = clamp(((e.x - ai.sx) * lx + (e.z - ai.sz) * lz) / (len * len), 0, 1), rem = (1 - t) * len;
        // Floors lie above each other: a point of the route is reached on its own floor, not on the spot under or over it.
        // And a bot that has left the heights this stretch runs between (it fell off an edge, or was pushed) is on another
        // floor: its route is no longer its way, and it finds a new one from where it stands.
        const lo = Math.min(ai.sy, wp.y) - 1.2, hi = Math.max(ai.sy, wp.y) + 1.2;
        if (e.grounded && (e.y < lo || e.y > hi)) { ai.path = null; ai.repathAt = 0; wp = null; }
        else if ((rem < 0.35 || Math.hypot(wp.x - e.x, wp.z - e.z) < 0.5) && Math.abs(e.y - wp.y) < 1.2) {
          ai.sx = wp.x; ai.sz = wp.z; ai.sy = wp.y; ai.pi++; ai.dash = Math.random() < 0.4;
          if (ai.pi >= P.length) {                            // there
            ai.path = null; ai.goal = null; wp = null;
            if (goal === ai.lastSeen && ai.mode !== 'hunt') ai.lastSeen = null;
            if (ai.mode === 'roam' && Math.random() < GAIT.rest) ai.restUntil = now + rnd(GAIT.restFor[0], GAIT.restFor[1]);
          } else { wp = P[ai.pi]; lx = wp.x - ai.sx; lz = wp.z - ai.sz; len = Math.hypot(lx, lz) || 1e-6; t = 0; rem = len; }
        }
        if (wp) {
          if (now - ai.steered > TICKS_APART) { const sp0 = Math.hypot(e.vx, e.vz); ai.v = sp0; ai.head = sp0 > 1 ? Math.atan2(-e.vx, -e.vz) : Math.atan2(-(wp.x - e.x), -(wp.z - e.z)); }      // setting off: as it is going, or straight for the route
          ai.steered = now;
          const next = P[ai.pi + 1], on = { x: ai.sx + lx * t, z: ai.sz + lz * t }, far = GAIT.reach + ai.v * GAIT.lead;
          let spot = rem >= far || !next ? toward(on, wp, far) : toward(wp, next, far - rem);
          if (spot !== wp && rem < far && !nav.clear(e.x, e.z, spot.x, spot.z, e.y)) spot = wp;      // something in the corner: by way of the corner itself
          const dx = spot.x - e.x, dz = spot.z - e.z, d = Math.hypot(dx, dz) || 1e-6, off = wrap(Math.atan2(-dx, -dz) - ai.head);
          // pace: this route's, a sprint on a long stretch or after someone far off, slower into a corner and when what it steers for is to its side
          const hurry = goal !== order || order.run || (ai.dash && rem > 9);      // on an order that is not urgent it sprints some stretches, like on its round
          const run = ai.mode === 'roam' && (moving ? hurry && Math.hypot(goal.x - e.x, goal.z - e.z) > 14 : ai.dash && rem > 9 && ai.pace > 3.4);
          const pace = ai.mode === 'guard' && !moving ? 2.2 : run ? GAIT.sprint * ai.own : moving ? GAIT.jog * ai.own : ai.pace;
          let corner = 1.4;                                   // the speed it may still have at the end of this stretch: slow where the route ends,
          if (next) { const nx = next.x - wp.x, nz = next.z - wp.z, bend = Math.acos(clamp((lx * nx + lz * nz) / (len * (Math.hypot(nx, nz) || 1e-6)), -1, 1)); corner = pace + (2.4 - pace) * Math.min(1, bend / 1.9); }      // slower the sharper the corner
          const arc = Math.min(d / (2 * Math.max(0.05, Math.sin(Math.min(Math.abs(off), Math.PI / 2)))), GAIT.wide / Math.max(1e-3, 1 - Math.cos(off)));      // the radius of the turn that ends on the spot, and of the one that swings no wider than GAIT.wide
          const want = Math.min(pace, Math.sqrt(corner * corner + 2 * GAIT.brake * rem), Math.sqrt(GAIT.grip * arc));
          ai.v += clamp(want - ai.v, -GAIT.brake * dt * (Math.abs(off) > 1.2 ? 2.5 : 1), GAIT.accel * dt);      // its way is behind it: it stops short
          const swing = GAIT.grip / Math.max(ai.v, 1) * dt; ai.head = wrap(ai.head + clamp(off, -swing, swing));
          wx = -Math.sin(ai.head); wz = -Math.cos(ai.head); speed = ai.v;
          // eyes: on the route GAIT.look m ahead, and now and then to one side
          const eye = rem >= GAIT.look || !next ? toward(on, wp, GAIT.look) : toward(wp, next, GAIT.look - rem), ex = eye.x - e.x, ez = eye.z - e.z;
          let look = Math.hypot(ex, ez) > 0.6 ? clamp(wrap(Math.atan2(-ex, -ez) - ai.head), -1.1, 1.1) : 0;
          if (now > ai.glanceAt) { ai.glance = (Math.random() < 0.5 ? -1 : 1) * rnd(GAIT.glanceBy[0], GAIT.glanceBy[1]); ai.glanceUntil = now + rnd(GAIT.glanceFor[0], GAIT.glanceFor[1]); ai.glanceAt = ai.glanceUntil + rnd(GAIT.glance[0], GAIT.glance[1]); }
          if (now < ai.glanceUntil && !run) look = clamp(look + ai.glance, -1.2, 1.2);
          faceYaw = ai.head + look;
        }
      }
    } else if (ai.mode === 'roam') {                          // standing where it was going: it looks about
      if (now > ai.lookAt) { ai.lookYaw = e.yaw + rnd(-1.6, 1.6); ai.lookAt = now + rnd(0.6, 1.3); }
      faceYaw = ai.lookYaw;
    }
    if (tgt && ai.visible) {                                  // going on under fire: its eyes and its weapon are on whoever it sees
      const dx = tgt.x - e.x, dz = tgt.z - e.z;
      faceYaw = Math.atan2(-dx, -dz); facePitch = Math.atan2(tgt.y + (tgt.flags & 1 ? 0.85 : 1.25) - eyeY, Math.hypot(dx, dz) || 1);
    }
  }

  // ---------------- integrate
  const acc = Math.min(1, dt * 10);
  e.vx += (wx * speed - e.vx) * acc; e.vz += (wz * speed - e.vz) * acc;
  e.vy -= 22 * dt;
  const pos = sim._p; pos.x = e.x; pos.y = e.y; pos.z = e.z;
  const vel = sim._v; vel.x = e.vx; vel.y = e.vy; vel.z = e.vz;
  const res = world.moveCharacter(pos, vel, dt, PLAYER.height, e.grounded);
  e.x = pos.x; e.y = pos.y; e.z = pos.z; e.vx = vel.x; e.vy = vel.y; e.vz = vel.z; e.grounded = res.grounded;
  const sp = Math.hypot(e.vx, e.vz);
  e.flags = (sp > 0.6 ? 2 : 0) | (sp > 3.8 ? 4 : 0) | (e.ai.visible ? 16 : 0);      // 16, sights up: he has someone in sight, and the others see his rifle come up
  if (e.y < world.killY) { const n = nav.center(nav.nearest(e.x, e.z)); e.x = n.x; e.z = n.z; e.y = n.y + 0.05; e.vy = 0; }

  // stuck detection
  ai.stuckT += dt;
  if (ai.stuckT > 1.2) {
    if (speed > 0 && Math.hypot(e.x - ai.stuckX, e.z - ai.stuckZ) < 0.3) { ai.path = null; ai.goal = null; ai.strafe = -ai.strafe; if (!ai.visible && ai.mode !== 'hunt') ai.lastSeen = null; if (e.grounded) e.vy = 6.2; }
    ai.stuckT = 0; ai.stuckX = e.x; ai.stuckZ = e.z;
  }

  // ---------------- aim
  // On someone, the view turns at the skill's full rate. With nobody in sight it eases: slower as it gets there, and it
  // neither starts nor stops with a jolt.
  const turn = sk.turn * dt;
  const dy = wrap(faceYaw - e.yaw);
  if (tgt && ai.visible) { const step = clamp(dy, -turn, turn); e.yaw = wrap(e.yaw + step); ai.yawV = step / dt; }
  else { ai.yawV += clamp(clamp(dy * GAIT.ease, -sk.turn, sk.turn) - ai.yawV, -GAIT.spin * dt, GAIT.spin * dt); e.yaw = wrap(e.yaw + ai.yawV * dt); }
  e.pitch += Math.max(-turn, Math.min(turn, facePitch - e.pitch));

  // ---------------- fire
  if (!work && tgt && ai.visible && now >= ai.reactAt && now >= ai.reloadUntil && now >= ai.nextShot && Math.abs(dy) < 0.14) {
    if (sim.ff && mateInLine(sim, e, [e.x, eyeY, e.z], tgt)) return;      // friendly fire: one of its own side stands in its line. It holds its fire, keeps its aim and goes on moving as it would
    if (ai.burst <= 0) {
      if (now < ai.pauseUntil) return;
      ai.burst = Math.round(rnd(sk.burst[0], sk.burst[1]));
      if (!w.auto) ai.burst = 1;
    }
    const d = Math.hypot(tgt.x - e.x, tgt.z - e.z);
    const tv = Math.hypot(tgt.vx || 0, tgt.vz || 0);
    let err = sk.err * (Math.PI / 180) * (1 + tv * 0.11 + 1.6 * Math.exp(-(now - ai.engageAt) / 0.9)) * botHold(world, e, w, sp);
    if (sp > 1) err *= 1.3;
    const aimHead = ai.peek || (sk.head > 0 && Math.random() < sk.head);
    const [lx, lz] = leanShift(tgt.yaw, tgt.flags), part = aimHead ? 1 : LEAN.chest;      // a leaning player's head and chest are to the side of his feet
    const ty = tgt.y + (tgt.flags & 1 ? (aimHead ? 1.14 : 0.85) : (aimHead ? 1.64 : 1.22)) - (lx || lz ? LEAN.drop * part : 0);
    const yaw = Math.atan2(-(tgt.x + lx * part - e.x), -(tgt.z + lz * part - e.z)) + gauss() * err;
    const pitch = Math.atan2(ty - eyeY, d) + gauss() * err;
    const cp = Math.cos(pitch);
    if (sim.ff && mateInSights(sim, e, [e.x, eyeY, e.z], [-Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp], w)) return;      // friendly fire: its sights are on one of its own side. It does not fire this round
    sim.botFire(e, [e.x, eyeY, e.z], [-Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp], sk.dmg);
    ai.burst--; ai.ammo--;
    ai.nextShot = now + 60 / w.rpm + (w.auto ? 0 : rnd(0.12, 0.4));
    if (ai.burst <= 0) ai.pauseUntil = now + rnd(sk.pause[0], sk.pause[1]);
    if (ai.ammo <= 0) { ai.ammo = w.mag; ai.reloadUntil = now + w.reload; ai.burst = 0; }
  }
}
