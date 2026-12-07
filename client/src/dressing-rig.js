// The rig set: what a drilling platform is dressed with (Topside). Looks only: whatever stops a soldier is a solid of
// the level (shared/levels/topside.js), and what is drawn here fills that solid.
//   grating
// Stage 1 of the level is a blockout, so this set holds the one thing a plain block cannot stand in for: a floor one
// sees through. The platform's looks come with stage 3 (docs/sdlc/topside-level/spec.md).

export function addRigBuilders(B) {
  const GALV = '#9aa3a8', DARK = '#555c61';

  /**
   * A floor of grating with its top at y over [x0, x1] x [z0, z1], t thick: bearing bars on edge a hand apart across
   * its long side, a rod across them every half metre, a flat round the rim. Four fifths of it is air: from above one
   * sees who stands below, and from below who walks on it.
   */
  B.grating = (k, o) => {
    const { x0, z0, x1, z1, y, t = 0.08, gap = 0.12, bar = 0.022, color = GALV } = o;
    const alongX = x1 - x0 >= z1 - z0, len = alongX ? x1 - x0 : z1 - z0, wid = alongX ? z1 - z0 : x1 - x0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const n = Math.max(1, Math.round(len / gap)), m = Math.max(1, Math.round(wid / 0.5));
    for (let i = 0; i <= n; i++) { const p = (alongX ? x0 : z0) + (len * i) / n; if (alongX) k.box('steel', p, y - t / 2, cz, bar, t, wid, color); else k.box('steel', cx, y - t / 2, p, wid, t, bar, color); }
    for (let j = 0; j <= m; j++) {
      const q = (alongX ? z0 : x0) + (wid * j) / m, w = j === 0 || j === m ? 0.05 : 0.02;
      if (alongX) k.box('steel', cx, y - 0.013, q, len, 0.026, w, DARK); else k.box('steel', q, y - 0.013, cz, w, 0.026, len, DARK);
    }
  };
}
