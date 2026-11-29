// The coach's face (?coach=1): its entry in the menu, the level and the line on the death screen while a session
// runs, and the report. main.js loads this file only when the address asks for the coach, so without it none of this
// is in the page.
import './coach.css';
import { Coach, SESSION, loadStore } from './coach.js';
import { rows } from './coachrules.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const WHERE = { coach: 'Coach session', solo: 'Quick match', multi: 'Multiplayer' };
const MODE = { dm: 'deathmatch', tdm: 'team deathmatch', ctf: 'capture the flag' };
const clock = (s) => `${(s / 60) | 0}:${String(Math.round(s % 60)).padStart(2, '0')}`;
const BEFORE = 5;      // the report compares with the average of this many matches before it

/** The level's course through a session as a small line: [[seconds, level], ...]. */
function levelLine(path, dur) {
  const W = 300, H = 46, lo = Math.min(...path.map((p) => p[1])) - 0.3, hi = Math.max(...path.map((p) => p[1])) + 0.3;
  const x = (t) => (t / Math.max(1, dur)) * W, y = (l) => H - ((l - lo) / (hi - lo)) * H;
  let d = `M0 ${y(path[0][1]).toFixed(1)}`;
  for (let i = 1; i < path.length; i++) d += ` H${x(path[i][0]).toFixed(1)} V${y(path[i][1]).toFixed(1)}`;      // steps: the level holds until the next kill or death
  d += ` H${W}`;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  svg.setAttribute('viewBox', `0 -2 ${W} ${H + 4}`); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `The bots' level through the session, from ${path[0][1].toFixed(1)} to ${path[path.length - 1][1].toFixed(1)}`);
  line.setAttribute('d', d); svg.append(line);
  return svg;
}

/** Sets the coach up: game.coach, the menu entry, what a session shows, the report. onTrain(): start a session. */
export function setupCoach({ game, onTrain }) {
  const coach = game.coach = new Coach(game);

  // ---- menu: a fifth mode with its options
  const mode = document.querySelector('.seg[data-opt="mode"]'), tab = el('button', '', 'Coach'); tab.dataset.v = 'coach'; mode.append(tab);
  const panel = el('div', 'hidden'); panel.dataset.mode = 'coach';
  panel.innerHTML = '<div class="row"><label>Level</label><div class="seg levels" data-opt="q.level"></div></div>'
    + '<div class="row"><label>Session</label><div class="mission" id="coachBrief"></div></div>'
    + '<div class="row"><label>Reports</label><button class="coachbtn" id="coachReports"></button></div>';
  document.querySelector('.opts').append(panel);
  const brief = panel.querySelector('#coachBrief'), reports = panel.querySelector('#coachReports');

  // ---- in a session: the level top left, and a line on the death screen
  const badge = el('div', 'hidden'); badge.id = 'coachLv'; badge.append(el('span', '', 'Coach'), el('b'));
  document.querySelector('#hud').append(badge);
  const tip = el('p', 'tip'); document.querySelector('#death').append(tip);
  coach.onLevel = (lv) => { badge.classList.toggle('hidden', lv == null); if (lv != null) badge.lastChild.textContent = `Level ${lv.toFixed(1)}`; };
  coach.onTip = (text) => { tip.textContent = text || ''; };

  // ---- the report
  const screen = el('div', 'screen hidden'); screen.id = 'coach';
  const card = el('div', 'card'); screen.append(card); document.body.append(screen);
  let shown = -1;
  const hide = () => { screen.classList.add('hidden'); shown = -1; };
  function show(i) {
    const all = (coach.store = loadStore()).sessions; if (!all.length) return;
    shown = i = Math.max(0, Math.min(all.length - 1, i == null ? all.length - 1 : i));
    const s = all[i], frag = document.createDocumentFragment();
    frag.append(el('div', 'k', `Coach · report ${i + 1} of ${all.length}`), el('h2', '', s.place));
    frag.append(el('div', 'sub', `${WHERE[s.where] || s.where}${s.where === 'coach' ? '' : ' · ' + (MODE[s.mode] || s.mode)} · ${clock(s.dur)} min · ${new Date(s.at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}`));
    const tiles = el('div', 'tiles'), tile = (label, value, note) => { const t = el('div', 'tile'); t.append(el('span', '', label), el('b', '', value)); if (note) t.append(el('i', '', note)); tiles.append(t); };
    if (s.lv0 != null) tile('Bots\' level', `${s.lv0.toFixed(1)} → ${s.lv1.toFixed(1)}`, s.lv1 > s.lv0 ? 'you pushed it up' : s.lv1 < s.lv0 ? 'it came down to you' : 'held');
    tile('Kills · deaths', `${s.k} · ${s.d}`);
    if (s.m.duel != null) tile('Fights won', `${Math.round(s.m.duel * 100)} %`, `of ${s.n.duel}`);
    if (s.m.acc != null) tile('Shots that hit', `${Math.round(s.m.acc * 100)} %`, `of ${s.n.acc}`);
    frag.append(tiles);
    if (s.path?.length > 1) { const f = el('figure', 'lvl'); f.append(levelLine(s.path, s.dur), el('figcaption', '', `The bots' level through the session: up with each kill, down with each death`)); frag.append(f); }

    frag.append(el('h3', '', 'Work on these'));
    if (s.find.length) {
      const ol = el('ol', 'find');
      for (const f of s.find) { const li = el('li'); li.append(el('b', '', f.title), el('em', '', f.cat), el('p', '', f.saw), el('p', 'do', f.todo)); ol.append(li); }
      frag.append(ol);
    } else frag.append(el('p', 'none', s.n.acc + s.n.deaths < 8 ? 'Too little happened in this match to say anything.' : 'Nothing stood out in this match.'));
    if (s.well) frag.append(el('p', 'well', `Went well: ${s.well.charAt(0).toLowerCase() + s.well.slice(1)}.`));

    // every measure: this match, the matches before it, what is good
    const prev = all.slice(Math.max(0, i - BEFORE), i), avg = {};
    for (const key of Object.keys(s.m)) { const v = prev.map((p) => p.m[key]).filter((x) => x != null); if (v.length) avg[key] = v.reduce((a, b) => a + b, 0) / v.length; }
    const before = Object.fromEntries(rows({ m: avg, n: {} }).map((r) => [r.key, r.text]));
    const list = rows(s);
    if (list.length) {
      frag.append(el('h3', '', 'The numbers'));
      const table = el('table', 'nums'), head = el('tr');
      head.append(el('th', '', ''), el('th', '', 'This match'), el('th', '', prev.length ? `${prev.length} before` : 'Before'), el('th', '', 'Good is'));
      table.append(head);
      for (const r of list) { const tr = el('tr'); tr.append(el('td', '', r.label), el('td', 'v', r.text), el('td', '', before[r.key] || '–'), el('td', 'g', r.good)); table.append(tr); }
      frag.append(table);
    }
    if (s.deaths.length) {
      frag.append(el('h3', '', 'Your deaths'));
      const ul = el('ul', 'deaths');
      for (const d of s.deaths) { const li = el('li'); li.append(el('span', '', clock(d.t)), el('p', '', d.line)); ul.append(li); }
      frag.append(ul);
    }
    const nav = el('div', 'nav'), btn = (text, fn, cls = 'coachbtn') => { const b = el('button', cls, text); b.onclick = fn; nav.append(b); return b; };
    btn('‹ Earlier', () => show(i - 1)).disabled = i === 0;
    btn('Later ›', () => show(i + 1)).disabled = i === all.length - 1;
    btn('Close', hide);
    btn('Train again', () => { hide(); onTrain(); }, 'coachbtn go');
    frag.append(nav);
    card.replaceChildren(frag); card.scrollTop = 0; screen.classList.remove('hidden');
  }
  reports.onclick = () => show();
  addEventListener('keydown', (e) => { if (e.code === 'Escape' && shown >= 0) hide(); });

  return {
    coach,
    /** The menu's texts while Coach is the mode chosen, and its own options kept current. */
    menu(levelName) {
      const lv = coach.startLevel().toFixed(1), n = (coach.store = loadStore()).sessions.length;
      brief.innerHTML = ''; brief.append(el('b', '', `${SESSION.time / 60} minutes · ${SESSION.bots} bots`), `starts at level ${lv} and follows you`);
      reports.textContent = n ? `Open the last of ${n}` : 'None yet'; reports.disabled = !n;
      return { go: 'Start training', pitch: 'Bots that get better when you do. After each death, one line on what decided it. At the end, the numbers and the three things to work on.',
        summary: ['Coach session', `${SESSION.bots} bots · level ${lv} · ${levelName}`] };
    },
    /** A session's match: call it when one starts. The level comes from the menu. */
    train() { coach.live = true; return { mode: 'dm', fill: SESSION.bots + 1, skill: coach.startLevel(), timeLimit: SESSION.time, scoreLimit: 999 }; },      // no kill limit: the time decides
    /** Back in the menu: whatever was recorded since the last start is stored, and its report opens. */
    left() { coach.finish(); if (coach.last) { coach.last = null; show(); } },
    show, hide,
  };
}
