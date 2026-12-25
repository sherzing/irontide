// What each part of the picture costs on a graphics chip: the bench's four places of a level, drawn with a preset
// as it is and with one thing changed at a time. Like bench.mjs: dynamic resolution off and the browser's
// frame-rate limit lifted, so a number is the cost of a frame, not what a 60 Hz screen would show.
//   node scripts/cost.mjs <base url> [level=drydock|all] [css=1920x1080] [dpr=1] [secs=4] [bots=9] [runs=low,medium,high] [shots=<prefix>] [angle=vulkan] [bar=1]
// runs: names from RUNS below, or `all`. Where the browser offers GPU timers (EXT_disjoint_timer_query_webgl2), each
// row also says how many milliseconds of the graphics chip each stage took: reflection, scene (with the sun's
// shadow map in the frames that redraw it), ao, shafts, composite, bloom, final. shots=<prefix> saves a picture of
// each place as <prefix>-<level>-<run>-<place>.jpg, to judge what a change does to the look.
// try=<name>|<preset>|<json of preset fields>|<changes in the page, comma-separated>|<bots> adds a run of your own,
// e.g. "try=small|low|{\"scale\":0.67,\"shadow\":1024}|noBloom,noEnv".
// bar=1 makes it a check on the machine the UHD 770 setting is made for (an Intel UHD Graphics 770, 1920x1080):
// a run named in BAR fails under its frame rate. `runs=uhd770,uhd770-floor level=all bar=1` is the whole check.
import { launch } from './browser.mjs';
import { startMatch, places, standAt, LEVEL_IDS } from './places.mjs';
const [base, ...rest] = process.argv.slice(2);
const opt = { level: 'drydock', css: '1920x1080', dpr: '1', secs: '4', bots: '9', runs: 'low,medium,high', shots: '', try: '', angle: '', bar: '' };
for (const a of rest) { const i = a.indexOf('='), k = a.slice(0, i), v = a.slice(i + 1); if (k in opt) opt[k] = v; else { console.error('unknown option', a); process.exit(2); } }

// name: [preset, fields of the preset to overwrite, changes made in the page once the match runs, bots]
// Only fields the engine reads take effect (scale, shadow, shadowEvery, msaa, ao, vol, refl): the menu has built the
// level by then, so lights, aniso, rain and pointShadows change nothing here.
const RUNS = {
  uhd770: ['uhd770'], low: ['low'], medium: ['medium'], high: ['high'], ultra: ['ultra'], sharp: ['sharp'],
  // what a level's detail costs: beside the same setting with it
  'sharp no detail': ['sharp', {}, 'noDetail'], 'high no detail': ['high', {}, 'noDetail'],
  'uhd770-floor': ['uhd770', {}, 'floor'],      // at the smallest size the setting may go down to
  // what the UHD 770 setting still pays for
  'uhd770 shadow 1024': ['uhd770', { shadow: 1024 }], 'uhd770 shadow 1536': ['uhd770', { shadow: 1536 }], 'uhd770 shadow every 4': ['uhd770', { shadowEvery: 4 }],
  'uhd770 aniso 2': ['uhd770', {}, 'aniso2'], 'uhd770 aniso 1': ['uhd770', {}, 'aniso1'], 'uhd770 no ripples': ['uhd770', {}, 'noRipples'],
  'uhd770 no bloom': ['uhd770', {}, 'noBloom'], 'uhd770 no bots': ['uhd770', {}, '', 0], 'uhd770 no edge smoothing': ['uhd770', { fxaa: false }],
  'uhd770 no lamps': ['uhd770', {}, 'noLampMap'], 'uhd770 no glow': ['uhd770', { glow: 0 }], 'uhd770 no weathering': ['uhd770', {}, 'noNoise'],
  // the drawn size: three sizes give a frame's fixed part and its part per pixel
  'low x1.0': ['low', { scale: 1 }], 'low x0.67': ['low', { scale: 2 / 3 }], 'low x0.5': ['low', { scale: 0.5 }],
  'medium x0.8': ['medium', { scale: 0.8 / 1 }], 'medium x0.67': ['medium', { scale: 2 / 3 }],
  // what Low still pays for
  'low shadow 1024': ['low', { shadow: 1024 }],
  'low no shadows': ['low', {}, 'noShadow'],
  'low no bloom': ['low', {}, 'noBloom'],
  'low no bots': ['low', {}, '', 0],
  'low 8-bit': ['low', {}, 'bytes'],            // the picture is wrong (no highlights); only the cost counts
  'low unlit': ['low', {}, 'unlit'],            // every surface one flat colour: what lighting and textures cost
  'low near': ['low', {}, 'near'],              // nothing beyond 60 m is drawn: what distance costs
  'low no weathering': ['low', {}, 'noNoise'],
  'low colour only': ['low', {}, 'albedo'],                       // no lighting: texture and weathering alone
  'low colour only no weathering': ['low', {}, 'albedo,noNoise'],
  'low depth first': ['low', {}, 'prepass'],
  'low matt light': ['low', {}, 'matt'],
  'low sun only': ['low', {}, 'sunOnly'],
  'low no level lamps': ['low', {}, 'levelLamps'],
  'low no flash lamps': ['low', {}, 'flashLamps'],
  'low plain light': ['low', {}, 'matt,sunOnly,noEnv'],          // sun with its shadow and even sky light, matt
  'D plain light': ['low', {}, 'matt,sunOnly,noEnv,noNoise'],
  'D at 1280x720': ['low', { scale: 2 / 3 }, 'matt,sunOnly,noEnv,noNoise'],
  'D at 1920x1080': ['low', { scale: 1 }, 'matt,sunOnly,noEnv,noNoise'],
  'D + msaa 2': ['low', { msaa: 2 }, 'matt,sunOnly,noEnv,noNoise'],
  'D with lamps': ['low', {}, 'matt,noEnv,noNoise'],
  'D with gloss': ['low', {}, 'sunOnly,noNoise'],
  // the same with the sky's light left on (without it everything in shade is black)
  'F matt + sun and sky': ['low', {}, 'matt,sunOnly,noNoise'],
  'F at 1280x720': ['low', { scale: 2 / 3 }, 'matt,sunOnly,noNoise'],
  'F at 1920x1080': ['low', { scale: 1 }, 'matt,sunOnly,noNoise'],
  'G gloss + sun and sky': ['low', {}, 'sunOnly,noNoise'],
  'G at 1280x720': ['low', { scale: 2 / 3 }, 'sunOnly,noNoise'],
  'H gloss + lamps + sky': ['low', {}, 'noNoise'],
  'E plain light + depth first': ['low', {}, 'matt,sunOnly,noEnv,noNoise,prepass'],
  'E at 1280x720': ['low', { scale: 2 / 3 }, 'matt,sunOnly,noEnv,noNoise,prepass'],
  'E at 1920x1080': ['low', { scale: 1 }, 'matt,sunOnly,noEnv,noNoise,prepass'],
  // candidates for an office setting, built from the changes above
  'A matt': ['low', {}, 'matt,noNoise'],
  'B matt + depth first': ['low', {}, 'matt,noNoise,prepass'],
  'C full light + depth first': ['low', {}, 'noNoise,prepass'],
  'B at 1280x720': ['low', { scale: 2 / 3 }, 'matt,noNoise,prepass'],
  'B at 1920x1080': ['low', { scale: 1 }, 'matt,noNoise,prepass'],
  'C at 1280x720': ['low', { scale: 2 / 3 }, 'noNoise,prepass'],
  'low no sky light': ['low', {}, 'noEnv'],
  'low no normal maps': ['low', {}, 'noNormal'],
  'low colour maps only': ['low', {}, 'noMaps'],
  // what each extra would add to Low
  'low +msaa 2': ['low', { msaa: 2 }], 'low +msaa 4': ['low', { msaa: 4 }],
  'low +shafts 12': ['low', { vol: 12 }],
  'low +reflection': ['low', { refl: 0.4 }],
  'low +ao': ['low', { ao: 0.5 }],
  'low +shadow each frame': ['low', { shadowEvery: 1 }],
  // what Medium loses with each extra taken away
  'medium -msaa': ['medium', { msaa: 0 }], 'medium -shafts': ['medium', { vol: 0 }], 'medium -reflection': ['medium', { refl: 0 }],
};
// frames a second a run must reach with bar=1: the four places' mean, and the worst of them. A guard, a tenth under
// what the chip did when the setting was made (Drydock 65 at full size; Crosswind 100 at its worst place, smallest size).
const BAR = { uhd770: { mean: 60 }, 'uhd770-floor': { worst: 92 } };
const names = opt.runs === 'all' ? Object.keys(RUNS) : opt.runs.split(',').filter(Boolean);
if (opt.try) { const [n, preset, json, hooks, bots] = opt.try.split('|'); RUNS[n] = [preset, JSON.parse(json || '{}'), hooks || '', bots === undefined || bots === '' ? undefined : +bots]; names.push(n); }
for (const n of names) if (!RUNS[n]) { console.error('unknown run', n, '- known:', Object.keys(RUNS).join(', ')); process.exit(2); }

const [width, height] = opt.css.split('x').map(Number);
const { browser, page, errors } = await launch({ width, height, scale: +opt.dpr, args: ['--disable-frame-rate-limit', '--disable-gpu-vsync', ...(opt.angle ? [`--use-angle=${opt.angle}`] : [])] });
const rows = [], under = [];
for (const level of opt.level === 'all' ? LEVEL_IDS : opt.level.split(',')) for (const name of names) {
  const [preset, set = {}, hook = '', bots = +opt.bots] = RUNS[name];
  await page.goto(`${base}/?q=${preset}&dr=0`);
  await page.waitForFunction(() => window.__irontide?.engine);
  await page.evaluate((set) => { const e = window.__irontide.engine; Object.assign(e.q, set); e.setQuality(e.qualityName); }, set);
  await startMatch(page, base, { preset, level, bots, query: '&dr=0', loaded: true });
  await page.waitForTimeout(2500);
  const note = await page.evaluate((hooks) => {
    const { engine: e, game } = window.__irontide, r = e.renderer, gl = r.getContext(), has = (h) => hooks.split(',').includes(h);
    let note = '';
    const materials = (f) => { const seen = new Set(); e.scene.traverse((o) => { for (const m of [].concat(o.material || [])) if (!seen.has(m)) { seen.add(m); f(m); } }); };
    if (has('floor')) { e.dyn = e.dynMin; e.fit(); }
    if (has('noShadow')) e.sun.castShadow = false;
    if (has('noLampMap')) { const G = window.__irontide.G, T = window.__irontide.THREE, dark = new T.DataTexture(new Uint8Array(4), 1, 1); dark.needsUpdate = true; G.tLampCol.value = dark; note = 'the lamp map reads dark everywhere'; }
    if (has('noBloom')) e.bloom.render = () => {};
    if (has('noDetail')) { const d = e.scene.getObjectByName('detail'); if (d) d.visible = false; }      // a level's detail (client/src/detail.js) not drawn
    if (has('near')) { e.camera.far = 60; e.camera.updateProjectionMatrix(); }
    if (has('noEnv')) e.scene.environment = null;                                     // no light from the sky's picture on the surfaces
    // a material with shader code of its own may read a map by name: those keep their maps, and the note says how many
    const plain = (m) => /\)\s*\{\s*\}$/.test(String(m.onBeforeCompile).replace(/\/\*[^]*?\*\//g, '')), strip = (keys) => {
      let kept = 0, cut = 0;
      materials((m) => { if (!keys.some((k) => m[k])) return; if (!plain(m)) { kept++; return; } cut++; for (const k of keys) if (m[k]) { m[k] = null; m.needsUpdate = true; } });
      note = `${cut} materials changed, ${kept} with shader code of their own left as they are`;
    };
    if (has('aniso2') || has('aniso1')) { const a = has('aniso1') ? 1 : 2; let n = 0; materials((m) => { for (const v of Object.values(m)) if (v?.isTexture && v.anisotropy > a) { v.anisotropy = a; v.needsUpdate = true; n++; } }); note = `${n} textures filtered ${a}x`; }
    if (has('noRipples')) materials((m) => { if (plain(m)) return; const prev = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = (sh, r2) => { prev(sh, r2); sh.fragmentShader = sh.fragmentShader.replace('vec2 ripples(vec2 p, float t){', 'vec2 ripples(vec2 p, float t){ return vec2(0.0); }\n vec2 ripplesWas(vec2 p, float t){'); }; m.customProgramCacheKey = () => key + ':calm'; m.needsUpdate = true; });
    // the weathering every surface computes per pixel (materials.js: fbm and vnoise) answers a constant instead: the
    // surfaces lose their stains, and the saving is the most that reading the same noise from a texture could bring
    if (has('noNoise')) {
      let n = 0;
      materials((m) => {
        if (plain(m)) return;
        const prev = m.onBeforeCompile, key = m.customProgramCacheKey();
        m.onBeforeCompile = (sh, r2) => {
          prev(sh, r2);
          for (const f of ['vnoise', 'vnoise0', 'fbm', 'fbmB']) sh.fragmentShader = sh.fragmentShader.replace(`float ${f}(vec2 p){`, `float ${f}(vec2 p){ return 0.5; }\n float ${f}Was(vec2 p){`);
        };
        m.customProgramCacheKey = () => key + ':flat'; m.needsUpdate = true; n++;
      });
      note = `${n} materials without their noise`;
    }
    // every lit surface ends on its colour before lighting (texture and weathering): the compiler drops the lighting,
    // so what is left of the cost is fetching and weathering the colour, and what went is the lighting
    if (has('albedo')) materials((m) => {
      if (!/Standard|Physical/.test(m.type)) return;
      const prev = m.onBeforeCompile, key = m.customProgramCacheKey();
      m.onBeforeCompile = (sh, r2) => { prev.call(m, sh, r2); sh.fragmentShader = sh.fragmentShader.replace(/\}\s*$/, '  gl_FragColor = vec4(diffuseColor.rgb, 1.0);\n}'); };
      m.customProgramCacheKey = () => key + ':albedo'; m.needsUpdate = true;
    });
    // lit, but plainly: only the matt part of the light (sun with its shadow, lamps, sky) reaches the picture; the
    // compiler drops the gloss (highlights, mirrored sky). What a simpler lighting model would cost, roughly.
    if (has('matt')) materials((m) => {
      if (!/Standard|Physical/.test(m.type)) return;
      const prev = m.onBeforeCompile, key = m.customProgramCacheKey();
      m.onBeforeCompile = (sh, r2) => { prev.call(m, sh, r2); sh.fragmentShader = sh.fragmentShader.replace(/\}\s*$/, '  gl_FragColor = vec4(reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance, diffuseColor.a);\n}'); };
      m.customProgramCacheKey = () => key + ':matt'; m.needsUpdate = true;
    });
    // only the sun and the sky's even light shine: lamps and flashes are switched off
    // the level's lamps alone, or the lamps kept dark for muzzle flashes and explosions alone
    if (has('levelLamps') || has('flashLamps')) { let n = 0; e.scene.traverse((o) => { if (o.isPointLight && o.visible && (o.intensity > 0) === has('levelLamps')) { o.visible = false; n++; } }); note = `${n} lamps off`; }
    if (has('sunOnly')) { let n = 0; e.scene.traverse((o) => { if (o.isLight && !o.isDirectionalLight && !o.isAmbientLight && !o.isHemisphereLight && o.visible) { o.visible = false; n++; } }); note = `${n} lamps off`; }
    // depth first: the level is drawn once without colour, then with it, so a surface behind another is never shaded.
    // Soldiers, the weapon in the hands and everything see-through or cut out skip the first pass.
    if (has('prepass')) {
      let C = null; materials((m) => { if (m.type === 'MeshBasicMaterial') C = m.constructor; });
      const depthOnly = new C({ colorWrite: false }), skip = [], draw0 = e.draw.bind(e);
      e.scene.traverse((o) => { const ms = [].concat(o.material || []); if (o.isSkinnedMesh || o.isSprite || o.isPoints || o.isLine || ms.some((m) => m.transparent || m.alphaTest > 0 || m.depthWrite === false || m.userData?.vm)) skip.push(o); });
      e.draw = (scene, cam) => {
        if (e.warming || scene !== e.scene || r.getRenderTarget() !== e.sceneRT) return draw0(scene, cam);
        const hid = skip.filter((o) => o.visible); for (const o of hid) o.visible = false;
        scene.overrideMaterial = depthOnly; r.render(scene, cam); scene.overrideMaterial = null;
        for (const o of hid) o.visible = true;
        r.autoClear = false; r.render(scene, cam); r.autoClear = true;
      };
      note = `depth pass first; ${skip.length} objects skip it`;
    }
    if (has('noNormal')) strip(['normalMap']);
    if (has('noMaps')) strip(['normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']);
    if (has('bytes')) {
      const b = e.bloom, all = [e.sceneRT, e.postRT, e.volA, e.volB, b.renderTargetBright, ...b.renderTargetsHorizontal, ...b.renderTargetsVertical];
      for (const t of all) { t.texture.type = 1009; t.dispose(); }      // 1009: unsigned bytes instead of half floats
      e.fit();
    }
    if (has('unlit')) {
      let C = null; e.scene.traverse((o) => { for (const m of [].concat(o.material || [])) if (m.type === 'MeshBasicMaterial') C = m.constructor; });
      if (C) e.scene.overrideMaterial = new C({ color: 0x8a8a8a }); else note = 'no unlit material found: run not valid';
    }
    // GPU timers: one query at a time, so a stage inside another (the scene inside the reflection) counts for the outer one
    const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'), S = window.__stages = { sums: {}, frames: 0, ext: !!ext }, pending = [];
    if (ext) {
      let cur = null;
      const wrap = (o, fn, nameOf) => {
        const f = o[fn].bind(o);
        o[fn] = (...a) => {
          if (cur || e.warming) return f(...a);
          cur = gl.createQuery(); cur.stage = nameOf(...a); gl.beginQuery(ext.TIME_ELAPSED_EXT, cur);
          try { return f(...a); } finally { gl.endQuery(ext.TIME_ELAPSED_EXT); pending.push(cur); cur = null; }
        };
      };
      wrap(e, 'renderReflection', () => 'reflection');
      wrap(e, 'draw', () => (r.shadowMap.needsUpdate ? 'scene+shadow' : 'scene'));
      if (e.gtao) wrap(e.gtao, 'render', () => 'ao');
      wrap(e, 'pass', (m) => (m === e.mVol || m === e.mBlur ? 'shafts' : m === e.mComp ? 'composite' : m === e.mFinal ? 'final' : 'other'));
      if (!has('noBloom')) wrap(e.bloom, 'render', () => 'bloom');
      const render = e.render.bind(e);
      e.render = (dt) => {
        render(dt); S.frames++;
        while (pending.length && gl.getQueryParameter(pending[0], gl.QUERY_RESULT_AVAILABLE)) {
          const q = pending.shift();
          if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) S.sums[q.stage] = (S.sums[q.stage] || 0) + gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6;
          gl.deleteQuery(q);
        }
      };
    }
    game.me.hp = 1e9;
    return note;
  }, hook);
  const per = [];
  for (const v of await places(page)) {
    await standAt(page, v);
    await page.waitForTimeout(1200);
    per.push(await page.evaluate((ms) => new Promise((done) => {
      const S = window.__stages, e = window.__irontide.engine; S.sums = {}; S.frames = 0;
      let n = 0, first = 0; const end = performance.now() + ms;
      const tick = (now) => {
        if (!first) first = now; else n++;
        if (now < end) return requestAnimationFrame(tick);
        const stages = {}; for (const k in S.sums) stages[k] = S.sums[k] / Math.max(1, S.frames);
        const gl = e.renderer.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info');
        done({ ms: (now - first) / n, stages, W: e.size.W, H: e.size.H, calls: e.stats.calls, tris: e.stats.tris, ext: S.ext, gpu: x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : '?' });
      };
      requestAnimationFrame(tick);
    }), +opt.secs * 1000));
    if (opt.shots) await page.screenshot({ path: `${opt.shots}-${level}-${name.replace(/[^a-z0-9.+-]+/gi, '_')}-${per.length}.jpg`, quality: 88 });
  }
  const avg = (f) => per.reduce((a, r) => a + f(r), 0) / per.length, ms = avg((r) => r.ms), worst = Math.max(...per.map((r) => r.ms));
  const keys = [...new Set(per.flatMap((r) => Object.keys(r.stages)))], stages = {};
  for (const k of keys) stages[k] = +avg((r) => r.stages[k] || 0).toFixed(2);
  // the sun's shadow map is redrawn every few frames: its cost is what 'scene+shadow' frames take beyond a 'scene' frame's share
  const row = { run: name, level, W: per[0].W, H: per[0].H, ms: +ms.toFixed(2), fps: +(1000 / ms).toFixed(1), worstFps: +(1000 / worst).toFixed(1), views: per.map((r) => +(1000 / r.ms).toFixed(1)), stages, calls: Math.round(avg((r) => r.calls)), tris: Math.round(avg((r) => r.tris)), gpu: per[0].gpu, timers: per[0].ext, note };
  rows.push(row);
  const st = Object.entries(stages).map(([k, v]) => `${k} ${v}`).join(' · ');
  const bar = opt.bar ? BAR[name] : null, miss = bar && ((bar.mean && row.fps < bar.mean) || (bar.worst && row.worstFps < bar.worst));
  if (miss) under.push(`${level} ${name}: ${bar.mean ? `${row.fps} frames a second, the bar is ${bar.mean}` : `${row.worstFps} at its worst place, the bar is ${bar.worst}`}`);
  console.log(`${level} ${name.padEnd(22)} ${row.W}x${row.H}  ${String(row.fps).padStart(6)} fps (worst place ${row.worstFps})  ${String(row.ms).padStart(6)} ms${st ? '  | gpu ms a frame: ' + st : ''}  | ${row.calls} calls ${row.tris} tris${note ? '  | ' + note : ''}${bar ? (miss ? '  | UNDER THE BAR' : '  | bar met') : ''}`);
}
console.log('gpu:', rows[0]?.gpu, '| timers:', rows[0]?.timers);
console.log('json:', JSON.stringify(rows));
for (const u of under) console.log('FAIL:', u);
console.log('errors:', errors.length);
await browser.close();
process.exit(errors.length || under.length ? 1 : 0);
