// Every crew (shared/crews.js) on one sheet, to judge a repaint or a piece of kit: front, back, and under them the size
// a soldier has on a 1600 × 900 screen at 15 and at 40 m.
//   node scripts/crew-sheet.mjs <out.jpg> [crew ...] [view=close] [bg=#rrggbb]
//     crew ...     the ones named (a hidden one too); without, all that can be chosen
//     view=close   head and chest from near, front and back, in place of the whole soldier
//     bg=#8d9399   what he stands in front of: a dark crew needs a pale ground
//     far=1        a head of the crew's own in its plain form, as a soldier far off wears it
//     turn=1.57    how far he is turned from the viewer in the upper row, radians (the lower row is its mirror from behind)
// Needs the dev server: npx vite --port 5177 (BASE overrides the address).
import { launch } from './browser.mjs';
import { writeFileSync } from 'node:fs';
const [out, ...rest] = process.argv.slice(2);
const opt = Object.fromEntries(rest.filter((a) => a.includes('=')).map((a) => a.split('='))), only = rest.filter((a) => !a.includes('='));
const { browser, page, errors } = await launch();
await page.goto(`${process.env.BASE || 'http://127.0.0.1:5177'}/?q=low`);
await page.waitForFunction(() => window.__irontide?.chars.looks);
const img = await page.evaluate(async ({ only, close, bg, turn, plain }) => {
  const { chars } = window.__irontide;
  const crews = window.__irontide.crews, ids = only.length ? only : Object.keys(crews).filter((id) => !crews[id].hidden);
  const cw = Math.min(420, Math.floor(1600 / ids.length)), ch = Math.round(cw * 1.7), far = close ? 0 : 110;
  const c = document.createElement('canvas'); c.style.cssText = `position:fixed;left:0;top:0;width:${cw}px;height:${ch}px;z-index:-1`; document.body.append(c);
  const p = chars.preview(c), sheet = document.createElement('canvas'); sheet.width = cw * ids.length; sheet.height = ch * 2 + 26 + far;
  const g = sheet.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, sheet.width, sheet.height); g.fillStyle = '#20262c'; g.fillRect(0, 0, sheet.width, 26);
  // The preview looks with a 24° lens from 5 m, so its picture is 2.13 m high; the game's own lens is 55°.
  const pale = parseInt(bg.slice(1, 3), 16) + parseInt(bg.slice(3, 5), 16) + parseInt(bg.slice(5, 7), 16) > 330;      // the ground's lightness decides the colour of the labels
  const small = (m) => (900 / (2 * m * Math.tan(55 * Math.PI / 360))) / (ch / (2 * 5 * Math.tan(12 * Math.PI / 180)));
  ids.forEach((id, i) => {
    p.show(id); p.far(plain);
    for (const [row, a] of [[0, turn], [1, Math.PI - turn]]) {
      if (close) p.aim(1.42, 2.1); else p.aim();
      p.face(a); p.frame(row ? 0 : 0.3, 0); g.drawImage(c, i * cw, 26 + row * ch, cw, ch);
      if (!close && !row) [15, 40].forEach((m, k) => { const s = small(m), w = cw * s, h = ch * s, x = i * cw + cw * (k ? 0.68 : 0.3) - w / 2; g.imageSmoothingQuality = 'high'; g.drawImage(c, x, 26 + ch * 2 + far - 8 - h, w, h); g.fillStyle = pale ? '#20262c' : '#aeb6bc'; g.font = '12px system-ui'; g.textAlign = 'left'; g.fillText(m + ' m', x + w + 6, 26 + ch * 2 + far - 10); });
    }
    g.fillStyle = crews[id].side === 1 ? '#8fc4ff' : crews[id].side === 2 ? '#ff9a80' : '#ddd'; g.font = '600 15px system-ui'; g.textAlign = 'center'; g.fillText(crews[id].name, i * cw + cw / 2, 18);
  });
  return sheet.toDataURL('image/jpeg', 0.9);
}, { only, plain: opt.far === '1', close: opt.view === 'close', bg: opt.bg || '#20262c', turn: opt.turn ? +opt.turn : opt.view === 'close' ? 0.55 : 0.4 });
writeFileSync(out, Buffer.from(img.split(',')[1], 'base64'));
console.log('errors:', errors.length, errors.slice(0, 3).join(' | '));
await browser.close();
