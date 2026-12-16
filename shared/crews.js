// Crews: what a soldier wears. Looks only: every crew has the same body, the same hit volumes, the same speed.
// A crew belongs to a side. BLUE's crews are painted in cold colours and RED's in warm ones, so a team reads at a glance;
// in a deathmatch anyone wears any of them.
//   plate, stripe, cloth, suit: what the armour, its markings, the fabric and the under-suit are repainted in
//   visor: the colour of the visor's glass      kit: what is strapped on (built in client/src/crewkit.js)
// The names are invented, like every name in the game.
export const CREWS = {
  watch: { side: 1, name: 'Harbour Watch', blurb: 'Port police. Navy plate, white flashes, a radio pack.', plate: '#2f518a', stripe: '#eef1f4', cloth: '#3c4a5c', suit: '#141920', visor: '#7fc4ff', kit: ['radio'] },
  cutter: { side: 1, name: 'Cutter Crew', blurb: 'Boarding party off the revenue boat. White plate, blue flashes, a life collar.', plate: '#e6e8e4', stripe: '#2065c4', cloth: '#2a5596', suit: '#161d2a', visor: '#a8dcff', kit: ['collar'] },
  divers: { side: 1, name: 'Clearance Divers', blurb: 'Graphite plate, teal flashes, twin air tanks.', plate: '#353c42', stripe: '#20d6c2', cloth: '#1f5252', suit: '#0d1012', visor: '#3df2da', kit: ['tanks'] },
  pilots: { side: 1, name: 'Bar Pilots', blurb: 'Foul-weather lime, silver flashes, a signal mast on the back.', plate: '#a4cc2e', stripe: '#e2e8ec', cloth: '#26405c', suit: '#111820', visor: '#dcff86', kit: ['mast'] },
  wreckers: { side: 2, name: 'Wreckers', blurb: 'Shipbreakers. Rust plate, yellow flashes, a gas bottle and a welder\'s brow.', plate: '#a4552a', stripe: '#f2c422', cloth: '#5e4a32', suit: '#1b1511', visor: '#ffb648', kit: ['bottle', 'brow'] },
  nightshift: { side: 2, name: 'Night Shift', blurb: 'Dock gang. Signal orange, grey flashes, a hard-hat brim and lamp.', plate: '#f0701e', stripe: '#e8e8e2', cloth: '#3c3f44', suit: '#151515', visor: '#ffd590', kit: ['brim'] },
  deadfreight: { side: 2, name: 'Dead Freight', blurb: 'Smugglers. Oxblood plate, bone flashes, a scarf.', plate: '#822327', stripe: '#eae1ca', cloth: '#4c4c4f', suit: '#111113', visor: '#ff5040', kit: ['scarf'] },
  runners: { side: 2, name: 'Low Tide Runners', blurb: 'Beach crews. Sand plate, dark red flashes, a bedroll.', plate: '#ccb07c', stripe: '#8e211d', cloth: '#6e6c44', suit: '#1d1913', visor: '#ffe4a6', kit: ['roll', 'scarf'] },
  // The four crews of the factions slice (docs/sdlc/factions/spec.md), as drafts. Hidden, so no match deals them and no
  // menu lists them; they stand on the sheet only (node scripts/crew-sheet.mjs out.jpg boarding clearance hillmen gunmen).
  // The law (side 1) wears one dark colour from head to foot and a visor of glass; the others (side 2) wear a top and
  // trousers of their own and cloth over head and face. node scripts/crew-check.mjs holds them to that.
  //   parts: paints for one part of the body in place of the crew's own: head, torso, waist, arms, hands, hips, legs, feet.
  //          Besides the four paints a part takes wear (the scratches' colour) and trim (the steel's: a helmet's frame)
  //   face: 'glass' is a visor that does not glow, 'cloth' a covered face
  boarding: { side: 1, hidden: true, name: 'Boarding Team', blurb: 'One dark grey-green from head to foot, a headset on the helmet.', plate: '#474e3d', stripe: '#6a6e58', cloth: '#3a4033', suit: '#12140f', visor: '#8a7a55', face: 'glass', kit: ['headset'] },
  clearance: { side: 1, hidden: true, name: 'Clearance Divers', blurb: 'Graphite with quiet teal flashes and dark glass.', plate: '#353c42', stripe: '#559992', cloth: '#2e5252', suit: '#0d1012', visor: '#62b2a8', face: 'glass', kit: [] },
  hillmen: { side: 2, hidden: true, name: 'Hill Men', blurb: 'Irregulars. An olive jacket under a khaki rig, tan trousers, head and face wrapped in a scarf, a bedroll.', plate: '#5b6541', stripe: '#9c8f6c', cloth: '#4b5436', suit: '#2a2e1e', visor: '#8f8366', face: 'cloth', kit: ['shemagh', 'bedroll'],
    parts: { head: { plate: '#a59877', stripe: '#6e6048', cloth: '#8f8366', suit: '#4a4233', trim: '#7d7156', wear: '#857a5e' }, torso: { plate: '#6a5d40', wear: '#4f452f' }, hands: { plate: '#7a694b', suit: '#2b2620' },
      hips: { plate: '#9d8a64', cloth: '#7d6d4f', suit: '#3a3226', wear: '#7d6d51' }, legs: { plate: '#a18e68', cloth: '#7f6f51', suit: '#75674c', wear: '#7d6d51' }, feet: { plate: '#4a3d2d', suit: '#241e17' } } },
  gunmen: { side: 2, hidden: true, name: 'Runners', blurb: "A cartel's gunmen. A pale hooded top under a dark vest, washed jeans, a cloth over the face.", plate: '#b0a68f', stripe: '#8f8773', cloth: '#a0977f', suit: '#8a826e', wear: '#8c846f', visor: '#3b3632', face: 'cloth', kit: [],
    parts: { head: { plate: '#aba18a', stripe: '#948b76', cloth: '#9c937c', suit: '#3b3632', trim: '#8f8773' }, torso: { plate: '#3b3632', stripe: '#55504a', cloth: '#4a4540', suit: '#1d1a18', wear: '#2a2624' }, hands: { plate: '#3b3632', suit: '#2a2624', wear: '#2a2624' },
      hips: { plate: '#515a65', cloth: '#474f59', suit: '#2a2624', wear: '#3d444d' }, legs: { plate: '#535c67', cloth: '#484f59', suit: '#3d444d', wear: '#3d444d' }, feet: { plate: '#4d4035', suit: '#231e19', wear: '#2f2720' } } },
  // what stands on the range: nobody can choose it
  // The same two with no helmet. head: takes the helmet off the body and stands a head of its own in the collar
  // (client/src/crewhead.js): skin, hair, beard ('full', or 'stubble' with a moustache), cap, glasses. Drawn beside the
  // cloth heads for the owner to choose between.
  hillbare: { side: 2, hidden: true, name: 'Hill Men', blurb: 'Irregulars. An olive jacket under a khaki rig, tan trousers, a flat wool cap, a full beard, a scarf round the neck, a bedroll.', plate: '#5b6541', stripe: '#9c8f6c', cloth: '#4b5436', suit: '#2a2e1e', kit: ['shemagh', 'bedroll'],
    head: { skin: '#b08a6b', hair: '#231d19', beard: 'full', cap: '#8b7b5e' },
    parts: { torso: { plate: '#6a5d40', wear: '#4f452f' }, hands: { plate: '#7a694b', suit: '#2b2620' },
      hips: { plate: '#9d8a64', cloth: '#7d6d4f', suit: '#3a3226', wear: '#7d6d51' }, legs: { plate: '#a18e68', cloth: '#7f6f51', suit: '#75674c', wear: '#7d6d51' }, feet: { plate: '#4a3d2d', suit: '#241e17' } } },
  gunbare: { side: 2, hidden: true, name: 'Runners', blurb: "A cartel's gunmen. A pale top under a dark vest, washed jeans, dark glasses, a moustache.", plate: '#b0a68f', stripe: '#8f8773', cloth: '#a0977f', suit: '#8a826e', wear: '#8c846f', kit: [],
    head: { skin: '#a07d61', hair: '#1c1816', beard: 'stubble', glasses: '#15171a' },
    parts: { torso: { plate: '#3b3632', stripe: '#55504a', cloth: '#4a4540', suit: '#1d1a18', wear: '#2a2624' }, hands: { plate: '#3b3632', suit: '#2a2624', wear: '#2a2624' },
      hips: { plate: '#515a65', cloth: '#474f59', suit: '#2a2624', wear: '#3d444d' }, legs: { plate: '#535c67', cloth: '#484f59', suit: '#3d444d', wear: '#3d444d' }, feet: { plate: '#4d4035', suit: '#231e19', wear: '#2f2720' } } },
  // what stands on the range: nobody can choose it
  target: { side: 0, hidden: true, name: 'Range target', blurb: '', plate: '#f4f1ea', stripe: '#d92a1c', cloth: '#d92a1c', suit: '#7d8389', visor: '#ffffff', kit: [] },
};
export const CREW_IDS = Object.keys(CREWS).filter((id) => !CREWS[id].hidden);
export const crewsOf = (side) => CREW_IDS.filter((id) => CREWS[id].side === side);
/**
 * The crew a soldier wears on `team` (1 BLUE, 2 RED, 0 none: a deathmatch). want: their own choices { 1: id, 2: id, 0: id }.
 * A choice that does not fit the team is replaced by one of that side's crews at random; bots have no choices.
 */
export function crewFor(team, want, rnd = Math.random) {
  const pick = want?.[team], pool = team ? crewsOf(team) : CREW_IDS;
  return pool.includes(pick) ? pick : pool[(rnd() * pool.length) | 0];
}
/** A player's three choices as sent when joining, "blue,red,deathmatch", to the form crewFor takes. */
export const parseLook = (s) => { const [b, r, d] = String(s || '').split(','); return { 1: b, 2: r, 0: d }; };
