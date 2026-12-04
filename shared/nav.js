// The grid bots walk on, built from a level's collision world: the ground, and every floor above or below it that a
// soldier can walk to (docs/sdlc/floors/spec.md).
//   - The ground is a dense grid, one cell a column, as it always was: cell k = j * w + i, `ok[k]` says it is there.
//   - A place on the plan may hold more cells above each other: one wherever the top of a solid gives a soldier room
//     to stand. These have the numbers from w * h on. Two cells beside each other are joined when a soldier walks
//     from one to the other and back: asked of the game's own movement (World.moveCharacter), which is how a stair
//     joins two floors by itself, however steep, as long as a soldier climbs it. Where the column between two cells
//     has none at their height (a gap of a hand's width between a catwalk and the roof of a container beside it),
//     the two are asked about as well: a soldier steps over. From an edge a cell is joined downwards only, to the
//     cell a soldier lands on.
//   - Only the largest joined part is kept, so a bot is never sent to a place it cannot walk to.
// Every question takes a height and answers with one. Without a height it is asked of the ground, as before.
import { PLAYER } from './collision.js';

const PACE = 3, BEAT = 1 / 30, TRY = 1;      // asking whether a soldier walks from a cell to the next: his speed m/s, the step of time s, and how long he may take s
const SHORT = 0.3;        // m: he is there when he is this near the cell's middle along the way, and no further to its side
const SAME = 0.9;         // m: the cell "at" a height is the one within this of it (on a stair a column's cell is a step or two off)
const RISE = 1.6;         // m: two cells beside each other further apart in height than this are not asked about: no stair is that steep
const DROP = 15;          // m: the longest way down off an edge that counts as a way
const UP = 40;            // m above or below the ground beyond which no solid's top is looked at

export class NavGrid {
  /** keepOff: also keep, as `off`, every place a soldier could stand that is not part of the grid (scripts/perch.mjs lists the perches among them). */
  constructor(world, bounds, cell = 0.5, { keepOff = false } = {}) {
    this.world = world; this.cell = cell;
    this.minX = bounds.minX; this.minZ = bounds.minZ;
    const w = this.w = Math.ceil((bounds.maxX - bounds.minX) / cell), h = this.h = Math.ceil((bounds.maxZ - bounds.minZ) / cell);
    const N0 = this.n0 = w * h, groundY = this.groundY = bounds.groundY || 0, step = PLAYER.step;
    this.ok = new Uint8Array(N0);
    this.fy = new Float32Array(N0).fill(groundY);               // a ground cell's own height: within 0.3 m of the level's ground
    const X = (i) => this.minX + (i + 0.5) * cell, Z = (j) => this.minZ + (j + 0.5) * cell;
    const room = (x, y, z) => !world.blocked(x, y, z, PLAYER.height, PLAYER.radius + 0.12, step + 0.02);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = X(i), z = Z(j), f = world.floorAt(x, groundY + 0.6, z, 1.0);
      if (f === null || Math.abs(f - groundY) > 0.3 || !room(x, f, z)) continue;
      this.ok[j * w + i] = 1; this.fy[j * w + i] = f;
    }

    // ---- the cells off the ground: on the top of every solid that leaves room to stand
    const tI = [], tJ = [], tY = [], first = new Int32Array(N0).fill(-1), next = [];
    for (const b of world.boxes) {
      const top = b.maxY;
      if (!b.solid || Math.abs(top - groundY) <= 0.3 || Math.abs(top - groundY) > UP) continue;
      const i0 = Math.max(0, this.ci(b.cx - b.ex)), i1 = Math.min(w - 1, this.ci(b.cx + b.ex)), j0 = Math.max(0, this.cj(b.cz - b.ez)), j1 = Math.min(h - 1, this.cj(b.cz + b.ez));
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = X(i), z = Z(j), dx = x - b.cx, dz = z - b.cz;
        if (Math.abs(dx * b.cos - dz * b.sin) > b.hx || Math.abs(dx * b.sin + dz * b.cos) > b.hz) continue;      // the column's middle is not on this solid
        const q = j * w + i; let dup = false;
        for (let m = first[q]; m >= 0 && !dup; m = next[m]) dup = Math.abs(tY[m] - top) < 0.05;
        if (dup) continue;
        const f = world.floorAt(x, top + 0.6, z, 0.7);
        // Another solid lies on it here, or there is no room for a head and shoulders. What stands up to a metre high
        // beside it does not count: on a stair that is the steps ahead, and whether a soldier gets there is asked below.
        if (f === null || Math.abs(f - top) > 0.02 || world.blocked(x, top, z, PLAYER.height, PLAYER.radius + 0.12, 1.1)) continue;
        next.push(first[q]); first[q] = tI.length; tI.push(i); tJ.push(j); tY.push(top);
      }
    }
    // ---- a stair's foot. The ground before the first steps has no cell: the steps stand inside the margin a ground cell
    // keeps from every solid. So where a cell off the ground has such a column beside it, the ground there becomes a
    // cell of the same kind. It stays only if a soldier walks from it onto something that rises (below).
    const real = tI.length, DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]], DI = [1, -1, 0, 0], DJ = [0, 0, 1, -1];
    for (let n = 0; n < real; n++) for (let s = 0; s < 4; s++) {
      const a = tI[n] + DI[s], b = tJ[n] + DJ[s];
      if (a < 0 || b < 0 || a >= w || b >= h) continue;
      const q = b * w + a; let has = this.ok[q] === 1;
      for (let m = first[q]; m >= 0 && !has; m = next[m]) has = Math.abs(tY[m] - groundY) <= 0.3;
      if (has) continue;
      const x = X(a), z = Z(b), f = world.floorAt(x, groundY + 0.6, z, 1.0);
      if (f === null || Math.abs(f - groundY) > 0.3 || world.blocked(x, f, z, PLAYER.height, PLAYER.radius + 0.12, 1.1)) continue;
      next.push(first[q]); first[q] = tI.length; tI.push(a); tJ.push(b); tY.push(f);
    }
    const T = tI.length, yT = (id) => (id < N0 ? this.fy[id] : tY[id - N0]), iT = (id) => (id < N0 ? id % w : tI[id - N0]), jT = (id) => (id < N0 ? (id / w) | 0 : tJ[id - N0]);
    /** Does a soldier walk from the middle of cell p to the middle of cell q beside it: set down on p and sent towards q, he is there within TRY s, on q's floor or a step from it, and was not pushed aside. */
    const P = { x: 0, y: 0, z: 0 }, V = { x: 0, y: 0, z: 0 };
    const walks = (p, q) => {
      const ax = X(iT(p)), az = Z(jT(p)), bx = X(iT(q)), bz = Z(jT(q)), d = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / d, uz = (bz - az) / d;
      const low = Math.min(yT(p), yT(q)) - step, to = yT(q);
      P.x = ax; P.y = yT(p) + 0.02; P.z = az; V.y = 0; let grounded = true;
      for (let s = 0; s < TRY / BEAT; s++) {
        V.x = ux * PACE; V.z = uz * PACE; V.y -= 22 * BEAT;
        grounded = world.moveCharacter(P, V, BEAT, PLAYER.height, grounded).grounded;
        const along = (P.x - ax) * ux + (P.z - az) * uz, side = Math.abs((P.x - ax) * uz - (P.z - az) * ux);
        if (side > SHORT || P.y < low) return false;
        if (grounded && along >= d - SHORT && Math.abs(P.y - to) <= step) return true;
      }
      return false;
    };
    // Which cells off the ground could be reached at all: from the ground over neighbours no further apart in height
    // than a stair allows. The top of a container that nothing leads to is never asked about, which is most of them.
    const may = new Uint8Array(T), todo = [];
    for (let n = 0; n < T; n++) for (let s = 0; s < 8 && !may[n]; s++) {
      const a = tI[n] + DI[s & 3] * (1 + (s >> 2)), b = tJ[n] + DJ[s & 3] * (1 + (s >> 2));      // beside it, or one further
      if (a >= 0 && b >= 0 && a < w && b < h && this.ok[b * w + a] && Math.abs(this.fy[b * w + a] - tY[n]) <= RISE) { may[n] = 1; todo.push(n); }
    }
    while (todo.length) {
      const n = todo.pop();
      for (let s = 0; s < 8; s++) {
        const a = tI[n] + DI[s & 3] * (1 + (s >> 2)), b = tJ[n] + DJ[s & 3] * (1 + (s >> 2));
        if (a < 0 || b < 0 || a >= w || b >= h) continue;
        for (let m = first[b * w + a]; m >= 0; m = next[m]) if (!may[m] && Math.abs(tY[m] - tY[n]) <= RISE) { may[m] = 1; todo.push(m); }
      }
    }
    // Two cells at one height that both keep the ground's margin from every solid, with the floor between them: a flat
    // floor, joined as two ground cells are, without sending a soldier across.
    const wide = new Int8Array(T).fill(-1);
    const margin = (id) => { if (id < N0) return true; const n = id - N0; if (wide[n] < 0) wide[n] = room(X(tI[n]), tY[n], Z(tJ[n])) ? 1 : 0; return wide[n] === 1; };
    const flat = (p, q) => {
      const y = yT(p); if (Math.abs(yT(q) - y) > 0.02 || !margin(p) || !margin(q)) return false;
      const f = world.floorAt((X(iT(p)) + X(iT(q))) / 2, y + 0.3, (Z(jT(p)) + Z(jT(q))) / 2, 0.6);
      return f !== null && Math.abs(f - y) <= 0.02;
    };
    const walk = [];                                           // pairs of cells joined both ways
    const pair = (p, q) => { if (Math.abs(yT(q) - yT(p)) <= RISE && (flat(p, q) || (walks(p, q) && walks(q, p)))) walk.push(p, q); };
    const over = new Set();                                    // pairs asked about over a column between them: each once
    for (let n = 0; n < T; n++) for (let s = 0; s < 4; s++) {
      if (!may[n]) break;
      const a = tI[n] + DI[s], b = tJ[n] + DJ[s];
      if (a < 0 || b < 0 || a >= w || b >= h) continue;
      const q = b * w + a; let near = false;                  // near: the column beside it has a cell about this high
      if (this.ok[q]) { pair(N0 + n, q); near = Math.abs(this.fy[q] - tY[n]) <= RISE; }
      for (let m = first[q]; m >= 0; m = next[m]) { if (m > n && may[m]) pair(N0 + n, N0 + m); near ||= Math.abs(tY[m] - tY[n]) <= RISE; }      // the pair with a lower number was asked from its side
      const a2 = a + DI[s], b2 = b + DJ[s];
      if (near || a2 < 0 || b2 < 0 || a2 >= w || b2 >= h) continue;
      const q2 = b2 * w + a2, once = (p, r) => { const key = Math.min(p, r) * (N0 + T) + Math.max(p, r); if (!over.has(key)) { over.add(key); pair(p, r); } };
      if (this.ok[q2]) once(N0 + n, q2);
      for (let m = first[q2]; m >= 0; m = next[m]) if (may[m]) once(N0 + n, N0 + m);
    }

    // a foot that leads onto nothing that rises is no cell: its ways go, and with them the foot (it is joined to nothing)
    const foot = (id) => id >= N0 + real, leads = new Uint8Array(T);
    for (let l = 0; l < walk.length; l += 2) { const p = walk[l], q = walk[l + 1]; if (foot(p) && q >= N0 && !foot(q)) leads[p - N0] = 1; if (foot(q) && p >= N0 && !foot(p)) leads[q - N0] = 1; }
    const gone = (id) => foot(id) && !leads[id - N0];
    { let k = 0; for (let l = 0; l < walk.length; l += 2) if (!gone(walk[l]) && !gone(walk[l + 1])) { walk[k++] = walk[l]; walk[k++] = walk[l + 1]; } walk.length = k; }

    // ---- keep only the largest joined part, so bots never make for a pocket they cannot reach
    const joined = new Map();                                  // cell -> the cells off the ground it is joined to both ways
    for (let l = 0; l < walk.length; l += 2) for (const [p, q] of [[walk[l], walk[l + 1]], [walk[l + 1], walk[l]]]) { const list = joined.get(p); if (list) list.push(q); else joined.set(p, [q]); }
    const tied = new Uint8Array(N0 + T); for (const k of joined.keys()) tied[k] = 1;      // most cells of the ground have no such way: no need to ask the map
    const comp = new Int32Array(N0 + T).fill(-1);
    let bestC = -1, bestN = 0, c = 0;
    for (let s = 0; s < comp.length; s++) {
      if (comp[s] >= 0 || (s < N0 && !this.ok[s])) continue;
      let n = 0; const stack = [s]; comp[s] = c;
      while (stack.length) {
        const k = stack.pop(); n++;
        if (k < N0) {
          const i = k % w, j = (k / w) | 0;
          for (let s = 0; s < 4; s++) {
            const a = i + DI[s], b = j + DJ[s];
            if (a < 0 || b < 0 || a >= w || b >= h) continue;
            const q = b * w + a;
            if (this.ok[q] && comp[q] < 0) { comp[q] = c; stack.push(q); }
          }
        }
        if (tied[k]) for (const q of joined.get(k)) if (comp[q] < 0) { comp[q] = c; stack.push(q); }
      }
      if (n > bestN) { bestN = n; bestC = c; }
      c++;
    }
    this.open = []; const off = keepOff ? { i: [], j: [], y: [] } : null;
    for (let s = 0; s < N0; s++) {
      if (comp[s] === bestC) { this.open.push(s); continue; }
      if (off && this.ok[s]) { off.i.push(s % w); off.j.push((s / w) | 0); off.y.push(this.fy[s]); }      // ground that nothing joins to the rest
      this.ok[s] = 0;
    }
    const id = new Int32Array(T).fill(-1); let E = 0;         // a cell off the ground gets its number once it is known to stay
    for (let n = 0; n < T; n++) { if (comp[N0 + n] === bestC) id[n] = N0 + E++; else if (off && n < real) { off.i.push(tI[n]); off.j.push(tJ[n]); off.y.push(tY[n]); } }
    if (off) this.off = off;
    this.ei = new Int32Array(E); this.ej = new Int32Array(E); this.ey = new Float32Array(E);
    this.up = new Int32Array(N0).fill(-1); this.upNext = new Int32Array(E).fill(-1);      // a column's cells off the ground, as a chain
    for (let n = 0; n < T; n++) {
      if (id[n] < 0) continue;
      const e = id[n] - N0, q = tJ[n] * w + tI[n];
      this.ei[e] = tI[n]; this.ej[e] = tJ[n]; this.ey[e] = tY[n]; this.upNext[e] = this.up[q]; this.up[q] = id[n]; this.open.push(id[n]);
    }
    const now = (k) => (k < N0 ? (this.ok[k] ? k : -1) : id[k - N0]);
    const ways = [];                                           // from, to: each way one cell leads to another that is not plain ground beside ground
    for (let l = 0; l < walk.length; l += 2) { const p = now(walk[l]), q = now(walk[l + 1]); if (p >= 0 && q >= 0) ways.push(p, q, q, p); }
    // ---- the ways down. From a cell off the ground, a column beside it that has no cell near its height is an edge or a
    // hole. A soldier sent out over it, by the game's own movement again, comes down somewhere if no rail stops him;
    // the way leads to the nearest cell of that floor he can walk to from where he lands (under a wall the ground has
    // no cell for half a metre).
    const N = this.n = N0 + E, free = (x, y, z) => !world.blocked(x, y, z, PLAYER.height, PLAYER.radius, step + 0.02);
    for (let k = N0; k < N; k++) {
      const i = this.ei[k - N0], j = this.ej[k - N0], y = this.ey[k - N0];
      for (const [di, dj] of DIRS) {
        const a = i + di, b = j + dj;
        if (a < 0 || b < 0 || a >= w || b >= h || this.cellIn(a, b, y, RISE) >= 0) continue;
        P.x = X(i); P.y = y + 0.02; P.z = Z(j); V.y = 0; let grounded = true, landed = false;
        for (let s = 0; s < 2 / BEAT && !landed; s++) {
          V.x = di * PACE; V.z = dj * PACE; V.y -= 22 * BEAT;
          grounded = world.moveCharacter(P, V, BEAT, PLAYER.height, grounded).grounded;
          if (P.y < y - DROP) break;
          landed = grounded && P.y < y - step;
          const out = (P.x - X(i)) * di + (P.z - Z(j)) * dj;
          if (s === 15 && out < 0.3) break;                   // half a second and not a step out: a rail, a wall
          if (!landed && grounded && out > 1.2) break;        // still on a floor of this height over a metre out: he walked across a gap, which is no way down
        }
        if (!landed) continue;
        const lx = P.x, lz = P.z, f = P.y, li = this.ci(lx), lj = this.cj(lz); let best = -1, bd = 1e9;
        for (let v = lj - 2; v <= lj + 2; v++) for (let u = li - 2; u <= li + 2; u++) {
          const q = this.cellIn(u, v, f, 0.3); if (q < 0) continue;
          const cx = X(u), cz = Z(v), d = Math.hypot(cx - lx, cz - lz);
          if (d >= bd) continue;
          const n = Math.ceil(d / 0.25); let open = true;
          for (let s = 1; s <= n && open; s++) open = free(lx + (cx - lx) * s / n, f, lz + (cz - lz) * s / n);
          if (open) { best = q; bd = d; }
        }
        if (best >= 0) ways.push(k, best);
      }
    }
    this.wayAt = new Int32Array(N + 1); this.wayTo = new Int32Array(ways.length / 2);
    for (let l = 0; l < ways.length; l += 2) this.wayAt[ways[l] + 1]++;
    for (let k = 0; k < N; k++) this.wayAt[k + 1] += this.wayAt[k];
    const fill = this.wayAt.slice(0, N);
    for (let l = 0; l < ways.length; l += 2) this.wayTo[fill[ways[l]]++] = ways[l + 1];

    this.g = new Float32Array(N);
    this.from = new Int32Array(N);
    this.mark = new Uint32Array(N);
    this.done = new Uint32Array(N);
    this.weight = 1.2;      // leans the search towards the goal: paths come out about 1% longer and five times sooner on a large level
    this.stamp = 0;
  }
  ci(x) { return Math.floor((x - this.minX) / this.cell); }
  cj(z) { return Math.floor((z - this.minZ) / this.cell); }
  /** The height of cell k. */
  yOf(k) { return k < this.n0 ? this.fy[k] : this.ey[k - this.n0]; }
  /** The cell of column (i, j) nearest the height y and within `within` of it, or -1. */
  cellIn(i, j, y, within = SAME) {
    if (i < 0 || j < 0 || i >= this.w || j >= this.h) return -1;
    const q = j * this.w + i; let best = -1, bd = within;
    if (this.ok[q]) { const d = Math.abs(this.fy[q] - y); if (d <= bd) { bd = d; best = q; } }
    for (let k = this.up[q]; k >= 0; k = this.upNext[k - this.n0]) { const d = Math.abs(this.ey[k - this.n0] - y); if (d <= bd) { bd = d; best = k; } }
    return best;
  }
  /** The cell at (x, z) and the height y, or -1. */
  cellAt(x, z, y, within = SAME) { return this.cellIn(this.ci(x), this.cj(z), y, within); }
  /** Is there floor of the grid here: at the height y, or without one on the ground. */
  walkable(x, z, y) {
    if (y !== undefined) return this.cellAt(x, z, y) >= 0;
    const i = this.ci(x), j = this.cj(z);
    return i >= 0 && j >= 0 && i < this.w && j < this.h && this.ok[j * this.w + i] === 1;
  }
  center(k) {
    const g = k < this.n0, i = g ? k % this.w : this.ei[k - this.n0], j = g ? (k / this.w) | 0 : this.ej[k - this.n0];
    return { x: this.minX + (i + 0.5) * this.cell, z: this.minZ + (j + 0.5) * this.cell, y: g ? this.fy[k] : this.ey[k - this.n0] };
  }
  randomPoint() { return this.center(this.open[(Math.random() * this.open.length) | 0]); }
  /** The nearest cell on the plan: at the height y (the ground's, when no cell near has that height), or without a height on the ground. */
  nearest(x, z, y) {
    const i0 = this.ci(x), j0 = this.cj(z);
    for (let r = 0; r < 40; r++) {
      let best = -1, bd = 1e9;
      for (let j = j0 - r; j <= j0 + r; j++) for (let i = i0 - r; i <= i0 + r; i++) {
        if (Math.max(Math.abs(i - i0), Math.abs(j - j0)) !== r) continue;
        if (i < 0 || j < 0 || i >= this.w || j >= this.h) continue;
        const k = y === undefined ? (this.ok[j * this.w + i] ? j * this.w + i : -1) : this.cellIn(i, j, y, 1.2);
        if (k < 0) continue;
        const d = (i - i0) ** 2 + (j - j0) ** 2;
        if (d < bd) { bd = d; best = k; }
      }
      if (best >= 0) return best;
    }
    return y === undefined ? -1 : this.nearest(x, z);
  }
  /**
   * A straight line a soldier can walk between two points (the grid looked at twice a cell). With the height `ay` of
   * its start the line may lead over a stair: it follows the floor, and ends where the floor drops or rises by more
   * than a step. With `by` too it must end at that height: a point on the gallery is not reached by the line to the
   * spot under it. Without a height it is a line on the ground.
   */
  clear(ax, az, bx, bz, ay, by) {
    const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / (this.cell * 0.5));
    if (ay === undefined) {
      for (let s = 0; s <= n; s++) {
        const t = n ? s / n : 0;
        if (!this.walkable(ax + (bx - ax) * t, az + (bz - az) * t)) return false;
      }
      return true;
    }
    let y = ay, plain = false;                                  // plain: the look before was at a cell of the ground
    const step = PLAYER.step;
    for (let s = 0; s <= n; s++) {
      const t = n ? s / n : 0, x = ax + (bx - ax) * t, z = az + (bz - az) * t, k = this.cellAt(x, z, y);
      if (k < 0) return false;
      if (k < this.n0 && (plain || s === 0)) { y = this.fy[k]; plain = true; continue; }
      const f = this.world.floorAt(x, y + step + 0.05, z, 2 * step + 0.1);      // off the ground: the floor itself says whether the next look is a step away
      if (f === null) return false;
      y = f; plain = k < this.n0;
    }
    return by === undefined || Math.abs(y - by) <= PLAYER.step + 0.1;
  }
  /**
   * A* path; returns [{x, z, y}...] (smoothed) or null. ay, by: the heights of its two ends; without them the ends are
   * on the ground. A route may lead up and down stairs, and down off an edge.
   */
  path(ax, az, bx, bz, ay, by) {
    const s = this.nearest(ax, az, ay), e = this.nearest(bx, bz, by);
    if (s < 0 || e < 0) return null;
    if (s === e) return [{ x: bx, z: bz, y: this.yOf(e) }];
    const w = this.w, N0 = this.n0, ei = this.ei, ej = this.ej, wayAt = this.wayAt, wayTo = this.wayTo;
    const stamp = ++this.stamp, g = this.g, from = this.from, mark = this.mark, done = this.done;
    const I = (k) => (k < N0 ? k % w : ei[k - N0]), J = (k) => (k < N0 ? (k / w) | 0 : ej[k - N0]);
    const ti = I(e), tj = J(e);
    const heap = [], hf = [];
    const push = (k, f) => {
      let i = heap.length; heap.push(k); hf.push(f);
      while (i > 0) { const p = (i - 1) >> 1; if (hf[p] <= f) break; heap[i] = heap[p]; hf[i] = hf[p]; i = p; }
      heap[i] = k; hf[i] = f;
    };
    const pop = () => {
      const top = heap[0], lk = heap.pop(), lf = hf.pop(), n = heap.length;
      if (n) {
        let i = 0;
        for (;;) {
          let c = i * 2 + 1; if (c >= n) break;
          if (c + 1 < n && hf[c + 1] < hf[c]) c++;
          if (hf[c] >= lf) break;
          heap[i] = heap[c]; hf[i] = hf[c]; i = c;
        }
        heap[i] = lk; hf[i] = lf;
      }
      return top;
    };
    const hcost = (k) => { const dx = Math.abs(I(k) - ti), dz = Math.abs(J(k) - tj); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); };
    const wt = this.weight;
    g[s] = 0; mark[s] = stamp; from[s] = -1; push(s, hcost(s));
    let found = false, guard = 0; const limit = this.open.length + 8;                   // every cell settles at most once
    while (heap.length && guard++ < limit) {
      const k = pop();
      if (done[k] === stamp) { guard--; continue; }                 // an older, longer route to a cell that is already settled
      done[k] = stamp;
      if (k === e) { found = true; break; }
      const gk = g[k];
      if (k < N0) {                                                 // on the ground: the eight cells around
        const i = k % w, j = (k / w) | 0;
        for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
          if (!di && !dj) continue;
          const a = i + di, b = j + dj;
          if (a < 0 || b < 0 || a >= w || b >= this.h) continue;
          const q = b * w + a;
          if (!this.ok[q]) continue;
          if (di && dj && (!this.ok[j * w + a] || !this.ok[b * w + i])) continue;
          const ng = gk + (di && dj ? 1.414 : 1);
          if (mark[q] === stamp && g[q] <= ng) continue;
          g[q] = ng; mark[q] = stamp; from[q] = k; push(q, ng + hcost(q) * wt);
        }
      }
      for (let l = wayAt[k]; l < wayAt[k + 1]; l++) {              // and the ways that lead off the ground, along a floor above it, or down from an edge
        const q = wayTo[l], ng = gk + 1;
        if (mark[q] === stamp && g[q] <= ng) continue;
        g[q] = ng; mark[q] = stamp; from[q] = k; push(q, ng + hcost(q) * wt);
      }
    }
    if (!found) return null;
    const raw = [];
    for (let k = e; k !== -1; k = from[k]) raw.push(this.center(k));
    raw.reverse();
    // string pulling
    const out = []; let cur = { x: ax, z: az, y: this.yOf(s) }, i = 0;
    if (!this.walkable(ax, az, cur.y)) { cur = raw[0]; out.push(raw[0]); }
    while (i < raw.length - 1) {
      let j = raw.length - 1;
      while (j > i + 1 && !this.clear(cur.x, cur.z, raw[j].x, raw[j].z, cur.y, raw[j].y)) j--;
      out.push(raw[j]); cur = raw[j]; i = j;
    }
    if (!out.length) out.push(raw[raw.length - 1]);
    return out;
  }
}
