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
  // Drafts for the factions slice (docs/sdlc/factions/spec.md): the two candidates for the law's second crew. Hidden, so no
  // match deals them and no menu lists them; they stand on the sheet only (node scripts/crew-sheet.mjs out.jpg nightsection quaypatrol).
  nightsection: { side: 1, hidden: true, name: 'Night Section', blurb: 'All black. Goggles pushed up on the helmet, the face covered, a coil of rope.', plate: '#1e2023', stripe: '#25282b', cloth: '#17191b', suit: '#0b0c0d', visor: '#1b1d1f', face: 'cloth', wear: '#2b2d30', kit: ['goggles', 'rope'] },
  quaypatrol: { side: 1, hidden: true, name: 'Quay Patrol', blurb: 'Armed police. All black, a clear visor tipped up, a plain grey panel on chest and back.', plate: '#1e2023', stripe: '#25282b', cloth: '#17191b', suit: '#0b0c0d', visor: '#1b1d1f', face: 'cloth', wear: '#2b2d30', kit: ['shield', 'panels'] },
  // The owner's favourite of the looks so far: Clearance Divers without the air tanks. Drawn twice: as it is today, and
  // with its teal inside the spec's rule that no soldier is a signal (saturation at most 0.45, no glass that glows).
  diversplain: { side: 1, hidden: true, name: 'Without the tanks', blurb: 'Graphite plate, teal flashes.', plate: '#353c42', stripe: '#20d6c2', cloth: '#1f5252', suit: '#0d1012', visor: '#3df2da', kit: [] },
  diversquiet: { side: 1, hidden: true, name: 'Without the tanks, teal toned down', blurb: 'Graphite plate, quiet teal flashes, dark glass.', plate: '#353c42', stripe: '#549992', cloth: '#2d5252', suit: '#0d1012', visor: '#62b2a8', face: 'glass', kit: [] },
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
