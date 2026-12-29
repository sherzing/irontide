// Renderer, lighting environment and the post-processing pipeline.
//
// Frame:  shadow maps -> planar reflection (wet ground) -> scene (MSAA, HDR, depth texture)
//         -> ambient occlusion from depth -> ray-marched sun shafts + lamp glow (half res, blurred)
//         -> composite (AO, height fog, in-scatter) -> bloom -> tone map + grade -> screen
import * as THREE from 'three';
import { loadSky } from './sky.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { G, blankTexture } from './globals.js';
import { bakeNoise, setLampMap, setSurfaceFine } from './materials.js';

// scale: render resolution multiplier · dpr: device-pixel-ratio cap · vol: shaft ray steps · refl: reflection resolution scale
// uhd770 is made for the graphics built into office PCs (an Intel UHD Graphics 770 holds 60 frames a second with it at a
// 1920x1080 screen where the governor may draw it as small as 845x475, docs/sdlc/office-graphics/): px: the most pixels
// it draws (a larger screen gets the picture scaled up) · floor: the fewest the frame-rate governor may go down to
// (not set: 55 % of each side) · lamps: how many of a level's lamps light it, read from the level's lamp map instead of
// kept as lights (materials.js) · glow: lamps that glow in the haze (lights + 2 elsewhere) · fxaa: edges smoothed in
// the last pass · sharpen: how much the last pass sharpens (0.35 elsewhere)
export const QUALITY = {
  uhd770: { scale: 1, dpr: 1, px: 1536 * 864, shadow: 1024, shadowEvery: 4, vmAO: 0, msaa: 0, ao: 0, vol: 0, refl: 0, aniso: 4, rain: 0.45, lights: 0, lamps: 14, glow: 8, fxaa: true, sharpen: 0.5, pointShadows: false },
  low: { scale: 0.8, dpr: 1, shadow: 2048, shadowEvery: 3, vmAO: 0, msaa: 0, ao: 0, vol: 0, refl: 0, aniso: 4, rain: 0.45, lights: 6, pointShadows: false },
  medium: { scale: 1, dpr: 1.25, shadow: 2048, shadowEvery: 2, msaa: 2, ao: 0, vol: 12, refl: 0.4, aniso: 8, rain: 0.7, lights: 10, pointShadows: false },
  high: { scale: 1, dpr: 1.5, shadow: 4096, shadowEvery: 2, msaa: 4, ao: 0.5, vol: 20, refl: 0.5, aniso: 8, rain: 1, lights: 14, pointShadows: false, detail: true },
  ultra: { scale: 1, dpr: 2, shadow: 4096, msaa: 4, ao: 1, vol: 32, refl: 0.75, aniso: 16, rain: 1.4, lights: 16, pointShadows: true, detail: true },
  // sharp is for a strong machine with a dense screen (an Apple-silicon MacBook): the picture at the screen's own
  // sharpness, paid for with pixels that cost little. Lamps come from the map and edges are smoothed in the last pass,
  // as on uhd770; what High pays most for in every pixel (shade in corners, four samples a pixel, lamps as lights) is
  // left out, the shafts get a short march and the wet ground's mirror a quarter of the picture's size (as many
  // pixels as High's has once the governor has made High small; without it wet ground turns pale). On a UHD 770 at
  // 1920x1080 a frame of it is half of High's (32 ms against 62 on Drydock: the shafts 1.5 ms of it, the mirror 6,
  // nearly all of that its triangles, which a strong machine draws for little). The sun's shadow, the textures and
  // the rain keep High's measure (rings: the layers of rain rings in a puddle, 1 where lamps come from the map
  // unless set). Chosen by hand: Auto never picks it, and it is no step on the way down (docs/sdlc/detail-level/).
  sharp: { scale: 1, dpr: 2, shadow: 4096, shadowEvery: 2, msaa: 0, ao: 0, vol: 10, refl: 0.25, aniso: 16, rain: 1, lights: 0, lamps: 14, glow: 16, rings: 2, fxaa: true, pointShadows: false, detail: true },
};
/** The settings from the cheapest to draw to the dearest: the way down for a machine that cannot hold its frame rate. */
export const QUALITY_ORDER = ['uhd770', 'low', 'medium', 'high', 'ultra'];
/**
 * The setting a machine starts on under "Auto", by the name its graphics chip gives the browser. Only a first guess:
 * the governor steps it down when it does not hold (Engine.adapt), and some browsers hide the name (Brave says
 * "Brave", Safari "Apple GPU"): those start on High like every chip not listed here.
 * SMALL: NVIDIA's small workstation cards and entry cards. One of them, a T400 on a 3840x2160 screen, drew High every
 * 270 ms and held 60 a second on Low (irontide-ddk); the others are listed for being of its class, not measured.
 */
const SMALL = /\b(T(400|500|550|600|1000|1200|2000)|P(400|520|600|620|1000)|GT ?\d{3,4}M?|MX ?\d{3}|NVS ?\d+)\b/;
export function pickQuality(chip) {
  const n = String(chip || '');
  if (/NVIDIA|GeForce|Quadro/i.test(n) && SMALL.test(n)) return 'low';
  if (/Intel/i.test(n) && !/Arc/i.test(n)) return /Iris|Xe Graphics|\((RPL|ADL)-P\)/i.test(n) ? 'low' : 'uhd770';      // built into the processor: the 96-unit ones hold Low, the rest (UHD, HD) get their own setting
  if (/Apple M1(?! (Pro|Max|Ultra))/.test(n)) return 'medium';
  return 'high';
}
const MAX_GLOW = 16;
const SHADOW_FIT = 200, SHADOW_RANGE = 80;   // widest level one shadow map covers whole (m) · ground radius the travelling one covers (m)
const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

// ---- sun shafts: march the view ray through height fog, sampling the sun's shadow map; plus analytic lamp glow
const VolShader = {
  uniforms: {
    tDepth: { value: null }, tShadow: { value: null }, uProjInv: { value: new THREE.Matrix4() }, uCamWorld: { value: new THREE.Matrix4() }, uShadowMat: { value: new THREE.Matrix4() },
    uCamPos: { value: new THREE.Vector3() }, uSunDir: { value: new THREE.Vector3() }, uSunCol: { value: new THREE.Color() },
    uDensity: { value: 0.01 }, uFall: { value: 0.08 }, uBaseY: { value: 0 }, uMaxDist: { value: 90 }, uGlow: { value: 1 }, uG: { value: 0.72 },
    uLightPos: { value: Array.from({ length: MAX_GLOW }, () => new THREE.Vector4()) }, uLightCol: { value: Array.from({ length: MAX_GLOW }, () => new THREE.Color()) }, uLightN: { value: 0 },
  },
  vertexShader: VS,
  fragmentShader: /* glsl */`
    uniform sampler2D tDepth; uniform highp sampler2DShadow tShadow;
    uniform mat4 uProjInv, uCamWorld, uShadowMat; uniform vec3 uCamPos, uSunDir, uSunCol;
    uniform float uDensity, uFall, uBaseY, uMaxDist, uGlow, uG;
    uniform vec4 uLightPos[${MAX_GLOW}]; uniform vec3 uLightCol[${MAX_GLOW}]; uniform int uLightN;
    varying vec2 vUv;
    float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
    float hg(float c, float g){ float g2 = g * g; return (1.0 - g2) / pow(1.0 + g2 - 2.0 * g * c, 1.5); }
    void main(){
      float depth = texture2D(tDepth, vUv).r;
      vec4 vp = uProjInv * vec4(vUv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0); vp.xyz /= vp.w;
      float dist = length(vp.xyz);
      vec3 rd = normalize(mat3(uCamWorld) * vp.xyz);
      bool sky = depth >= 0.999999;
      vec3 col = vec3(0.0);
      #if STEPS > 0
        float tmax = sky ? uMaxDist : min(dist, uMaxDist);
        float dt = tmax / float(STEPS);
        float t = dt * ign(gl_FragCoord.xy);
        float sum = 0.0, tr = 1.0;
        for (int i = 0; i < STEPS; i++) {
          vec3 p = uCamPos + rd * t;
          float dens = uDensity * exp(-(p.y - uBaseY) * uFall);
          vec4 sc = uShadowMat * vec4(p, 1.0);
          float vis = 1.0;
          if (sc.x > 0.0 && sc.x < 1.0 && sc.y > 0.0 && sc.y < 1.0 && sc.z > 0.0 && sc.z < 1.0) vis = texture(tShadow, vec3(sc.xy, sc.z - 0.0008));
          sum += tr * dens * vis;
          tr *= exp(-dens * dt);
          t += dt;
        }
        float c = dot(rd, uSunDir);
        col += uSunCol * (sum * dt) * (hg(c, uG) * 0.6 + hg(c, 0.15) * 0.4) * 0.0796;
      #endif
      // lamps: closed-form in-scatter of a 1/r^2 light with a hard range, up to the first surface
      float tm = sky ? 4000.0 : dist;
      for (int i = 0; i < ${MAX_GLOW}; i++) {
        if (i >= uLightN) break;
        vec3 q = uCamPos - uLightPos[i].xyz; float R = uLightPos[i].w;
        float b = dot(rd, q), h2 = dot(q, q) - b * b;
        if (h2 > R * R) continue;
        float s = sqrt(R * R - h2), t0 = max(-b - s, 0.0), t1 = min(-b + s, tm);
        if (t1 <= t0) continue;
        float h = sqrt(max(h2, 0.0009));
        float I = (atan((t1 + b) / h) - atan((t0 + b) / h)) / h - (t1 - t0) / (R * R);
        col += uLightCol[i] * max(I, 0.0) * uGlow;
      }
      gl_FragColor = vec4(col, dist);
    }`,
};

// ---- depth-aware separable blur for the half-res volumetric buffer
const BlurShader = {
  uniforms: { tIn: { value: null }, uDir: { value: new THREE.Vector2() } },
  vertexShader: VS,
  fragmentShader: /* glsl */`
    uniform sampler2D tIn; uniform vec2 uDir; varying vec2 vUv;
    void main(){
      vec4 c = texture2D(tIn, vUv); float d0 = c.a, w = 0.227; vec3 acc = c.rgb * w;
      float gk[4]; gk[0] = 0.1945; gk[1] = 0.1216; gk[2] = 0.0541; gk[3] = 0.0162;
      for (int i = 0; i < 4; i++) {
        for (int sgn = -1; sgn <= 1; sgn += 2) {
          vec4 s = texture2D(tIn, vUv + uDir * float((i + 1) * sgn) * 1.5);
          float ww = gk[i] * exp(-abs(s.a - d0) / (0.12 * d0 + 0.08));
          acc += s.rgb * ww; w += ww;
        }
      }
      gl_FragColor = vec4(acc / w, d0);
    }`,
};

// ---- composite: ambient occlusion, exponential height fog with a sun-side tint, add the shafts
const CompositeShader = {
  uniforms: {
    tColor: { value: null }, tDepth: { value: null }, tVol: { value: null }, tAO: { value: null },
    uProjInv: { value: new THREE.Matrix4() }, uCamWorld: { value: new THREE.Matrix4() }, uCamPos: { value: new THREE.Vector3() }, uSunDir: { value: new THREE.Vector3() },
    uFogCol: { value: new THREE.Color(0.5, 0.5, 0.5) }, uFogSun: { value: new THREE.Color(1, 0.7, 0.4) },
    uFogDensity: { value: 0.004 }, uFogFall: { value: 0.06 }, uFogBaseY: { value: 0 }, uFogSky: { value: 1 }, uAO: { value: 1 },
    uProj: { value: new THREE.Vector4() }, uVmScale: { value: 1 }, uVmAO: { value: 1 }, uAspect: { value: 1 },
  },
  vertexShader: VS,
  fragmentShader: /* glsl */`
    uniform sampler2D tColor, tDepth, tVol, tAO;
    uniform mat4 uProjInv, uCamWorld; uniform vec3 uCamPos, uSunDir, uFogCol, uFogSun;
    uniform float uFogDensity, uFogFall, uFogBaseY, uFogSky, uAO, uVmScale, uVmAO, uAspect; uniform vec4 uProj;
    varying vec2 vUv;
    // The first-person weapon is drawn with its own FOV and with depth squeezed into the first 6 % of the range
    // (see materials.js viewmodelDepth). Undo both to get its true view-space position, for contact shadowing.
    vec3 vmPos(vec2 uv){
      float D = texture2D(tDepth, uv).r; if (D > 0.0602) return vec3(0.0, 0.0, -1e3);
      float L = uProj.w / (D / 0.03 - 1.0 + uProj.z); vec2 n = uv * 2.0 - 1.0;
      return vec3(n.x / (uVmScale * uProj.x) * L, n.y / (uVmScale * uProj.y) * L, -L);
    }
    float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
    float vmAO(){
      vec3 P = vmPos(vUv), N = normalize(cross(dFdx(P), dFdy(P))); if (N.z < 0.0) N = -N;
      const float R = 0.017; float rad = R * uVmScale * uProj.y / max(-P.z, 0.05) * 0.5, ang = ign(gl_FragCoord.xy) * 6.2832, occ = 0.0;
      for (int i = 0; i < 12; i++) {
        float r = sqrt((float(i) + 0.5) / 12.0) * rad, a = ang + float(i) * 2.399963;
        vec3 v = vmPos(vUv + vec2(cos(a) / uAspect, sin(a)) * r) - P; float d2 = dot(v, v);
        occ += max(0.0, dot(v, N) - 0.0007) / (d2 + 0.000012) * step(d2, R * R * 3.0);
      }
      return clamp(1.0 - occ * (R / 12.0) * 1.15, 0.0, 1.0);
    }
    void main(){
      vec3 col = texture2D(tColor, vUv).rgb;
      float depth = texture2D(tDepth, vUv).r;
      vec4 vp = uProjInv * vec4(vUv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0); vp.xyz /= vp.w;
      float dist = length(vp.xyz);
      bool sky = depth >= 0.999999;
      if (dist > 0.14) {                                    // closer than this is the first-person weapon
        vec3 rd = normalize(mat3(uCamWorld) * vp.xyz);
        #ifdef USE_AO
          if (!sky) col *= mix(1.0, texture2D(tAO, vUv).r, uAO);
        #endif
        float d = sky ? 6000.0 * uFogSky : dist;
        float k = uFogFall * rd.y;
        float f = abs(k * d) < 0.001 ? d : (1.0 - exp(-k * d)) / k;
        float T = exp(-uFogDensity * exp(-(uCamPos.y - uFogBaseY) * uFogFall) * f);
        float c = max(dot(rd, uSunDir), 0.0);
        vec3 fog = mix(uFogCol, uFogSun, pow(c, 7.0) * 0.75 + pow(c, 48.0) * 0.15);
        col = col * T + fog * (1.0 - T);
        #ifdef USE_VOL
          col += texture2D(tVol, vUv).rgb;
        #endif
      } else if (uVmAO > 0.0) { float ao = vmAO(); col *= mix(1.0, ao * ao * 0.6 + ao * 0.4, uVmAO); }
      gl_FragColor = vec4(col, 1.0);
    }`,
};

// ---- final: sharpen, tone map (ACES fit), display transform, grade, lens artefacts, overlays
const FinalShader = {
  uniforms: {
    tColor: { value: null }, uTexel: { value: new THREE.Vector2() }, uExposure: { value: 1 }, time: { value: 0 }, aspect: { value: 1 },
    vignette: { value: 0.34 }, grain: { value: 0.03 }, ca: { value: 0.0011 }, hurt: { value: 0 }, scope: { value: 0 }, sharpen: { value: 0.35 },
    sat: { value: 1.04 }, contrast: { value: 0.14 }, uShadowTint: { value: new THREE.Color(0, 0.012, 0.02) }, uHighTint: { value: new THREE.Color(0.02, 0.008, -0.012) },
  },
  vertexShader: VS,
  fragmentShader: /* glsl */`
    uniform sampler2D tColor; uniform vec2 uTexel; uniform float uExposure, time, aspect, vignette, grain, ca, hurt, scope, sharpen, sat, contrast;
    uniform vec3 uShadowTint, uHighTint; varying vec2 vUv;
    float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    vec3 fit(vec3 v){ vec3 a = v * (v + 0.0245786) - 0.000090537; vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081; return a / b; }
    vec3 aces(vec3 c){
      const mat3 mi = mat3(vec3(0.59719, 0.07600, 0.02840), vec3(0.35458, 0.90834, 0.13383), vec3(0.04823, 0.01566, 0.83777));
      const mat3 mo = mat3(vec3(1.60475, -0.10208, -0.00327), vec3(-0.53108, 1.10813, -0.07276), vec3(-0.07367, -0.00605, 1.07602));
      return clamp(mo * fit(mi * (c * uExposure / 0.6)), 0.0, 1.0);
    }
    #ifdef FXAA
      // a colour with the weight it is blended at, so that one glaring pixel does not swallow its neighbours; .a is the weight
      vec4 tap(vec2 uv){ vec3 c = texture2D(tColor, uv).rgb; float w = 1.0 / (1.0 + dot(c, vec3(0.2126, 0.7152, 0.0722)) * uExposure / 0.6); return vec4(c * w, w); }
      float luma(vec4 t){ return sqrt(1.0 - t.a); }      // brightness as the eye gets it, 0 to 1: edges are looked for where they will show
    #endif
    void main(){
      vec2 c = vUv - 0.5; float r2 = dot(c, c);
      #ifdef FXAA
        // Edge smoothing without a second set of samples (after FXAA 3.11's console version): where the four corners
        // and the middle differ, blend along the edge they outline. Where they do not, there is texture: sharpen it.
        vec4 m = tap(vUv), nw = tap(vUv + vec2(-uTexel.x, uTexel.y)), ne = tap(vUv + uTexel), sw = tap(vUv - uTexel), se = tap(vUv + vec2(uTexel.x, -uTexel.y));
        float lm = luma(m), lnw = luma(nw), lne = luma(ne), lsw = luma(sw), lse = luma(se);
        float lo = min(lm, min(min(lnw, lne), min(lsw, lse))), hi = max(lm, max(max(lnw, lne), max(lsw, lse)));
        vec3 col = m.rgb / m.a;
        if (hi - lo > max(0.035, hi * 0.11)) {
          vec2 dir = vec2(-((lnw + lne) - (lsw + lse)), (lnw + lsw) - (lne + lse));
          dir = clamp(dir / (min(abs(dir.x), abs(dir.y)) + max((lnw + lne + lsw + lse) * 0.03125, 0.0078125)), -8.0, 8.0) * uTexel;
          vec4 a = tap(vUv - dir / 6.0) + tap(vUv + dir / 6.0), b = a + tap(vUv - dir * 0.5) + tap(vUv + dir * 0.5);
          float lb = sqrt(1.0 - b.a * 0.25);
          col = lb < lo || lb > hi ? a.rgb / a.a : b.rgb / b.a;
        } else if (sharpen > 0.0) {
          vec3 n = (nw.rgb + ne.rgb + sw.rgb + se.rgb) / (nw.a + ne.a + sw.a + se.a);
          col += clamp((col - n) * sharpen, -0.3 * col, 0.3 * col);
        }
      #else
        vec2 off = c * r2 * ca * 6.0;
        vec3 col = vec3(texture2D(tColor, vUv + off).r, texture2D(tColor, vUv).g, texture2D(tColor, vUv - off).b);
        if (sharpen > 0.0) {
          vec3 n = (texture2D(tColor, vUv + vec2(uTexel.x, 0.0)).rgb + texture2D(tColor, vUv - vec2(uTexel.x, 0.0)).rgb + texture2D(tColor, vUv + vec2(0.0, uTexel.y)).rgb + texture2D(tColor, vUv - vec2(0.0, uTexel.y)).rgb) * 0.25;
          col += clamp((col - n) * sharpen, -0.3 * col, 0.3 * col);
        }
      #endif
      col = aces(max(col, 0.0));
      col = mix(col * 12.92, 1.055 * pow(col, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, col));      // sRGB
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(l), col, sat);
      col = mix(col, col * col * (3.0 - 2.0 * col), contrast);
      col += uShadowTint * (1.0 - l) * (1.0 - l) + uHighTint * l * l;
      col *= 1.0 - vignette * smoothstep(0.1, 0.62, r2);
      col = mix(col, vec3(l) * vec3(1.0, 0.25, 0.2), hurt * smoothstep(0.02, 0.5, r2) * 0.85);
      col += (hash(vUv * vec2(1920.0, 1080.0) + fract(time) * 100.0) - 0.5) * grain * (1.0 - l * 0.6);
      if (scope > 0.0) {
        vec2 s = vec2(c.x * aspect, c.y); float d = length(s);
        float edge = smoothstep(0.43, 0.445, d);
        float lines = max(step(abs(s.x), 0.0012) * step(0.012, abs(s.y)), step(abs(s.y), 0.0012) * step(0.012, abs(s.x)));
        lines = max(lines, step(abs(s.x), 0.004) * step(0.16, abs(s.y)));
        lines = max(lines, step(abs(s.y), 0.004) * step(0.16, abs(s.x)));
        col = mix(col, vec3(0.0), max(edge, lines * 0.9) * scope);
        col *= mix(1.0, 1.0 - smoothstep(0.25, 0.44, d) * 0.55, scope);
      }
      gl_FragColor = vec4(col, 1.0);
    }`,
};

const mat = (sh, defines) => new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.clone(sh.uniforms), vertexShader: sh.vertexShader, fragmentShader: sh.fragmentShader, defines: defines || {}, depthTest: false, depthWrite: false, toneMapped: false });

const BEAT = 1 / 60;        // s: the frame rate the governor holds, and the screen's beat until faster frames show a faster screen
const STEP = 0.9;           // the drawn size goes down and up in steps of this, each way of the picture
const SECOND = 1;           // s: the governor judges the frames of each second together
const UNDRAWN = 4;          // frames the governor leaves undrawn to see whether the drawing is what makes frames late
const LONG = 0.25;          // s: a frame that took longer is a pause or a hitch and tells nothing, unless the two before it took as long: then it is the machine's pace
const LOST = 2.5;           // beats: a frame that takes longer at a setting's smallest size shows 20 a second or fewer there, and the setting is given up at once
const RELAX = 1.1;          // a step up refused for the chip's time at which frames were once late: ten more seconds on the beat, and that time counts a tenth less
const HELD = 1.25;          // a step up that held: the chip's time at which frames were late is at least this much above what it takes now, so the next step is not refused for it
/**
 * The chip's timer is caught out when it tells more than this many times what the frames came apart, none of them
 * late. The owner's MacBook told 18.2 ms at its least in such seconds, 1.09 times its beat of 16.7 ms.
 */
const UNTRUE = 1.03;
/** How a frame's drawing time goes with the picture, from one size to another (each a share of the full side): about a third of a frame does not grow with it. */
const grown = (from, to) => 0.3 + 0.7 * (to * to) / (from * from);
const ms1 = (s) => Math.round(s * 10000) / 10;      // seconds as ms with one decimal, for what the governor says

/**
 * What the frame-rate governor (Engine.adapt) knows as a page starts. `node scripts/governor-test.mjs` runs it against
 * machines made of numbers. wall, wsum: the wall clock at the last frame and what the counted frames of this second
 * took by it (a browser's frame clock jumps from beat to beat: frames that come every 26 ms read 33, 17, 33 on it)
 * probe: frames still to be left undrawn · asked: which of them this is (0: none) · quick: the shortest time an undrawn
 * one took by the wall clock, s (Infinity: not known) · drawing: whether the drawing is what makes frames late, as last
 * judged (null: not judged) · wasSlow: the second before had late frames too · slowT: s of frames all on one later beat
 * slower: the beats of the screen to one held, where that is more than its own · okDyn: the size that last held the
 * screen's own beat (0: not known) · before, work: ms of a frame gone before the drawing starts, and ms the page works
 * on one from the start of its turn to the end of the drawing · gpu, gpuN: the chip's own time for a frame, ms, and
 * how many it told of (0: the browser does not tell, or is not believed) · untrue: seconds running in which the timer
 * told more than a beat while no frame was late · limit: the chip's time at which frames were last late
 * why: why the last step up was refused, in words
 */
export const newGov = () => ({ beat: BEAT, last: 0, wall: 0, wsum: 0, gaps: new Float32Array(120), n: 0, long: 0, t: 0, frames: 0, missed: 0, clean: 0, floorT: 0, hold: 0, upAt: 0, wait: 60, tried: 0, gpu: 0, gpuN: 0, untrue: 0, probe: 0, asked: 0, quick: Infinity, drawing: null, askedAt: -1e9, wasSlow: false, limit: Infinity, before: 0, work: 0, slowT: 0, slower: 0, okDyn: 0, why: '' });

export class Engine {
  /** qualityName: a preset's name, or a function that gets the WebGL context and returns one (main.js picks by the chip's name). */
  constructor(canvas, qualityName = 'high') {
    this.canvas = canvas;
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false, alpha: false });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false;
    r.toneMapping = THREE.NoToneMapping;                       // tone mapping happens in the final pass
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.info.autoReset = false;
    bakeNoise(r);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(75, 1, 0.04, 2500);
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);
    this.fx = new THREE.Group(); this.fx.name = 'fx';          // sprites, tracers, flashes
    this.scene.add(this.fx);
    // Nets and mesh: see-through, and drawn over the haze. Drawn with the scene they would take the haze of whatever
    // lies behind them, the sky's too, and fade out before it. They test themselves against the scene's depth
    // (dressing-site.js VEIL); a level puts its own in when it is shown (levelbuild.js).
    this.veil = new THREE.Scene();
    this.sun = new THREE.DirectionalLight(0xffc48a, 5);
    this.sun.castShadow = true;
    this.scene.add(this.sun, this.sun.target);
    this.sunDir = new THREE.Vector3(0.4, 0.3, 0.6).normalize();
    this.time = 0; this.hurt = 0; this.scope = 0; this.exposure = 1; this.fade = 1; this.eye = 1; this.shelter = 0;
    this.dynamic = true; this.dyn = 1; this.dynMin = 0.55;
    this.gov = newGov();
    this.books = {}; this.bookName = 'match';                  // the governor's books: see book()
    this.timerLies = false;                                    // the browser's chip timer was caught telling more than a beat for frames on the beat (adapt)
    this.onStruggle = null;                                    // called when the smallest size does not hold the frame rate either: main.js may step the setting down
    this.onGovern = null;                                      // told each change of the drawn size and of the beat held, in words (main.js writes it to the trace)
    this.reflectY = null; this.noReflect = [];                 // objects hidden while the reflection is rendered
    this.glow = []; this.flashes = [];                         // flashes: the lights of muzzle flashes and explosions (fx.js, viewmodel.js)
    this.stats = { calls: 0, tris: 0 };
    this.quad = new FullScreenQuad();
    this.reflCam = new THREE.PerspectiveCamera();
    this.mVol = null;
    const gl = r.getContext();
    this.timer = gl.getExtension('EXT_disjoint_timer_query_webgl2'); this.queries = []; this.query = null;      // how long the graphics chip takes over a frame, where the browser tells
    this.setQuality(typeof qualityName === 'function' ? qualityName(gl) : qualityName);
    addEventListener('resize', () => this.resize());
  }

  setQuality(name) {
    this.qualityName = QUALITY[name] ? name : 'high';
    const q = this.q = QUALITY[this.qualityName];
    this.dyn = 1; this.settle(2); this.books = {};            // a new setting starts at full size, in the menu and in a match
    setLampMap(q.lamps > 0, q.rings);                          // every lit material is compiled anew when this changes: its lights change with it
    this.mVol?.dispose(); this.mBlur?.dispose(); this.mComp?.dispose(); this.mFinal?.dispose();
    this.mVol = mat(VolShader, { STEPS: q.vol });
    this.mBlur = mat(BlurShader);
    this.ao = q.ao;                                            // shade in corners: the setting's own; a level's fine look may bring it where the setting has none (setShade)
    this.mComp = mat(CompositeShader, { ...(this.ao ? { USE_AO: 1 } : {}), USE_VOL: 1 });
    this.mFinal = mat(FinalShader, q.fxaa ? { FXAA: 1 } : {});
    this.mFinal.uniforms.sharpen.value = q.sharpen ?? 0.35;
    this.sun.shadow.mapSize.set(q.shadow, q.shadow);
    this.sun.shadow.map?.dispose(); this.sun.shadow.map = null;
    this.buildTargets();
    if (this.env) this.applyEnv(this.env);
  }

  /** Creates the render targets and passes for the current quality preset (sizes are set by fit()). */
  buildTargets() {
    const q = this.q;
    for (const k of ['sceneRT', 'postRT', 'volA', 'volB', 'reflRT']) { this[k]?.depthTexture?.dispose(); this[k]?.dispose(); this[k] = null; }
    this.gtao?.dispose(); this.gtao = null; this.bloom?.dispose();
    const hdr = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.sceneRT = new THREE.WebGLRenderTarget(8, 8, { ...hdr, samples: q.msaa, depthTexture: new THREE.DepthTexture(8, 8) });
    this.postRT = new THREE.WebGLRenderTarget(8, 8, { ...hdr, depthBuffer: false });
    this.volA = new THREE.WebGLRenderTarget(4, 4, { ...hdr, depthBuffer: false });
    this.volB = new THREE.WebGLRenderTarget(4, 4, { ...hdr, depthBuffer: false });
    if (q.refl) this.reflRT = new THREE.WebGLRenderTarget(4, 4, { ...hdr, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    G.tRefl.value = this.reflRT ? this.reflRT.texture : blankTexture;
    this.buildShade();
    this.bloom = new UnrealBloomPass(new THREE.Vector2(8, 8), 0.2, 0.75, 1.1);
    this.fit();
  }

  /** The pass that computes shade in corners, at `this.ao` of the picture's size (0: none). */
  buildShade() {
    this.gtao?.dispose(); this.gtao = null;
    if (!this.ao) return;
    const g = this.gtao = new GTAOPass(this.scene, this.camera, 8, 8, { depthTexture: this.sceneRT.depthTexture });
    g.output = GTAOPass.OUTPUT.Off;
    g.updateGtaoMaterial({ radius: 0.85, distanceExponent: 1.3, thickness: 1.2, scale: 1.4, samples: this.ao >= 1 ? 16 : 10, distanceFallOff: 1, screenSpaceRadius: false });
    g.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: this.ao >= 1 ? 12 : 8 });
  }

  /** Shade in corners for a level whose fine look asks for it on a setting that has none: the pass and the
   *  shader that lays it over the picture are made anew when the size asked for changes. */
  setShade(ao) {
    if (ao === this.ao) return;
    this.ao = ao;
    this.mComp.dispose(); this.mComp = mat(CompositeShader, { ...(ao ? { USE_AO: 1 } : {}), USE_VOL: 1 });
    this.buildShade(); this.fit();
  }

  /** Sizes everything to the window, the quality preset and the current dynamic-resolution scale. */
  fit() {
    const q = this.q, r = this.renderer, screen = innerWidth * innerHeight;
    let ratio = Math.min(devicePixelRatio || 1, q.dpr) * q.scale;
    if (q.px) ratio = Math.min(ratio, Math.sqrt(q.px / screen));
    // how small the governor may draw: a share of the full size, or the setting's own floor in pixels
    this.dynMin = q.floor ? Math.min(1, Math.sqrt(q.floor / screen) / ratio + 1e-4) : 0.55;
    this.dyn = Math.max(this.dynMin, Math.min(1, this.dyn));
    r.setPixelRatio(ratio * this.dyn);
    r.setSize(innerWidth, innerHeight, false);
    const s = r.getDrawingBufferSize(new THREE.Vector2()), W = Math.max(8, s.x), H = Math.max(8, s.y);
    this.sceneRT.setSize(W, H); this.postRT.setSize(W, H);
    this.volA.setSize(Math.max(4, W >> 1), Math.max(4, H >> 1)); this.volB.setSize(Math.max(4, W >> 1), Math.max(4, H >> 1));
    this.reflRT?.setSize(Math.max(4, Math.round(W * q.refl)), Math.max(4, Math.round(H * q.refl)));
    this.gtao?.setSize(Math.round(W * this.ao), Math.round(H * this.ao));
    this.bloom.setSize(W / 2, H / 2);
    this.mFinal.uniforms.uTexel.value.set(1 / W, 1 / H);
    this.mFinal.uniforms.aspect.value = innerWidth / innerHeight;
    this.camera.aspect = innerWidth / innerHeight; this.camera.updateProjectionMatrix();
    this.size = { W, H };
  }
  resize() { this.fit(); }

  /** Loads the HDRI sky, finds the sun in it and rotates it to the level's requested azimuth. */
  async loadEnvironment(env, bounds) {
    const tex = await loadSky(env.hdri);
    // --- locate the sun: luminance-weighted centroid of the brightest texels
    const { data, width: W, height: H } = tex.image;
    const stride = data.length / (W * H);
    let max = 0;
    for (let i = 0; i < data.length; i += stride * 7) { const l = data[i] + data[i + 1] + data[i + 2]; if (l > max) max = l; }
    let sx = 0, sy = 0, sz = 0;
    for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) {
      const i = (y * W + x) * stride, l = data[i] + data[i + 1] + data[i + 2];
      if (l < max * 0.35) continue;
      // three's equirect lookup: u = atan(dir.z, dir.x)/2PI + 0.5, v = asin(dir.y)/PI + 0.5 ; data row 0 = bottom (flipY)
      const phi = (x / W - 0.5) * Math.PI * 2, th = ((tex.flipY ? y / H : 1 - y / H) - 0.5) * Math.PI;
      sx += Math.cos(th) * Math.cos(phi) * l; sy += Math.sin(th) * l; sz += Math.cos(th) * Math.sin(phi) * l;
    }
    const raw = new THREE.Vector3(sx, sy, sz).normalize();
    // A clear-sky photograph holds the sun's disc at tens of thousands of units: bloom would white out the whole frame
    // whenever it is in view. The directional light is the sun here, so the picture's own may be capped (env.sunCap).
    if (env.sunCap) {
      const cap = env.sunCap;
      for (let i = 0; i < data.length; i += stride) { const m = Math.max(data[i], data[i + 1], data[i + 2]); if (m > cap) { const k = cap / m; data[i] *= k; data[i + 1] *= k; data[i + 2] *= k; } }
      tex.needsUpdate = true;
    }
    const az = THREE.MathUtils.degToRad(env.sunAzimuth ?? 200);
    const want = new THREE.Vector3(Math.sin(az), 0, -Math.cos(az));
    const rot = Math.atan2(raw.z, raw.x) - Math.atan2(want.z, want.x);     // rotate sky about Y
    const el = env.sunElevation != null ? THREE.MathUtils.degToRad(env.sunElevation) : Math.max(Math.asin(raw.y), THREE.MathUtils.degToRad(env.minSunElevation ?? 17));
    this.sunDir.set(want.x * Math.cos(el), Math.sin(el), want.z * Math.cos(el)).normalize();
    // three.js frees the cubes it makes of a sky (the background's and the lighting's, 0.6 GB at High) only with the sky
    // itself: a sky never disposed stayed on the graphics card for good, one more with every match
    const old = this.scene.background;
    this.scene.background = tex; this.scene.environment = tex;
    if (old?.isTexture && old !== tex) old.dispose();
    this.scene.backgroundRotation.set(0, rot, 0); this.scene.environmentRotation.set(0, rot, 0);
    this.scene.fog = null;                                                  // fog is a post effect here
    // --- sun light + shadow frustum fitted to the level
    const s = this.sun;
    const cx = (bounds.minX + bounds.maxX) / 2, cz = (bounds.minZ + bounds.maxZ) / 2;
    s.target.position.set(cx, 0, cz);
    s.position.copy(s.target.position).addScaledVector(this.sunDir, 160);
    s.updateMatrixWorld(); s.target.updateMatrixWorld();
    const cam = s.shadow.camera, inv = new THREE.Matrix4().lookAt(s.position, s.target.position, new THREE.Vector3(0, 1, 0)).invert();
    const bb = new THREE.Box3(), v = new THREE.Vector3();
    for (const x of [bounds.minX - 3, bounds.maxX + 3]) for (const z of [bounds.minZ - 3, bounds.maxZ + 3]) for (const y of [-1.6, bounds.maxY ?? 14]) {
      v.set(x - s.position.x, y - s.position.y, z - s.position.z).applyMatrix4(inv); bb.expandByPoint(v);
    }
    cam.left = bb.min.x; cam.right = bb.max.x; cam.bottom = bb.min.y; cam.top = bb.max.y;
    cam.near = 10; cam.far = -bb.min.z + 30;
    // A level too wide for one shadow map to stay sharp gets a frustum that travels with the camera instead (see followShadow)
    const range = env.shadowRange ?? (Math.max(bb.max.x - bb.min.x, (bb.max.y - bb.min.y) / Math.max(0.2, this.sunDir.y)) > SHADOW_FIT ? SHADOW_RANGE : 0);
    this.shadowFollow = null;
    if (range > 0) {
      const sin = Math.max(0.2, this.sunDir.y), cos = Math.sqrt(1 - this.sunDir.y * this.sunDir.y), top = bounds.maxY ?? 14, dist = range + 300;
      cam.left = -range; cam.right = range; cam.bottom = -range * sin - 2; cam.top = range * sin + top * cos + 2;
      cam.near = 1; cam.far = dist + range + 40;
      const z = this.sunDir.clone(), x = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), z).normalize(), y = new THREE.Vector3().crossVectors(z, x);
      this.shadowFollow = { range, dist, x, y, z, lead: range * 0.45 };
      this.followShadow();
    }
    cam.updateProjectionMatrix();
    s.shadow.bias = -0.0005; s.shadow.normalBias = 0.035; s.shadow.radius = 2.4;
    this.env = env; this.applyEnv(env);
  }

  /**
   * Centres the sun's shadow frustum on the ground ahead of the camera. It moves in whole shadow-map texels, so the
   * shadows do not crawl while the player walks. Only used on levels wider than SHADOW_FIT.
   */
  followShadow() {
    const f = this.shadowFollow, s = this.sun, cam = s.shadow.camera, n = s.shadow.mapSize.x;
    const dir = this.camera.getWorldDirection(_b); dir.y = 0; if (dir.lengthSq() > 1e-6) dir.normalize();
    const p = _a.setFromMatrixPosition(this.camera.matrixWorld).addScaledVector(dir, f.lead); p.y = 0;
    const tx = (cam.right - cam.left) / n, ty = (cam.top - cam.bottom) / n;
    const px = Math.round(p.dot(f.x) / tx) * tx, py = Math.round(p.dot(f.y) / ty) * ty, pz = p.dot(f.z);
    s.target.position.set(0, 0, 0).addScaledVector(f.x, px).addScaledVector(f.y, py).addScaledVector(f.z, pz);
    s.position.copy(s.target.position).addScaledVector(f.z, f.dist);
    s.updateMatrixWorld(); s.target.updateMatrixWorld();
  }

  /** Applies the parts of a level environment that do not need assets (also re-run on quality change). */
  applyEnv(level) {
    // a level's fine look (detail.js LOOK) replaces whole keys of its light, on the settings that draw detail
    const fine = !!(this.q.detail && level.fine), env = fine ? { ...level, ...level.fine } : level;
    this.setShade(this.q.ao || (fine && env.shade) || 0);      // before the uniforms below are set: it may make the shader anew
    const fog = env.fog || {}, vol = env.shafts || {}, w = env.weather || {}, gr = env.grade || {};
    this.scene.environmentIntensity = env.ambient ?? 1; this.scene.backgroundIntensity = env.skyIntensity ?? 1;
    this.exposure = env.exposure ?? 1;
    this.sun.color.set(env.sunColor ?? 0xffb877); this.sun.intensity = env.sunIntensity ?? 5.5;
    const c = this.mComp.uniforms, vu = this.mVol.uniforms, f = this.mFinal.uniforms;
    c.uFogCol.value.set(fog.color ?? '#9aa3aa'); c.uFogSun.value.set(fog.sunColor ?? fog.color ?? '#d9b08a');
    c.uFogDensity.value = fog.density ?? 0.004; c.uFogFall.value = fog.falloff ?? 0.06; c.uFogBaseY.value = fog.baseY ?? 0; c.uFogSky.value = fog.sky ?? 1;
    c.uAO.value = env.ao ?? 0.9;
    vu.uDensity.value = vol.density ?? 0.012; vu.uFall.value = vol.falloff ?? fog.falloff ?? 0.06; vu.uBaseY.value = fog.baseY ?? 0; vu.uMaxDist.value = vol.distance ?? 90;
    vu.uG.value = vol.anisotropy ?? 0.72; vu.uGlow.value = (vol.density ?? 0.012) * 0.0796 * (vol.glow ?? 4);
    vu.uSunCol.value.copy(this.sun.color).multiplyScalar(this.sun.intensity * (vol.strength ?? 1));
    this.bloom.strength = env.bloom?.strength ?? 0.2; this.bloom.radius = env.bloom?.radius ?? 0.75; this.bloom.threshold = env.bloom?.threshold ?? 1.1;
    f.sat.value = gr.saturation ?? 1.04; f.contrast.value = gr.contrast ?? 0.14; f.vignette.value = gr.vignette ?? 0.34; f.grain.value = gr.grain ?? 0.03;
    f.uShadowTint.value.set(...(gr.shadows ?? [0, 0.012, 0.02])); f.uHighTint.value.set(...(gr.highlights ?? [0.02, 0.008, -0.012]));
    G.uWet.value = w.wet ?? (w.rain ? 1 : 0); G.uRain.value = w.rain ?? 0;
    G.uSunDir.value.copy(this.sunDir); G.uSunCol.value.copy(this.sun.color).multiplyScalar(this.sun.intensity);
    G.uSkyCol.value.set(fog.color ?? '#9aa3aa'); G.uRoofLight.value.set(...(env.roofLight ?? [1, 1, 1]));
    G.uBounce.value.set(fine && env.bounce ? env.bounce.color : '#000000').multiplyScalar(fine && env.bounce ? env.bounce.intensity : 0);
    setSurfaceFine(fine);
    this.reflectY = env.reflectY ?? (G.uWet.value > 0 ? 0 : null);
    G.uReflY.value = this.reflectY ?? 0;
  }

  /** Point lights that should bloom into the haze: [{pos:[x,y,z], color, intensity, range}] */
  setGlowLights(list) { this.glow = list.slice(0, MAX_GLOW); }

  /**
   * Behind the loading screen: starts every shader program a frame needs before any of them is used, uploads the
   * textures, waits until the programs are compiled, then draws a frame from `eye` toward `target`. A program first met
   * while drawing stops the game until it is compiled; the shadow pass's few and the sky's still are.
   */
  async precompile(eye, target) {
    const r = this.renderer;
    if (eye) { this.camera.position.fromArray(eye); this.camera.lookAt(target[0], target[1], target[2]); this.camera.rotation.order = 'YXZ'; }
    const fade = this.fade, t0 = performance.now(); this.fade = 0;
    this.warming = true; try { this.render(0); } catch { /* optional */ } finally { this.warming = false; }
    r.setRenderTarget(null);
    const seen = new Set();
    this.scene.traverse((o) => {
      for (const m of [].concat(o.material || [])) for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap']) {
        const t = m[k]; if (t && t.isTexture && !seen.has(t) && t.image) { seen.add(t); try { r.initTexture(t); } catch { /* not ready */ } }
      }
    });
    while (r.info.programs.some((p) => !p.isReady())) await new Promise((done) => setTimeout(done, 10));
    const t2 = performance.now(), ready = r.info.programs.length;
    this.render(0); this.render(0); this.fade = fade;
    // for scripts/load-test.mjs: where the time went, and how many programs were compiled while drawing
    this.stats.programs = r.info.programs.length; this.stats.late = r.info.programs.slice(ready).map((p) => p.name || p.type);
    for (const [name, start, end] of [['shaders compiled, textures to the GPU', t0, t2], ['first frames', t2, performance.now()]]) performance.measure(name, { start, end });
  }

  renderReflection() {
    const cam = this.camera, v = this.reflCam, Y = this.reflectY, r = this.renderer;
    const p = _a.setFromMatrixPosition(cam.matrixWorld), rm = _m.extractRotation(cam.matrixWorld);
    const fwd = _b.set(0, 0, -1).applyMatrix4(rm); fwd.y = -fwd.y;
    v.position.set(p.x, 2 * Y - p.y, p.z);
    v.up.set(0, 1, 0).applyMatrix4(rm); v.up.y = -v.up.y;
    v.lookAt(_c.copy(v.position).add(fwd));
    v.near = cam.near; v.far = cam.far; v.updateMatrixWorld();
    v.projectionMatrix.copy(cam.projectionMatrix); v.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
    G.uReflMat.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
    // oblique near plane: nothing below the mirror gets into the reflection
    _pl.setFromNormalAndCoplanarPoint(_b.set(0, 1, 0), _c.set(0, Y + 0.02, 0)).applyMatrix4(v.matrixWorldInverse);
    const cp = _v4.set(_pl.normal.x, _pl.normal.y, _pl.normal.z, _pl.constant), pm = v.projectionMatrix.elements, q = _q4;
    q.x = (Math.sign(cp.x) + pm[8]) / pm[0]; q.y = (Math.sign(cp.y) + pm[9]) / pm[5]; q.z = -1; q.w = (1 + pm[10]) / pm[14];
    cp.multiplyScalar(2 / cp.dot(q));
    pm[2] = cp.x; pm[6] = cp.y; pm[10] = cp.z + 1; pm[14] = cp.w;
    const hidden = [];
    // a light stays: one light fewer would need a second program for every lit material
    for (const o of [...cam.children, ...this.noReflect]) if (o.visible && !o.isLight) { o.visible = false; hidden.push(o); }
    G.uReflOn.value = 0; G.tRefl.value = blankTexture;         // the mirror must not sample itself
    r.setRenderTarget(this.reflRT); this.draw(this.scene, v);
    for (const o of hidden) o.visible = true;
    G.uReflOn.value = 1; G.tRefl.value = this.reflRT.texture;
  }

  /** Draws a scene, or a full-screen pass. While `warming` (see precompile) both only start their shader programs. */
  draw(scene, camera) { if (this.warming) this.renderer.compile(scene, camera); else this.renderer.render(scene, camera); }
  pass(material, target) {
    this.renderer.setRenderTarget(target);
    if (this.warming) { warmQuad.material = material; this.renderer.compile(warmQuad, warmCam); } else { this.quad.material = material; this.quad.render(this.renderer); }
  }

  /** Starts the governor's count anew and has it look away for `hold` s: after a change that makes frames late by itself (a new setting, a new level). What it knew of the drawing is void with it. */
  settle(hold = 1) { const g = this.gov; g.t = g.frames = g.missed = g.clean = g.floorT = g.slowT = g.okDyn = g.probe = g.asked = g.wsum = 0; g.drawing = null; g.quick = Infinity; g.last = g.wall = 0; g.hold = Math.max(g.hold, hold); }

  /**
   * The governor keeps a book for each thing that is drawn: 'menu' for the backdrop behind the menu, 'match' for a
   * match. Each has its own size and its own knowledge, and main.js says every frame which one is open. The menu's
   * frames are late for reasons of its own (panels blurred over the picture, a level loading, the crew's preview):
   * until irontide-oo3.10 they made the picture smaller before a match was drawn, on a machine that then held 60 a
   * second in the match, and the match kept that size. A match starts at full size and goes on at the size the match
   * before held.
   */
  book(name) {
    if (name === this.bookName) return;
    this.books[this.bookName] = { gov: this.gov, dyn: this.dyn };
    const b = this.books[name] || { gov: Object.assign(newGov(), { beat: this.gov.beat / (this.gov.slower || 1) }), dyn: 1 };      // the screen's beat is the same whatever is drawn
    this.bookName = name; this.gov = b.gov;
    if (b.dyn !== this.dyn) { this.dyn = b.dyn; this.fit(); }
    this.settle(1);
  }

  /** The whole number of beats (`want` s each) every one of the last n frames took by the frame clock, or 0 where they did not all take the same. */
  steady(n, want) {
    const g = this.gov; n = Math.min(n, 120, g.n);
    if (n < 8) return 0;
    let sum = 0; for (let i = 1; i <= n; i++) sum += g.gaps[(g.n - i) % 120];
    const m = Math.round(sum / n / want);
    let off = 0; for (let i = 1; i <= n; i++) if (Math.abs(g.gaps[(g.n - i) % 120] / want - m) > 0.3) off++;
    return off <= n * 0.1 ? m : 0;
  }
  /** The wall clock, ms (the governor's test hands it one of its own). */
  wallNow() { return performance.now(); }

  /** Whether this frame is one the governor wants left undrawn (and counts it): the picture of the frame before stays on the screen. */
  undrawn() { const g = this.gov; if (g.probe > 0) { g.probe--; return true; } return false; }

  /**
   * The frame-rate governor: draws smaller when frames come late and larger again when there is room.
   * A screen shows a frame on one of its beats, so on a 60 Hz screen a frame takes 16.7 ms or 33.3 and nothing between,
   * and a machine that needs 18 ms shows 30 frames a second. The governor therefore counts the frames that missed their
   * beat instead of averaging frame times (an average of "33.3" told the old one to settle at the smallest size and
   * stay there). The beat is the screen's, learnt from the fastest frames, or two or more of them on a faster screen:
   * the rate held is about 60. Judged second by second:
   *  - a tenth of the frames or more late, for the second second running (in the second a browser changes its rate,
   *    half the frames are of each kind): is the drawing what is late? Where some frames come on the beat, some do
   *    not, and little of a beat is gone before the drawing starts, it is: nothing but a frame's own drawing holds
   *    those back. Otherwise it asks: UNDRAWN frames are left undrawn (the picture stands still for them), and how
   *    soon the next frame comes then, by the wall clock, is kept. If that is within a beat, or half a beat sooner
   *    than the drawn frames come, it is the drawing. If not, something else holds the frames back (the game's
   *    own work on a slow processor, or a browser saving power, which shows 30 a second whatever the game does):
   *    a smaller picture would be blurred for nothing, and nothing is changed. Asked each time frames begin to
   *    be late, every half minute while that is in doubt, and before a setting is given up; not at all while the
   *    chip's own timer says a frame takes it a few ms. (The timer is believed no further than that: a browser may
   *    tell the time it takes to hand the drawing over, not the chip's, and that does not grow with the picture.)
   *    (Until irontide-qha.14 a frame was timed to its end by reading a pixel back. That waits for the screen: it
   *    read 30 ms for a frame the chip drew in 12, and a browser that began to show 30 a second took a machine
   *    from High to the lowest setting in 13 s.)
   *  - late, and it is the drawing: one STEP smaller, two when half the frames are late; at the smallest size for
   *    5 s, `onStruggle` is told (main.js may step the setting down).
   *    Far too late for steps: where a frame would take over LOST beats even at the smallest size, going by what it
   *    takes now, the picture goes to that size at once; and where it does take that long there, `onStruggle` is told
   *    at once. (A small workstation card that Auto had started on High at 3840x2160 drew a frame every 270 ms. Until
   *    irontide-ddk a frame of over a quarter of a second counted as a pause and was left out, every one of them:
   *    3 frames a second for 34 s before the first step, and 53 s until the setting it holds.)
   *  A frame of over LONG s is a pause or a hitch (the tab came back, shaders compiled) and is left out, unless the
   *  two frames before it took as long: three in a row are the machine's pace, and are judged like any others.
   *  - late, not the drawing, and every frame on the same later beat for 3 s: that beat is all the screen or the
   *    browser shows, and it is the one held from then on (30 a second, say). Nothing is asked for it any more, and
   *    the picture goes back at once to the size that held the screen's own beat before. It is not grown past what
   *    that beat has room for: a frame that comes on the screen's own beat again is what brings that beat back,
   *    and a picture too large for it would never show one.
   *  - ten seconds with no more than one late frame each: one STEP larger, if the chip's own time says it fits (under
   *    85 % of a beat, and under the time at which this machine's frames were last late: with the game's own work
   *    and the chip taking turns, and both clocked down while idle, that was 9.5 ms on the chip the UHD 770 setting
   *    is made for), or on trial where the browser does not tell. A step that brings late frames back is undone and
   *    not tried again for a minute, then two, up to eight. A step refused only for the time at which frames were
   *    once late makes that time count a tenth less: what held them back then may not have been the chip, and ten
   *    more seconds on the beat are the reason to try. A step that held raises it, so that the next is not refused.
   *    (Until irontide-oo3.10 a picture made smaller for late frames that were not the drawing's stayed small: a
   *    Mac drew a level at 55 % for four minutes at a flat 60 a second.)
   * While the pause screen is up (`watching` false) it does not judge: the size stays what the match left it at.
   * `onGovern(text, data)` is told each change of the size and of the beat held (main.js writes it to the trace).
   * now: the time requestAnimationFrame hands over, ms.
   */
  adapt(dt, now = performance.now()) {
    const g = this.gov;
    // The pause screen lies over the match (main.js sets `watching`): the browser blurs the picture under it, frames come
    // late for that, and a smaller picture would be kept when the match goes on. Nothing is learnt from these frames.
    if (this.watching === false) { g.away = true; return; }
    if (g.away) { g.away = false; this.settle(1); }                          // the match goes on: count anew, and look away while the mouse is taken again
    const gap = g.last ? (now - g.last) / 1000 : 0; g.last = now;
    const wall = this.wallNow(), took = g.wall ? (wall - g.wall) / 1000 : gap; g.wall = wall;      // what the frame before took by the wall clock
    if (!this.dynamic || gap <= 0) return;                                  // off, or the first frame: nothing to learn
    if (gap > LONG) { if (++g.long < 3) return; } else g.long = 0;          // a pause or a hitch: nothing to learn either. The third in a row and those after it are how this machine draws
    if (g.hold > 0) { g.hold -= gap; return; }
    if (g.asked) {                                                           // frames are being left undrawn: how soon does the next one come?
      if (g.asked++ > 1) g.quick = Math.min(g.quick, took);                  // the first undrawn frame may still wait for the chip to finish the one before
      if (g.probe === 0) g.asked = 0;
      return;                                                                // an undrawn frame's time is no frame's time: not counted
    }
    g.gaps[g.n++ % 120] = gap;
    if (g.n % 60 === 0 && g.n >= 120) {                                      // the screen's beat: where the fastest tenth of the frames ends
      const fast = Array.from(g.gaps).sort((a, b) => a - b)[12];
      if (fast > 0.003 && fast < g.beat * 0.92) {
        if (g.slower) { g.slower = g.slowT = 0; g.limit = Infinity; this.onGovern?.(`frames come every ${ms1(fast)} ms again: the screen's own beat is the one held again`, { beat: ms1(fast) }); }
        g.beat = fast;
      }
    }
    const want = g.beat * Math.max(1, Math.round(BEAT / g.beat)), beat = want * 1000;
    g.t += gap; g.frames++; g.wsum += took; if (gap > want * 1.4) g.missed++;
    if (g.t < SECOND || g.frames < 2) return;                               // two frames at the least: one frame of a second or more is judged with the next
    const n = g.frames, lateN = g.missed, share = lateN / n, slow = share >= 0.1 && lateN >= 2, tight = lateN > 1;
    const ref = g.wsum / n;                                                  // what a frame took in the middle, by the wall clock
    g.t = g.frames = g.missed = g.wsum = 0;
    if (!slow && !g.slower) g.okDyn = this.dyn;                               // the size at which this setting last held the screen's own beat
    // A frame cannot take the chip longer than the frames come apart. A timer that says it did, three seconds running
    // without one late frame, tells something else: on the owner's MacBook about how long a frame waits to be shown,
    // 18 to 31 ms at every size while 60 a second were held. Believed, it let no step up fit, and the picture stayed
    // small for the rest of the match (irontide-oo3.10). It is believed no more on this page, whatever is drawn.
    // Measured against what a frame took by the wall clock and not only the beat: where a browser shows frames as
    // they come (the test browsers), a frame every 19 ms is not late, and 18 ms of chip time for it is the truth.
    const apart = Math.max(beat, ref * 1000);
    if (g.gpuN > 0 && lateN === 0 && g.gpu > apart * UNTRUE) {
      if (++g.untrue >= 3) {
        this.timerLies = true;
        this.onGovern?.(`the browser's chip timer is believed no more: it told ${Math.round(g.gpu * 10) / 10} ms a frame while a frame came every ${Math.round(apart * 10) / 10} ms and none was late`, { timer: false });
        for (const b of [g, ...Object.values(this.books).map((k) => k.gov)]) { b.gpuN = b.gpu = b.untrue = 0; b.limit = Infinity; }
      }
    } else g.untrue = 0;
    const atFloor = this.dyn <= this.dynMin + 0.005, m = slow ? this.steady(n, want) : 0;
    const none = slow && share >= 0.95;                                      // not one frame on the beat
    const first = slow && !g.wasSlow; g.wasSlow = slow;
    if (first) g.quick = Infinity;                                           // frames begin to be late: what an undrawn frame took the last time says nothing of now
    const ask = () => { g.probe = UNDRAWN; g.asked = 1; g.quick = Infinity; g.askedAt = this.time; };
    let drawing = null;
    if (slow && !first) {
      if (g.gpuN > 0 && g.gpu < beat * 0.3) drawing = false;                 // the chip's own timer says a frame takes it a few ms
      else if (!none && g.before < beat * 0.6) drawing = true;                // some frames on the beat, some not, and little of a beat gone before the drawing: a frame's own drawing
      else if (g.quick === Infinity || this.time - g.askedAt > 30) { ask(); return; }
      else drawing = g.quick <= want * 1.15 || g.quick <= ref - want * 0.5;      // with nothing drawn a frame comes within a beat, or half a beat sooner than the drawn ones
    }
    const late = (g.drawing = drawing) === true;
    let next = this.dyn, why = '';
    if (late) {
      g.clean = g.slowT = 0; g.why = '';
      if (g.gpuN) g.limit = Math.min(g.limit, g.gpu);                         // the chip's time at which frames were late: a step up must stay under it
      if (g.tried && this.time - g.tried < 4) { g.upAt = this.time + g.wait; g.wait = Math.min(g.wait * 2, 480); g.tried = 0; }      // the step up did it
      const far = ref * (atFloor ? 1 : grown(this.dyn, this.dynMin)) > want * LOST;      // what a frame takes at the smallest size, or would by what it takes now: too long for steps
      if (!atFloor) {
        next = far ? this.dynMin : Math.max(this.dynMin, this.dyn * (share >= 0.5 ? STEP * STEP : STEP)); g.floorT = 0;
        why = far ? `a frame every ${ms1(ref)} ms: straight to the smallest size, where one would still take ${ms1(ref * grown(this.dyn, this.dynMin))} ms`
          : g.quick < Infinity ? `a frame every ${ms1(ref)} ms, and with nothing drawn one comes in ${ms1(g.quick)} ms` : `${Math.round(share * 100)}% of the frames late, the others on the beat`;
      } else if (far || (g.floorT += SECOND) >= 5) {
        if (none && this.time - g.askedAt > 12) { ask(); return; }            // a setting is given up for good: not on an answer older than the way down
        g.floorT = 0; this.onStruggle?.(); why = 'the setting below starts as small as the one given up';      // a new setting comes at full size (setQuality): back to where this one was
      }
    } else {
      g.floorT = 0; g.clean = (tight && !slow) || first ? 0 : g.clean + 1;   // late for a reason that is not the drawing: the size may as well be full
      if (!g.clean) g.why = '';
      g.limit *= 1.002;                                                       // what was too much a while ago may fit now: forgotten by an eighth a minute
      if (g.tried && this.time - g.tried >= 4) { g.tried = 0; g.wait = 60; g.limit = Math.max(g.limit, g.gpu * HELD); }      // it held
      g.slowT = m >= 2 && drawing === false ? g.slowT + 1 : 0;              // every frame on the same later beat, and the drawing is not what takes it there
      if (g.slowT >= 3) {
        g.beat = want * m; g.slower = m; g.slowT = g.clean = g.tried = 0; g.limit = Infinity; g.upAt = 0; g.wait = 60;
        const rate = Math.round(1 / g.beat);
        this.onGovern?.(`a frame is shown every ${ms1(g.beat)} ms (${rate} a second) ${g.quick < Infinity ? `and one with nothing drawn comes in ${ms1(g.quick)} ms` : `though the chip draws one in ${Math.round(g.gpu * 10) / 10} ms`}: ${rate} a second is what is held now`, { beat: ms1(g.beat) });
        if (g.okDyn > this.dyn) { next = g.okDyn; why = `the size that held ${Math.round(1 / want)} a second before`; }      // what was given up for nothing comes back at once
      } else if (g.clean >= 10 && this.dyn < 0.995 && this.time >= g.upAt) {
        const up = Math.min(1, this.dyn / STEP), est = g.gpu * grown(this.dyn, up), r1 = (v) => Math.round(v * 10) / 10;
        // while a later beat is held, no larger than the screen's own beat has room for: only a frame that comes on that one tells the game it is back
        const most = g.slower ? beat / g.slower * 0.85 : beat * 0.85;
        if (g.slower ? g.gpuN > 0 && est < most : !g.gpuN || est < Math.min(most, g.limit * 0.95)) { next = up; g.tried = g.slower ? 0 : this.time; g.why = ''; why = 'ten seconds in which the drawing was not late'; }
        else if (!g.gpuN) g.why = `only ${Math.round(1000 / beat / g.slower)} a second are shown, and the browser does not tell the chip's time`;
        else if (est >= most) g.why = `a step up would take the chip ${r1(est)} ms, and ${r1(most)} ms is the most that fits`;
        else { g.why = `a step up would take the chip ${r1(est)} ms, and frames were late at ${r1(g.limit)} ms`; g.limit *= RELAX; }
        g.clean = 0;
      }
    }
    if (next !== this.dyn) {
      const from = this.dyn; this.dyn = next; g.hold = 0.25; this.fit();
      this.onGovern?.(`drawn ${next < from ? 'smaller' : 'larger'}: ${Math.round(from * 100)}% -> ${Math.round(this.dyn * 100)}% of its size | ${why}`, { from, to: this.dyn });
    }
  }

  /**
   * What the governor knows, in words for the trace's ten-second line: the chip's time and the page's for a frame,
   * and under full size why the picture is not drawn larger.
   */
  governed() {
    const g = this.gov, r1 = (v) => Math.round(v * 10) / 10;
    if (!this.dynamic) return 'the size is not governed';
    const says = `${g.gpuN ? `chip ${r1(g.gpu)} ms` : this.timerLies ? 'the chip\'s timer is not believed' : 'the browser does not tell the chip\'s time'}, page ${r1(g.work)} ms a frame`;
    if (this.dyn >= 0.995) return says;
    const why = this.time < g.upAt ? `the last step up brought late frames back, next try in ${Math.ceil(g.upAt - this.time)} s`
      : g.why ? g.why : g.drawing === true ? 'the drawing makes frames late' : `${g.clean} s without late frames, ten are needed`;
    return `${says} | not larger: ${why}`;
  }

  /** Reads the graphics chip's time for the frames it has finished, and starts timing this one. */
  timeFrame(gl) {
    const x = this.timer, g = this.gov;
    while (this.queries.length && gl.getQueryParameter(this.queries[0], gl.QUERY_RESULT_AVAILABLE)) {
      const q = this.queries.shift(), ok = !gl.getParameter(x.GPU_DISJOINT_EXT);
      if (ok && !this.timerLies) { const ms = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; g.gpu = g.gpuN++ ? g.gpu + (ms - g.gpu) * 0.1 : ms; }
      gl.deleteQuery(q);
    }
    if (this.queries.length < 4) { this.query = gl.createQuery(); gl.beginQuery(x.TIME_ELAPSED_EXT, this.query); }
  }

  /** dt: s since the last frame · now: the time requestAnimationFrame handed over (for the governor). */
  render(dt, now) {
    if (!this.warming) { this.adapt(dt, now); if (this.undrawn()) { this.time += dt; return; } }      // the governor asks: a frame with nothing drawn, the picture stands
    const r = this.renderer, cam = this.camera, q = this.q;
    const timed = this.timer && this.dynamic && !this.warming && !r.getContext().isContextLost();
    if (timed) this.timeFrame(r.getContext());
    if (now !== undefined && !this.warming) this.gov.before += (Math.min(100, Math.max(0, performance.now() - now)) - this.gov.before) * 0.1;      // ms of the frame gone before the drawing starts
    this.time += dt; G.uTime.value = this.time;
    r.info.reset();
    cam.updateMatrixWorld();
    // flashes: lights where lamps are lights; where the lamps come from the map, the two brightest as a place and a colour
    let fi = 0;
    for (const l of this.flashes) {
      l.visible = !q.lamps;
      if (q.lamps && l.intensity > 0 && fi < 2) { G.uFlashAt.value[fi].setFromMatrixPosition(l.matrixWorld); G.uFlashAt.value[fi].w = l.distance; G.uFlashCol.value[fi++].copy(l.color).multiplyScalar(l.intensity); }
    }
    for (; fi < 2; fi++) { G.uFlashAt.value[fi].w = 0; G.uFlashCol.value[fi].setScalar(0); }
    // eye adaptation: stop down when facing the low sun, open up under a roof
    const facing = Math.max(0, cam.getWorldDirection(_b).dot(this.sunDir));
    const want = (1 - (this.env?.glare ?? 0.45) * facing * facing * Math.sqrt(facing)) * (1 + this.shelter * (this.env?.indoorBoost ?? 0.3));
    this.eye += (want - this.eye) * Math.min(1, dt * 1.6);
    r.shadowMap.needsUpdate = (this.frame = (this.frame || 0) + 1) % (q.shadowEvery || 1) === 0 || !this.sun.shadow.map;   // shadow maps render in the first scene pass
    if (r.shadowMap.needsUpdate && this.shadowFollow) this.followShadow();
    if (this.reflRT && this.reflectY != null) this.renderReflection(); else G.uReflOn.value = 0;
    r.setRenderTarget(this.sceneRT); this.draw(this.scene, cam);
    this.stats.calls = r.info.render.calls; this.stats.tris = r.info.render.triangles;

    const depth = this.sceneRT.depthTexture, shadow = this.sun.shadow.map?.depthTexture, warming = this.warming;
    if (warming && this.gtao) { this.pass(this.gtao.gtaoMaterial, this.gtao.gtaoRenderTarget); this.pass(this.gtao.pdMaterial, this.gtao.pdRenderTarget); }
    else if (this.gtao) this.gtao.render(r, null, null);
    const cu = this.mComp.uniforms, vu = this.mVol.uniforms;
    const useVol = (q.vol > 0 || this.glow.length > 0) && (!!shadow || warming);      // the shadow map exists once a frame is drawn
    if (useVol) {
      vu.tDepth.value = depth; vu.tShadow.value = shadow; vu.uProjInv.value.copy(cam.projectionMatrixInverse); vu.uCamWorld.value.copy(cam.matrixWorld);
      vu.uShadowMat.value.copy(this.sun.shadow.matrix); vu.uCamPos.value.setFromMatrixPosition(cam.matrixWorld); vu.uSunDir.value.copy(this.sunDir);
      const n = Math.min(this.glow.length, q.glow ?? q.lights + 2); vu.uLightN.value = n;
      for (let i = 0; i < n; i++) { const g = this.glow[i]; vu.uLightPos.value[i].set(g.pos[0], g.pos[1], g.pos[2], g.range); vu.uLightCol.value[i].set(g.color).multiplyScalar(g.intensity); }
      this.pass(this.mVol, this.volA);
      if (q.vol > 0 || !q.lamps || warming) {                 // the blur is for the shafts' grain; the lamps' glow alone is smooth as it is (left out where every pass counts)
        const bu = this.mBlur.uniforms;
        bu.tIn.value = this.volA.texture; bu.uDir.value.set(1 / this.volA.width, 0); this.pass(this.mBlur, this.volB);
        bu.tIn.value = this.volB.texture; bu.uDir.value.set(0, 1 / this.volA.height); this.pass(this.mBlur, this.volA);
      }
    }
    if (!!this.mComp.defines.USE_VOL !== useVol) { if (useVol) this.mComp.defines.USE_VOL = 1; else delete this.mComp.defines.USE_VOL; this.mComp.needsUpdate = true; }
    cu.tColor.value = this.sceneRT.texture; cu.tDepth.value = depth; cu.tVol.value = this.volA.texture; cu.tAO.value = this.gtao ? this.gtao.gtaoMap : null;
    cu.uProjInv.value.copy(cam.projectionMatrixInverse); cu.uCamWorld.value.copy(cam.matrixWorld); cu.uCamPos.value.setFromMatrixPosition(cam.matrixWorld); cu.uSunDir.value.copy(this.sunDir);
    { const e = cam.projectionMatrix.elements; cu.uProj.value.set(e[0], e[5], e[10], e[14]); cu.uVmScale.value = this.vmScale || 1; cu.uAspect.value = cam.aspect; cu.uVmAO.value = q.vmAO ?? 1; }
    this.pass(this.mComp, this.postRT);
    if (this.veil.children.length) {
      const e = cam.projectionMatrix.elements, ac = r.autoClear;
      G.tSceneDepth.value = depth; G.uVeil.value.set(1 / this.postRT.width, 1 / this.postRT.height, e[10], e[14]);
      r.autoClear = false; r.setRenderTarget(this.postRT); this.draw(this.veil, cam); r.autoClear = ac;
    }
    if (warming) {
      const b = this.bloom; this.pass(b.materialHighPassFilter, b.renderTargetBright);
      b.separableBlurMaterials.forEach((m, i) => this.pass(m, b.renderTargetsHorizontal[i]));
      this.pass(b.compositeMaterial, b.renderTargetsHorizontal[0]); this.pass(b.blendMaterial, this.postRT);
    } else this.bloom.render(r, null, this.postRT, dt, false);
    const fu = this.mFinal.uniforms;
    fu.tColor.value = this.postRT.texture; fu.time.value = this.time; fu.hurt.value = this.hurt; fu.scope.value = this.scope; fu.uExposure.value = this.exposure * this.fade * this.eye;
    this.pass(this.mFinal, null);
    if (timed && this.query) { r.getContext().endQuery(this.timer.TIME_ELAPSED_EXT); this.queries.push(this.query); this.query = null; }
    // ms the page worked on this frame, from the start of its turn (main.js notes `began`) to here: said in the trace beside the chip's own time
    if (now !== undefined && !warming) this.gov.work += (Math.min(100, Math.max(0, performance.now() - (this.began ?? now))) - this.gov.work) * 0.1;
  }
}

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _m = new THREE.Matrix4(), _pl = new THREE.Plane(), _v4 = new THREE.Vector4(), _q4 = new THREE.Vector4();
// stand in for a full-screen pass while its program is only compiled; no normals, as the pass's own triangle has none (a program is compiled per set of attributes)
const warmQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2).deleteAttribute('normal')), warmCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
