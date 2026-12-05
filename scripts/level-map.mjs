// Top-down plan of a level (colliders, spawns, flag stands, objectives) as a PNG:  node scripts/level-map.mjs <out.png> [levelId] [scale px/m]
// A level that lists `floors` (the heights of its storeys) gets one plan a floor, one under the other: what a soldier
// stands on there, what stands in his way, the rails, and the spawn points, stands and boxes of that floor. Where a
// plan is dark there is no floor: a hole, a well, or the air beyond an edge.
import { launch } from './browser.mjs';
import { LEVELS, DEFAULT_LEVEL } from '../shared/levels/index.js';
import { levelColliders, CONTAINER } from '../shared/props.js';
const [out, id = DEFAULT_LEVEL, sc = '12'] = process.argv.slice(2);
const level = LEVELS[id], b = level.bounds, S = +sc, pad = level.floors ? 3 : 16, floors = level.floors || [b.groundY || 0];
const X0 = b.minX - pad, Z0 = b.minZ - pad, W = (b.maxX - b.minX + pad * 2) * S, H = (b.maxZ - b.minZ + pad * 2) * S;
const { browser, page } = await launch({ width: Math.ceil(W), height: Math.ceil(H * floors.length) });
await page.setContent(`<body style="margin:0;background:#101418"><canvas id=c width=${Math.ceil(W)} height=${Math.ceil(H * floors.length)}></canvas></body>`);
await page.evaluate(({ level, X0, Z0, S, L, Wc, H, floors, many }) => {
  const g = document.getElementById('c').getContext('2d'); const px = (x) => (x - X0) * S; let off = 0; const pz = (z) => (z - Z0) * S + off;
  const rect = (c, h, yaw, fill, stroke) => { g.save(); g.translate(px(c[0]), pz(c[2])); g.rotate(-(yaw || 0)); if (fill) { g.fillStyle = fill; g.fillRect(-h[0] * S, -h[2] * S, h[0] * 2 * S, h[2] * 2 * S); } if (stroke) { g.strokeStyle = stroke; g.strokeRect(-h[0] * S, -h[2] * S, h[0] * 2 * S, h[2] * 2 * S); } g.restore(); };
  const dot = (p, col, t) => { g.fillStyle = col; g.beginPath(); g.arc(px(p.x ?? p[0]), pz(p.z ?? p[p.length - 1 === 1 ? 1 : 2]), 4, 0, 7); g.fill(); if (t) g.fillText(t, px(p.x ?? p[0]) + 6, pz(p.z ?? p[p.length === 2 ? 1 : 2]) + 3); };
  floors.forEach((fy, k) => {
    off = k * H;
    const here = (y) => !many || Math.abs((y || 0) - fy) < 1;      // is a thing that says its height on this floor?
    g.save(); g.beginPath(); g.rect(0, off, 100000, H); g.clip();
    g.strokeStyle = '#2a3440'; g.lineWidth = 1; g.font = '10px sans-serif'; g.fillStyle = '#5a6a7a';
    for (let x = Math.ceil(X0 / 10) * 10; x < X0 + 400; x += 10) { g.beginPath(); g.moveTo(px(x), off); g.lineTo(px(x), off + H); g.stroke(); g.fillText(x, px(x) + 2, off + 10); }
    for (let z = Math.ceil(Z0 / 10) * 10; z < Z0 + 400; z += 10) { g.beginPath(); g.moveTo(0, pz(z)); g.lineTo(5000, pz(z)); g.stroke(); g.fillText(z, 2, pz(z) - 2); }
    // what a soldier stands on
    for (const s of level.solids) { const top = s.c[1] + s.h[1]; if (many ? s.collide !== false && top <= fy + 0.05 && top > fy - 0.35 : top <= 0.05) rect(s.c, s.h, s.yaw, s.mat === 'wood' ? '#3a3020' : many ? '#252c34' : '#1b2026'); }
    // what stands on it: lighter the higher it is; a rail as a line. On a level of one floor, what hangs overhead is drawn faint.
    for (const s of level.solids) {
      const top = s.c[1] + s.h[1], bottom = s.c[1] - s.h[1];
      if (many) {
        if (s.collide === false || top <= fy + 0.05 || bottom >= fy + 1.9) continue;
        if (s.railing) { rect(s.c, [Math.max(s.h[0], 0.5 / S), 0, Math.max(s.h[2], 0.5 / S)], s.yaw, '#d6a53c'); continue; }
        const h = top - fy; rect(s.c, s.h, s.yaw, h < 0.6 ? '#3f4a56' : h < 1.6 ? '#5f6c7a' : h < 3 ? '#7c8997' : '#a3afbb', '#aab');
      } else { if (top <= 0.05) continue; const low = bottom > 2.3; rect(s.c, s.h, s.yaw, s.collide === false ? null : low ? 'rgba(90,110,140,0.25)' : top < 1.3 ? '#55606c' : '#8a96a3', s.collide === false ? '#3d4a58' : '#aab'); }
    }
    if (k === 0) {
      for (const c of level.containers) { rect([c.x, 0, c.z], [L / 2, 0, Wc / 2], c.yaw, c.deco ? 'rgba(0,0,0,0)' : (c.y ? 'rgba(0,0,0,0)' : c.color), c.y ? '#fff' : '#000'); if (c.open) rect([c.x, 0, c.z], [L / 2 - .3, 0, Wc / 2 - .3], c.yaw, '#101418'); }
      for (const p of level.props) { g.fillStyle = '#d9a441'; g.beginPath(); g.arc(px(p.x), pz(p.z), 3, 0, 7); g.fill(); }
      for (const l of level.lights) { g.strokeStyle = '#ffe08a'; g.beginPath(); g.arc(px(l.pos[0]), pz(l.pos[2]), 6, 0, 7); g.stroke(); }
    }
    const sp = level.spawns;
    for (const s of sp.dm) if (here(s.y)) dot(s, '#4fd8c4'); for (const s of sp.team1) if (here(s.y)) dot(s, '#7fb8ff'); for (const s of sp.team2) if (here(s.y)) dot(s, '#ff8a70');
    for (const [list, col] of [[sp.base1, '#2f6fd8'], [sp.base2, '#d8482f']]) for (const s of list || []) if (here(s.y)) { g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); g.arc(px(s.x), pz(s.z), 6, 0, 7); g.stroke(); g.lineWidth = 1; }      // a base's places: rings
    level.pickups.forEach((p) => { if (here(p.y)) dot(p, '#fff', 'ammo'); });
    if (level.flags) for (const t of [1, 2]) if (here(level.flags[t][2])) dot({ x: level.flags[t][0], z: level.flags[t][1] }, t === 1 ? '#7fb8ff' : '#ff8a70', 'FLAG');
    for (const s of level.sites || []) if (here(s.y)) { g.strokeStyle = '#ffb347'; g.beginPath(); g.arc(px(s.x), pz(s.z), 3 * S, 0, 7); g.stroke(); dot(s, '#ffb347', s.id); }
    const cp = level.campaign; if (cp && k === 0) { dot(cp.start, '#0f0', 'START'); cp.stages.forEach((st, i) => { if (st.at) dot({ x: st.at[0], z: st.at[2] }, '#ff0', 'OBJ' + (i + 1)); for (const e of [...(st.enemies || []), ...((st.waves || []).flatMap((w) => w.enemies))]) dot({ x: e.at[0], z: e.at[1] }, '#f0f'); }); }
    g.strokeStyle = '#4fd8c4'; g.strokeRect(px(level.bounds.minX), pz(level.bounds.minZ), (level.bounds.maxX - level.bounds.minX) * S, (level.bounds.maxZ - level.bounds.minZ) * S);
    if (many) { g.fillStyle = '#e8e4d8'; g.font = '700 15px sans-serif'; g.fillText(`${level.name} · the floor at ${fy} m`, 14, off + 26); }
    g.restore();
  });
}, { level: JSON.parse(JSON.stringify(level)), cols: levelColliders(level).length, X0, Z0, S, L: CONTAINER.L, Wc: CONTAINER.W, H, floors, many: !!level.floors });
await page.screenshot({ path: out });
await browser.close();
console.log('saved', out);
