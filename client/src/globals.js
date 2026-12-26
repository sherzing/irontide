// Uniforms shared by reference between the engine, surface materials, rain and level shaders.
import * as THREE from 'three';

const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
blank.needsUpdate = true;
const grey = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1);      // noise that never got drawn: plain surfaces
grey.needsUpdate = true;

export const G = {
  uTime: { value: 0 },
  uWet: { value: 0 },                       // 0 dry .. 1 soaked (level weather)
  uRain: { value: 0 },                      // 0 none .. 1 heavy: animated ripples, streaks
  tRefl: { value: blank },                  // planar reflection of everything above uReflY
  uReflMat: { value: new THREE.Matrix4() }, // world -> reflection texture uv
  uReflOn: { value: 0 },
  uReflY: { value: 0 },
  tCover: { value: blank },                 // top-down height map: what the rain can reach
  tNoise: { value: grey },                  // weathering noise, drawn once (materials.js bakeNoise): the hash lattice …
  tFbm: { value: grey },                    // … and four octaves of it
  uCover: { value: new THREE.Vector4(0, 0, 1, 1) },   // x0, z0, 1/width, 1/depth
  // lamps read from a map, on the settings that keep no lamp as a light (materials.js lampLight, levelbuild.js lampMap)
  tLampTo: { value: blank },                // per ground cell: from that cell to the lamps that light it (their mean)
  tLampCol: { value: blank },               // … and their light on the ground there
  uLamp: { value: new THREE.Vector4(0, 0, 1, 1) },    // x0, z0, 1/width, 1/depth
  uLampY: { value: 0 },                     // the ground the map was drawn for
  uFlashAt: { value: [new THREE.Vector4(), new THREE.Vector4()] },      // muzzle flashes and explosions: place, reach
  uFlashCol: { value: [new THREE.Color(0, 0, 0), new THREE.Color(0, 0, 0)] },
  uSunDir: { value: new THREE.Vector3(0, 1, 0) },
  uSunCol: { value: new THREE.Color(1, 1, 1) },
  uSkyCol: { value: new THREE.Color(0.5, 0.6, 0.7) },
  uBounce: { value: new THREE.Color(0, 0, 0) },            // light thrown back from sunlit ground into the shade (a level's fine look, detail.js LOOK); black elsewhere
  uRoofLight: { value: new THREE.Vector3(1, 1, 1) },      // the sky's light on a floor that has a roof over it, as a factor (a level's env.roofLight): see materials.js patchSurface
  // what is drawn over the haze (engine.veil) tests itself against the scene's depth
  tSceneDepth: { value: blank },
  uVeil: { value: new THREE.Vector4(1, 1, -1, -0.08) },      // 1/width, 1/height of the picture; the projection's two depth terms
};

// height encoding used by the cover map (8 bit): y = v * COVER_RANGE + COVER_MIN
export const COVER_MIN = -8, COVER_RANGE = 56;
export const blankTexture = blank;
