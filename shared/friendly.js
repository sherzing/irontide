// Friendly fire: the option of a match by which a round can hit a soldier of the shooter's own side
// (docs/sdlc/friendly-fire/spec.md). One rule, asked by every place that lets a round land: the browser for a
// player's round (Game.tryFire), the sim that judges it (GameSim.judge), a bot's round (GameSim.botFire) and a blast
// when it says whose it was (shared/blast.js). Who is an enemy is another question, and GameSim.hostile answers it
// as before: bots hunt, spawns keep away and alarms sound by that.

/**
 * Can a round of soldier a hit soldier b? ff: the match is played with friendly fire. Without it, an enemy: anyone
 * in a match without sides (team 0), the other side in one with sides. With it, everyone but a themself.
 * a, b: { id, team }.
 */
export const canHit = (ff, a, b) => a.id !== b.id && (!!ff || a.team === 0 || a.team !== b.team);

/** Is b of a's own side? Never in a match without sides, and nobody is their own teammate. */
export const ownSide = (a, b) => a.id !== b.id && a.team !== 0 && a.team === b.team;

/**
 * m a bot's muzzle is ahead of its eye. A bot's round is fired from its eye, and bots walk through each other: one
 * that stands in another's place would be hit by a round that, from a rifle, left the barrel beyond him. So a bot's
 * round meets a soldier of its own side from the muzzle on, and it is from there that a bot minds its line.
 */
export const MUZZLE = 0.5;

/** Does a match's greeting ('hi') say it is played with friendly fire? A server of an older build says nothing: off. */
export const ffSaid = (hi) => hi?.opts?.ff === true;
