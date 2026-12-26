// PBR material library built from Poly Haven texture sets (diff / nor_gl / arm), plus the shared
// "weathered surface" shader patch: tiling break-up, grime, rain wetness, puddles and planar reflections.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { G, COVER_MIN, COVER_RANGE } from './globals.js';

// A texture is unpacked off the main thread (an image bitmap), upside down as the GPU wants it: 2k AVIFs take 0.15 s each.
const loader = new THREE.ImageBitmapLoader().setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
const cache = new Map();
let aniso = 8;
export const setAnisotropy = (a) => { aniso = a; for (const p of cache.values()) p.then((t) => { t.anisotropy = a; t.needsUpdate = true; }); };

/** A surface texture by its name in public/assets/tex/, without the ending: 'asphalt_02_diff'. */
export function loadTex(name, srgb = false) {
  const key = name + (srgb ? ':s' : '');
  if (!cache.has(key)) {
    cache.set(key, loader.loadAsync(`/assets/tex/${name}.avif`).then((bitmap) => {
      const t = new THREE.Texture(bitmap);
      t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; t.needsUpdate = true;
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    }));
  }
  return cache.get(key);
}

/** Greyscale, mean-normalised copy of a colour texture so it can be tinted per-vertex. */
function grayCopy(tex) {
  const img = tex.image, c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), p = d.data;
  let sum = 0;
  for (let i = 0; i < p.length; i += 4) { const l = 0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2]; p[i] = l; sum += l; }
  const k = 190 / (sum / (p.length / 4));
  for (let i = 0; i < p.length; i += 4) { const l = Math.min(255, p[i] * k); p[i] = p[i + 1] = p[i + 2] = l; }
  g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.flipY = false;                                  // the copy is upside down already, as its source is
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// material key -> texture set + look. `tile` = metres covered by one texture repeat.
// ground: puddles + slab joints · planar: may show the planar reflection · dark: albedo multiplier when soaked
// steel: sheet or plate, which rusts on a level's fine look · bare: a wash that comes off there
export const MATS = {
  ground: { id: 'asphalt_02', tile: 3.0, ground: true, planar: true, dark: 0.5 },
  asphalt: { id: 'asphalt_02', tile: 3, ground: true, planar: true, dark: 0.5 },
  pavement: { id: 'concrete_pavement_02', tile: 3.2, ground: true, planar: true, dark: 0.6 },
  wall: { id: 'concrete_wall_008', tile: 3.2, dark: 0.66 },
  painted: { id: 'painted_concrete', tile: 2.6, dark: 0.75 },
  plaster_in: { id: 'concrete_wall_008', tile: 2.6, env: 0.22, color: 0xcfc8b8 },
  floor_in: { id: 'concrete_floor_worn_001', tile: 2.6, env: 0.22 },
  brick: { id: 'red_brick_03', tile: 1.5, dark: 0.68 },
  gravel: { id: 'gravel_concrete_03', tile: 2.4, planar: true, dark: 0.55 },
  corrugated: { id: 'corrugated_iron_02', tile: 2.2, steel: true, env: 0.75, dark: 0.85 },
  rust: { id: 'rusty_metal_02', tile: 2.0, dark: 0.8 },
  plate: { id: 'metal_plate', tile: 1.4, steel: true, dark: 0.85 },
  steel: { id: 'rusty_metal_02', tile: 2.4, steel: true, color: 0x6f7377, gray: true, dark: 0.85 },
  paint: { id: 'rusty_metal_02', tile: 3.4, steel: true, gray: true, dark: 0.88, rough: 0.8, metal: 0.25 },   // painted structural steel / hull plating, tinted per vertex
  grid: { id: 'rusty_metal_grid', tile: 1.0, dark: 0.85 },
  wood: { id: 'wood_planks_grey', tile: 2.2, planar: true, dark: 0.55 },
  container: { id: 'container_side', tile: 2.59, steel: true, gray: true, dark: 0.85 },
  // soft = natural or rolled ground: no slab joints
  sand: { id: 'coast_sand_01', tile: 4.2, ground: true, soft: true, dark: 0.62 },
  wetsand: { id: 'damp_beach_sand', tile: 5.5, ground: true, soft: true, dark: 0.62, rough: 0.55 },
  grass: { id: 'sparse_grass', tile: 3.6, ground: true, soft: true, dark: 0.7 },
  runway: { id: 'aerial_asphalt_01', tile: 16, ground: true, soft: true, planar: true, dark: 0.5, rough: 1.5 },
  hangarfloor: { id: 'hangar_concrete_floor', tile: 4, ground: true, planar: true, dark: 0.6, env: 0.5 },
  apron: { id: 'concrete_floor_worn_001', tile: 5.5, ground: true, planar: true, dark: 0.6, rough: 1.7 },   // cast concrete in 7 m bays
  plaster: { id: 'concrete_wall_008', tile: 3.0, dark: 0.7, bare: true },                                  // rendered outside wall, tinted per box
  hull: { id: 'rusty_metal_sheet', tile: 3.4, steel: true, dark: 0.85 },                            // ship plating: grey paint going to rust
  antifoul: { id: 'rusty_painted_metal', tile: 3.2, steel: true, dark: 0.85 },                      // red bottom paint with rust runs
  cladding: { id: 'box_profile_metal_sheet', tile: 2.4, steel: true, gray: true, env: 0.7, dark: 0.85 },   // profiled steel sheet, tinted per box
  cobbles: { id: 'cobblestone_05', tile: 1.7, ground: true, soft: true, planar: true, dark: 0.6 },        // granite setts: streets and quays of an old harbour quarter
  limewash: { id: 'painted_plaster_wall', tile: 3.2, gray: true, dark: 0.72, bare: true },                 // lime-washed render, tinted per box
  slate: { id: 'grey_roof_tiles_02', tile: 2.0, dark: 0.8 },                                   // roof slates
  timber: { id: 'wood_planks_grey', tile: 2.2, gain: 2.6, dark: 0.6 },                         // sawn boards in daylight, tinted per box (the planks of `wood` are near black when tinted)
  blockwork: { id: 'red_brick_03', tile: 2.8, gray: true, dark: 0.68 },                        // the same courses twice the size and without their red: concrete blocks, tinted per box
  // painted here, not downloaded (PAINTED below): a building site's sheet material
  ply: { paint: 'ply', tile: 2.5, dark: 0.7 },                                                 // a board's face, near white: its tint is its colour (raw ply, a painted hoarding)
  formply: { paint: 'formply', tile: 4, dark: 0.7 },                                           // formwork panels a metre wide in steel frames, one tier a storey: its colours are its own
};

// Materials with no picture on disk: drawn once on a canvas. v = 0 is the canvas's lower edge, and a tile is `tile` m.
const PAINTED = {
  ply(g, s) {
    const R = seeded(71), m = s / 2.5;                                  // pixels to a metre
    g.fillStyle = '#eeeae2'; g.fillRect(0, 0, s, s);
    for (const [x0, y0] of [[0, 0], [1.25, 0], [0, 1.25], [1.25, 1.25]]) { g.fillStyle = `rgba(${R() < 0.5 ? '120,100,70' : '255,255,255'},${0.05 + R() * 0.07})`; g.fillRect(x0 * m, y0 * m, 1.25 * m, 1.25 * m); }      // four sheets, none quite the colour of its neighbour
    for (let i = 0; i < 900; i++) { g.strokeStyle = `rgba(${R() < 0.6 ? '96,78,52' : '255,250,240'},${0.03 + R() * 0.06})`; g.lineWidth = 0.6 + R() * 1.6; const x = R() * s, y = R() * s, l = 40 + R() * 260; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + l / 3, y + (R() - 0.5) * 7, x + 2 * l / 3, y + (R() - 0.5) * 7, x + l, y + (R() - 0.5) * 5); g.stroke(); }      // the grain runs along the sheet
    for (let i = 0; i < 9; i++) { const x = R() * s, y = R() * s, r = 3 + R() * 5; g.fillStyle = 'rgba(70,52,34,0.5)'; g.beginPath(); g.ellipse(x, y, r * 1.6, r, 0, 0, 7); g.fill(); }      // knots
    g.fillStyle = 'rgba(40,34,26,0.55)'; for (const p of [0, 1.25]) { g.fillRect(p * m - 1, 0, 2.5, s); g.fillRect(0, s - p * m - 1.5, s, 2.5); }      // where sheet meets sheet
  },
  formply(g, s) {
    const R = seeded(29), m = s / 4, Y = (v) => s - v * m;                // Y: a height in metres as a canvas row
    g.fillStyle = '#c3a166'; g.fillRect(0, 0, s, s);
    const tiers = [[0, 2.4], [2.4, 4]];
    for (const [v0, v1] of tiers) for (let p = 0; p < 4; p++) {
      g.fillStyle = `rgba(${R() < 0.5 ? '90,66,34' : '250,236,200'},${0.04 + R() * 0.1})`; g.fillRect(p * m, Y(v1), m, (v1 - v0) * m);      // every panel has had its own life
      for (let i = 0; i < 6; i++) { const x = (p + R()) * m, y = Y(v0 + R() * R() * 0.9), r = (0.05 + R() * 0.16) * m; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(196,192,182,0.5)'); gr.addColorStop(1, 'rgba(196,192,182,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }      // concrete splashed up from the pour
    }
    for (let i = 0; i < 700; i++) { g.strokeStyle = `rgba(${R() < 0.6 ? '84,60,30' : '255,240,205'},${0.03 + R() * 0.06})`; g.lineWidth = 0.6 + R() * 1.4; const x = R() * s, y = R() * s, l = 30 + R() * 200; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - 0.5) * 5, y + l); g.stroke(); }      // the grain runs up the panel
    for (const [v0, v1] of tiers) for (let p = 0; p < 4; p++) {
      const x = p * m, y = Y(v1), w = m, h = (v1 - v0) * m, f = 0.05 * m;
      g.fillStyle = '#8a3a26'; g.fillRect(x, y, w, f); g.fillRect(x, y + h - f, w, f); g.fillRect(x, y, f, h); g.fillRect(x + w - f, y, f, h);      // the steel frame round it
      g.fillStyle = 'rgba(30,22,16,0.6)'; g.fillRect(x - 1, y, 2, h); g.fillRect(x, y - 1, w, 2);                                            // and the joint to the next
      for (const tv of v1 - v0 > 2 ? [0.5, 1.9] : [0.8]) { const cx = x + w / 2, cy = Y(v0 + tv); g.fillStyle = 'rgba(120,116,108,0.9)'; g.beginPath(); g.arc(cx, cy, 0.034 * m, 0, 7); g.fill(); g.fillStyle = '#1b1713'; g.beginPath(); g.arc(cx, cy, 0.016 * m, 0, 7); g.fill(); }      // tie holes, each with its cone
      for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(50,30,20,0.5)'; g.fillRect(x + f, y + f + (h - 2 * f) * (i + 1) / 6, w - 2 * f, 2); }                                      // the ribs behind show as lines of screws
    }
  },
};
const seeded = (n) => () => { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 4294967296; };

// The weathering noise. A surface used to work it out for every pixel (four hashes for a `vnoise`, sixteen for an
// `fbm`, and a ground pixel asks for three of those); now it reads it from two textures the game draws once, with
// the very same functions (bakeNoise below), so stains, streaks and puddles lie where they always did.
//   tNoise: the hash lattice, LATTICE cells square, then it repeats. `vnoise` blends it as before.
//   tFbm:   four octaves of it over FBM_SPAN units square (FBM_SIZE texels), then it repeats, with the seam blended.
//           Red is right from FBM_MID - 28 to FBM_MID + 28: the stains and puddles of a level 240 m wide. Green is the
//           same around 31.7, where the ground's repair patches read it (`fbmB`).
const LATTICE = 512, FBM_SIZE = 2048, FBM_SPAN = 64, FBM_MID = 6, FBM_MID_B = 31.7;
const HASH = 'float h21(vec2 p){ p = fract(p * vec2(234.34, 435.345)); p += dot(p, p + 34.23); return fract(p.x * p.y); }';
export const NOISE = /* glsl */`
  uniform sampler2D tNoise, tFbm;
  ${HASH}
  float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return texture2D(tNoise, (i + f + 0.5) / ${LATTICE.toFixed(1)}).r; }
  float fbm(vec2 p){ return texture2D(tFbm, p / ${FBM_SPAN.toFixed(1)}).r; }
  float fbmB(vec2 p){ return texture2D(tFbm, p / ${FBM_SPAN.toFixed(1)}).g; }
  // the same as vnoise, for use where only some pixels ask (inside a branch): read unfiltered, as it was computed
  float vnoise0(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return textureLod(tNoise, (i + f + 0.5) / ${LATTICE.toFixed(1)}, 0.0).r; }
`;
// the functions as they were computed per pixel: what the two textures are drawn with
const NOISE_BAKE = /* glsl */`
  ${HASH}
  float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
`;

/** Draws the two noise textures (see NOISE). Once per page, before the first surface is drawn. */
export function bakeNoise(renderer) {
  const target = (size, format) => {
    const t = new THREE.WebGLRenderTarget(size, size, { format, type: THREE.UnsignedByteType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping });
    t.texture.name = 'noise'; return t;
  };
  const quad = new FullScreenQuad(), vs = 'void main(){ gl_Position = vec4(position.xy, 0.0, 1.0); }';
  const draw = (rt, body) => {
    quad.material = new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: NOISE_BAKE + body, depthTest: false, depthWrite: false, toneMapped: false });
    renderer.setRenderTarget(rt); quad.render(renderer); renderer.setRenderTarget(null); quad.material.dispose();
    return rt.texture;
  };
  // a texel holds the hash of its own cell; the upper half of the cells stands for the negative ones, as the texture repeats
  G.tNoise.value = draw(target(LATTICE, THREE.RedFormat), /* glsl */`
    void main(){ vec2 k = floor(gl_FragCoord.xy); k -= step(${(LATTICE / 2).toFixed(1)}, k) * ${LATTICE.toFixed(1)}; gl_FragColor = vec4(h21(k), 0.0, 0.0, 1.0); }`);
  // the texture holds the span around `mid`; within 4 units of where it repeats the far side fades in, so the repeat has no edge
  G.tFbm.value = draw(target(FBM_SIZE, THREE.RGFormat), /* glsl */`
    float tile(vec2 p, float mid){
      p -= step(mid + ${(FBM_SPAN / 2).toFixed(1)}, p) * ${FBM_SPAN.toFixed(1)};
      vec2 w = clamp((abs(p - mid) - ${(FBM_SPAN / 2 - 4).toFixed(1)}) / 8.0, 0.0, 0.5), o = -sign(p - mid) * ${FBM_SPAN.toFixed(1)};
      return mix(mix(fbm(p), fbm(p + vec2(o.x, 0.0)), w.x), mix(fbm(p + vec2(0.0, o.y)), fbm(p + o), w.x), w.y);
    }
    void main(){ vec2 p = gl_FragCoord.xy * ${(FBM_SPAN / FBM_SIZE).toFixed(8)}; gl_FragColor = vec4(tile(p, ${FBM_MID.toFixed(1)}), tile(p, ${FBM_MID_B.toFixed(1)}), 0.0, 1.0); }`);
  quad.dispose();
}

// ---- lamps from a map --------------------------------------------------------------------------
// A lamp as a light costs every lit pixel a full round of shading, whether its light reaches the pixel or not; nine
// of them were a fifth of a frame on built-in graphics. A setting with `lamps` (engine.js QUALITY) keeps none as a
// light. Instead a level draws, once, a map of its ground: where the lamps over each cell are (their mean, weighted by
// their light there) and how much light they give it (levelbuild.js lampMap). A surface reads the two and is lit by
// that one lamp, gloss and all. Under a single lamp that is exact; where pools overlap, the ground still gets the
// light of all of them. Muzzle flashes and explosions come as two places and colours, matt.
const LAMPS = { on: false, rings: 2 };
/**
 * Lamps from the map (true) or as lights (false), and the layers of rain rings a puddle draws (one where lamps come
 * from the map, unless the setting says otherwise). Every lit material's program depends on both.
 */
export const setLampMap = (on, rings) => { LAMPS.on = !!on; LAMPS.rings = rings ?? (on ? 1 : 2); };
/** For a material's customProgramCacheKey: which of the two ways its program was compiled for. */
export const lampKey = () => (LAMPS.on ? ':lampmap' : '') + (LAMPS.rings < 2 ? ':1ring' : '');
const LAMP_PARS = /* glsl */`
  uniform sampler2D tLampTo, tLampCol; uniform vec4 uLamp; uniform float uLampY; uniform vec4 uFlashAt[2]; uniform vec3 uFlashCol[2];`;
const LAMP_FRAG = /* glsl */`
  {
    vec3 lw = cameraPosition + geometryPosition * mat3(viewMatrix);                 // this fragment, in the world
    vec2 luv = (lw.xz - uLamp.xy) * uLamp.zw;
    vec3 lc = texture2D(tLampCol, luv).rgb;
    if (lc.r + lc.g + lc.b > 0.0001) {
      vec3 t0 = textureLod(tLampTo, luv, 0.0).xyz, tl = t0 - vec3(0.0, lw.y - uLampY, 0.0);      // to the lamp: from the ground below, from here
      directLight.color = lc * min(pow(dot(t0, t0) / max(dot(tl, tl), 0.09), 0.9), 4.0);      // nearer to it than the ground is: brighter, as 1 / d^1.8 (to a limit: under several lamps "the lamp" is only their mean)
      directLight.direction = normalize(mat3(viewMatrix) * tl); directLight.visible = true;
      RE_Direct(directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
    }
    for (int i = 0; i < 2; i++) {
      vec3 tf = uFlashAt[i].xyz - lw; float fd = dot(tf, tf), fr = uFlashAt[i].w * uFlashAt[i].w;
      if (fd < fr) {
        float fq = fd / fr, fa = (1.0 - fq * fq) * (1.0 - fq * fq) / max(fd, 0.01);
        reflectedLight.directDiffuse += uFlashCol[i] * (fa * saturate(dot(geometryNormal, normalize(mat3(viewMatrix) * tf)))) * BRDF_Lambert(material.diffuseContribution);
      }
    }
  }`;
/** Adds the lamp map's light to a lit material's shader. Called for every material: see the two lines below. */
export function lampLight(sh) {
  if (!/Standard|Physical/.test(sh.shaderType) || !sh.fragmentShader.includes('#include <lights_fragment_begin>')) return;
  // The uniforms go in either way: three.js keeps one set of them per material, that of the program compiled last,
  // and a material that switched back to its lamp-map program would draw nothing without them.
  for (const k of ['tLampTo', 'tLampCol', 'uLamp', 'uLampY', 'uFlashAt', 'uFlashCol']) sh.uniforms[k] = G[k];
  if (!LAMPS.on) return;
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + LAMP_PARS).replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>\n' + LAMP_FRAG);
}
// A material with no shader code of its own (a soldier, a prop, a shell casing) gets the lamp map through three.js's
// own empty hook; one with code of its own calls lampLight from it, or calls the hook it replaced, which is this one.
THREE.Material.prototype.onBeforeCompile = function (sh) { lampLight(sh); };
THREE.Material.prototype.customProgramCacheKey = function () { return this.onBeforeCompile.toString() + lampKey(); };

// ---- a level's fine look ------------------------------------------------------------------------
// On a setting that draws detail a level may ask more of its surfaces (detail.js LOOK): sunlit ground throws light
// back into the shade, and a wall gets blotches, damp at its foot, and places where the wash has gone and the
// brick shows (`bare` in MATS). It is compiled in or out, so every other setting runs the shader it always ran.
const FINE = { on: false }, surfaces = new Set();
/** The fine look on or off. Every weathered surface is compiled anew when it changes. */
export function setSurfaceFine(on) { on = !!on; if (on === FINE.on) return; FINE.on = on; for (const m of surfaces) m.needsUpdate = true; }
const fineKey = () => (FINE.on ? ':fine' : '');
const FINE_WALL = /* glsl */`
        float fWall = 1.0 - gUp, fU = abs(vWNrm.x) > abs(vWNrm.z) ? vWPos.z : vWPos.x;      // fU: metres along the wall
        diffuseColor.rgb *= mix(1.0, mix(0.8, 1.14, fbm(vec2(fU, vWPos.y) * 0.19 + 11.3)), fWall);
        float damp = (1.0 - smoothstep(0.1, 2.4, vWPos.y + (fbm(vec2(fU * 0.37, 2.0)) - 0.5) * 3.2)) * fWall;
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.6, 0.68, 0.5), damp * 0.5);`;
// steel instead of a wall: the same blotches, and rust where the sheet meets the ground and the rain splashes, and
// running down from patches higher up. No damp: nothing grows on it.
const FINE_STEEL = /* glsl */`
        float fWall = 1.0 - gUp, fU = abs(vWNrm.x) > abs(vWNrm.z) ? vWPos.z : vWPos.x;      // fU: metres along the face
        diffuseColor.rgb *= mix(1.0, mix(0.84, 1.1, fbm(vec2(fU, vWPos.y) * 0.19 + 11.3)), fWall);
        float foot = (1.0 - smoothstep(0.05, 1.1, vWPos.y + (fbm(vec2(fU * 0.7, 2.0)) - 0.5) * 1.5)) * fWall;
        float run = smoothstep(0.46, 0.72, fbm(vec2(fU * 5.5, vWPos.y * 0.17 + 7.0))) * smoothstep(0.44, 0.62, fbm(vec2(fU, vWPos.y) * 0.27 + 3.1)) * fWall;
        float rusty = clamp(foot * 0.8 + run * 0.75, 0.0, 0.95) * (0.7 + 0.6 * vnoise(vec2(fU, vWPos.y) * 9.0));
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.5, 0.27, 0.16) + vec3(0.03, 0.011, 0.003), rusty);`;
// after the wall's own colour is in: where the wash has gone, courses of brick in mortar, and the wash's edge in shade
const FINE_BARE = /* glsl */`
      {
        float bU = abs(vWNrm.x) > abs(vWNrm.z) ? vWPos.z : vWPos.x; vec2 bp = vec2(bU, vWPos.y);
        float pn = fbm(bp * 0.33 + 23.0) + (vnoise(bp * 4.3) - 0.5) * 0.1 + (vnoise(bp * 11.0) - 0.5) * 0.04 + 0.03 - 0.07 * smoothstep(1.2, 5.0, vWPos.y), bare = smoothstep(0.69, 0.7, pn) * (1.0 - gUp);
        if (bare > 0.0) {
          vec2 bq = vec2(bU / 0.23, vWPos.y / 0.075); bq.x += 0.5 * mod(floor(bq.y), 2.0);
          vec2 bf = fract(bq); float keep = 1.0 - smoothstep(0.25, 0.7, fwidth(bq.y));      // far off a course is finer than a pixel: one colour then
          vec3 brick = vec3(0.105, 0.05, 0.038) * (0.7 + 0.6 * h21(floor(bq)) * keep);
          diffuseColor.rgb = mix(diffuseColor.rgb, mix(brick, vec3(0.13, 0.118, 0.1), max(step(bf.x, 0.06), step(bf.y, 0.17)) * keep) * mix(0.8, 1.1, macro), bare);
        }
        diffuseColor.rgb *= 1.0 - 0.45 * (smoothstep(0.668, 0.69, pn) - smoothstep(0.69, 0.7, pn)) * (1.0 - gUp);
      }`;

// ---- GLSL shared by every weathered surface (also used by the container shader) ----------------
export const SURF_VERT_PARS = 'varying vec3 vWPos; varying vec3 vWNrm;';
export const SURF_VERT = /* glsl */`
  { vec4 wp4 = vec4(transformed, 1.0); vec3 wn3 = objectNormal;
    #ifdef USE_INSTANCING
      wp4 = instanceMatrix * wp4; wn3 = mat3(instanceMatrix) * wn3;
    #endif
    vWPos = (modelMatrix * wp4).xyz; vWNrm = normalize(mat3(modelMatrix) * wn3); }`;
export const SURF_FRAG_PARS = /* glsl */`
  varying vec3 vWPos; varying vec3 vWNrm;
  uniform float uTime, uWet, uRain, uReflOn, uReflY; uniform sampler2D tCover, tRefl; uniform vec4 uCover; uniform mat4 uReflMat; uniform vec3 uRoofLight, uBounce;
  ${NOISE}
  float gWet = 0.0, gPuddle = 0.0, gUp = 0.0;
  float coverY(vec2 xz){ return texture2D(tCover, (xz - uCover.xy) * uCover.zw).r * ${COVER_RANGE.toFixed(1)} + (${COVER_MIN.toFixed(1)}); }
  // 1 where rain can reach this fragment (nothing above it), 0 under a roof
  float rainExposure(vec3 p, vec3 n){ return smoothstep(1.0, 0.4, coverY(p.xz + n.xz * 0.45) - p.y); }
  vec2 ripples(vec2 p, float t){
    vec2 acc = vec2(0.0);
    for (int k = 0; k < 2; k++) {
      vec2 q = p * (k == 0 ? 1.0 : 1.73) + float(k) * 13.1; vec2 cell = floor(q), f = fract(q);
      for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
        vec2 o = vec2(float(i), float(j)), id = cell + o; float h = h21(id + float(k) * 7.3);
        vec2 c = o + vec2(h21(id + 3.1), h21(id + 5.7)) - f;
        float tt = fract(t * (0.75 + h * 0.5) + h * 9.0), d = length(c), r = tt * 0.85;
        acc += (c / max(d, 0.001)) * sin((d - r) * 38.0) * smoothstep(0.09, 0.0, abs(d - r)) * (1.0 - tt) * (1.0 - tt);
      }
    }
    return acc;
  }`;
export const surfUniforms = (sh) => { for (const k of ['uTime', 'uWet', 'uRain', 'uReflOn', 'uReflY', 'tCover', 'tRefl', 'uCover', 'uReflMat', 'tNoise', 'tFbm', 'uRoofLight', 'uBounce']) sh.uniforms[k] = G[k]; };
// planar reflection replaces the environment-map radiance on flat ground near the mirror height
export const PLANAR_FRAG = /* glsl */`
  if (uReflOn > 0.5) {
    vec3 wn = inverseTransformDirection(geometryNormal, viewMatrix);
    float pw = smoothstep(0.7, 0.96, wn.y) * step(abs(vWPos.y - uReflY), 0.25) * smoothstep(0.8, 0.5, material.roughness);
    if (pw > 0.0) {
      vec4 rc = uReflMat * vec4(vWPos + vec3(wn.x, 0.0, wn.z) * 0.9, 1.0);
      radiance = mix(radiance, textureLod(tRefl, rc.xy / rc.w, material.roughness * 8.0).rgb, pw);
    }
  }`;

// three.js's occlusion chunk, taking the texel the roughness chunk has read already (see patchSurface)
const AO_READ = 'texture2D( aoMap, vAoMapUv ).r';
if (!THREE.ShaderChunk.aomap_fragment.includes(AO_READ)) console.warn('materials.js: three.js reads the occlusion map differently now; AO_SHARED needs another look');
const AO_SHARED = THREE.ShaderChunk.aomap_fragment.replace(AO_READ, 'texelRoughness.r');

/**
 * Patches a MeshStandardMaterial with world-space weathering and weather response.
 * opts: macro (tiling break-up + grime), ground (slab joints, puddles, ripples), planar, dark (soaked albedo), wetRough,
 * bare (a wash that comes off in places, on a level's fine look), steel (rust instead of damp there)
 */
export function patchSurface(mat, opts = {}) {
  const o = { macro: true, ground: false, soft: false, planar: false, bare: false, steel: false, dark: 0.8, wetRough: 0.45, rough: 1, ...opts };
  // the three numbers are uniforms (soaked albedo, wet roughness, roughness scale): written into the shader text, every
  // different number would be one more program to compile
  const numbers = { value: new THREE.Vector3(o.dark, o.wetRough, o.rough || 1) };
  // Occlusion, roughness and metalness mostly come packed in one texture, set as three maps: three.js then reads the
  // same texel three times, each with its own filtering. Read once, the other two take it from the first.
  const arm = mat.roughnessMap, sameMetal = !!arm && mat.metalnessMap === arm, sameAO = !!arm && mat.aoMap === arm;
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    prev?.(sh, r);
    const fine = FINE.on;
    surfUniforms(sh); sh.uniforms.uSurf = numbers;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + SURF_VERT_PARS)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + SURF_VERT);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + SURF_FRAG_PARS + '\nuniform vec3 uSurf;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        gUp = smoothstep(0.3, 0.9, vWNrm.y);
        float sExp = rainExposure(vWPos, vWNrm);
        gWet = uWet * sExp * mix(0.6, 1.0, gUp);
        ${o.macro ? `float macro = fbm(vWPos.xz * 0.11 + vWPos.y * 0.13);
        diffuseColor.rgb *= mix(0.76, 1.12, macro);` : 'float macro = 0.5;'}
        ${o.ground ? `
        ${o.soft ? 'float jd = 1.0;' : `vec2 sj = abs(fract(vWPos.xz / 7.0 + 0.5) - 0.5) * 7.0; float jd = min(sj.x, sj.y);
        float joint = 1.0 - smoothstep(0.012, 0.035, jd);
        diffuseColor.rgb *= (0.9 + 0.2 * h21(floor(vWPos.xz / 7.0 + 0.5))) * mix(1.0, 0.4, joint);`}
        float patchN = fbmB(vWPos.xz * 0.045 + 31.7); diffuseColor.rgb *= mix(1.0, 0.72, smoothstep(0.56, 0.6, patchN) * 0.7);
        float pm = fbm(vWPos.xz * 0.21 + 4.7) * 0.72 + vnoise(vWPos.xz * 1.9) * 0.2 + (1.0 - smoothstep(0.0, 0.5, jd)) * 0.07;
        float pth = mix(0.74, 0.535, uWet);
        gPuddle = smoothstep(pth, pth + 0.035, pm) * gWet * gUp;
        gWet = max(gWet * (0.72 + 0.28 * smoothstep(pth - 0.22, pth, pm)), gPuddle);` : o.macro ? `
        float streak = fbm(vec2(dot(vWPos.xz, vec2(1.7, 1.3)) * 2.3, vWPos.y * 0.22));
        float grime = 1.0 - smoothstep(0.0, 1.1, vWPos.y + (macro - 0.5) * 1.2);
        diffuseColor.rgb *= mix(1.0, 0.56, grime * 0.8 * (1.0 - gUp)) * mix(1.0, 0.72, smoothstep(0.5, 0.75, streak) * 0.8 * (1.0 - gUp));${fine ? (o.steel ? FINE_STEEL : FINE_WALL) : ''}` : ''}
        diffuseColor.rgb *= mix(1.0, uSurf.x, gWet);
        ${o.ground ? 'diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.5, 0.55, 0.6), gPuddle);' : ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor *= uSurf.z;
        roughnessFactor = mix(roughnessFactor, max(0.07, roughnessFactor * uSurf.y), gWet);
        float rivK = gWet * (1.0 - gUp) * 0.55 * uRain;                  // rain running down a wall: none on the flat, none in the dry
        if (rivK > 0.002) roughnessFactor = mix(roughnessFactor, 0.1, smoothstep(0.55, 0.8, vnoise0(vec2(dot(vWPos.xz, vec2(7.1, 5.3)), vWPos.y * 0.6 + uTime * 0.22))) * rivK);
        ${o.ground ? 'roughnessFactor = mix(roughnessFactor, 0.02, gPuddle);' : ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        ${o.ground ? `if (gPuddle > 0.01) {
          vec2 rp = uRain > 0.0 ? ripples(vWPos.xz * 1.5, uTime) * uRain * 0.3 : vec2(0.0);
          vec3 rn = normalize(nonPerturbedNormal + (viewMatrix * vec4(rp.x, 0.0, rp.y, 0.0)).xyz);
          normal = normalize(mix(normal, rn, gPuddle));
        }` : ''}`);
    // The sky lights every face as if nothing stood over it. A floor under a roof would take the zenith's blue, which it
    // cannot see: there the sky's light is taken by a level's own factor (env.roofLight; 1 leaves it as it is).
    if (fine && o.bare) sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + FINE_BARE);
    if (fine) sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n  irradiance += uBounce * (0.5 - 0.5 * vWNrm.y) * sExp;');      // more of it the more a face looks down, none under a roof
    sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n#ifdef USE_ENVMAP\n  iblIrradiance *= mix(uRoofLight, vec3(1.0), clamp(sExp + 1.0 - gUp, 0.0, 1.0));\n#endif');
    if (o.planar) sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n' + PLANAR_FRAG);
    if (LAMPS.rings < 2) sh.fragmentShader = sh.fragmentShader.replace('for (int k = 0; k < 2; k++) {', 'for (int k = 0; k < 1; k++) {');      // the setting for built-in graphics: one layer of rain rings in a puddle, not two
    if (sameMetal) sh.fragmentShader = sh.fragmentShader.replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metalness * texelRoughness.b;');
    if (sameAO) sh.fragmentShader = sh.fragmentShader.replace('#include <aomap_fragment>', AO_SHARED);
  };
  const key = 'surf:' + ['macro', 'ground', 'soft', 'planar'].filter((k) => o[k]).join('+') + (sameMetal ? '+m' : '') + (sameAO ? '+ao' : '') + (mat.userData.vm ? ':vm' : '');
  // what wears on the fine look makes a program of its own only there: without it the shader text is the same
  const worn = (o.bare ? '+bare' : '') + (o.steel && o.macro && !o.ground ? '+steel' : '');
  mat.customProgramCacheKey = () => key + lampKey() + (FINE.on ? fineKey() + worn : '');
  surfaces.add(mat); mat.addEventListener('dispose', () => surfaces.delete(mat));
  return mat;
}

const matCache = new Map();
export async function getMaterial(key) {
  if (matCache.has(key)) return matCache.get(key);
  const def = MATS[key] || MATS.wall;
  const p = (async () => {
    if (def.paint) {
      const map = canvasTex(1024, PAINTED[def.paint]); map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = aniso;
      const m = new THREE.MeshStandardMaterial({ map, roughness: def.roughness ?? 0.82, metalness: 0, vertexColors: true });
      m.userData.tile = def.tile;
      return patchSurface(m, { dark: def.dark ?? 1 });
    }
    const [diff, nor, arm] = await Promise.all([loadTex(def.id + '_diff', true), loadTex(def.id + '_nor'), loadTex(def.id + '_arm')]);
    const m = new THREE.MeshStandardMaterial({
      map: def.gray ? grayCopy(diff) : diff, normalMap: nor, aoMap: arm, roughnessMap: arm, metalnessMap: arm,
      roughness: 1, metalness: 1, color: def.color ?? 0xffffff, vertexColors: true, envMapIntensity: def.env ?? 1,
    });
    m.userData.tile = def.tile;
    if (def.gain) m.color.multiplyScalar(def.gain);
    if (def.metal != null) m.metalness = def.metal;
    patchSurface(m, { ground: !!def.ground, soft: !!def.soft, planar: !!def.planar, bare: !!def.bare, steel: !!def.steel, dark: def.dark ?? 1, rough: def.rough });
    return m;
  })();
  matCache.set(key, p);
  return p;
}

// ---- small procedural textures -------------------------------------------------------------
export function canvasTex(size, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = Array.isArray(size) ? size[0] : size; c.height = Array.isArray(size) ? size[1] : size;
  draw(c.getContext('2d'), c.width, c.height);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
export const softDot = () => canvasTex(128, (g, s) => {
  const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.35, 'rgba(255,255,255,0.55)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, s, s);
});

/** Makes a material draw in front of the world (first-person weapon) while keeping its own depth order. */
export function viewmodelDepth(mat) {
  if (mat.userData.vm) return mat;
  mat.userData.vm = true;
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    prev?.(sh, r);
    sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\ngl_Position.z = mix(-gl_Position.w, gl_Position.z, 0.06);');
  };
  mat.customProgramCacheKey = () => 'vm' + lampKey();
  return mat;
}
