// The players of this browser, in the menu: the list to pick one, add one, rename, save to a file, remove, and add
// from a file (profiles.js keeps them and says what a name may be). Every name and every line goes in as text.
// onPlayer: this tab plays as somebody else now · onList: the list or a name changed · inMenu: whether the menu is up ·
// tell(text): a line for the menu itself, for what happened while no panel was open.
import { NAME_MAX } from './profiles.js';

const FILE_MAX = 1 << 20;

export function setupPlayers({ profiles, root, onPlayer, onList, inMenu, tell }) {
  const $ = (s) => root.querySelector(s), list = $('#players'), said = $('#playerSaid'), ask = $('#playerAsk'), box = $('#playerNew'), pick = $('#playerPick');
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  let me = { id: profiles.id, name: profiles.name() }, renaming = null;
  const say = (text, bad = false) => { said.textContent = text || ''; said.classList.toggle('hidden', !text); said.classList.toggle('no', !!bad); };
  const noAsk = () => { ask.classList.add('hidden'); ask.replaceChildren(); };
  /** A question under the list. answers: [label, what it does, class]. Closing the panel answers with the last: nothing. */
  function question(text, answers) {
    const btns = el('div', 'btns');
    for (const [label, fn, cls] of answers) { const b = el('button', 'ghost' + (cls ? ' ' + cls : ''), label); b.onclick = () => { noAsk(); fn?.(); }; btns.append(b); }
    ask.replaceChildren(el('p', '', text), btns); ask.classList.remove('hidden'); say('');
  }
  const count = (n) => `${n} match${n === 1 ? '' : 'es'}`;

  function row(p) {
    const r = el('div', 'player' + (p.id === profiles.id ? ' on' : '')); r.dataset.id = p.id;
    if (renaming === p.id) {
      const i = el('input'); i.type = 'text'; i.maxLength = NAME_MAX; i.value = p.name; i.spellcheck = false; i.setAttribute('aria-label', `New name for ${p.name}`);
      const ok = el('button', 'ghost', 'Save name'), no = el('button', 'ghost', 'Cancel');
      const done = () => { const res = profiles.rename(p.id, i.value); if (res.why) return say(res.why, true); renaming = null; say(''); render(); };
      const leave = () => { renaming = null; say(''); render(); };
      ok.onclick = done; no.onclick = leave;
      i.onkeydown = (e) => { e.stopPropagation(); if (e.code === 'Enter') done(); else if (e.code === 'Escape') leave(); };
      const acts = el('div', 'acts'); acts.append(ok, no); r.append(i, acts);
      queueMicrotask(() => { i.focus(); i.select(); });
      return r;
    }
    const on = p.id === profiles.id, who = el('button', 'pick'); who.dataset.pick = p.id; who.title = on ? `${p.name} is playing` : `Play as ${p.name}`;
    who.append(el('b', '', p.name), el('span', '', `Callsign ${profiles.profile(p.id).name}`), el('i', '', on ? 'Playing' : 'Play as'));
    who.onclick = () => { if (p.id === profiles.id) return; noAsk(); if (profiles.pick(p.id)) { say(''); onPlayer(); } else say(`${p.name} is not here any more.`, true); render(); };
    const acts = el('div', 'acts'), act = (label, what, fn) => { const b = el('button', 'ghost', label); b.dataset.act = what; b.onclick = fn; acts.append(b); };
    act('Rename', 'rename', () => { noAsk(); say(''); renaming = p.id; render(); });
    act('Save to a file', 'file', () => { noAsk(); toFile(p); });
    if (profiles.list.length > 1) act('Remove', 'remove', () => question(
      `Remove ${p.name}? This player's settings and coach record (${count(profiles.matches(p.id))}) are deleted. Save them to a file first to keep them.`,
      [['Remove', () => { const res = profiles.remove(p.id); if (res.why) say(res.why, true); else { say(`${p.name} is removed.`); if (res.moved) onPlayer(); } render(); }, 'danger'], ['Keep']]));
    r.append(who, acts);
    return r;
  }
  function render() {
    profiles.listed();
    if (renaming && !profiles.has(renaming)) renaming = null;
    me = { id: profiles.id, name: profiles.name() };
    list.replaceChildren(...profiles.list.map(row));
    onList();
  }
  /** A player goes out as a file the browser downloads. */
  function toFile(p) {
    const f = profiles.file(p.id), a = el('a'); a.href = URL.createObjectURL(new Blob([f.text], { type: 'application/json' })); a.download = f.name; a.hidden = true;
    root.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);      // inside the panel: a click outside it would close it
    say(`${p.name} is saved as ${f.name}.`);
  }
  const added = (res) => { if (res.why) say(res.why, true); else { onPlayer(); say(`${profiles.name()} is added and playing.`); } render(); };
  function add() { noAsk(); const res = profiles.add(box.value); if (res.why) { say(res.why, true); render(); return; } box.value = ''; onPlayer(); say(`${profiles.name()} is added and playing.`); render(); }
  $('#playerAdd').onclick = add;
  box.onkeydown = (e) => { if (e.code === 'Enter') { e.stopPropagation(); add(); } };
  $('#playerFile').onclick = () => { noAsk(); pick.click(); };
  pick.onchange = async () => {
    const f = pick.files?.[0]; pick.value = ''; if (!f) return;                  // a closed file dialog changes nothing
    let res; try { res = f.size > FILE_MAX ? profiles.read('', f.size) : profiles.read(await f.text(), f.size); } catch { res = { why: 'That file cannot be read.' }; }
    if (res.why) return say(res.why, true);
    if (!res.here) return added(profiles.add(res.name, res.fields, res.coach));
    const name = profiles.name(res.here);
    question(`${name} is a player here already. Should the file replace ${name}'s settings and coach record?`, [
      ['Replace', () => { const r = profiles.replace(res.here, res.fields, res.coach); if (r.why) say(r.why, true); else { if (res.here === profiles.id) onPlayer(); say(`${name} has the file's settings and coach record now.`); } render(); }],
      ['Add as a new player', () => added(profiles.add(profiles.freeName(res.name), res.fields, res.coach))],
      ['Cancel'],
    ]);
  };

  /** What another tab did to the list. This tab's player removed there: the first of the list plays here, and the menu says so. */
  function seen() {
    if (!inMenu()) return;                       // in a match the player plays on; back() looks again at the menu
    const was = me.name, here = profiles.listed();
    if (!here) { profiles.fall(); onPlayer(); tell(`${was} was removed in another window. Playing as ${profiles.name()}.`); }
    render();
  }
  addEventListener('storage', (e) => { if (e.key === null || e.key === 'irontide') seen(); });
  render();
  return { render, back: seen, cancel() { renaming = null; noAsk(); say(''); } };
}
