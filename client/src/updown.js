// Above or below: what the screen says of something on another floor (docs/sdlc/floors/spec.md). A marker or a compass
// pin for something more than APART m over or under the player's feet shows an arrow beside its distance.
export const APART = 2;
/** 1: above, -1: below, 0: on this floor. dy: its height less the player's. */
export const upDown = (dy) => (dy > APART ? 1 : dy < -APART ? -1 : 0);
/** The arrow to put after a distance, with the space before it: '' on the same floor. */
export const arrow = (way) => (way > 0 ? ' ▲' : way < 0 ? ' ▼' : '');
