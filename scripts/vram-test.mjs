// What the game holds on the graphics card as one page plays level after level:
//   node scripts/vram-test.mjs http://localhost:<port> [preset] [levelId ...]
// Counts every texture, buffer and renderbuffer the page allocates through WebGL, and frees with delete*, by wrapping
// WebGL2's calls before the game loads. It plays a match on each level in turn (by default every level, then the first
// again) and prints the total after each. It fails when coming back to the first level holds more than 5 % above its
// first visit: something of a level or a sky stayed behind. On a real card Chrome's own figure (nvidia-smi) came within
// 5 % of this count. Options: LEFT=<n> lists what was allocated from match n on and is still held, by where in the code
// (best against `npx vite`, whose modules keep their names); SHOTS=<path prefix> saves a screenshot after each match.
import { launch } from './browser.mjs';
import { LEVELS } from '../shared/levels/index.js';

const [base = 'http://localhost:5178', preset = 'high', ...ids] = process.argv.slice(2);
const levels = ids.length ? ids : [...Object.keys(LEVELS), Object.keys(LEVELS)[0]];
const { browser, page, errors } = await launch();
await page.addInitScript(() => {
  const P = WebGL2RenderingContext.prototype, tex = new Map(), buf = new Map(), rb = new Map(), rbInfo = new Map();
  let unit = 0; const bound = new Map(), boundBuf = new Map(); let boundRb = null;
  const bpp = (gl, f) => ({ [gl.RGBA8]: 4, [gl.SRGB8_ALPHA8]: 4, [gl.RGBA16F]: 8, [gl.RGBA32F]: 16, [gl.RGB8]: 4, [gl.RGB16F]: 8, [gl.RGB32F]: 16,
    [gl.R8]: 1, [gl.RG8]: 2, [gl.R16F]: 2, [gl.RG16F]: 4, [gl.R32F]: 4, [gl.RG32F]: 8, [gl.DEPTH24_STENCIL8]: 4, [gl.DEPTH_COMPONENT24]: 4,
    [gl.DEPTH_COMPONENT32F]: 4, [gl.DEPTH_COMPONENT16]: 2, [gl.DEPTH32F_STENCIL8]: 8, [gl.R11F_G11F_B10F]: 4, [gl.RGB10_A2]: 4,
    [gl.RGBA]: 4, [gl.RGB]: 4, [gl.LUMINANCE]: 1, [gl.ALPHA]: 1, [gl.RED]: 1, [gl.RG]: 2 })[f] || 4;
  const face = (gl, t) => (t >= gl.TEXTURE_CUBE_MAP_POSITIVE_X && t <= gl.TEXTURE_CUBE_MAP_NEGATIVE_Z ? gl.TEXTURE_CUBE_MAP : t);
  const cur = (gl, t) => bound.get(unit + ':' + face(gl, t));
  const put = (t, key, bytes) => {
    if (!t) return;
    if (!tex.has(t)) tex.set(t, { parts: new Map(), mip: 1, match: window.__match || 1, stack: '' });
    const e = tex.get(t); e.parts.set(key, bytes); if (bytes > 4e6 && !e.stack) e.stack = new Error().stack;
  };
  const wrap = (name, before) => { const f = P[name]; P[name] = function (...a) { try { before.call(this, ...a); } catch { /* the count helps, never fails */ } return f.apply(this, a); }; };
  wrap('activeTexture', function (u) { unit = u; });
  wrap('bindTexture', function (t, x) { bound.set(unit + ':' + t, x); });
  wrap('texStorage2D', function (t, levels, f, w, h) {
    let s = 0; for (let l = 0; l < levels; l++) s += Math.max(1, w >> l) * Math.max(1, h >> l) * bpp(this, f);
    put(cur(this, t), 'storage', s * (t === this.TEXTURE_CUBE_MAP ? 6 : 1));
  });
  wrap('texStorage3D', function (t, levels, f, w, h, d) {
    let s = 0; for (let l = 0; l < levels; l++) s += Math.max(1, w >> l) * Math.max(1, h >> l) * d * bpp(this, f);
    put(cur(this, t), 'storage', s);
  });
  wrap('texImage2D', function (t, level, f, ...a) {
    let w, h; if (a.length >= 6) { w = a[0]; h = a[1]; } else { const src = a[2]; w = src?.videoWidth || src?.width || 0; h = src?.videoHeight || src?.height || 0; }
    put(cur(this, t), `${t}:${level}`, w * h * bpp(this, f));
  });
  wrap('texImage3D', function (t, level, f, w, h, d) { put(cur(this, t), `${t}:${level}`, w * h * d * bpp(this, f)); });
  wrap('compressedTexImage2D', function (t, level, f, w, h, b, data) { put(cur(this, t), `${t}:${level}`, typeof data === 'number' ? data : data?.byteLength || 0); });
  wrap('generateMipmap', function (t) { const e = tex.get(cur(this, t)); if (e) e.mip = 4 / 3; });
  wrap('deleteTexture', function (x) { tex.delete(x); });
  wrap('bindBuffer', function (t, x) { boundBuf.set(t, x); });
  wrap('bufferData', function (t, d) { const x = boundBuf.get(t); if (x) buf.set(x, typeof d === 'number' ? d : d?.byteLength || 0); });
  wrap('deleteBuffer', function (x) { buf.delete(x); });
  wrap('bindRenderbuffer', function (t, x) { boundRb = x; });
  const rbSet = (bytes) => { if (!boundRb) return; rb.set(boundRb, bytes); rbInfo.set(boundRb, { match: window.__match || 1, stack: new Error().stack }); };
  wrap('renderbufferStorage', function (t, f, w, h) { rbSet(w * h * bpp(this, f)); });
  wrap('renderbufferStorageMultisample', function (t, n, f, w, h) { rbSet(w * h * bpp(this, f) * Math.max(1, n)); });
  wrap('deleteRenderbuffer', function (x) { rb.delete(x); rbInfo.delete(x); });
  window.__vram = () => {
    let t = 0; for (const e of tex.values()) { let s = 0; for (const b of e.parts.values()) s += b; t += s * e.mip; }
    let b = 0; for (const s of buf.values()) b += s; let r = 0; for (const s of rb.values()) r += s;
    return { tex: t / 1e6, textures: tex.size, buf: b / 1e6, rb: r / 1e6, total: (t + b + r) / 1e6 };
  };
  window.__vramLeft = (from) => {                                          // allocated from match `from` on and still held, by caller
    const where = (st) => st.split('\n').slice(2).filter((l) => !/P\[name\]|at (put|rbSet|wrap)\b/.test(l)).slice(1, 5)
      .map((l) => l.trim().replace(/^at /, '').replace(/\(?https?:\/\/[^/]+\//, '(').replace(/\?[^:)]*/, '')).join(' < ');
    const g = new Map(), add = (k, b) => { const e = g.get(k) || { n: 0, mb: 0 }; e.n++; e.mb += b / 1e6; g.set(k, e); };
    for (const e of tex.values()) if (e.match >= from) { let s = 0; for (const b of e.parts.values()) s += b; add('texture      ' + where(e.stack), s * e.mip); }
    for (const [x, i] of rbInfo) if (i.match >= from) add('renderbuffer ' + where(i.stack), rb.get(x) || 0);
    return [...g].sort((a, b) => b[1].mb - a[1].mb).slice(0, 12).map(([k, e]) => `${e.mb.toFixed(0).padStart(6)} MB ${String(e.n).padStart(3)}x  ${k}`);
  };
});

const totals = [];
const measure = async (i, id) => {
  await page.waitForTimeout(8000);                                         // the level is drawn a while, so its textures are uploaded
  if (process.env.SHOTS) {
    await page.evaluate(() => { const w = window.__irontide; w.game.setPaused(false); document.getElementById('pause').classList.add('hidden'); });
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${process.env.SHOTS}-${i + 1}-${id}.jpg`, type: 'jpeg', quality: 70 });
  }
  const v = await page.evaluate(() => window.__vram());
  totals.push(v.total);
  console.log(`${String(i + 1).padStart(2)}. ${id.padEnd(10)} ${v.total.toFixed(0).padStart(6)} MB = textures ${v.tex.toFixed(0)} MB (${v.textures}) + buffers ${v.buf.toFixed(0)} MB + renderbuffers ${v.rb.toFixed(0)} MB`);
};
const opts = (id) => (LEVELS[id].training ? { mode: 'campaign', level: id } : { mode: 'dm', level: id, fill: 6, skill: 'normal' });
await page.goto(`${base}/?auto=dm&bots=5&level=${levels[0]}&q=${preset}&dr=0`);
await page.waitForFunction(() => window.__irontide?.game.me?.alive, null, { timeout: 240000 });
await measure(0, levels[0]);
for (let i = 1; i < levels.length; i++) {
  const id = levels[i];
  await page.evaluate(([n, o]) => { window.__match = n; const w = window.__irontide; w.toMenu(); w.playLocal(o); }, [i + 1, opts(id)]);
  await page.waitForFunction((id) => window.__irontide.game.level?.id === id && window.__irontide.game.me?.alive, id, { timeout: 240000 });
  await measure(i, id);
}
if (process.env.LEFT) for (const l of await page.evaluate((f) => window.__vramLeft(f), +process.env.LEFT)) console.log(l);
const fails = [], again = levels.lastIndexOf(levels[0]);
if (again > 0 && totals[again] > totals[0] * 1.05) fails.push(`back on ${levels[0]} the page holds ${totals[again].toFixed(0)} MB against ${totals[0].toFixed(0)} MB the first time: something stayed behind (LEFT=2 says what)`);
console.log(`most: ${Math.max(...totals).toFixed(0)} MB (${preset}, ${page.viewportSize().width}x${page.viewportSize().height}); errors: ${errors.length}`);
for (const e of errors.slice(0, 5)) console.log('  ', String(e).slice(0, 200));
console.log(fails.length ? 'FAIL: ' + fails.join('; ') : 'vram ok');
await browser.close();
process.exit(fails.length || errors.length ? 1 : 0);
