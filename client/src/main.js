// Boot, settings, menus and the main loop.
import * as THREE from 'three';
import { Engine, QUALITY, QUALITY_ORDER, pickQuality } from './engine.js';
import { buildLevel } from './levelbuild.js';
import { lightOf } from './detail.js';
import { setAnisotropy } from './materials.js';
import { FX } from './fx.js';
import { Rain } from './rain.js';
import { G } from './globals.js';
import { GameAudio } from './audio.js';
import { ViewModel } from './viewmodel.js';
import { Characters } from './characters.js';
import { Hud } from './hud.js';
import { FlagViews } from './flags.js';
import { ChargeViews } from './charge.js';
import { NAME as SAB_NAME } from '../../shared/sabotage.js';
import { Perf, gpuName } from './perf.js';
import { Trace } from './trace.js';
import { ShotLog } from './shotlog.js';
import { Game } from './game.js';
import { LocalTransport, WsTransport } from './net.js';
import { RoomList, count } from './rooms.js';
import { setupCoach } from './coachui.js';
import { Binds } from './binds.js';
import { setupControls } from './bindui.js';
import { fillCards } from './weaponcards.js';
import { Profiles } from './profiles.js';
import { setupPlayers } from './profileui.js';
import { coachStore } from './coach.js';
import { LoadCost, costLine } from './loadcost.js';
import { LEVELS, DEFAULT_LEVEL, recommendedPlayers } from '../../shared/levels/index.js';
import { CREWS, crewsOf } from '../../shared/crews.js';
import { MAX_PLAYERS } from '../../shared/sim.js';
import { WEAPON_ORDER, wayOf } from '../../shared/weapons.js';
import { wayWords, WAY_SAYS } from './shooting.js';

const $ = (s) => document.querySelector(s);
const params = new URLSearchParams(location.search);

// ---------------------------------------------------------------- settings
// The game works with one settings object. Part of it is the machine's (graphics, the readouts, the volume, the
// server's address) and part the active player's: profiles.js says which, and stores each where it belongs.
// quality: 'auto', or a preset chosen by name (QUALITY in engine.js), which the game then never changes. auto: under
// 'auto', the preset in use and the chip it was picked for.
const profiles = new Profiles();
const settings = profiles.open();
coachStore(() => profiles.coachKey(), () => profiles.listed());      // the coach's record is the active player's
if (params.get('q')) settings.quality = params.get('q');
if (settings.quality !== 'auto' && !QUALITY[settings.quality]) settings.quality = 'auto';
if (params.get('perf')) settings.perf = params.get('perf') === '0' ? 'off' : 'on';
if (params.get('full')) settings.full = params.get('full') === '0' ? 'off' : 'on';
if (params.get('trace')) settings.trace = params.get('trace') === '0' ? 'off' : 'on';
if (LEVELS[params.get('level')] && !LEVELS[params.get('level')].training) settings.q.level = settings.m.level = params.get('level');
/** The player's crew choices as the sim takes them when they join: "blue,red,deathmatch". */
const lookString = () => [settings.look.b, settings.look.r, settings.look[settings.look.d === 'r' ? 'r' : 'b']].join(',');
// The controls (binds.js): settings.keys holds only the actions the player changed, and what cannot be read in it gives defaults.
const binds = new Binds(settings.keys);
const keepKeys = () => { const k = binds.stored(); if (k) settings.keys = k; else delete settings.keys; };
keepKeys();
const save = () => { profiles.save(settings); };
const getOpt = (path) => path.split('.').reduce((o, k) => o[k], settings);
const setOpt = (path, v) => { const ks = path.split('.'), last = ks.pop(); ks.reduce((o, k) => o[k], settings)[last] = v; if (path === 'quality' && v === 'auto') settings.auto = null; /* Auto, chosen again, picks for the chip anew */ save(); applySettings(path); if (path === 'quality' && trace.on) trace.add('setting', `graphics setting chosen in the settings: ${v === 'auto' ? `Auto, which is ${QNAME[engine.qualityName]} on this machine` : QNAME[v] || v}`, { to: v, preset: engine.qualityName }, undefined, true); if (path === 'm.server') rooms.moved(); else if (path === 'mode' && v === 'multi') rooms.ask(); refreshUI(); if (path === 'name') players.render(); /* the list of players shows each one's callsign */ if (path.startsWith('look.')) showCrew(path === 'look.d' ? settings.look[v] : v); if (inMenu && ['mode', 'q.level', 'm.level', 'm.mode'].includes(path)) showLevel(menuLevel()); };

// ---------------------------------------------------------------- engine + world
const QNAME = { uhd770: 'UHD 770', low: 'Low', medium: 'Medium', high: 'High', ultra: 'Ultra', sharp: 'Sharp' };
const chip = { name: '', picked: false };      // the graphics chip as the browser names it (?gpu=<name> pretends another), and whether Auto has just picked for it
/** The preset in use: the one chosen by name, or under Auto the one picked for this chip, stepped down since if it did not hold. */
function quality() {
  if (settings.quality !== 'auto') return settings.quality;
  if (settings.auto?.gpu !== chip.name || !QUALITY[settings.auto.q]) { settings.auto = { gpu: chip.name, q: pickQuality(chip.name) }; chip.picked = true; }
  return settings.auto.q;
}
const engine = new Engine($('#c'), (gl) => { chip.name = params.get('gpu') ?? gpuName(gl); return quality(); });
setAnisotropy(engine.q.aniso);
const audio = new GameAudio(); audio.volume = settings.volume / 100;
const fx = new FX(engine);
const rain = new Rain(engine);
engine.dynamic = settings.dynres !== 'off' && params.get('dr') !== '0';
const vm = new ViewModel(engine, fx);
const chars = new Characters(engine);
const hud = new Hud(); hud.binds = binds;
const flags = new FlagViews(engine);
const charge = new ChargeViews(engine);
const perf = new Perf($('#perf'), engine); perf.show(settings.perf === 'on');
const loaded = new Map();
let current = null;
const kit = Promise.all([chars.load(), vm.load()]).then(() => { vm.root.visible = false; });      // loads beside the first level
const progress = (p, msg) => { $('#loading .bar i').style.width = Math.round(p * 100) + '%'; if (msg) $('#loadmsg').textContent = msg; };

let inMenu = true, menuT = 0;
let loading = Promise.resolve();
const cost = new LoadCost(), loads = [];        // what each load cost (loadcost.js); the last one is shown in the menu's corner and on the pause screen
let opened = false;                             // the page has loaded its first level: that load counts from when the page was asked for
/** A load ended: its cost is kept, shown, and with the trace on written to the server's log. began, builtAt: the page's clock when the load began and when the level stood. */
function tellLoad(level, kind, began, builtAt, failed) {
  const end = performance.now(), from = kind === 'page' ? 0 : began;
  const frames = failed ? 0 : performance.getEntriesByType('measure').filter((m) => m.name === 'first frames' && m.startTime >= began).pop()?.duration || 0;
  const load = { level: level.id, name: level.name, kind, failed, seconds: (end - from) / 1000, at: end, quality: engine.qualityName, ...cost.between(from, end, kind === 'page'),
    parts: failed ? null : { code: kind === 'page' ? began / 1000 : 0, level: (builtAt - began) / 1000, card: Math.max(0, end - builtAt - frames) / 1000, frames: frames / 1000 } };
  load.text = costLine(load);
  loads.push(load); if (loads.length > 40) loads.shift();
  for (const el of document.querySelectorAll('[data-load]')) el.textContent = load.text;
  trace.load(load);
}
/** Loads a level (one at a time) and makes it the one on screen. */
const ensureLevel = (id) => (loading = loading.catch(() => {}).then(() => loadLevel(id)));
let loadingNow = 0;      // levels being loaded: their work holds frames back, and the frame-rate governor learns nothing from those (loop)
async function loadLevel(id) {
  const level = LEVELS[id] || LEVELS[DEFAULT_LEVEL];
  if (current?.level === level) return current;
  loadingNow++;
  try { return await loadLevelNow(level); } finally { loadingNow--; }
}
async function loadLevelNow(level) {
  const began = performance.now(), kind = !opened ? 'page' : loaded.has(level.id) ? 'return' : 'level';
  let builtAt = began; opened = true;
  $('#loading').classList.remove('hidden'); progress(0.05, 'Loading ' + level.name);
  try {
    const left = current?.built;
    if (current) { engine.scene.remove(current.built.root); current.built.deactivate(); }
    let built = loaded.get(level.id);
    const sky = engine.loadEnvironment(lightOf(level), level.bounds);        // the sky downloads while the level is built
    if (built) { engine.scene.add(built.root); built.activate(); }
    else [built] = await Promise.all([buildLevel(level, engine, (p) => progress(0.05 + p * 0.85)), sky]);
    await sky; await kit; progress(0.92);                                // the weapons and soldiers are in the scene before its shaders are compiled
    builtAt = performance.now();
    left?.free();                                                        // what only the level left behind drew leaves the graphics card
    loaded.set(level.id, built);
    current = { level, built };
    audio.setWeather(level.env.weather?.rain || 0); audio.setAir(level.env.air);
    const b = level.bounds, s0 = level.shots?.[0];                                       // warm up behind the loading screen
    await engine.precompile(s0 ? s0.from : [(b.minX + b.maxX) / 2, 30, b.maxZ], s0 ? s0.look : [(b.minX + b.maxX) / 2, 0, (b.minZ + b.maxZ) / 2]);
    engine.settle(1.5);                                                  // the governor does not count the first frames of a level
  } catch (err) {
    current?.built.free(); current = null;                               // no level is on screen now: the next one asked for is loaded, the one before too
    tellLoad(level, kind, began, builtAt, true); throw err;
  }
  $('#loading').classList.add('hidden');
  tellLoad(level, kind, began, builtAt, false);
  return current;
}

const game = new Game({ engine, fx, audio, vm, hud, chars, flags, charge, settings, binds, ensureLevel });
// The pause trace (trace.js): laps through each frame, and what it caught goes to the server's log.
const trace = game.trace = new Trace(engine, () => ({ level: game.level?.id, mode: game.mode, way: game.way, online: !!(game.net && !game.net.local), ping: game.net?.ping, kept: loaded.size, match: game.net, at: game.active ? game.shots.place() : '' })); trace.show(settings.trace === 'on');
game.shots = new ShotLog(game, trace); trace.onRate = () => game.shots.tally();      // the trace's record of the player's shots (shotlog.js)
// A lost WebGL context leaves a still picture while the match goes on: stop it and say what to do.
engine.canvas.addEventListener('webglcontextlost', () => toMenu('The browser lost the graphics card (WebGL context lost). Reload the page (F5) to play on.'));
game.onKicked = (why) => toMenu(why);
// The coach: a training mode in the menu, and the reports on a trained player's other matches. ?coach=1 opens the
// menu on it.
const coachUi = setupCoach({ game, onTrain: () => startCoach() });
coachUi.coach.onEnd = (rec) => { if (rec?.where === 'coach') setTimeout(() => { if (game.active && game.ended) toMenu(); }, 900); };
if (params.get('coach') && params.get('coach') !== '0') settings.mode = 'coach';

/** A line across the top of the screen for a few seconds: what the game changed by itself. */
const noteEl = document.createElement('div'); noteEl.id = 'notice'; noteEl.className = 'hidden'; document.body.appendChild(noteEl);
let noteT = 0;
function notice(text) { noteEl.textContent = text; noteEl.classList.remove('hidden'); clearTimeout(noteT); noteT = setTimeout(() => noteEl.classList.add('hidden'), 9000); }
const said = (q) => `Graphics set to ${QNAME[q]} for this machine. Change it in Settings.`;
// Under Auto, a machine that cannot hold its frame rate at the smallest size of a setting gets the next setting down,
// is told once, and starts on it from then on. A setting chosen by name stays.
engine.onStruggle = () => {
  const at = QUALITY_ORDER.indexOf(engine.qualityName);
  if (settings.quality !== 'auto' || at <= 0) return;
  const from = engine.qualityName, to = QUALITY_ORDER[at - 1];
  settings.auto = { gpu: chip.name, q: to }; save(); applySettings('quality'); refreshUI(); notice(said(to));
  if (trace.on) trace.add('setting', `Auto: ${from} did not hold the frame rate at its smallest size, now ${to}`, { from, to }, undefined, true);
};
// Each change of the drawn size, and of the beat the governor holds, goes to the trace: a log then says when a picture went softer, and why.
// The menu's backdrop has a size of its own (Engine.book), and its lines say that it is the menu's.
engine.onGovern = (text, data) => { if (trace.on) trace.add('size', inMenu ? `behind the menu, ${text}` : text, { ...data, menu: inMenu }, undefined, true); };

function applySettings(path) {
  if (!path || path === 'quality') { const q = quality(); if (engine.qualityName !== q) { engine.setQuality(q); setAnisotropy(engine.q.aniso); rain.build(); current?.built.quality(); } }
  if (!path || path === 'dynres') { engine.dynamic = settings.dynres !== 'off' && params.get('dr') !== '0'; if (!engine.dynamic && engine.dyn !== 1) { engine.dyn = 1; engine.fit(); } }
  if (!path || path === 'volume') audio.setVolume(settings.volume / 100);
  if (!path || path === 'perf') perf.show(settings.perf === 'on');
  if (!path || path === 'trace') trace.show(settings.trace === 'on');
  if (path === 'full' && settings.full === 'off') leaveFull();
}

// ---------------------------------------------------------------- menu wiring
const PLAYABLE = Object.values(LEVELS).filter((l) => !l.training);      // a training level is reached through Training, not picked for a match
const CAMPAIGN_LEVEL = PLAYABLE.find((l) => l.campaign).id, camp = LEVELS[CAMPAIGN_LEVEL].campaign;
const RANGE_LEVEL = Object.values(LEVELS).find((l) => l.training).id, course = LEVELS[RANGE_LEVEL].campaign;
/** The level the current menu choices lead to; it is the one shown behind the menu. */
const menuLevel = () => (settings.mode === 'range' ? RANGE_LEVEL : settings.mode === 'quick' || settings.mode === 'coach' ? settings.q.level : settings.mode === 'multi' && settings.m.mode !== 'campaign' ? settings.m.level : CAMPAIGN_LEVEL);
const showLevel = (id) => { if (current?.level.id !== id) { menuT = 0; ensureLevel(id).catch((e) => menuMsg(e.message || String(e))); } };
const SKILL = { easy: 'Recruit', normal: 'Regular', hard: 'Veteran' };
const GO = { range: 'To the range', quick: 'Drop in', campaign: 'Start mission', multi: 'Join room', coach: 'Start training' };
const MATCH = { dm: 'deathmatch', tdm: 'team deathmatch', ctf: 'capture the flag', sab: SAB_NAME.toLowerCase(), campaign: 'co-op' };
// the one mode whose name may change is written into the menu from where it is kept (shared/sabotage.js)
for (const b of document.querySelectorAll('[data-name="sab"]')) b.textContent = SAB_NAME;
for (const b of document.querySelectorAll('[data-short="sab"]')) b.textContent = SAB_NAME.slice(0, 3).toUpperCase();
/** The multiplayer server: this host, or the one the menu names. A named one is asked without TLS. */
function serverAddr() {
  const named = settings.m.server.trim().replace(/^(https?|wss?):\/\//, '').replace(/\/+$/, '');
  return { host: named || location.host, ws: `${!named && location.protocol === 'https:' ? 'wss' : 'ws'}://${named || location.host}`, http: named ? `http://${named}` : '' };
}
// the open rooms of that server, drawn beside the Multiplayer options; a click on one joins it
const rooms = new RoomList({ panel: $('#rooms'), url: () => serverAddr().http + '/status', watching: () => inMenu,
  onJoin: (room) => { setOpt('m.room', room); startMulti(); }, onChange: () => refreshUI() });
/** The way of shooting the menu speaks of: the open room's own, else the switch's; Training and the Coach are real. */
const menuWay = () => { const open = settings.mode === 'multi' ? rooms.get(settings.m.room || 'public') : null; return settings.mode === 'range' || settings.mode === 'coach' ? 'real' : wayOf(open ? open.aim : settings.shooting); };
let cardsWay = null;      // the way of shooting the Weapons drawer's cards were last drawn for
/** The Weapons drawer: a card for each weapon and the line under the heading, for the way of shooting the next match has. */
const showCards = () => { cardsWay = menuWay(); fillCards($('#weaponCards'), binds, cardsWay); $('#weaponsSub').textContent = WAY_SAYS[cardsWay]; };
// the sliders go up to the game's cap; the band on each marks the size the level suits
const SIZE = { 'q.bots': { max: MAX_PLAYERS - 1, others: 1 }, 'm.fill': { max: MAX_PLAYERS, others: 0 } };
for (const [opt, o] of Object.entries(SIZE)) document.querySelector(`input[data-opt="${opt}"]`).max = o.max;
function refreshUI() {
  for (const seg of document.querySelectorAll('.seg[data-opt]')) for (const b of seg.children) b.classList.toggle('on', String(getOpt(seg.dataset.opt)) === b.dataset.v);
  for (const i of document.querySelectorAll('input[data-opt]')) {
    if (i.type === 'checkbox') { i.checked = getOpt(i.dataset.opt) === 'on'; continue; }      // an option that is off or on
    if (document.activeElement !== i) i.value = getOpt(i.dataset.opt);
    if (i.type === 'range') i.style.setProperty('--fill', ((i.value - i.min) / (i.max - i.min)) * 100 + '%');
  }
  for (const v of document.querySelectorAll('[data-val]')) v.textContent = getOpt(v.dataset.val);
  for (const a of document.querySelectorAll('[data-auto]')) a.textContent = settings.quality === 'auto' ? QNAME[engine.qualityName] : '';      // what Auto stands for on this machine
  for (const g of document.querySelectorAll('[data-mode]')) g.classList.toggle('hidden', g.dataset.mode !== settings.mode);
  // a row only one choice has (the round's time, in Sabotage), or all but one (dangerous goods: not co-op); with `&` every condition must hold (One life's round time: team deathmatch, and the setting on)
  for (const g of document.querySelectorAll('[data-if]')) g.classList.toggle('hidden', !g.dataset.if.split('&').every((c) => { const not = c.includes('!='), [path, v] = c.split(not ? '!=' : '='); return (String(getOpt(path)) === v) !== not; }));
  const q = settings.q, m = settings.m, mode = settings.mode;
  const open = mode === 'multi' ? rooms.get(m.room || 'public') : null;      // the room the Join button leads to, when it is open already: its match is set
  const lvl = LEVELS[menuLevel()], rec = recommendedPlayers(lvl);
  const players = mode === 'multi' ? m.fill : q.bots + 1, crowded = (mode === 'quick' || (mode === 'multi' && !open)) && players > rec.max;
  for (const [opt, o] of Object.entries(SIZE)) {
    const i = document.querySelector(`input[data-opt="${opt}"]`), r = recommendedPlayers(LEVELS[opt === 'q.bots' ? q.level : m.level]);
    const at = (n) => Math.max(0, Math.min(100, ((n - o.others - i.min) / (i.max - i.min)) * 100)) + '%';
    i.style.setProperty('--rec0', at(r.min)); i.style.setProperty('--rec1', at(r.max)); i.closest('.rng').classList.toggle('over', +i.value + o.others > r.max);
  }
  $('#tbLevel').textContent = lvl.name; $('#tbBlurb').textContent = [lvl.blurb, mode === 'range' ? '' : `${rec.min}–${rec.max} players`].filter(Boolean).join(' · ');
  $('#kOp').textContent = mode === 'range' ? 'Training' : 'Operation ' + camp.title; $('#kSite').textContent = lvl.name + ' sector';
  $('#goLabel').textContent = mode === 'multi' && rooms.heard && !open ? 'Open room' : GO[mode];
  const co = mode === 'coach' ? coachUi.menu(lvl.name) : null;
  $('#pitch').textContent = co ? co.pitch : mode === 'range' ? course.brief : mode === 'campaign' ? camp.brief
    : mode === 'multi' ? `Up to ${MAX_PLAYERS} players share a room. Empty slots are held by bots until someone takes them.`
    : lvl.pitch || `Live rounds on ${lvl.name}. Set the opposition and drop in.`;
  const txt = (t) => String(t).replace(/[&<>]/g, ''), b = (t) => `<b>${txt(t)}</b>`;
  $('#summary').innerHTML = co ? `${b(co.summary[0])} · ${txt(co.summary[1])}` : mode === 'range' ? `${b('Target practice')} · solo · nobody shoots back`
    : mode === 'campaign' ? `${b(camp.stages.length + ' objectives')} · solo · ${SKILL[settings.c.skill]} opposition`
    : open ? `Room ${b(open.room)} · ${MATCH[open.mode]} on ${txt(LEVELS[open.level]?.name || open.level)}${open.oneLife ? ' · One life' : ''}${open.goods ? ' · dangerous goods' : ''} · ${open.players} playing`
    : mode === 'multi' ? `Room ${b(m.room || 'public')} · ${rooms.heard ? 'new' : 'if new'} · ${MATCH[m.mode]} on ${lvl.name}${m.mode === 'sab' ? ` · rounds of ${m.round / 60}:00` : ''}${m.mode === 'tdm' && m.onelife === 'on' ? ` · One life, rounds of ${m.lifeRound / 60}:00` : ''}${m.mode !== 'campaign' && m.goods === 'on' ? ' · dangerous goods' : ''}${m.mode === 'campaign' ? '' : ` · filled to ${m.fill}`}`
    : `${b({ tdm: 'Team deathmatch', ctf: 'Capture the flag', sab: SAB_NAME }[q.mode] || 'Deathmatch')}${q.mode === 'sab' ? ` · rounds of ${q.round / 60}:00` : ''}${q.mode === 'tdm' && q.onelife === 'on' ? ` · One life, rounds of ${q.lifeRound / 60}:00` : ''} · ${q.bots} bot${q.bots === 1 ? '' : 's'} · ${SKILL[q.skill]} · ${lvl.name}${q.goods === 'on' ? ' · dangerous goods' : ''}`;
  if (open ? open.ff : mode === 'multi' ? ffTicked(m) : mode === 'quick' && ffTicked(q)) $('#summary').insertAdjacentText('beforeend', ' · friendly fire');      // an open room: what it was opened with
  // the way of shooting the match will have: the switch's, or the open room's own (a server of an older build says nothing: real). Training and the Coach are real always and say nothing
  if (!co && mode !== 'range') $('#summary').insertAdjacentHTML('beforeend', ` · ${wayWords(menuWay())}`);
  if (cardsWay && cardsWay !== menuWay() && $('#drawer-weapons').classList.contains('open')) showCards();      // the switch was moved with the cards on screen
  $('#shootSeg').classList.toggle('kept', !!open);       // the room is open: it keeps the way it was opened with, whatever the switch says
  rooms.mark(m.room || 'public'); $('#multiOpts').classList.toggle('joining', !!open); $('#roomsHost').textContent = serverAddr().host;
  $('#whoName').textContent = profiles.name();
  $('#playing').textContent = rooms.playing || ''; $('#playing').title = rooms.playing ? `${count(rooms.playing, 'player')} in open rooms` : '';
  if (crowded) $('#summary').insertAdjacentHTML('beforeend', `<span class="warn">Crowded · ${lvl.name} plays best with ${rec.min}–${rec.max} players</span>`);
}
const menuMsg = (text, info = false) => { const el = $('#menuMsg'); el.textContent = text || ''; el.classList.toggle('info', info); };
// the Crew drawer: one soldier on a turntable, wearing the crew last picked
let crewView = null, crewShown = null;
function showCrew(id) {
  crewShown = id; crewView ||= chars.preview($('#crewCanvas')); crewView.show(id);
  const c = CREWS[id]; $('#crewName').textContent = c.name; $('#crewSide').textContent = c.side === 1 ? 'BLUE side' : 'RED side'; $('#crewBlurb').textContent = c.blurb;
}
// The Controls panel (bindui.js), and the places of the menu that name a key.
const kbd = (a) => `<kbd>${(binds.first(a) ? binds.name(a, true) : '–').replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`)}</kbd>`;
function showKeys() {
  const one = (keys, what) => `<span>${keys}<em>${what}</em></span>`, plain = WEAPON_ORDER.every((k, i) => binds.first(k) === `Digit${i + 1}`);
  $('#legend').innerHTML = [
    [one(['forward', 'left', 'back', 'right'].map(kbd).join(''), 'Move'), one('<kbd>Mouse</kbd>', 'Look'), one(kbd('fire'), 'Fire'), one(kbd('aim'), 'Aim'), one(kbd('reload'), 'Reload'), one(kbd('mode'), 'Fire mode')],
    [one(plain ? `<kbd>1</kbd>–<kbd>${WEAPON_ORDER.length}</kbd>` : WEAPON_ORDER.map(kbd).join(''), 'Weapons'), one(kbd('use'), 'Interact'), one(kbd('jump'), 'Jump'), one(kbd('sprint'), 'Sprint'), one(kbd('crouch'), 'Crouch')],
    [one(kbd('leanL') + kbd('leanR'), 'Lean'), one(`${kbd('sprint')}+${kbd('crouch')}`, 'Slide'), one(kbd('scores'), 'Scores'), one(kbd('chat'), 'Chat'), one('<kbd>Esc</kbd>', 'Pause')],
  ].map((r) => `<div>${r.join('')}</div>`).join('');
  $('#controlsBtn').classList.toggle('warn', binds.empty().length > 0);      // an action has lost every key
}
const controls = setupControls({ binds, root: $('#drawer-controls'), onChange: () => { keepKeys(); save(); showKeys(); } });
showKeys();
// To a browser a side button means "back" and the wheel's click a scroll mode. Neither in a match, and not while the Controls panel is there to take them.
{ const kept = (e) => { if ((e.button === 1 || e.button > 2) && (game.active || $('#drawer-controls').classList.contains('open'))) e.preventDefault(); };
  for (const t of ['mousedown', 'mouseup', 'auxclick']) addEventListener(t, kept, true); }
// The players of this browser (profiles.js, profileui.js). Another player picked: every panel shows theirs at once.
function playAs() {
  profiles.into(settings); binds.load(settings.keys); keepKeys();
  crewShown = null; controls.refresh(); showKeys(); refreshUI(); showLevel(menuLevel());
}
const players = setupPlayers({ profiles, root: $('#drawer-players'), onPlayer: playAs, onList: () => { $('#whoName').textContent = profiles.name(); }, inMenu: () => inMenu, tell: (text) => menuMsg(text, true) });
function openDrawer(id) {
  controls.cancel(); players.cancel();
  if (id === 'players') players.render();
  if (id === 'weapons') showCards();                              // each time: the key on a card is the player's own, and the cards are for the way the next match is played
  for (const d of document.querySelectorAll('.drawer')) d.classList.toggle('open', d.id === 'drawer-' + id && !d.classList.contains('open'));
  if ($('#drawer-crew').classList.contains('open') && !crewShown) showCrew(settings.look[settings.look.d === 'r' ? 'r' : 'b']);
  $('#menu').classList.toggle('drawer-open', !!document.querySelector('.drawer.open'));
}
for (const el of document.querySelectorAll('.levels')) el.innerHTML = PLAYABLE.map((l) => `<button data-v="${l.id}">${l.name}</button>`).join('');
for (const el of document.querySelectorAll('.crews')) el.innerHTML = crewsOf(+el.dataset.side).map((id) => `<button data-v="${id}">${CREWS[id].name}</button>`).join('');
$('#rangeBrief').innerHTML = `<b>${course.title}</b>${course.stages.length - 1} steps, then free practice · ${LEVELS[RANGE_LEVEL].name}`;
$('#brief').innerHTML = `<b>${camp.title}</b>${camp.stages.length} objectives · ${LEVELS[CAMPAIGN_LEVEL].name}`;
document.addEventListener('click', (e) => {
  const b = e.target.closest('button'), inDrawer = e.composedPath().some((n) => n.classList?.contains('drawer'));      // the path as it was at the click: a panel may have redrawn the button away since
  if (!b) { if (!inDrawer) openDrawer(null); return; }
  audio.start(); audio.ui('click');
  const seg = b.closest('.seg[data-opt]'); if (seg) setOpt(seg.dataset.opt, b.dataset.v);
  if (b.dataset.drawer) openDrawer(b.dataset.drawer);
  else if ('close' in b.dataset || !inDrawer) openDrawer(null);
});
document.addEventListener('input', (e) => { const i = e.target; if (i.dataset?.opt) setOpt(i.dataset.opt, i.type === 'range' ? +i.value : i.type === 'checkbox' ? (i.checked ? 'on' : 'off') : i.value); });

// Full screen in a match (the setting of that name). A browser keeps some keys from a page in a window: on Linux and
// Windows Ctrl+W closes its tab, and Ctrl is crouch and W forward. In full screen a Chromium browser shows the page
// those keys first, and the game keeps what is pressed with Ctrl (Game.bindInput). A browser grants full screen only
// from a click or a key, so it is asked for where a match is started, taken up again or gone on with. Esc leaves it
// together with the mouse; Resume takes both again. On the menu the window is a window.
let fullOurs = false;
function enterFull() {
  const el = document.documentElement;
  if (settings.full !== 'on' || document.fullscreenElement || !el.requestFullscreen) return;
  fullOurs = true;
  Promise.resolve(el.requestFullscreen({ navigationUI: 'hide' })).catch(() => { fullOurs = false; });      // refused without a click: the match is played in the window
}
function leaveFull() {
  if (fullOurs && document.fullscreenElement) Promise.resolve(document.exitFullscreen()).catch(() => {});
  fullOurs = false;
}
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) fullOurs = false; });
engine.canvas.addEventListener('mousedown', () => { if (game.active && !game.paused) enterFull(); }, true);      // the click that takes the mouse
function toMenu(msg) {
  leaveFull();
  game.stop(); inMenu = true; $('#menu').classList.remove('hidden'); $('#pause').classList.add('hidden');
  engine.camera.fov = 55; engine.camera.updateProjectionMatrix();
  menuMsg(msg || '');
  players.back();                               // this tab's player may have been removed in another one meanwhile
  showLevel(menuLevel());
  rooms.ask();
  coachUi.left(); refreshUI();
}
async function play(makeTransport) {
  enterFull();                                  // first, while the click that started this still counts
  audio.start();
  coachUi.coach.last = null;
  try {
    const t = await makeTransport();
    inMenu = false; $('#menu').classList.add('hidden'); $('#pause').classList.add('hidden'); openDrawer(null); menuMsg('');
    await game.start(t, settings.name);
    engine.settle(2);
    t.onClose = (why) => toMenu(why);
    engine.canvas.requestPointerLock?.()?.catch?.(() => {});
  } catch (err) { toMenu(err.message || String(err)); }
}
// The way of shooting of the match about to start (docs/sdlc/shooting-choice/spec.md): 'real' or 'easy', as the switch
// "Shooting" stands. A scripted start (`?auto=`) is real unless `&aim=easy` stands beside it, whatever the switch says:
// a script says what it measures. Training and the Coach teach the real way and say so themselves.
const aimAsked = () => wayOf(params.get('auto') ? params.get('aim') : settings.shooting);
const playLocal = (opts) => play(async () => new LocalTransport({ aim: aimAsked(), ...opts }, settings.name, lookString()));
// Dangerous goods (shared/goods.js): the checkbox of a quick match, or of a new room; `&goods=1` beside `?auto=` says it for a scripted start.
const goodsAsked = (o) => (params.get('auto') && params.has('goods') ? params.get('goods') === '1' : o.goods === 'on');
// Friendly fire (shared/friendly.js): the checkbox of a quick match, or of a new room, unticked until a player ticks it. It
// shows for Team deathmatch and Sabotage and counts only where it shows. A scripted start has it only with `&ff=1`.
function ffTicked(o) { return o.ff === 'on' && (o.mode === 'tdm' || o.mode === 'sab'); }
const ffAsked = (o) => (params.get('auto') ? params.get('ff') === '1' : ffTicked(o));
// One life (shared/onelife.js): team deathmatch in rounds. The checkbox of a quick match, or of a new room; `&onelife=1` beside `?auto=tdm` says it for a scripted start.
const oneLifeAsked = (o) => o.mode === 'tdm' && (params.get('auto') && params.has('onelife') ? params.get('onelife') === '1' : o.onelife === 'on');
const startQuick = () => { const one = oneLifeAsked(settings.q); playLocal({ mode: settings.q.mode, level: settings.q.level, fill: settings.q.bots + 1, skill: settings.q.skill, round: one ? +settings.q.lifeRound : +settings.q.round, goods: goodsAsked(settings.q), ff: ffAsked(settings.q), oneLife: one }); };
const startCampaign = () => playLocal({ mode: 'campaign', level: CAMPAIGN_LEVEL, skill: settings.c.skill });
const startRange = () => playLocal({ mode: 'campaign', level: RANGE_LEVEL, aim: 'real' });
const startCoach = () => playLocal({ level: settings.q.level, ...coachUi.train(), aim: 'real' });
const startMulti = () => { menuMsg('Connecting…', true); play(async () => {
  const q = new URLSearchParams({ name: settings.name, room: settings.m.room || 'public', mode: settings.m.mode, fill: settings.m.fill, level: settings.m.level, look: lookString() });
  if (settings.m.mode === 'sab') q.set('round', settings.m.round);      // the round's time, for a room that is new
  if (oneLifeAsked(settings.m)) { q.set('onelife', 1); q.set('round', settings.m.lifeRound); }      // One life and its round's time, likewise
  if (goodsAsked(settings.m)) q.set('goods', 1);                       // and dangerous goods; a room that is open keeps what it was opened with
  if (ffAsked(settings.m)) q.set('ff', 1);                             // and friendly fire, likewise
  if (aimAsked() === 'easy') q.set('aim', 'easy');                     // the way of shooting, for a room that is new; one that is open keeps its own
  game.wayAsked = aimAsked();                                          // and what was asked, so that the player is told when the room is played the other way
  const t = new WsTransport(`${serverAddr().ws}/ws?${q}`); await t.ready; return t;
}); };
$('#go').onclick = () => ({ range: startRange, quick: startQuick, campaign: startCampaign, multi: startMulti, coach: startCoach })[settings.mode]();
$('#resume').onclick = () => { enterFull(); $('#pause').classList.add('hidden'); game.setPaused(false); engine.canvas.requestPointerLock?.()?.catch?.(() => {}); };
$('#quit').onclick = () => toMenu();
document.addEventListener('pointerlockchange', () => {
  if (!game.active || game.chatting) return;
  if (!document.pointerLockElement) { trace.paused(); game.setPaused(true); $('#pause').classList.remove('hidden'); }
});
// Ctrl is crouch, and on Linux and Windows Ctrl+W closes a tab, Ctrl+Shift+W the window and Ctrl+Shift+Q the browser:
// keys a page in a window is never shown, so it cannot keep them for the game. While a match is on, the browser is
// therefore made to ask before the page goes. On the menu and once a match is over it goes without a question.
addEventListener('beforeunload', (e) => {
  if (!game.active || inMenu || game.ended) return;
  trace.leaving();
  e.preventDefault(); e.returnValue = '';
});
addEventListener('keydown', (e) => {
  if (e.code === 'Escape' && game.active && game.ended && game.mode === 'campaign') toMenu();
  else if (e.code === 'Escape' && inMenu) openDrawer(null);
  else if (e.code === 'Enter' && inMenu && e.target.matches?.('.hero input[type=text]')) { e.target.blur(); $('#go').click(); }
  if (e.code === 'KeyP' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.matches?.('input')) setOpt('perf', settings.perf === 'on' ? 'off' : 'on');      // not while typing a callsign or a chat line
});

// ---------------------------------------------------------------- boot
progress(0.02, 'Loading assets');
await ensureLevel(menuLevel());
refreshUI();
$('#menu').classList.remove('hidden');
if (chip.picked) { save(); if (engine.qualityName !== 'high') notice(said(engine.qualityName)); }      // said once: the next start finds the pick stored
rooms.ask();
engine.camera.fov = 55; engine.camera.updateProjectionMatrix();

const clock = new THREE.Clock();
let frames = 0, fpsT = 0, fps = 0;
const _from = new THREE.Vector3(), _to = new THREE.Vector3();
/** Menu backdrop: slow dolly shots defined by the level (env.shots), or a fallback orbit. */
function menuCamera(dt) {
  menuT += dt;
  const level = current.level, shots = level.shots, cam = engine.camera;
  if (shots?.length) {
    const total = shots.reduce((n, s) => n + s.dur, 0); let t = menuT % total, i = 0;
    while (t >= shots[i].dur) { t -= shots[i].dur; i++; }
    const s = shots[i], k = t / s.dur, e = k * k * (3 - 2 * k) * 0.6 + k * 0.4;
    cam.position.copy(_from.fromArray(s.from)).lerp(_to.fromArray(s.to), e);
    cam.lookAt(_from.fromArray(s.look).lerp(_to.fromArray(s.lookTo || s.look), e));
    if (cam.fov !== (s.fov || 55)) { cam.fov = s.fov || 55; cam.updateProjectionMatrix(); }
    engine.fade = Math.min(1, t / 0.9, (s.dur - t) / 0.9);            // dip to black across each cut
  } else {
    const b = level.bounds, cx = (b.minX + b.maxX) / 2, cz = (b.minZ + Math.min(b.maxZ, b.minZ + 52)) / 2, a = menuT * 0.035 + 2.2;
    cam.position.set(cx + Math.cos(a) * 30, 5.5 + Math.sin(menuT * 0.11) * 1.2, cz + Math.sin(a) * 24); cam.lookAt(cx + 4, 2.2, cz);
  }
  cam.rotation.order = 'YXZ';
}
function loop(now) {
  engine.began = performance.now();                     // the page's turn at this frame starts here (the governor's `work`)
  const dt = Math.min(clock.getDelta(), 0.1);
  trace.frame(now, game.active && game.way != null && !inMenu && !game.paused);      // way: the match's greeting is here, so the trace's opening line can name its way of shooting
  perf.frame(now);
  frames++; fpsT += dt; if (fpsT >= 0.5) { fps = Math.round(frames / fpsT); frames = 0; fpsT = 0; hud.netstat(`${fps} fps${game.net && !game.net.local ? ` · ${game.net.ping} ms` : ''} · ${engine.qualityName}${engine.dyn < 0.99 ? ` · ${Math.round(engine.dyn * 100)}% res` : ''}`); }
  if (inMenu && current) menuCamera(dt); else { engine.fade = 1; game.frame(dt); }
  trace.lap('game');
  if (inMenu && crewView && $('#drawer-crew').classList.contains('open')) crewView.frame(dt);
  current?.built.update(engine.time);
  fx.update(dt, engine.camera);
  rain.update(dt, engine.camera);
  if (current) { const c = engine.camera.position, sh = current.built.cover.at(c.x, c.z) > c.y + 0.5 ? 1 : 0; audio.setShelter(sh, dt); engine.shelter += (sh - engine.shelter) * Math.min(1, dt * 2); }
  trace.lap('effects');
  engine.book(inMenu ? 'menu' : 'match');               // the menu's backdrop and a match are governed apart: what holds the menu's frames back says nothing of a match
  engine.watching = !loadingNow && !(game.active && game.paused);      // under the pause screen and while a level loads the governor learns nothing: those frames are not the match's
  engine.render(dt, now);
  trace.lap('drawing');
  window.__frames = (window.__frames || 0) + 1;
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

// debugging / automated tests
// Which build this is, in the menu's corner: the server that served the page says (GET /version). A bench without a
// server says nothing, and the corner stays empty.
fetch('/version').then((r) => (r.ok ? r.json() : null)).then((b) => {
  const id = String(b?.commit || b?.version || '').slice(0, 16), at = Date.parse(b?.built);
  if (id) $('#buildTag').textContent = `Build ${id}${Number.isFinite(at) ? ` · ${new Date(at).toISOString().slice(0, 16).replace('T', ' ')} UTC` : ''}`;
}).catch(() => {});
window.__irontide = { game, engine, settings, binds, controls, profiles, players, playLocal, toMenu, ensureLevel, loads, vm, chars, fx, rain, G, perf, trace, crews: CREWS, coach: coachUi, THREE };
if (params.get('auto')) {
  const a = params.get('auto');
  if (a === 'campaign') startCampaign();
  else if (a === 'range') startRange();
  else if (a === 'multi') startMulti();
  else if (a === 'coach') startCoach();
  else playLocal({ mode: ['tdm', 'ctf', 'sab'].includes(a) ? a : 'dm', round: +(params.get('round') || 0) || undefined, level: settings.q.level, fill: +(params.get('bots') || 9) + 1, skill: params.get('skill') || 'normal', goods: params.get('goods') === '1', ff: params.get('ff') === '1', oneLife: a === 'tdm' && params.get('onelife') === '1' });
}
