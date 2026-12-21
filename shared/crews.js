// Crews: what a soldier wears. Looks only: every crew has the same skeleton, the same hit volumes, the same speed.
// A crew belongs to a faction, which is the team it always was: the Watch (1) is the law and wears uniform, the Freight
// (2) wears its own clothes (docs/sdlc/factions/spec.md). That rule is how a side is told, by dress alone; in a
// deathmatch anyone wears any of the four. node scripts/crew-check.mjs holds every crew to its faction's rule.
//   plate, stripe, cloth, suit: what the armour, its markings, the fabric and the under-suit are repainted in
//   wear: the colour of the paint's scratches      visor: the colour of the visor's glass; face 'glass': it does not glow
//   kit: what is strapped on (built in client/src/crewkit.js)
//   parts: paints for one part of the body in place of the crew's own: torso, waist, arms, hands, hips, legs, feet.
//          That is how a top and a pair of trousers get to differ
//   head: takes the helmet off the body and stands a head of the crew's own in the collar (client/src/crewhead.js):
//         skin, hair, beard ('full', or 'stubble' with a moustache), cap, glasses
//   body: the owner has passed this crew's own body on its sheet (client/src/crewbody.js), so a match draws it in
//         place of the common one; without it the body is drawn for the sheet alone
// The names are invented, like every name in the game.
/** What the screen calls the two factions, by team. */
export const FACTION = { 1: 'Watch', 2: 'Freight' };
export const CREWS = {
  // the Watch: one dark paint from head to foot, the body's own helmet, a visor of glass
  boarding: { side: 1, name: 'Boarding Team', blurb: 'One dark grey-green from head to foot, a headset on the helmet.', plate: '#474e3d', stripe: '#6a6e58', cloth: '#3a4033', suit: '#12140f', visor: '#8a7a55', face: 'glass', kit: ['headset'] },
  clearance: { side: 1, name: 'Clearance Divers', blurb: 'Graphite with quiet teal flashes and dark glass.', plate: '#353c42', stripe: '#559992', cloth: '#2e5252', suit: '#0d1012', visor: '#62b2a8', face: 'glass', kit: [] },
  // the Freight: a top and trousers of two colours, paler than a uniform, and no helmet
  hillmen: { side: 2, body: true, name: 'Hill Men', blurb: 'Irregulars. An olive jacket under a khaki rig, tan trousers, a flat wool cap, a full beard, a scarf round the neck, a bedroll.', plate: '#5b6541', stripe: '#9c8f6c', cloth: '#4b5436', suit: '#2a2e1e', kit: ['shemagh', 'bedroll'],
    head: { skin: '#b08a6b', hair: '#231d19', beard: 'full', cap: '#8b7b5e' },
    parts: { torso: { plate: '#6a5d40', wear: '#4f452f' }, hands: { plate: '#7a694b', suit: '#2b2620' },
      hips: { plate: '#9d8a64', cloth: '#7d6d4f', suit: '#3a3226', wear: '#7d6d51' }, legs: { plate: '#a18e68', cloth: '#7f6f51', suit: '#75674c', wear: '#7d6d51' }, feet: { plate: '#4a3d2d', suit: '#241e17' } } },
  gunmen: { side: 2, name: 'Runners', blurb: "A cartel's gunmen. A pale top under a dark vest, washed jeans, dark glasses, a moustache.", plate: '#b0a68f', stripe: '#8f8773', cloth: '#a0977f', suit: '#8a826e', wear: '#8c846f', kit: [],
    head: { skin: '#a07d61', hair: '#1c1816', beard: 'stubble', glasses: '#15171a' },
    parts: { torso: { plate: '#3b3632', stripe: '#55504a', cloth: '#4a4540', suit: '#1d1a18', wear: '#2a2624' }, hands: { plate: '#3b3632', suit: '#2a2624', wear: '#2a2624' },
      hips: { plate: '#515a65', cloth: '#474f59', suit: '#2a2624', wear: '#3d444d' }, legs: { plate: '#535c67', cloth: '#484f59', suit: '#3d444d', wear: '#3d444d' }, feet: { plate: '#4d4035', suit: '#231e19', wear: '#2f2720' } } },
  // what stands on the range: nobody can choose it
  target: { side: 0, hidden: true, name: 'Range target', blurb: '', plate: '#f4f1ea', stripe: '#d92a1c', cloth: '#d92a1c', suit: '#7d8389', visor: '#ffffff', kit: [] },
};
export const CREW_IDS = Object.keys(CREWS).filter((id) => !CREWS[id].hidden);
export const crewsOf = (side) => CREW_IDS.filter((id) => CREWS[id].side === side);
/**
 * The crew a soldier wears on `team` (1 the Watch, 2 the Freight, 0 none: a deathmatch). want: their own choices { 1: id, 2: id, 0: id }.
 * A choice that does not fit the team is replaced by one of that side's crews at random; bots have no choices.
 */
export function crewFor(team, want, rnd = Math.random) {
  const pick = want?.[team], pool = team ? crewsOf(team) : CREW_IDS;
  return pool.includes(pick) ? pick : pool[(rnd() * pool.length) | 0];
}
/** A player's three choices as sent when joining ("the Watch's,the Freight's,a deathmatch's"), in the form crewFor takes. */
export const parseLook = (s) => { const [b, r, d] = String(s || '').split(','); return { 1: b, 2: r, 0: d }; };
