// The coach's rules: what a recorded match says about the player. No DOM and no game objects in here, so
// scripts/coach-test.mjs can run it in Node. The recorder (coach.js) fills a `raw` record; measure() turns it into
// numbers, judge() into findings, deathLine() into the one sentence after a death.
//
// raw: { contacts: [{ seen, react, hitFirst, flick, sprint, fight, still, won }], shots: [{ up, lag, off, first, hit, far, ads }],
//        bursts: [n], rest: { sum, n }, deaths: [{ self, seen, empty, reloading, busy, still, eyes, late, react, shots, hits, up }], kills, wasted }
//   contact: one enemy from coming into sight (or its first hit) until one of the two is down or 3 s pass.
//     seen: it was on screen and in sight at some time · react: s from in sight to the player's first shot at it
//     hitFirst: it hit before the player fired at it · flick: degrees it was off the crosshair when it came into sight
//     sprint: the player was sprinting then · fight, still: s of the fight, and of those at under 1 m/s · won: 1, 0 or null
//   shot: up: degrees above the chest (below: negative; between chest and head: 0) · lag: degrees behind an enemy that
//     moves across the view (ahead: negative; null if it does not move) · off: degrees off the chest · first: first of a burst
//     hit · far: the enemy is beyond FAR m · ads: aimed down the sight
//   bursts: shots per burst with an automatic weapon at an enemy beyond RANGE m · rest: view pitch in degrees with nobody near

export const STILL = 1;        // m/s: slower than this is standing still
export const RANGE = 15;       // m: beyond this a long burst is counted
export const FAR = 20;         // m: beyond this a shot without the sights is counted
export const SIGHT = 3;        // s: a killer not on screen for this long was never seen
export const LEAST = 0.15;     // a finding lighter than this is not worth a word

export const median = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };
const share = (a, f) => (a.length ? a.filter(f).length / a.length : null);
const pct = (v) => Math.round(v * 100) + ' %';
const deg = (v) => (Math.abs(v) < 9.95 ? Math.abs(v).toFixed(1) : String(Math.round(Math.abs(v)))) + '°';
const sec = (v) => v.toFixed(2) + ' s';
const of = (k, n, what) => `${Math.round(k * n)} of ${n} ${what}`;

/** raw -> { m: the measures, n: how many samples each stands on } */
export function measure(raw) {
  const C = raw.contacts || [], S = raw.shots || [], D = (raw.deaths || []).filter((d) => !d.self), m = {}, n = {};
  const seen = C.filter((c) => c.seen), reacts = seen.filter((c) => c.react != null).map((c) => c.react);
  m.react = median(reacts); n.react = reacts.length;
  m.hitFirst = share(seen, (c) => c.hitFirst); n.hitFirst = seen.length;
  m.flick = median(seen.filter((c) => c.flick != null).map((c) => c.flick)); n.flick = seen.filter((c) => c.flick != null).length;
  m.sprint = share(seen, (c) => c.sprint); n.sprint = seen.length;
  const fight = C.reduce((a, c) => a + (c.fight || 0), 0); n.still = Math.round(fight); m.still = fight > 0 ? C.reduce((a, c) => a + (c.still || 0), 0) / fight : null;
  const duels = C.filter((c) => c.won != null); m.duel = share(duels, (c) => c.won === 1); n.duel = duels.length;
  n.acc = S.length; m.acc = share(S, (s) => s.hit); m.off = median(S.map((s) => s.off));
  const firsts = S.filter((s) => s.first); n.up = firsts.length; m.up = median(firsts.map((s) => s.up));
  const moving = S.filter((s) => s.lag != null); n.lag = moving.length; m.lag = median(moving.map((s) => s.lag));
  const far = S.filter((s) => s.far); n.hip = far.length; m.hip = share(far, (s) => !s.ads);
  m.burst = median(raw.bursts || []); n.burst = (raw.bursts || []).length;
  n.rest = raw.rest?.n || 0; m.rest = n.rest ? raw.rest.sum / n.rest : null;
  n.deaths = D.length; m.unseen = share(D, (d) => !d.seen); m.reload = share(D, (d) => d.reloading); m.eyes = share(D, (d) => d.eyes >= 2);
  m.kills = raw.kills || 0; m.died = (raw.deaths || []).length; m.wasted = raw.wasted || 0;
  return { m, n };
}

/**
 * One rule per thing the coach can say. key: the measure · val: what of it is judged (default: itself) · good, bad: the
 * value that needs no word and the one that needs it most (the weight runs from 0 to 1 between them) · min: samples of
 * n[count || key] below which the rule is silent · w: how much the rule counts against the others.
 */
export const RULES = [
  { id: 'unseen', cat: 'Awareness', key: 'unseen', count: 'deaths', good: 0.2, bad: 0.55, min: 3, w: 1,
    title: 'You are shot by enemies you never saw',
    saw: (m, n) => `${of(m.unseen, n.deaths, 'deaths')} came from someone who was not on your screen in the ${SIGHT} s before.`,
    todo: 'After every fight, turn and look behind you before you reload or move on. When you stop, stop with a wall at your back.',
    well: 'You saw who shot you' },
  { id: 'react', cat: 'Reaction', key: 'react', good: 0.45, bad: 0.9, min: 4, w: 1,
    title: 'You fire late',
    saw: (m, n) => `From an enemy coming into view to your first shot: ${sec(m.react)} (the middle one of ${n.react} fights). A Regular bot fires after 0.38 s.`,
    todo: 'Where a fight can start, walk with the weapon up and the crosshair on the corner they will come round. The first shot then needs a small move, not a search.',
    well: 'Quick first shot' },
  { id: 'hitFirst', cat: 'Reaction', key: 'hitFirst', good: 0.25, bad: 0.6, min: 5, w: 0.9,
    title: 'They hit you before you fire',
    saw: (m, n) => `In ${of(m.hitFirst, n.hitFirst, 'fights')} the enemy had hit you before your first shot at them.`,
    todo: 'Do not cross open ground looking at where you are going: look at where they can be. Fire the moment one shows, then correct.',
    well: 'You fired first' },
  { id: 'still', cat: 'Movement', key: 'still', good: 0.25, bad: 0.6, min: 10, w: 1,
    title: 'You stand still in a fight',
    saw: (m, n) => `For ${pct(m.still)} of ${n.still} s of fighting you moved slower than ${STILL} m/s.`,
    todo: 'Step sideways between bursts and never stop for a reload. A bot spreads its shots 1.5 times wider at a player on the move, and people miss a moving target more often still.',
    well: 'You kept moving in fights' },
  { id: 'sprint', cat: 'Movement', key: 'sprint', good: 0.15, bad: 0.45, min: 5, w: 0.7,
    title: 'You run into fights',
    saw: (m, n) => `In ${of(m.sprint, n.sprint, 'fights')} you were sprinting when the enemy came into view.`,
    todo: 'Sprint across ground you know is empty; come round corners and through doors at a walk, ready to fire.',
    well: 'You met enemies ready to fire' },
  { id: 'aimLow', cat: 'Aim', key: 'up', val: (m) => -m.up, good: 0.6, bad: 2.5, min: 8, w: 1,
    title: 'Your first shot goes low',
    saw: (m, n) => `The first shot of a burst was ${deg(m.up)} under the chest (the middle one of ${n.up} bursts). At 20 m that is ${(Math.tan(Math.abs(m.up) * Math.PI / 180) * 20).toFixed(1)} m.`,
    todo: 'Carry the crosshair at chest height while you move. On level ground a standing enemy\'s head is on the horizon; the ground is never where they are.',
    well: 'First shots at chest height' },
  { id: 'aimHigh', cat: 'Aim', key: 'up', val: (m) => m.up, good: 0.8, bad: 3, min: 8, w: 0.8,
    title: 'Your first shot goes over them',
    saw: (m, n) => `The first shot of a burst was ${deg(m.up)} above the head (the middle one of ${n.up} bursts).`,
    todo: 'Start a burst at the chest, not the head: the recoil carries it up from there.',
    well: 'First shots at chest height' },
  { id: 'lag', cat: 'Aim', key: 'lag', good: 0.5, bad: 2, min: 10, w: 0.9,
    title: 'You aim behind moving enemies',
    saw: (m, n) => `At enemies moving across your view your shots were ${deg(m.lag)} behind them (the middle one of ${n.lag} shots).`,
    todo: 'Turn with them first, then fire while the crosshair travels with their front shoulder. Do not wait for them to come to the crosshair.',
    well: 'You kept up with moving enemies' },
  { id: 'acc', cat: 'Aim', key: 'acc', good: 0.3, bad: 0.12, min: 40, w: 0.9,
    title: 'Few of your shots land',
    saw: (m, n) => `${pct(m.acc)} of your shots at an enemy hit (${Math.round(m.acc * n.acc)} of ${n.acc}); the middle shot was ${deg(m.off)} off the chest.`,
    todo: 'Fire 3 to 5 shots, let the crosshair settle, fire again. Beyond 15 m, aim down the sight first.',
    well: 'Your shots land' },
  { id: 'flick', cat: 'Aim', key: 'flick', good: 10, bad: 30, min: 5, w: 0.8,
    title: 'Your crosshair is far from where they appear',
    saw: (m, n) => `When an enemy came into view it was ${deg(m.flick)} from your crosshair (the middle one of ${n.flick} fights).`,
    todo: 'Look at the places enemies come from (doors, corners, the far end of a lane) and not at the wall or box next to you.',
    well: 'Crosshair near where they appear' },
  { id: 'rest', cat: 'Aim', key: 'rest', val: (m) => -m.rest, good: 3, bad: 12, min: 50, w: 0.7,
    title: 'You look at the ground',
    saw: (m) => `With nobody in sight your view pointed ${deg(m.rest)} below level.`,
    todo: 'Keep the view level while you move. Every degree it points down is a degree to lift before the first shot.',
    well: 'View kept level' },
  { id: 'reload', cat: 'Weapon', key: 'reload', count: 'deaths', good: 0.05, bad: 0.3, min: 3, w: 0.8,
    title: 'You die reloading',
    saw: (m, n) => `${of(m.reload, n.deaths, 'deaths')} came while you were reloading.`,
    todo: 'Reload behind something, after you have looked round. If the magazine runs dry in a fight, draw the pistol (5): it is faster than the reload.',
    well: 'No deaths while reloading' },
  { id: 'eyes', cat: 'Awareness', key: 'eyes', count: 'deaths', good: 0.15, bad: 0.5, min: 3, w: 0.7,
    title: 'You fight several at once',
    saw: (m, n) => `At ${of(m.eyes, n.deaths, 'deaths')} two or more enemies had you in sight.`,
    todo: 'When a second one shows up, step back behind cover so that only one can see you, and take them one at a time.',
    well: 'One enemy at a time' },
  { id: 'burst', cat: 'Weapon', key: 'burst', good: 5, bad: 12, min: 5, w: 0.7,
    title: 'You hold the trigger at range',
    saw: (m, n) => `Beyond ${RANGE} m your bursts were ${Math.round(m.burst)} shots long (the middle one of ${n.burst}).`,
    todo: 'At range: 3 to 5 shots, a short rest, again. The recoil carries a long burst off the target.',
    well: 'Short bursts at range' },
  { id: 'hip', cat: 'Weapon', key: 'hip', good: 0.2, bad: 0.6, min: 15, w: 0.7,
    title: 'You fire without the sights at range',
    saw: (m, n) => `${pct(m.hip)} of your ${n.hip} shots beyond ${FAR} m were not aimed down the sight.`,
    todo: 'Beyond 20 m, raise the sight ({aim}) before you fire: without it the shots spread too wide to hit.',
    well: 'Sight up at range' },
];

/** The findings of a match, heaviest first, and what went best. A rule with too few samples says nothing. */
export function judge({ m, n }) {
  const out = [], fine = [];
  for (const r of RULES) {
    const v = m[r.key]; if (v == null || (n[r.count || r.key] || 0) < r.min) continue;
    const x = r.val ? r.val(m) : v, k = (x - r.good) / (r.bad - r.good);      // 0 at good, 1 at bad, whichever of the two is the larger number
    if (Math.min(1, k) * r.w >= LEAST) out.push({ id: r.id, key: r.key, cat: r.cat, title: r.title, saw: r.saw(m, n), todo: r.todo, weight: +(Math.min(1, k) * r.w).toFixed(3) });
    else if (k <= 0) fine.push({ id: r.id, key: r.key, text: r.well, margin: -k });
  }
  out.sort((a, b) => b.weight - a.weight);
  const well = fine.filter((f) => !out.some((o) => o.key === f.key)).sort((a, b) => b.margin - a.margin)[0];      // not what another rule on the same measure found wanting
  return { findings: out, well: well?.text || null };
}

/** What decided one death, in a sentence. d: a death as the recorder keeps it; by: the killer's name. */
export function deathLine(d, by = 'they') {
  if (!d || d.self) return '';
  if (!d.seen) return `${by} was never on your screen. Look behind you after a fight and before you stop.`;
  if (d.empty) return `Your weapon was empty. Switch to another (1 to 5) or restock at a supply box before the next fight.`;
  if (d.reloading) return `You were reloading with ${by} in sight. Reload behind cover, or draw the pistol.`;
  if (d.busy) return `You were firing at someone else when ${by} got you. Finish one and look for the next, or step back.`;
  if (d.late || (d.react != null && d.react > 0.9)) return d.react != null ? `${by} was in view ${sec(d.react)} before your first shot. Keep the crosshair where they come from.` : `${by} was in view and you did not fire at them. Shoot the moment one shows, then correct.`;
  if (d.still) return `You stood still through the fight. Step sideways between bursts.`;
  if (d.shots >= 4 && d.hits / d.shots < 0.15) return `${d.hits} of ${d.shots} shots hit${d.up != null && Math.abs(d.up) > 1 ? `, most went ${d.up < 0 ? 'low' : 'high'}` : ''}. Short bursts, and let the crosshair settle.`;
  if (d.eyes >= 2) return `${d.eyes} of them had you in sight. Step back so only one can see you.`;
  return d.shots ? `A fair fight: ${d.hits} of your ${d.shots} shots hit and ${by} was quicker.` : `${by} got the first shots in. Fire as soon as one shows.`;
}

/** The measures as rows of a table: [label, value as text, the good value as text, key] for those that have a value. */
export function rows({ m, n }) {
  const R = [], add = (key, label, text, good) => { if (m[key] != null) R.push({ key, label, text, good, n: n[key] ?? n.deaths }); };
  add('react', 'In view to first shot', m.react != null && sec(m.react), 'under 0.45 s');
  add('hitFirst', 'Fights in which they hit first', m.hitFirst != null && pct(m.hitFirst), 'under 25 %');
  add('still', 'Fight time standing still', m.still != null && pct(m.still), 'under 25 %');
  add('sprint', 'Fights begun in a sprint', m.sprint != null && pct(m.sprint), 'under 15 %');
  add('acc', 'Shots at an enemy that hit', m.acc != null && pct(m.acc), 'over 30 %');
  add('up', 'First shot of a burst', m.up != null && (Math.abs(m.up) < 0.05 ? 'on the body' : `${deg(m.up)} ${m.up < 0 ? 'low' : 'high'}`), 'within 0.6°');
  add('lag', 'Behind a moving enemy', m.lag != null && (m.lag >= 0 ? deg(m.lag) : `${deg(m.lag)} ahead`), 'under 0.5°');
  add('flick', 'Enemy to crosshair when it appears', m.flick != null && deg(m.flick), 'under 10°');
  add('rest', 'View with nobody in sight', m.rest != null && (Math.abs(m.rest) < 0.5 ? 'level' : `${deg(m.rest)} ${m.rest < 0 ? 'down' : 'up'}`), 'within 3° of level');
  add('unseen', 'Deaths by someone never seen', m.unseen != null && pct(m.unseen), 'under 20 %');
  add('eyes', 'Deaths with two or more on you', m.eyes != null && pct(m.eyes), 'under 15 %');
  add('reload', 'Deaths while reloading', m.reload != null && pct(m.reload), 'under 5 %');
  add('burst', `Burst length beyond ${RANGE} m`, m.burst != null && `${Math.round(m.burst)} shots`, '5 or fewer');
  add('hip', `Shots beyond ${FAR} m without the sights`, m.hip != null && pct(m.hip), 'under 20 %');
  add('duel', 'Fights won', m.duel != null && pct(m.duel), '');
  return R;
}
