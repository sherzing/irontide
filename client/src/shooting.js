// The way of shooting, in the words the menu and the HUD use (docs/sdlc/shooting-choice/spec.md). A match is played one
// way by everyone in it: 'real', the weapons model, or 'easy', sights that stay where they point (EASY in
// shared/weapons.js). The switch "Shooting" says which a player's own matches get; a room keeps what it was opened with.
import { WAYS, wayOf } from '../../shared/weapons.js';

export { WAYS, wayOf };
/** A way as the switch names it. */
export const WAY_NAME = { real: 'Real', easy: 'Easy' };
/** A way in a line of small words: "easy shooting". */
export const wayWords = (way) => `${WAY_NAME[wayOf(way)].toLowerCase()} shooting`;
/** What the Weapons drawer says of a way under its heading. */
export const WAY_SAYS = {
  real: 'Each on its key · sights wander least rested on a top, less kneeling, most standing · a round goes where they point',
  easy: 'Each on its key · easy shooting: the sights stay where they point, and a worked trigger opens the cone',
};
/**
 * The line a player reads on entering a room that is played another way than they asked for, or null where the two
 * agree. room: the way the greeting gave (a server of an older build gives none: its match is real); mine: what the
 * player's switch said. It names the room's way only.
 */
export const otherWayLine = (room, mine) => (wayOf(room) !== wayOf(mine) ? `This room is played with ${wayWords(room)}. A room keeps the way it was opened with.` : null);
