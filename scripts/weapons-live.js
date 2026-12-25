// THE LIVE GAME'S WEAPONS FILE, word for word below this note: shared/weapons.js of release 0.1.0 (commit 60c22a1), the
// last from before the weapons model. The game does not load it. scripts/ballistics.mjs fires it beside the easy way of
// shooting (EASY in shared/weapons.js), which has to give its figures; do not edit it to make a check pass.
//
// Weapon tuning shared by client, bots and server validation.
// spread / adsSpread / moveSpread: half-angle of the cone a shot leaves in (sights down, sights up, added at walking speed).
// Sights down is not from the hip: the weapon stays at the shoulder and the eye looks over it.
// bloom: added per shot while the trigger is worked, up to maxBloom; downBloom: the most of it that counts with the
// sights down, where a weapon has one. recoil: [up, side] the view is kicked per shot;
// climb: the most one burst lifts the view. scripts/ballistics.mjs prints what a table of these does to a target.
// quiet: a silenced weapon. Bots take notice of its shots only within this many metres (HEARD for a loud one); other
// players hear it up to CARRY times as far, get no mark on the compass and see neither flash nor tracer.
const D = Math.PI / 180;
export const WEAPONS = {
  carbine: {
    slot: 0, name: 'VK-7 Carbine', auto: true, rpm: 720, dmg: 24, head: 1.8, legs: 0.8,
    mag: 30, reserve: 150, reload: 2.1, range: 120, falloff: [25, 70, 0.6],
    spread: 1.5 * D, adsSpread: 0.12 * D, moveSpread: 1.2 * D, bloom: 0.22 * D, maxBloom: 1.6 * D,
    recoil: [0.5 * D, 0.2 * D], climb: 2.4 * D, adsFov: 52, adsTime: 0.2, drawTime: 0.45,
  },
  // put aside: in no hands and on no key since the machine gun took its place (D-89). Not in WEAPON_ORDER.
  smg: {
    slot: 1, name: 'Halyard 45', auto: true, rpm: 620, dmg: 20, head: 1.6, legs: 0.8,
    mag: 25, reserve: 125, reload: 2.0, range: 70, falloff: [12, 40, 0.5],
    spread: 1.9 * D, adsSpread: 0.3 * D, moveSpread: 0.8 * D, bloom: 0.2 * D, maxBloom: 1.8 * D,
    recoil: [0.42 * D, 0.24 * D], climb: 2.2 * D, adsFov: 58, adsTime: 0.15, drawTime: 0.36,
  },
  // Belt-fed: 200 rounds, then a long reload. crouch: [spread, kick] a crouch leaves of them, for this weapon only: a crouch
  // stands in for its bipod. Its sight is the carbine's, and a burst lands like the carbine's; a held trigger opens up
  // (maxBloom) further than any other weapon's. Without the sights it hits a man at 5 m as the carbine does and sprays
  // from there on out (downBloom; irontide-ss6). slow: s a bot needs longer to bring it onto a target.
  lmg: {
    slot: 1, name: 'Capstan 556', auto: true, rpm: 775, dmg: 24, head: 1.8, legs: 0.8,
    mag: 200, reserve: 200, reload: 6.5, range: 120, falloff: [30, 80, 0.6],
    spread: 1.8 * D, adsSpread: 0.15 * D, moveSpread: 2.0 * D, bloom: 0.2 * D, maxBloom: 3.6 * D, downBloom: 2.4 * D,
    recoil: [0.56 * D, 0.26 * D], climb: 1.3 * D, adsFov: 52, adsTime: 0.38, drawTime: 0.8, crouch: [0.5, 0.6], slow: 0.18,
    rest: [0.4, 0.4],            // Resting a weapon (docs/sdlc/rest-weapon/spec.md): [spread, kick] its bipod leaves of them when it stands on something (REST), in place of the stance's
  },
  // pellets: one trigger pull throws this many shots inside the spread cone; dmg is per pellet
  shotgun: {
    slot: 2, name: 'Marlin 12', auto: false, rpm: 190, pellets: 8, dmg: 14, head: 1.4, legs: 0.8,
    mag: 7, reserve: 35, reload: 3.1, range: 45, falloff: [7, 26, 0.2],
    spread: 2.7 * D, adsSpread: 2.2 * D, moveSpread: 0.5 * D, bloom: 0, maxBloom: 0,
    recoil: [2.6 * D, 0.7 * D], climb: 5 * D, adsFov: 62, adsTime: 0.2, drawTime: 0.5,
  },
  marksman: {
    slot: 3, name: 'Kestrel .338', auto: false, rpm: 46, dmg: 88, head: 2.2, legs: 0.8,
    mag: 5, reserve: 30, reload: 3.0, range: 250, falloff: [80, 200, 0.85],
    spread: 3.2 * D, adsSpread: 0.02 * D, moveSpread: 2.5 * D, bloom: 0, maxBloom: 0,
    recoil: [2.4 * D, 0.5 * D], climb: 4 * D, adsFov: 22, adsTime: 0.3, drawTime: 0.6, bolt: true, rest: [0.4, 0.4],
  },
  pistol: {
    slot: 4, name: 'P-9 Silenced', auto: false, rpm: 420, dmg: 30, head: 1.7, legs: 0.8, quiet: 8,
    mag: 15, reserve: 75, reload: 1.5, range: 55, falloff: [11, 34, 0.5],      // its silencer costs it range: full damage to 11 m, half from 34 m
    spread: 1.1 * D, adsSpread: 0.25 * D, moveSpread: 0.7 * D, bloom: 0.4 * D, maxBloom: 2 * D,
    recoil: [1.0 * D, 0.4 * D], climb: 3.2 * D, adsFov: 60, adsTime: 0.14, drawTime: 0.3,
  },
};
export const HEARD = 32;       // m: bots this near take notice of a shot
export const CARRY = 2.5;      // a silenced shot reaches a player's ear this many times as far as it reaches a bot's
/** Metres within which bots take notice of a shot of this weapon. */
export const heard = (w) => w.quiet ?? HEARD;
/** Whether a player `dist` metres away hears a shot of this weapon at all. */
export const carries = (w, dist) => !w.quiet || dist <= w.quiet * CARRY;
export const WEAPON_ORDER = ['carbine', 'lmg', 'shotgun', 'marksman', 'pistol'];      // number keys 1-5, in this order; what is in the game

export function damageAt(w, dist, zone) {
  const [a, b, min] = w.falloff;
  const k = dist <= a ? 1 : dist >= b ? min : 1 - (1 - min) * ((dist - a) / (b - a));
  const z = zone === 'head' ? w.head : zone === 'legs' ? w.legs : 1;
  return Math.round(w.dmg * k * z);
}

// ---- aim: what a shot does. One copy for the client, its crosshair and scripts/ballistics.mjs -----------------------
/**
 * Resting a weapon (docs/sdlc/rest-weapon/spec.md). A weapon with a bipod (`rest` in its table) rests by itself: sights up,
 * `still` s without a step, and the top of a solid within `ahead` m in front, between `tops` m over the floor the
 * soldier stands on: a barrier, a hide, a wall's top, crouched or standing alike. The weapon goes onto the top and the
 * view with it, `over` m above the top (never above a standing soldier's eye): behind a hide of 1.1 m a crouched
 * soldier looked at the hide and shot into it, and a standing one fired from half a metre over it with a bipod that
 * stood on nothing (D-182). And the view goes forward until the top's near edge is `edge` m before it, by `lean` m at
 * the most: then the bipod's feet, which are 0.6 m before the eye, stand on the top and not in the air before it.
 * Turning the view more than `arc` to a side takes the steadiness until the weapon has been still again; the view
 * stays where it is, on the top, as long as there is a top the way the soldier looks (D-183: in a corner of sandbags
 * the view fell to the crouched soldier's and came up again with every turn). Looking further up or down than `up`
 * and `down`, or a step, takes the weapon off. slow: m/s that is no step. clear: the least the eye is over the top
 * when it cannot go `over`.
 */
export const REST = { still: 0.3, tops: [0.7, 1.57], over: 0.24, clear: 0.05, ahead: 0.8, edge: 0.4, lean: 0.3, arc: 30 * D, up: 25 * D, down: 20 * D, slow: 0.3 };
/**
 * Resting a weapon. The rest before a soldier: how high its top is over their feet, m, or 0 for none. world: the level's
 * solids; x, feet, z: where the soldier stands; yaw: the way they look; radius: the soldier's. at (optional): an
 * object that takes `near`, how far before the soldier the top begins, m.
 */
export function restAhead(world, x, feet, z, yaw, radius, at = null) {
  const sy = Math.sin(yaw), cy = Math.cos(yaw), [lo, hi] = REST.tops, EDGE = 0.005, from = feet + hi + EDGE, STEP = 0.08;      // EDGE: a top at either end of the stretch counts
  const top = (d) => { const f = world.floorAt(x - sy * d, from, z - cy * d, hi - lo + 2 * EDGE); return f !== null && f < from - 1e-4 ? f - feet : 0; };      // not what the look-down starts inside of: a wall higher than the stretch
  for (let d = radius + 0.04, first = true; d <= REST.ahead + 0.02; d += STEP, first = false) {
    const t = top(d);
    if (!t) continue;
    if (at) { let a = d - STEP, b = d; if (!first) for (let i = 0; i < 4; i++) { const m = (a + b) / 2; if (top(m)) b = m; else a = m; } at.near = b; }
    return t;
  }
  return 0;
}
/** Resting a weapon. How far forward the view goes with the weapon on a top that begins `near` m before the soldier, m. */
export const restLean = (near) => Math.min(REST.lean, Math.max(0, near - REST.edge));
/** Resting a weapon. How high over the feet the eye is with the weapon on a top `top` m over them, where the eye may go no higher than `room`; 0 if the top is too high for that. */
export const restEye = (top, room) => (top > 0 && top + REST.clear <= room + 1e-6 ? Math.min(room, top + REST.over) : 0);
/** Half-angle of the cone a shot leaves in, radians. s: { ads: 0..1 sights up, speed: m/s, bloom: rad, air, crouch, rested } */
export function spreadOf(w, s) {
  const down = Math.min(s.bloom, w.downBloom ?? s.bloom);      // what the trigger has added, as it counts with the sights down; a quarter of all of it with them up
  let a = w.spread + (w.adsSpread - w.spread) * s.ads + w.moveSpread * Math.min(1, s.speed / 4.5) * (1 - s.ads * 0.6) + down + (s.bloom * 0.25 - down) * s.ads;
  if (s.air) a += 0.05;
  if (s.rested && w.rest) return a * w.rest[0];
  return s.crouch ? a * (w.crouch?.[0] ?? 0.75) : a;
}
/** land, back: 1/s the kick reaches the view and leaves it again. ads, crouch: what they leave of the kick (a weapon's own `crouch` goes first). */
export const RECOIL = { land: 28, back: 9, ads: 0.72, crouch: 0.85 };
/** Seconds after a shot before the view starts back: never between two shots of a held trigger. */
const rest = (w) => (w.auto ? 60 / w.rpm + 0.04 : 0.1);
/** A player's recoil: p, y = kick still to land; up, side = kick in the view that will come back; sum, drift = what this burst has kicked so far. */
export const newRecoil = () => ({ p: 0, y: 0, up: 0, side: 0, sum: 0, drift: 0, bloom: 0 });
/** One shot. The view climbs w.climb in a burst and then only wobbles; the side kick pulls back towards the middle. */
export function kick(w, r, ads, crouch, rnd = Math.random, rested = false) {
  const k = (ads > 0.5 ? RECOIL.ads : 1) * (rested && w.rest ? w.rest[1] : crouch ? w.crouch?.[1] ?? RECOIL.crouch : 1), full = w.recoil[0] * k * (0.85 + rnd() * 0.3), room = w.climb * k - r.sum;
  const up = room > full ? full : room + (rnd() - 0.5) * 0.4 * full, side = (rnd() - 0.5) * 2 * w.recoil[1] * k - r.drift * 0.25;
  r.p += up; r.sum += up; r.y += side; r.drift += side;
  r.bloom = Math.min(w.maxBloom, r.bloom + w.bloom);
}
/** Advances the recoil by dt and returns [pitch, yaw] to add to the view. since: seconds since the last shot. */
export function recoilStep(w, r, dt, since) {
  const a = Math.min(1, dt * RECOIL.land), ap = r.p * a, ay = r.y * a;
  r.p -= ap; r.y -= ay; r.up += ap; r.side += ay;
  if (since <= rest(w)) return [ap, ay];
  const b = Math.min(1, dt * RECOIL.back), bp = r.up * b, by = r.side * b;      // the trigger rests: the view comes back to where it was
  r.up -= bp; r.side -= by; r.sum -= r.sum * b; r.drift -= r.drift * b; r.bloom -= r.bloom * b;
  return [ap - bp, ay - by];
}
/** The player moved the view by (dp, dy) themselves. What they have pulled back already is not given back a second time. */
export function recoilPulled(r, dp, dy) {
  if (dp < 0) r.up = Math.max(0, r.up + dp);
  if (dy * r.side < 0) r.side = Math.abs(dy) >= Math.abs(r.side) ? 0 : r.side + dy;
}
