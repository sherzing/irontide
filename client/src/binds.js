// The controls: what a player does in a match (an action) and the keys and mouse buttons that do it (inputs).
// An input is a key, told by its place on the keyboard (KeyboardEvent.code), or one of the five mouse buttons a browser
// reports: Mouse0 left, Mouse1 the wheel's click, Mouse2 right, Mouse3 and Mouse4 the side buttons (a browser's "back"
// and "forward"). Every action has two slots, each empty (null) or holding one input, and an input sits in one slot of
// one action at most. Rolling the wheel always cycles the weapons and is not an input.
// Stored (settings.keys in main.js) are only the actions the player changed, as { action: [slot 1, slot 2] }, so a
// default changed here later reaches everybody who never touched that action.
import { WEAPONS, WEAPON_ORDER } from '../../shared/weapons.js';

/** The actions in the order the Controls panel lists them: [id, name, its two default inputs, a note for the panel]. */
export const ACTIONS = [
  { group: 'Movement' },
  ['forward', 'Forward', ['KeyW', null]], ['back', 'Back', ['KeyS', null]], ['left', 'Left', ['KeyA', null]], ['right', 'Right', ['KeyD', null]],
  ['sprint', 'Sprint', ['ShiftLeft', null]], ['jump', 'Jump', ['Space', null]],
  ['crouch', 'Crouch', ['ControlLeft', 'KeyC'], 'in a sprint: slide'],
  ['leanL', 'Lean left', ['KeyQ', null], 'hold'], ['leanR', 'Lean right', ['KeyE', null], 'hold'],
  { group: 'Weapons' },
  ['fire', 'Fire', ['Mouse0', null]], ['aim', 'Aim', ['Mouse2', null], 'click or hold: see Settings'], ['reload', 'Reload', ['KeyR', null]],
  ['mode', 'Fire mode', ['KeyB', 'KeyV'], 'automatic, three rounds, one: what the weapon has'],
  ...WEAPON_ORDER.map((k, i) => [k, WEAPONS[k].name, [`Digit${i + 1}`, null]]),      // a weapon's action carries the weapon's id
  ['next', 'Next weapon', [null, null]], ['prev', 'Previous weapon', [null, null]],
  { group: 'Other' },
  ['use', 'Interact', ['KeyF', null], 'hold'], ['scores', 'Scoreboard', ['Tab', null]], ['chat', 'Chat', ['Enter', null], 'multiplayer'],
];
const LIST = ACTIONS.filter(Array.isArray);
export const DEFAULTS = Object.fromEntries(LIST.map(([id, , d]) => [id, d]));
export const LABEL = Object.fromEntries(LIST.map(([id, name]) => [id, name]));

const MOUSE = ['Left button', 'Wheel click', 'Right button', 'Mouse 4', 'Mouse 5'], MOUSE_SHORT = ['LMB', 'MMB', 'RMB', 'M4', 'M5'];
const SIGN = { Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/',
  ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', ControlLeft: 'Left Ctrl', ControlRight: 'Right Ctrl', Backspace: 'Backspace', CapsLock: 'Caps Lock' };
const SHORT = { ShiftLeft: 'Shift', ShiftRight: 'R Shift', ControlLeft: 'Ctrl', ControlRight: 'R Ctrl', AltLeft: 'Alt', AltRight: 'R Alt' };
/** An input as the game shows it: "W", "Left Shift", "Mouse 4". short: as it fits a key cap on the screen ("Shift", "M4"). */
export function inputName(input, short = false) {
  const m = /^Mouse([0-4])$/.exec(input); if (m) return (short ? MOUSE_SHORT : MOUSE)[m[1]];
  if (short && SHORT[input]) return SHORT[input];
  if (SIGN[input]) return SIGN[input];
  let k = /^Key([A-Z])$/.exec(input) || /^Digit(\d)$/.exec(input); if (k) return k[1];
  k = /^Numpad(.+)$/.exec(input); if (k) return `Num ${k[1].replace(/([a-z])([A-Z])/g, '$1 $2')}`;
  k = /^(.+)(Left|Right)$/.exec(input); if (k) return `${k[2]} ${k[1]}`;
  return input.replace(/([a-z])([A-Z])/g, '$1 $2');
}
/** An input inside a sentence: "the right button", "Mouse 4", "R". */
export const inputInText = (input) => (/^Mouse[0-2]$/.test(input) ? `the ${inputName(input).toLowerCase()}` : inputName(input));

/** Why an input cannot be given to an action, or null when it can. */
export function refused(input) {
  if (typeof input !== 'string' || !input || input === 'Unidentified') return 'That key sends nothing a browser can tell apart.';
  if (input === 'Escape') return 'Esc stays the browser\'s: it pauses and frees the mouse.';
  if (input === 'KeyP') return 'P stays the frame rate readout.';
  if (/^(Meta|OS)(Left|Right)$/.test(input)) return 'The system keeps that key.';
  return /^Mouse[0-4]$/.test(input) || /^[A-Z][A-Za-z0-9]{0,31}$/.test(input) ? null : 'That is not a key or a mouse button.';
}
const slots = (v) => Array.isArray(v) && v.length === 2 && v.every((x) => x === null || refused(x) === null);

export class Binds {
  /** stored: what settings.keys held. Anything that cannot be read gives that action its defaults. */
  constructor(stored) { this.load(stored); }
  load(stored) {
    const s = stored && typeof stored === 'object' && !Array.isArray(stored) ? stored : {}, own = (id) => Object.hasOwn(s, id) && slots(s[id]);
    this.map = new Map(); this.by = new Map();
    // What the player chose comes first, then the defaults of the rest, each in the list's order: an input found on two
    // actions stays with the first. So a default that arrives later (a new weapon's key) never takes a key from a choice.
    for (const pass of [true, false]) for (const [id, , def] of LIST) {
      if (own(id) !== pass) continue;
      const mine = (pass ? s[id] : def).map((x) => (x && !this.by.has(x) ? x : null));
      if (mine[0] && mine[0] === mine[1]) mine[1] = null;
      for (const x of mine) if (x) this.by.set(x, id);
      this.map.set(id, mine);
    }
    // A weapon whose default key went to a choice of the player's gets the first number key that is free.
    for (const id of WEAPON_ORDER) if (!own(id) && !this.first(id)) for (let n = 1; n <= 9; n++) if (!this.by.has(`Digit${n}`)) { this.map.get(id)[0] = `Digit${n}`; this.by.set(`Digit${n}`, id); break; }
    this.map = new Map(LIST.map(([id]) => [id, this.map.get(id)]));      // back in the list's order
  }
  /** The two slots of an action. */
  inputs(action) { return this.map.get(action) || NONE; }
  /** The action an input triggers, if any. */
  action(input) { return this.by.get(input); }
  /** The first input of an action, or null when it has none. */
  first(action) { const m = this.inputs(action); return m[0] || m[1]; }
  /** The actions that have lost every input. Not those that have none by default: the wheel does the work of Next and Previous weapon. */
  empty() { return LIST.filter(([id, , def]) => !this.first(id) && (def[0] || def[1])).map(([id]) => id); }
  /**
   * Put an input into a slot; null empties it. Returns { same: true } when that changed nothing, else { from, left }:
   * the other action the input was taken from (or null) and the input that action keeps (or null).
   */
  set(action, slot, input) {
    const mine = this.map.get(action); if (!mine || (slot !== 0 && slot !== 1) || mine[slot] === input) return { same: true };
    if (input !== null && refused(input)) return { same: true };
    let from = null, left = null;
    const had = input && this.by.get(input);
    if (had) { const o = this.map.get(had); o[o.indexOf(input)] = null; if (had !== action) { from = had; left = o[0] || o[1]; } }
    mine[slot] = input;
    this.by.clear(); for (const [id, m] of this.map) for (const x of m) if (x) this.by.set(x, id);
    return { same: false, from, left };
  }
  /** Every action back to its defaults. */
  reset() { this.load(null); }
  /** What to store: the actions that differ from their defaults, or null when none does. */
  stored() {
    const out = {}; let any = false;
    for (const [id, , def] of LIST) { const m = this.map.get(id); if (m[0] !== def[0] || m[1] !== def[1]) { out[id] = [...m]; any = true; } }
    return any ? out : null;
  }
  /** The name of an action's first input, or "no key". */
  name(action, short = false) { const i = this.first(action); return i ? inputName(i, short) : 'no key'; }
  /** A text of the game with its marks filled in: "{reload} reloads" names the player's own key. wrap: what to put around a name. */
  fill(text, wrap = (s) => s) { return String(text).replace(/\{([A-Za-z0-9]+)\}/g, (all, a) => (this.map.has(a) ? wrap(this.name(a)) : all)); }
}
const NONE = [null, null];
