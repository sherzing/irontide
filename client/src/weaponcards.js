// A weapon's card: what it is for, what it is good and bad at, and its numbers, as its sheet in shared/weapons.js has
// them (cardOf). The menu shows all six (the Weapons drawer); the training range shows the one in hand. Every text
// goes in as text. A card is for a way of shooting: the menu's are for the way the next match will have.
import { WEAPON_ORDER, cardOf } from '../../shared/weapons.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
/** The card of one weapon as an element. keyName: the key that draws it, as the player has it ("5"), or null for none. way: 'real' or 'easy'. */
export function weaponCard(key, keyName = null, way = 'real') {
  const c = cardOf(key, way), card = el('article', 'wcard'); card.dataset.weapon = key; card.dataset.way = way;
  const head = el('header'); if (keyName) head.append(el('kbd', null, keyName)); head.append(el('b', null, c.name), el('span', 'lbl', c.is));
  const words = el('div', 'words'); for (const [k, label] of [['for', 'For'], ['good', 'Good'], ['bad', 'Bad']]) { const p = el('p', k); p.append(el('i', null, label), el('span', null, c[k])); words.append(p); }
  const rows = el('dl'); for (const [label, text] of c.rows) rows.append(el('dt', null, label), el('dd', null, text));
  card.append(head, words, rows);
  return card;
}
/** All the weapons' cards into `root`, in the order of their keys. binds: the player's controls, for the key on each card. way: the way of shooting they are for. */
export function fillCards(root, binds, way = 'real') { root.replaceChildren(...WEAPON_ORDER.map((k) => weaponCard(k, binds?.first(k) ? binds.name(k, true) : null, way))); }
