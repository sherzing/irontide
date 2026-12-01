// The Controls panel of the menu: every action of binds.js with its two slots. A click on a slot makes it wait, and the
// next key or mouse button lands in it. Esc, a left click anywhere else, closing the panel or leaving the window end the
// wait and change nothing; a left click on the waiting slot itself assigns the left button. An input another action had
// moves here, and a line under the row says what that action is left with. "Restore defaults" asks once.
import { ACTIONS, LABEL, inputName, inputInText, refused } from './binds.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

/** root: the panel · onChange(): the bindings changed and want storing. Returns { cancel(), refresh() }. */
export function setupControls({ binds, root, onChange }) {
  const list = root.querySelector('#binds'), reset = root.querySelector('#bindReset'), askBox = root.querySelector('#bindAsk'), done = root.querySelector('#bindDone');
  const said = el('div', 'said'); said.setAttribute('role', 'status');
  const rows = new Map();      // action -> { label, slots: [button, button], clears: [button, button], last: the row's last cell }
  let wait = null;             // { action, slot }: the slot that takes the next key or button
  let skipClick = false;       // the left click that was just assigned must not also press the slot

  for (const a of ACTIONS) {
    if (!Array.isArray(a)) { list.append(el('h3', '', a.group)); continue; }
    const [id, name, , note] = a, label = el('div', 'a'), r = { label, slots: [], clears: [], last: null };
    label.append(el('span', '', name)); if (note) label.append(el('em', '', note));
    list.append(label);
    for (const s of [0, 1]) {
      const cell = el('div', 'c'), b = el('button', 'slot'), x = el('button', 'clr', '×');
      b.dataset.action = x.dataset.action = id; b.dataset.slot = x.dataset.slot = s; x.dataset.clear = '';
      x.setAttribute('aria-label', `Empty slot ${s + 1} of ${name}`);
      cell.append(b, x); list.append(cell); r.slots.push(b); r.clears.push(x); r.last = cell;
    }
    rows.set(id, r);
  }

  function refresh() {
    const lost = binds.empty();      // the actions nothing triggers any more
    for (const [id, r] of rows) {
      const m = binds.inputs(id);
      for (const s of [0, 1]) {
        const waiting = !!wait && wait.action === id && wait.slot === s, b = r.slots[s];
        b.textContent = waiting ? 'Press…' : m[s] ? inputName(m[s]) : '—';
        b.classList.toggle('wait', waiting); b.classList.toggle('none', !m[s] && !waiting);
        b.setAttribute('aria-label', `${LABEL[id]}, slot ${s + 1}: ${waiting ? 'waiting for a key or a button' : m[s] ? inputName(m[s]) : 'empty'}`);
        r.clears[s].classList.toggle('off', !m[s] || waiting);
      }
      r.label.classList.toggle('warn', lost.includes(id));
    }
  }
  const say = (action, text, kind) => { said.textContent = text; said.className = `said ${kind}`; rows.get(action).last.after(said); };
  const unsay = () => said.remove();
  const ask = (on) => { askBox.classList.toggle('hidden', !on); reset.classList.toggle('hidden', on); if (on) done.textContent = ''; };
  function cancel() { if (!wait) return; wait = null; unsay(); refresh(); }
  function begin(action, slot) {
    ask(false); done.textContent = ''; wait = { action, slot }; refresh();
    say(action, `Press the key or mouse button for ${LABEL[action]}. For the left button, click this slot again. Esc leaves it as it is.`, 'hint');
  }
  function put(action, slot, input) {
    const r = binds.set(action, slot, input); wait = null; done.textContent = '';
    if (r.same) { unsay(); refresh(); return; }      // the same again: nothing to store, nothing to say
    if (r.from) say(action, `${inputName(input)} was on ${LABEL[r.from]}. ${LABEL[r.from]} ${r.left ? `keeps ${inputInText(r.left)}` : 'has no key now'}.`, 'took'); else unsay();
    refresh(); onChange();
  }

  root.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('slot')) begin(b.dataset.action, +b.dataset.slot);
    else if ('clear' in b.dataset) put(b.dataset.action, +b.dataset.slot, null);
    else if (b === reset) { cancel(); ask(true); }
    else if (b.id === 'bindNo') ask(false);
    else if (b.id === 'bindYes') { binds.reset(); wait = null; unsay(); ask(false); done.textContent = 'Every control is back to its default.'; refresh(); onChange(); }
  });
  // While a slot waits, the next key or button is its, before the menu or the browser sees it.
  addEventListener('keydown', (e) => {
    if (!wait) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.repeat) return;
    if (e.code === 'Escape') { cancel(); return; }
    const why = refused(e.code); if (why) { say(wait.action, why, 'no'); return; }
    put(wait.action, wait.slot, e.code);
  }, true);
  addEventListener('mousedown', (e) => {
    skipClick = false;
    if (!wait) return;
    if (e.button === 0 && !e.target.closest?.('.slot.wait')) { cancel(); return; }      // a left click elsewhere ends the wait, and does what it does
    e.preventDefault(); e.stopImmediatePropagation(); skipClick = e.button === 0;
    put(wait.action, wait.slot, 'Mouse' + e.button);
  }, true);
  addEventListener('click', (e) => { if (skipClick) { skipClick = false; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  addEventListener('blur', cancel);
  document.addEventListener('visibilitychange', () => { if (document.hidden) cancel(); });

  refresh();
  return { cancel: () => { cancel(); ask(false); }, refresh };
}
