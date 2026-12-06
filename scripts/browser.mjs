// Shared headless-Chromium launcher for the test/screenshot scripts.
// Uses the machine's GPU through ANGLE/EGL when there is one; SWIFT=1 forces software rendering.
// Where this account can open no graphics chip the browser draws in software all the same, without a word: after a
// restart, say, with nobody logged in at the machine's own screen and the account not in the group `render`. launch()
// says so on stderr, because every check that goes by the frame rate is wrong then.
// `scale` is the device pixel ratio of the pretended screen, `args` are further Chromium flags.
// `profile` is a folder for the browser's profile: with one it keeps its cache on disk, as an installed browser does.
// Without, it keeps a small cache in memory, as a private window does, and large files are fetched again on every visit.
import { chromium } from 'playwright-core';
import { readdirSync, accessSync, constants } from 'node:fs';
import { homedir } from 'node:os';

/** Can this account open a graphics chip? One of the kernel's render nodes, to read and write. */
export function chipInReach(dir = '/dev/dri') {
  try { return readdirSync(dir).some((n) => { if (!n.startsWith('renderD')) return false; try { accessSync(`${dir}/${n}`, constants.R_OK | constants.W_OK); return true; } catch { return false; } }); } catch { return false; }
}

export async function launch({ width = +(process.env.W || 1600), height = +(process.env.H || 900), scale = 1, args = [], profile = '' } = {}) {
  const dir = homedir() + '/.cache/ms-playwright/';
  const ver = readdirSync(dir).filter((d) => /^chromium-\d+$/.test(d)).sort().pop();
  if (!process.env.SWIFT && !chipInReach()) console.error('browser.mjs: this account can open no graphics chip (/dev/dri/renderD*), so the browser draws in software: pictures are right, frame rates and whatever is timed by them are not. The cure is the group "render" or a login at the machine\'s own screen; SWIFT=1 says it is meant.');
  const gpu = process.env.SWIFT ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-gl=angle', '--use-angle=gl-egl', '--enable-gpu'];
  const opts = { executablePath: `${dir}${ver}/chrome-linux64/chrome`, args: ['--ignore-gpu-blocklist', '--enable-webgl', '--mute-audio', '--autoplay-policy=no-user-gesture-required', ...gpu, ...args] }, screen = { viewport: { width, height }, deviceScaleFactor: scale };
  const browser = profile ? await chromium.launchPersistentContext(profile, { ...opts, ...screen }) : await chromium.launch(opts);      // with a profile, `browser` is its one context: close() ends both
  const page = profile ? browser.pages()[0] || await browser.newPage() : await browser.newPage(screen);
  page.setDefaultTimeout(240000);
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') { errors.push(m.text()); console.log('[error]', m.text().slice(0, 400)); } });
  page.on('pageerror', (e) => { errors.push(e.message); console.log('[pageerror]', e.message.slice(0, 600), (e.stack || '').split('\n').slice(1, 4).join(' | ')); });
  return { browser, page, errors };
}
