// Weapon tuning shared by client, bots and server validation. Where each number is from: docs/sdlc/weapons-model/.
//
// A weapon has a SHEET: what it is for, what it is good and bad at, and the numbers that make it so, each marked
// `measured` (from a trial or a manual of the weapon it is modelled on) or `derived` (scaled from the carbine's, or
// computed from measured numbers). What a shot does comes out of the sheet (`build`, below the table):
//   sway     the drift of the sights while they are up, by position: stand, kneel (the crouch key), rest (the weapon
//            on a top; with a bipod it gains twice). Sigma to a side, rad. The view drifts, and a round goes where the
//            sights point in the frame it is fired: nothing of it is hidden.
//   scatter  what weapon and round add of their own: half-angle of a cone, rad (twice the sheet's sigma; the shotgun's
//            is its pattern). With the sights up it is all the cone there is.
//   recoil   [up, side] the view is kicked per round, by the weapon's recoil energy; climb: the most one burst lifts it.
// Beside the sheet stand the numbers of play, written out:
//   spread / moveSpread: half-angle of the cone a round leaves in with the sights DOWN, and what a walk adds to it.
//     Sights down is not from the hip: the weapon stays at the shoulder and the eye looks over it.
//   bloom: added per shot while the trigger is worked, up to maxBloom, with the sights down only; downBloom: the most
//     of it that counts, where a weapon has one. crouch: what a crouch leaves of that cone, where it is not HIP.crouch.
//   modes: what one pull of the trigger fires (MODES), the first as the weapon is drawn; a key goes through them.
//   rest: the weapon can be rested on a top (REST); bipod: it has one.
//   range: where the round ends, m. falloff [a, b, least]: full force to a m, then less in a line down to `least` of it
//     at b m (damageAt). The three rifles': range is the reach its army's manual states for the weapon it is modelled
//     on, at one man, and the force falls to that end as the speed its round keeps (docs/sdlc/weapons-model/research.md;
//     the owner, D-236). The bolt rifle's is held above its round's speed at the end, 0.55 for about 0.49, so that a
//     head shot kills as far as it reaches (D-224). The other three keep the numbers of the first table, which have
//     no source.
//   quiet: a silenced weapon. Bots take notice of its shots only within this many metres (HEARD for a loud one); other
//     players hear it up to CARRY times as far, get no mark on the compass and see neither flash nor tracer.
// scripts/ballistics.mjs prints what the table does to a target, and fails when it leaves what was measured.
//
// A match is played one of two ways (docs/sdlc/shooting-choice/spec.md). REAL is everything above. EASY is the game's
// shooting from before the weapons model: sights that stay where they point, a cone that grows under a worked trigger
// with the sights up too, the kick of that time, and for the three rifles the reach of that time (EASY, below the
// table). Everything else of a weapon is the same in both. A match takes its table once (weaponsOf), and spreadOf, swayOf and kick go by the table they are handed: no
// caller asks which way it is.
const D = Math.PI / 180, MIL = 0.001;
const measured = (v, from) => ({ v, mark: 'measured', from }), derived = (v, from) => ({ v, mark: 'derived', from });
export const WEAPONS = {
  carbine: {
    slot: 0, name: 'VK-7 Carbine', auto: true, modes: ['auto', 'three', 'one'], rpm: 720, dmg: 24, head: 1.8, legs: 0.8,
    mag: 30, reserve: 150, reload: 2.1, range: 500, falloff: [25, 500, 0.5],
    spread: 1.5 * D, moveSpread: 1.2 * D, bloom: 0.22 * D, maxBloom: 1.6 * D,
    adsFov: 52, adsTime: 0.2, drawTime: 0.45, rest: true,
    sheet: {
      is: 'Carbine', for: 'The weapon for every job, from the next room to the far end of a yard.',
      good: 'Single rounds and short bursts go where the sights point. Quick to raise, and three ways to fire.',
      bad: 'Standing, the sights wander: at a distance kneel, or rest it on a top. A held trigger climbs.',
      weight: measured(3.4, 'with sling and 30 rounds; research, 2'), energy: derived(5.9, 'free recoil, computed from the stated weights and speeds; research, 4.7'),
      scatter: measured(0.25, 'from a rest; research, row 1'),
      sway: { stand: measured(4.2, 'standing snap shots; research, row 7'), kneel: measured(2.0, 'research, row 9'), rest: measured(1.5, 'record fire from a supported position; research, row 4') },
      kick: derived(0.5, 'the game\'s own, kept: every other weapon\'s is scaled from it'), side: derived(0.2, 'the game\'s own, kept'),
    },
  },
  // Belt-fed: 200 rounds, then a long reload. The same round as the carbine's out of three times the weight: a round
  // lifts its sights less than half as far, and from its bipod hardly at all. What it pays: standing it wanders the
  // most of all, its rounds scatter wider, and a burst throws them to the sides. Without the sights it hits a man at
  // 5 m as the carbine does and sprays from there on out (downBloom; irontide-ss6). slow: s a bot needs longer to
  // bring it onto a target.
  lmg: {
    slot: 1, name: 'Capstan 556', auto: true, modes: ['auto'], rpm: 775, dmg: 24, head: 1.8, legs: 0.8,
    mag: 200, reserve: 200, reload: 6.5, range: 600, falloff: [30, 600, 0.42],
    spread: 1.8 * D, moveSpread: 2.0 * D, bloom: 0.2 * D, maxBloom: 3.6 * D, downBloom: 2.4 * D, crouch: 0.5,
    adsFov: 52, adsTime: 0.38, drawTime: 0.8, slow: 0.18, rest: true, bipod: true,
    sheet: {
      is: 'Machine gun', for: 'Holding a lane: a belt from its bipod, in bursts.',
      good: 'On a top its bipod steadies it, and a held trigger hardly lifts the sights. A belt lasts.',
      bad: 'Three carbines heavy: slow to raise, and standing it wanders the most of all. Its bursts go wide to the sides.',
      weight: measured(10.85, 'with a drum of 200 rounds; research, 2'), energy: derived(2.3, 'free recoil, between a full drum and an empty gun; research, 2'),
      scatter: measured(0.65, 'five single rounds from a bench; research, 4.3'),
      side: derived(0.33, 'fitted to the measured bursts from the bipod; research, row 15'),
    },
  },
  // pellets: one trigger pull throws this many shots inside the pattern; dmg is per pellet
  shotgun: {
    slot: 2, name: 'Marlin 12', auto: false, modes: ['one'], rpm: 190, pellets: 8, dmg: 14, head: 1.4, legs: 0.8,
    mag: 7, reserve: 35, reload: 3.1, range: 45, falloff: [7, 26, 0.2],
    spread: 2.7 * D, moveSpread: 0.5 * D, bloom: 0, maxBloom: 0,
    adsFov: 62, adsTime: 0.2, drawTime: 0.5, rest: true,
    sheet: {
      is: 'Shotgun', for: 'Rooms and corners.',
      good: 'One pull, eight pellets in a pattern no wider than a chest: aimed right, one round ends it.',
      bad: 'The pattern forgives a small error and no more. It kicks like six carbine rounds, and every round is pumped.',
      weight: measured(3.4, 'research, 4.4'), energy: derived(35, 'free recoil; research, 4.4'),
      pattern: measured(10, 'the widest pair of pellets, a plain load; research, 4.4'),
    },
  },
  marksman: {
    slot: 3, name: 'Kestrel .338', auto: false, modes: ['bolt'], rpm: 46, dmg: 88, head: 2.2, legs: 0.8,
    mag: 5, reserve: 30, reload: 3.0, range: 1100, falloff: [80, 1100, 0.55],
    spread: 3.2 * D, moveSpread: 2.5 * D, bloom: 0, maxBloom: 0,
    adsFov: 22, adsTime: 0.3, drawTime: 0.6, bolt: true, rest: true, bipod: true,
    sheet: {
      is: 'Bolt rifle', for: 'One aimed round at a time, the length of a level.',
      good: 'From its bipod on a top the sights hardly move, and its round keeps its force all the way.',
      bad: 'Twice a carbine\'s weight: standing, its scope wanders. Every round kicks hard and is followed by the bolt.',
      weight: measured(7.4, 'without a scope; research, 2'), energy: derived(37, 'free recoil, no muzzle brake; research, 2'),
      scatter: measured(0.15, 'bolt rifles from a rest; research, 2'),
      sway: { rest: measured(0.7, 'a working sniper on timed targets; research, rows 17 and 18') },
    },
  },
  // Back in play as the sixth weapon (D-198); the machine gun had taken its key (D-89).
  smg: {
    slot: 4, name: 'Halyard 45', auto: true, modes: ['auto', 'one'], rpm: 620, dmg: 20, head: 1.6, legs: 0.8,
    mag: 25, reserve: 125, reload: 2.0, range: 70, falloff: [12, 40, 0.5],
    spread: 1.9 * D, moveSpread: 0.8 * D, bloom: 0.2 * D, maxBloom: 1.8 * D,
    adsFov: 58, adsTime: 0.15, drawTime: 0.36, rest: true,
    sheet: {
      is: 'Submachine gun', for: 'Close work on the move.',
      good: 'The lightest long weapon: first up, steadiest standing, and it kicks half as hard as the carbine.',
      bad: 'A slow, heavy round that soon loses its force, and wider scatter than a rifle\'s.',
      weight: derived(2.97, 'with 25 rounds, from the stated weight without a magazine; research, 2'), energy: derived(2.7, 'free recoil, loaded; research, 2'),
      scatter: derived(0.5, 'no trial found: twice the carbine\'s, for a short barrel and a pistol round'),
    },
  },
  pistol: {
    slot: 5, name: 'P-9 Silenced', auto: false, modes: ['one'], rpm: 420, dmg: 30, head: 1.7, legs: 0.8, quiet: 8,
    mag: 15, reserve: 75, reload: 1.5, range: 55, falloff: [11, 34, 0.5],      // its silencer costs it range: full damage to 11 m, half from 34 m
    spread: 1.1 * D, moveSpread: 0.7 * D, bloom: 0.4 * D, maxBloom: 2 * D,
    adsFov: 60, adsTime: 0.14, drawTime: 0.3, hands: true,      // hands: held in the hands alone, with no shoulder behind it
    sheet: {
      is: 'Pistol', for: 'The quiet round: nobody further off than a room hears it.',
      good: 'Silenced, and the quickest to draw.',
      bad: 'Held in the hands alone: its sights wander half again as much as a carbine\'s, it flips at every round, and it cannot be rested.',
      weight: measured(0.92, 'loaded, without the silencer; research, 2'), energy: derived(5.0, 'free recoil; research, 2'),
      scatter: derived(0.8, 'no trial found: a service pistol\'s groups at 25 m'),
    },
  },
};
/**
 * How a sheet's missing numbers come from the carbine's, the one weapon measured in every position. Each rule is a
 * guess with a reason, and what it gives is marked `derived`:
 *   standing   the arms carry the weapon: the drift goes by the square root of the weight;
 *   kneeling   a knee carries part of it: by the fourth root;
 *   rested     the top carries it: the carbine's, whatever the weight; a bipod halves it (`bipod`);
 *   hands      a weapon with no shoulder behind it drifts `drift` times as far and flips `flip` times as far;
 *   kick       up, by the recoil energy; to the side, by its square root; climb: `climb` kicks, as the carbine's.
 * Call of Duty publishes an order for handling (lightest first: research, 6b) and no sizes. The order here agrees
 * with it, but for the machine gun, which wanders more than the bolt rifle: it is the heavier.
 */
export const RULES = { bipod: 0.5, hands: { drift: 1.5, flip: 2 }, climb: 4.8, pattern: 1.65 };      // pattern: the widest pair of eight pellets is this many times the pattern's half-angle (ballistics.mjs counts it)
function build(w, c) {
  const s = w.sheet, k = s.weight.v / c.weight.v, e = s.energy.v / c.energy.v * (w.hands ? RULES.hands.flip : 1), by = (v, how) => derived(Math.round(v * 100) / 100, how), given = s.sway || {};
  const stand = given.stand ?? (w.hands ? by(c.sway.stand.v * RULES.hands.drift, 'the carbine\'s, half again: no shoulder behind it') : by(c.sway.stand.v * Math.sqrt(k), 'the carbine\'s, by the square root of the weight'));
  const kneel = given.kneel ?? (w.hands ? by(stand.v * c.sway.kneel.v / c.sway.stand.v, 'its standing drift, by the carbine\'s share') : by(c.sway.kneel.v * k ** 0.25, 'the carbine\'s, by the fourth root of the weight'));
  s.sway = { stand, kneel };
  if (w.rest) s.sway.rest = given.rest ?? by(c.sway.rest.v * (w.bipod ? RULES.bipod : 1), w.bipod ? 'the carbine\'s, halved by the bipod' : 'the carbine\'s: the top carries the weight');
  s.kick ??= by(c.kick.v * e, w.hands ? 'the carbine\'s, by the recoil energy, twice for the hands alone' : 'the carbine\'s, by the recoil energy');
  s.side ??= by(c.side.v * Math.sqrt(e), 'the carbine\'s, by the square root of the recoil energy');
  w.sway = Object.fromEntries(Object.entries(s.sway).map(([p, n]) => [p, n.v * MIL]));
  w.scatter = s.pattern ? s.pattern.v / RULES.pattern * MIL : 2 * s.scatter.v * MIL;
  w.recoil = [s.kick.v * D, s.side.v * D]; w.climb = RULES.climb * s.kick.v * D;
}
for (const w of Object.values(WEAPONS)) build(w, WEAPONS.carbine.sheet);
/**
 * EASY: the numbers of the easy way of shooting, which are those of release 0.1.0, the last before the weapons model
 * (scripts/weapons-live.js keeps that file, and scripts/ballistics.mjs fires the two side by side: they must agree).
 *   ads      half-angle of the cone with the sights up, rad. A walk adds 0.4 of moveSpread to it and a worked trigger
 *            a quarter of its bloom (EASY_ADS): with the sights up a held trigger opens up, where the real way climbs.
 *   recoil, climb   [up, side] a round kicks the view, and the most one burst lifts it.
 *   range, falloff  a rifle's reach as it was: without sights that wander it is the reach alone that ends a far shot,
 *            so the easy way keeps the short one (D-236). A weapon without them has one reach in both ways.
 *   crouch, rest    [cone, kick] what a crouch, and a weapon rested on a top, leave of them (EASY_HOLD where a weapon
 *            has none). The live game rested the two weapons with a bipod only; rested, any other shoots as crouched.
 *   bot      what a bot's aim error is multiplied by (1 where there is none): the bolt rifle's was the one that differed.
 *   good, bad   what the weapon's card says in an easy match, where its sheet's words speak of sights that wander or
 *            of a kick the easy way does not have. They hold no numbers; scripts/ballistics.mjs holds them to the table.
 * The submachine gun's are the ones it had before it was put aside (D-89): the live game's file still holds them.
 */
export const EASY = {
  carbine: { range: 120, falloff: [25, 70, 0.6], ads: 0.12 * D, recoil: [0.5 * D, 0.2 * D], climb: 2.4 * D,
    bad: 'A held trigger climbs and opens the cone: at a distance fire single rounds or short bursts.' },
  lmg: { range: 120, falloff: [30, 80, 0.6], ads: 0.15 * D, recoil: [0.56 * D, 0.26 * D], climb: 1.3 * D, crouch: [0.5, 0.6], rest: [0.4, 0.4],
    good: 'Crouched, or rested on a top, it is at its best: half the cone or less, and a held trigger hardly lifts the sights. A belt lasts.',
    bad: 'Three carbines heavy and slow to raise. Under a held trigger its cone opens twice as wide as the carbine\'s.' },
  shotgun: { ads: 2.2 * D, recoil: [2.6 * D, 0.7 * D], climb: 5 * D,
    good: 'One pull, eight pellets: inside a room one round ends it.',
    bad: 'The pellets spread wide: past the length of a room few of them land. It kicks like five carbine rounds, and every round is pumped.' },
  marksman: { range: 250, falloff: [80, 200, 0.85], ads: 0.02 * D, recoil: [2.4 * D, 0.5 * D], climb: 4 * D, rest: [0.4, 0.4], bot: 0.45,
    good: 'Through the scope its round goes where the cross points and keeps its force all the way: a hit on the head kills at any distance.',
    bad: 'Without the scope its cone is the widest of all. Every round kicks hard and is followed by the bolt.' },
  smg: { ads: 0.3 * D, recoil: [0.42 * D, 0.24 * D], climb: 2.2 * D,
    good: 'The lightest long weapon and the first up, and it kicks a little less than the carbine.',
    bad: 'A slow, heavy round that soon loses its force, and a cone more than twice the carbine\'s.' },
  pistol: { ads: 0.25 * D, recoil: [1.0 * D, 0.4 * D], climb: 3.2 * D,
    bad: 'Twice the carbine\'s cone and twice its kick, and a round that soon loses its force. It cannot be rested.' },
};
export const EASY_ADS = { walk: 0.4, bloom: 0.25 }, EASY_HOLD = [0.75, 0.85];
/** The two ways a match is played, the first being what a match that says nothing gets. */
export const WAYS = ['real', 'easy'];
/** The way of shooting a word stands for: 'easy', or 'real' for anything else. */
export const wayOf = (v) => (v === 'easy' ? 'easy' : 'real');
/**
 * The weapons as a match of that way has them. Real: WEAPONS itself. Easy: each weapon with its kick and climb of that
 * time, a rifle with its reach of that time, and `easy`, its numbers above; without sway and scatter, which the easy
 * way does not have.
 */
const TABLES = { real: WEAPONS, easy: Object.fromEntries(Object.entries(WEAPONS).map(([k, w]) => [k, { ...w, ...(EASY[k].range ? { range: EASY[k].range, falloff: EASY[k].falloff } : {}), recoil: EASY[k].recoil, climb: EASY[k].climb, sway: null, scatter: null, easy: EASY[k] }])) };
export const weaponsOf = (way) => TABLES[wayOf(way)];
/** Easy: [cone, kick] what the way a weapon is held leaves of them. */
const easyHold = (w, crouch, rested) => (rested && w.rest ? w.easy.rest || w.easy.crouch || EASY_HOLD : crouch ? [w.easy.crouch?.[0] ?? EASY_HOLD[0], w.easy.crouch?.[1] ?? EASY_HOLD[1]] : [1, 1]);
/** Half-angle of the cone a bot's pellets scatter in, round its aim, rad: the pattern, or in an easy match the weapon's cone without the sights, as it was. */
export const patternOf = (w) => (w.easy ? w.spread : w.scatter);
/** What one pull of the trigger fires, as the HUD names it. three: BURST rounds, or what the magazine holds. */
export const MODES = { auto: 'Auto', three: 'Three', one: 'Single', bolt: 'Bolt' };
export const BURST = 3;
/** The numbers of a sheet with their marks, as [what, number, unit]: for the check that every one has a mark, and for the printed sheet. */
export function sheetNumbers(w) {
  const s = w.sheet, out = [['weight', s.weight, 'kg'], ['recoil energy', s.energy, 'J'], ['kick up', s.kick, '°'], ['kick to the side', s.side, '°']];
  out.push(s.pattern ? ['pattern, widest pair', s.pattern, 'mil'] : ['scatter', s.scatter, 'mil']);
  for (const p of ['stand', 'kneel', 'rest']) if (s.sway[p]) out.push([`drift, ${POSITIONS[p]}`, s.sway[p], 'mil']);
  return out;
}
export const POSITIONS = { stand: 'standing', kneel: 'kneeling', rest: 'rested' };
/**
 * A weapon's card, for the menu and the training range: the sheet's words, and rows of [label, text] whose numbers
 * are the table's own. The drift is given as what it is at CARD.at m: the width the sights wander over two times
 * in three. way: the way of shooting the card is for. An easy card says nothing of wandering sights, for there are
 * none: in that row's place stands how wide the cone is at CARD.at m, aimed and under a held trigger, and its kick and
 * its words are the easy way's (EASY).
 */
export const CARD = { at: 50 };
/** A weapon's reach as its card says it: to where its force is whole, and where the round ends, with what is left of its force there if anything is. */
export const reachOf = (w) => `full force to ${w.falloff[0]} m · ${w.falloff[1] < w.range ? 'gone' : w.falloff[2] === 0.5 ? 'half' : `${Math.round(w.falloff[2] * 100)}%`} at ${w.range} m${w.falloff[1] < w.range ? '' : ', where it ends'}`;
export function cardOf(key, way = 'real') {
  const w = weaponsOf(way)[key], s = w.sheet, e = w.easy, cm = (mil) => { const v = 2 * mil * MIL * CARD.at * 100; return v < 10 ? v.toFixed(1) : String(Math.round(v)); };
  const cone = (bloom) => cm(spreadOf(w, { ads: 1, speed: 0, bloom, air: false, crouch: false, rested: false }) / MIL);      // the rule itself, so the card says what it does
  const rows = [
    ['Weight', `${s.weight.v} kg`],
    ['Fires', `${w.pellets ? `${w.pellets} pellets · ` : ''}${w.modes.map((m) => MODES[m]).join(', ')}${w.auto ? ` · ${w.rpm} a minute` : ''}`],
    ['Holds', `${w.mag} rounds`],
    ['Reach', reachOf(w)],
    e ? [`Spread at ${CARD.at} m`, `${cone(0)} cm aimed${w.maxBloom ? ` · ${cone(w.maxBloom)} cm under a held trigger` : ''}`]
      : [`Sights wander at ${CARD.at} m`, Object.entries(s.sway).map(([p, n]) => `${cm(n.v)} cm ${POSITIONS[p]}`).join(' · ')],
    ['Kick', `${(e ? w.recoil[0] / D : s.kick.v).toFixed(2)}° a round`],
  ];
  if (w.quiet) rows.push(['Heard', `by bots within ${w.quiet} m`]);
  return { key, name: w.name, is: s.is, for: s.for, good: e?.good ?? s.good, bad: e?.bad ?? s.bad, rows };
}
export const HEARD = 32;       // m: bots this near take notice of a shot
export const CARRY = 2.5;      // a silenced shot reaches a player's ear this many times as far as it reaches a bot's
/** Metres within which bots take notice of a shot of this weapon. */
export const heard = (w) => w.quiet ?? HEARD;
/** Whether a player `dist` metres away hears a shot of this weapon at all. */
export const carries = (w, dist) => !w.quiet || dist <= w.quiet * CARRY;
export const WEAPON_ORDER = ['carbine', 'lmg', 'shotgun', 'marksman', 'smg', 'pistol'];      // number keys 1-6, in this order; what is in the game

export function damageAt(w, dist, zone) {
  const [a, b, min] = w.falloff;
  const k = dist <= a ? 1 : dist >= b ? min : 1 - (1 - min) * ((dist - a) / (b - a));
  const z = zone === 'head' ? w.head : zone === 'legs' ? w.legs : 1;
  return Math.round(w.dmg * k * z);
}

// ---- aim: what a shot does. One copy for the client, its crosshair and scripts/ballistics.mjs -----------------------
/**
 * Resting a weapon (docs/sdlc/rest-weapon/spec.md). A weapon that can be rested (`rest` in its table: every long one) rests by itself: sights up,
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
/** How a weapon is held: 'stand', 'kneel' (crouched) or 'rest' (on a top, for a weapon that can be rested). */
export const positionOf = (w, crouch, rested) => (rested && w.rest ? 'rest' : crouch ? 'kneel' : 'stand');
/** crouch: what a crouch leaves of the cone with the sights down. air: added to any cone off the ground, rad. */
export const HIP = { crouch: 0.75, air: 0.05 };
/**
 * Half-angle of the cone a shot leaves in, radians. s: { ads: 0..1 sights up, speed: m/s, bloom: rad, air, crouch }.
 * With the sights down it is the weapon's cone, wider at a walk and under a worked trigger, as it always was. With
 * them up it is the scatter alone: what the shooter adds is the sway, and that moves the view (swayOf). In an easy
 * match nothing moves the view, and the cone with the sights up is the weapon's own of that way (EASY).
 */
export function spreadOf(w, s) {
  const air = s.air ? HIP.air : 0, down = Math.min(s.bloom, w.downBloom ?? s.bloom), walk = w.moveSpread * Math.min(1, s.speed / 4.5);
  if (w.easy) return (w.spread + (w.easy.ads - w.spread) * s.ads + walk * (1 - s.ads * (1 - EASY_ADS.walk)) + down + (s.bloom * EASY_ADS.bloom - down) * s.ads + air) * easyHold(w, s.crouch, s.rested)[0];      // easy: one cone from sights down to sights up, by what the hold leaves of it
  const hip = (w.spread + walk + down + air) * (s.crouch ? w.crouch ?? HIP.crouch : 1);
  return hip + (w.scatter + air - hip) * s.ads;
}

// ---- sway: the drift of the sights while they are up -----------------------------------------------------------------
/**
 * ease: s after which a change of position (a crouch, a rest set or lost, a step) has reached the drift, all but a
 * twentieth: it never jumps. walk: what the aiming walk (`pace` m/s) adds to it, as a share (measured: each cm of
 * standing error adds 0.66 cm walking; research, row 20). yaw, pitch: the drift is a few slow turns laid over each
 * other, [turns a second, share]: a breath, the body, the arms. Every rate is a whole tenth, so ten seconds hold
 * whole turns of each: over them the drift is the sheet's exactly, whenever they begin.
 */
export const SWAY = {
  ease: 0.3, walk: 0.66, pace: 2.9,
  yaw: [[0.3, 1], [0.7, 0.9], [1.1, 0.7], [1.9, 0.4], [3.1, 0.2]],
  pitch: [[0.2, 1], [0.5, 0.9], [0.9, 0.7], [1.6, 0.4], [2.7, 0.2]],
};
for (const k of ['yaw', 'pitch']) { const n = Math.sqrt(2 / SWAY[k].reduce((a, [, c]) => a + c * c, 0)); SWAY[k] = SWAY[k].map(([f, c]) => [f, c * n]); }      // shares to amplitudes: one axis has sigma 1
/** The drift at `t` s for the starts `ph` (one per turn, from `at` on), in sigmas. parts: SWAY.yaw or SWAY.pitch. */
export function swayUnit(parts, t, ph, at = 0) { let v = 0; for (let i = 0; i < parts.length; i++) v += parts[i][1] * Math.sin(6.283185307179586 * (parts[i][0] * t + ph[at + i])); return v; }
/** Sigma to a side of the drift a position leaves with the sights up, radians: none in an easy match. s: { speed: m/s, crouch, rested }. */
export const swayOf = (w, s) => (w.easy ? 0 : w.sway[positionOf(w, s.crouch, s.rested)] * (1 + SWAY.walk * Math.min(1, s.speed / SWAY.pace)));
/** A player's sway: p, y = what it adds to the view now, rad; amp: its sigma with the sights up; ph: where each turn began. sigma: the drift it starts with. */
export const newSway = (rnd = Math.random, sigma = 0) => ({ t: rnd() * 10, amp: sigma, to: sigma, up: false, p: 0, y: 0, ph: Array.from({ length: SWAY.yaw.length + SWAY.pitch.length }, rnd) });
/**
 * Advances the sway by dt. sigma: what the position gives (swayOf); the drift follows it over SWAY.ease, softly at both
 * ends. ads: 0..1 the sights up; the view gets that share of the drift, so sights that are just up drift in full: a
 * round snapped off is no steadier than one aimed. Sights that come up again start a drift of their own.
 */
export function swayStep(sw, dt, sigma, ads, rnd = Math.random) {
  if (ads > 0 && !sw.up) for (let i = 0; i < sw.ph.length; i++) sw.ph[i] = rnd();
  sw.up = ads > 0; sw.t += dt;
  const k = 1 - Math.exp(-4.74 * dt / SWAY.ease); sw.to += (sigma - sw.to) * k; sw.amp += (sw.to - sw.amp) * k;      // two steps one behind the other: 95 % after `ease`
  sw.y = sw.amp * ads * swayUnit(SWAY.yaw, sw.t, sw.ph); sw.p = sw.amp * ads * swayUnit(SWAY.pitch, sw.t, sw.ph, SWAY.yaw.length);
  return sw;
}

// ---- kick: what a round does to the view ------------------------------------------------------------------------------
/**
 * land, back: 1/s the kick reaches the view and leaves it again. ads: what the sights, up, leave of the kick.
 * stand, kneel, rest, bipod: [up, side] what the position leaves of it. A bipod takes the lift and leaves the gun
 * free to the sides: that is how the measured bursts lie (research, row 15). In an easy match a crouch and a rest
 * leave what EASY says, up and to the side alike.
 */
export const RECOIL = { land: 28, back: 9, ads: 0.72, stand: [1, 1], kneel: [0.85, 0.85], rest: [0.7, 0.85], bipod: [0.2, 1] };
/** Seconds after a shot before the view starts back: never between two shots of a held trigger. */
const rest = (w) => (w.auto ? 60 / w.rpm + 0.04 : 0.1);
/** A player's recoil: p, y = kick still to land; up, side = kick in the view that will come back; sum, drift = what this burst has kicked so far; bloom: what the trigger has added to the cone with the sights down. */
export const newRecoil = () => ({ p: 0, y: 0, up: 0, side: 0, sum: 0, drift: 0, bloom: 0 });
/** One shot. The view climbs w.climb in a burst and then only wobbles; the side kick pulls back towards the middle. */
export function kick(w, r, ads, crouch, rnd = Math.random, rested = false) {
  const pos = positionOf(w, crouch, rested), easy = w.easy && easyHold(w, crouch, rested)[1], [ku, ks] = w.easy ? [easy, easy] : RECOIL[pos === 'rest' && w.bipod ? 'bipod' : pos], a = ads > 0.5 ? RECOIL.ads : 1;
  const full = w.recoil[0] * a * ku * (0.85 + rnd() * 0.3), room = w.climb * a * ku - r.sum;
  const up = room > full ? full : room + (rnd() - 0.5) * 0.4 * full, side = (rnd() - 0.5) * 2 * w.recoil[1] * a * ks - r.drift * 0.25;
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
