import * as THREE from "three";
import { Paint } from "./paint";
import { ORDERS } from "./shift";
import { BUILDINGS, type Building, FAR, inside, nearest, type Point, STREETS } from "./world";

// How the real building shapes are dressed: clean blocks in Msheireb, mud walls and wooden beams in Souq Waqif.

const MSHEIREB = [0xf7f1e6, 0xf1e8da, 0xe6c9bd, 0xfaf7f0, 0xdcb5a9, 0xeee2d3], SOUQ = [0xe6d2b2, 0xdcc4a0, 0xecdcc0, 0xdfc8a8, 0xe9d6b8];
const TURQUOISE = 0x3a9a96, WOOD = 0x6d4a30, GLASS = 0x5f7078, SHADE = 0x6b5a4c, CREAM = 0xf5eddc, ROSE = 0xb9614f, MAROON = 0x8a1538;
const FORT = 2155761, MOSQUE = 213206571;

/** Msheireb lies west of Jasim Bin Mohammed Street, the souq east of it. */
export const inSouq = (b: Point) => b.x > -14 && b.z < 58;

/** The same number for the same building every time, from 0 to 1. */
const chance = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

interface Wall { ax: number; az: number; tx: number; tz: number; nx: number; nz: number; len: number; street: boolean }

function walls(b: Building): Wall[] {
  const p = b.shape, turn = Math.sign(p.reduce((s, a, i) => { const q = p[(i + 1) % p.length]; return s + a.x * q.z - q.x * a.z; }, 0));
  return p.map((a, i) => {
    const q = p[(i + 1) % p.length], len = Math.hypot(q.x - a.x, q.z - a.z) || 1e-6, tx = (q.x - a.x) / len, tz = (q.z - a.z) / len;
    // Seen from outside, every wall runs from left to right. The light needs that.
    const nx = tz * turn, nz = -tx * turn, start = turn < 0 ? a : q;
    return { ax: start.x, az: start.z, tx: -tx * turn, tz: -tz * turn, nx, nz, len, street: nearest((a.x + q.x) / 2 + nx, (a.z + q.z) / 2 + nz).edge > -24 };
  });
}

export function makeBuilding(b: Building, id: number): THREE.BufferGeometry {
  const g = new Paint(), souq = inSouq(b), h = b.height, colors = souq ? SOUQ : MSHEIREB, color = b.osm === FORT ? 0xf0e4cc : colors[Math.floor(chance(id) * colors.length)];
  const all = walls(b), roof = h - 0.4;
  const on = (w: Wall, d: number, y: number, out: number): [number, number, number] => [w.ax + w.tx * d + w.nx * out, y, w.az + w.tz * d + w.nz * out];
  const panel = (w: Wall, d: number, y: number, wide: number, high: number, c: number, out = 0.05) =>
    g.quad(on(w, d - wide / 2, y, out), on(w, d + wide / 2, y, out), on(w, d + wide / 2, y + high, out), on(w, d - wide / 2, y + high, out), c);

  for (const w of all) g.quad(on(w, 0, 0, 0), on(w, w.len, 0, 0), on(w, w.len, h, 0), on(w, 0, h, 0), color, 0.8, 1.02);
  const flat = b.shape.map(p => new THREE.Vector2(p.x, p.z));
  for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(flat, [])) g.top(flat[i], flat[j], flat[k], roof, color, 0.93);
  // A small room or water tank on the roof, if there is space.
  for (const [n, size] of [[1, 2.2], [2, 1.3]]) {
    const x = b.x + (chance(id + n * 9) - 0.5) * b.reach, z = b.z + (chance(id + n * 17) - 0.5) * b.reach, r = size * 0.8;
    if ([[-r, -r], [r, -r], [r, r], [-r, r]].every(([i, j]) => inside(b.shape, x + i, z + j))) g.box(x, roof, z, size, 1.1, size, n === 1 ? color : CREAM);
  }

  all.forEach((w, k) => {
    if (!w.street || w.len < 2) return;
    const pick = chance(id * 13 + k);
    if (b.osm === FORT) teeth(w, 1);
    else if (souq) souqWall(w, pick); else msheirebWall(w, pick);
  });
  function teeth(w: Wall, step: number) {
    const n = Math.floor(w.len / step);
    for (let i = 0; i < n; i++) { const [x, , z] = on(w, (i + 0.5) * w.len / n, 0, -0.14); g.box(x, h - 0.02, z, step * 0.52, 0.5, 0.28, color, w.tx, w.tz); }
  }
  function souqWall(w: Wall, pick: number) {
    const n = Math.floor(w.len / 2.6), bay = w.len / Math.max(1, n);
    for (let i = 0; i < n; i++) {
      const d = (i + 0.5) * bay, c = chance(id * 31 + i * 7 + pick * 50);
      if (c < 0.45) { panel(w, d, 0, 1.3, 2.15, WOOD); panel(w, d, 0.12, 0.07, 1.9, 0x3f2a1b, 0.07); panel(w, d, 2.15, 1.6, 0.16, CREAM, 0.08); }
      else if (c < 0.8) { panel(w, d, 1.05, 0.75, 0.9, WOOD); panel(w, d, 1.12, 0.55, 0.76, c < 0.6 ? TURQUOISE : 0x3f2a1b, 0.07); }
      if (h > 4.2) panel(w, d, h - 1.75, 0.45, 0.6, SHADE);
      // Cloth over the shop doors.
      if (c < 0.3) {
        const cloth = [ROSE, TURQUOISE, 0xd39a3c][Math.floor(chance(id + i) * 3)];
        for (let s = 0; s < 6; s++) {
          const a = d - 1.1 + s * 2.2 / 6, e = a + 2.2 / 6;
          g.quad(on(w, a, 2.2, 1.15), on(w, e, 2.2, 1.15), on(w, e, 2.75, 0.02), on(w, a, 2.75, 0.02), s % 2 ? CREAM : cloth);
        }
      }
    }
    // Round wooden beams stick out of the walls, as in the old houses.
    const beams = Math.floor(w.len / 0.95);
    for (let i = 0; i < beams; i++) { const [x, , z] = on(w, (i + 0.5) * w.len / beams, 0, 0.2); g.box(x, h - 0.85, z, 0.15, 0.15, 0.5, WOOD, w.tx, w.tz); }
    if (pick < 0.45) teeth(w, 1.1);
  }
  function msheirebWall(w: Wall, pick: number) {
    // Openings along the street, tall narrow windows above, and some walls with a turquoise screen.
    const n = Math.floor(w.len / 2.3), bay = w.len / Math.max(1, n), floors = Math.max(1, Math.floor((h - 3.1) / 1.9));
    for (let i = 0; i < n; i++) {
      const d = (i + 0.5) * bay, screen = chance(id * 5 + i + pick * 9) < 0.16;
      panel(w, d, 0, 1.5, 2.2, SHADE); panel(w, d, 0, 1.1, 1.95, GLASS, 0.07);
      for (let f = 0; f < floors && h > 4.4; f++) {
        const y = 2.95 + f * 1.9;
        if (screen) { panel(w, d, y, 1.5, 1.35, TURQUOISE); for (let s = -2; s <= 2; s++) panel(w, d + s * 0.3, y, 0.07, 1.35, CREAM, 0.08); }
        else for (const s of [-0.5, 0.5]) panel(w, d + s, y, 0.42, 1.35, GLASS);
      }
    }
    panel(w, w.len / 2, 2.5, w.len, 0.14, CREAM, 0.06);
  }

  if (b.osm === FORT) {
    // Four corner towers and a flag.
    b.shape.forEach((p, i) => {
      const x = p.x + (b.x - p.x) * 0.1, z = p.z + (b.z - p.z) * 0.1, top = h + (i ? 1.2 : 2);
      if (i % 2) g.box(x, 0, z, 3.4, top, 3.4, color, all[0].tx, all[0].tz); else g.round(x, z, [[1.95, 0], [1.75, top], [0, top]], color);
      for (let k = 0; k < 8; k++) g.box(x + 1.55 * Math.sin(k * Math.PI / 4), top - 0.02, z + 1.55 * Math.cos(k * Math.PI / 4), 0.5, 0.5, 0.35, color, Math.cos(k * Math.PI / 4), -Math.sin(k * Math.PI / 4));
    });
    const { x, z } = b.shape[0];
    g.box(x + 0.6, h + 2, z + 0.6, 0.1, 3.4, 0.1, CREAM);
    g.quad([x + 0.6, h + 4, z + 0.6], [x + 3.2, h + 4, z + 0.6], [x + 3.2, h + 5.3, z + 0.6], [x + 0.6, h + 5.3, z + 0.6], MAROON);
    g.quad([x + 0.6, h + 4, z + 0.63], [x + 1.35, h + 4, z + 0.63], [x + 1.35, h + 5.3, z + 0.63], [x + 0.6, h + 5.3, z + 0.63], 0xffffff);
  }
  if (b.osm === MOSQUE) {
    g.round(b.x, b.z, [[3, roof], [3, roof + 0.7], [2.7, roof + 1.8], [1.7, roof + 2.8], [0, roof + 3.3]], CREAM, 18);
    minaret(g, b.shape[0].x + 1.6, b.shape[0].z + 1.7, 12, 0xe5cfa8);
  }
  return g.shape();
}

function minaret(g: Paint, x: number, z: number, h: number, color: number) {
  g.round(x, z, [[1.3, 0], [1, h * 0.72], [1.5, h * 0.76], [1.5, h * 0.8], [0.85, h * 0.8], [0.8, h * 0.93], [0.95, h * 0.94], [0.5, h], [0, h + 0.6]], color);
}

/** Plain blocks for the city further away. */
export function makeFar(): THREE.BufferGeometry {
  const g = new Paint();
  FAR.forEach((b, i) => {
    const color = [0xf1e8da, 0xe6d6c0, 0xe8d3c8, 0xf4eee2][Math.floor(chance(i) * 4)], flat = b.shape.map(p => new THREE.Vector2(p.x, p.z)), h = b.height;
    for (const w of walls(b)) {
      const at = (d: number, y: number, out: number): [number, number, number] => [w.ax + w.tx * d + w.nx * out, y, w.az + w.tz * d + w.nz * out];
      g.quad(at(0, 0, 0), at(w.len, 0, 0), at(w.len, h, 0), at(0, h, 0), color, 0.8, 1.02);
      const n = Math.floor(w.len / 2);
      for (let y = 1; y < h - 1.6; y += 1.9) for (let k = 0; k < n; k++) {
        const d = (k + 0.5) * w.len / n;
        g.quad(at(d - 0.35, y, 0.06), at(d + 0.35, y, 0.06), at(d + 0.35, y + 1.1, 0.06), at(d - 0.35, y + 1.1, 0.06), 0x8d8f8c);
      }
    }
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(flat, [])) g.top(flat[i], flat[j], flat[k], h, color, 0.95);
  });
  return g.shape();
}

/** The sky: pale and warm near the ground, soft blue higher up. */
export function makeSky(low: number): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(470, 24, 40), p = g.getAttribute("position"), col: number[] = [], a = new THREE.Color(low), b = new THREE.Color(0x9cc7d0), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const k = Math.max(0, Math.min(1, (p.getY(i) / 470 - 0.02) / 0.42)); c.lerpColors(a, b, k); col.push(c.r, c.g, c.b); }
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  return g;
}

/** Landmarks that stand a little outside the riding area. */
export function makeLandmarks(): THREE.BufferGeometry {
  const g = new Paint();
  // The Fanar, with its winding ramp.
  const x = 172, z = -66, n = 30, turns = 6, rise = 3.4;
  g.box(x + 8, 0, z + 2, 30, 6, 24, 0xf0e4cc);
  const out = (k: number) => 6.4 * (1 - k / (n * turns) * 0.82), at = (r: number, y: number, k: number): [number, number, number] => [x + r * Math.sin(k * 2 * Math.PI / n), y, z + r * Math.cos(k * 2 * Math.PI / n)];
  for (let k = 0; k < n * turns; k++) {
    const y = 6 + k / n * rise, y2 = 6 + (k + 1) / n * rise, r = out(k), r2 = out(k + 1);
    g.quad(at(r, y - rise - 0.4, k), at(r2, y2 - rise - 0.4, k + 1), at(r2, y2, k + 1), at(r, y, k), k % 3 ? 0xf2e6cf : 0xdcc7a5);
    g.quad(at(r, y, k), at(r2, y2, k + 1), at(out(k + n + 1), y2, k + 1), at(out(k + n), y, k), 0xc9b08a);
  }
  g.round(x, z, [[1.1, 6 + turns * rise - 3], [1.1, 7.6 + turns * rise], [0, 8.8 + turns * rise]], 0xf5eddc);
  // The clock tower beside the Diwan, and the mosque next to it.
  g.box(-60, 0, -108, 4, 13, 4, CREAM); g.box(-60, 13, -108, 4.8, 0.6, 4.8, 0xe3c6b4); g.box(-60, 13.6, -108, 3, 3, 3, CREAM);
  g.round(-60, -108, [[1.4, 16.6], [1.1, 17.8], [0, 18.8]], TURQUOISE);
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const at = (r: number, k: number, out: number): [number, number, number] => { const s = Math.sin(k * Math.PI / 8) * r; return [-60 + dx * out + dz * s, 10.6 + Math.cos(k * Math.PI / 8) * r, -108 + dz * out - dx * s]; };
    for (let k = 0; k < 16; k++) { g.tri(at(0, 0, 2.05), at(1.4, k, 2.05), at(1.4, k + 1, 2.05), 0xffffff); g.quad(at(1.4, k, 2.06), at(1.65, k, 2.06), at(1.65, k + 1, 2.06), at(1.4, k + 1, 2.06), WOOD); }
    g.quad(at(0.12, 4, 2.1), at(0.12, 12, 2.1), at(1.1, 15.6, 2.1), at(1.1, 0.4, 2.1), WOOD);
    g.quad(at(0.1, 0, 2.1), at(0.1, 8, 2.1), at(0.8, 4.4, 2.1), at(0.8, 3.6, 2.1), WOOD);
  }
  g.box(-73, 0, -74, 20, 5, 16, 0xf4ecdd); g.round(-73, -74, [[4.6, 5], [4.6, 6], [4, 8], [2.4, 9.7], [0, 10.4]], 0xf7f3ea, 20);
  minaret(g, -62, -67, 17, 0xf4ecdd); minaret(g, -84, -67, 17, 0xf4ecdd);
  return g.shape();
}

/** The towers of West Bay, across the water to the north. */
export function makeSkyline(): THREE.BufferGeometry {
  const g = new Paint(), near = 0xc7b4a6, far = 0xd3c1b1;
  for (let i = 0; i < 34; i++) g.box(-150 + i * 9.5 + chance(i) * 5, 0, -352 - chance(i + 50) * 10, 5 + chance(i + 9) * 5, 14 + chance(i + 20) * 24, 6, far);
  const t = (x: number, rings: [number, number][]) => g.round(x, -335, rings, near, 16);
  t(-52, [[6.5, 0], [4.6, 26], [5.6, 44], [5.6, 44], [0, 44]]);                 // hourglass
  t(18, [[6, 0], [6, 38], [5, 43], [3, 46.5], [0.5, 48], [0.3, 56], [0, 56]]);    // round with a dome and a needle
  for (const x of [50, 62]) g.box(x, 0, -335, 8, 46, 8, near);                    // twins
  g.quad([-24, 0, -335], [-10, 0, -335], [-10, 32, -335], [-24, 50, -335], near); // slanted
  g.box(96, 0, -335, 9, 36, 8, near); g.box(-92, 0, -335, 10, 34, 8, near);
  return g.shape();
}

/** Places beside the wide roads, clear of every street and building. */
function beside(gap: number, out: number, from: number): { x: number; z: number; turn: number }[] {
  const list: { x: number; z: number; turn: number }[] = [];
  for (const s of STREETS.filter(s => s.width > 8)) s.points.slice(1).forEach((b, i) => {
    const a = s.points[i], len = Math.hypot(b.x - a.x, b.z - a.z), tx = (b.x - a.x) / len, tz = (b.z - a.z) / len;
    for (let d = from; d < len - 4; d += gap) for (const side of [-1, 1]) {
      const r = s.width / 2 + out, x = a.x + tx * d - tz * side * r, z = a.z + tz * d + tx * side * r;
      if (nearest(x, z).edge > -out + 0.05 || BUILDINGS.some(o => Math.hypot(o.x - x, o.z - z) < o.reach && inside(o.shape, x, z)) || ORDERS.some(o => Math.hypot(o.from.x - x, o.from.z - z) < 9)) continue;
      list.push({ x, z, turn: Math.atan2(tz * side, -tx * side) });
    }
  });
  return list;
}

function copies(shape: THREE.BufferGeometry, places: { x: number; z: number; turn: number; size?: number }[]): THREE.InstancedMesh {
  const m = new THREE.InstancedMesh(shape, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), places.length), o = new THREE.Object3D();
  places.forEach((p, i) => { o.position.set(p.x, 0, p.z); o.rotation.y = p.turn; o.scale.setScalar(p.size ?? 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  m.castShadow = true; m.frustumCulled = false;
  return m;
}

export function makePalms(): THREE.InstancedMesh {
  const g = new Paint();
  g.round(0, 0, [[0.24, 0], [0.16, 2], [0.14, 4.3]], 0x8d6b4a, 7);
  for (let k = 0; k < 9; k++) {
    const a = k * Math.PI * 2 / 9, s = Math.sin(a), c = Math.cos(a), at = (r: number, y: number, w: number): [number, number, number] => [s * r + c * w, y, c * r - s * w];
    const green = k % 2 ? 0x6f8f55 : 0x5d8050;
    g.quad(at(0, 4.3, -0.08), at(0, 4.3, 0.08), at(0.9, 4.85, 0.3), at(0.9, 4.85, -0.3), green);
    g.quad(at(0.9, 4.85, -0.3), at(0.9, 4.85, 0.3), at(1.6, 4.45, 0.22), at(1.6, 4.45, -0.22), green);
    g.tri(at(1.6, 4.45, -0.22), at(1.6, 4.45, 0.22), at(2.05, 3.7, 0), green);
  }
  // Along the wide roads, and around the open square in the souq.
  const square = Array.from({ length: 9 }, (_, i) => ({ x: 23 + Math.cos(i * 0.7) * 6, z: -12 + Math.sin(i * 0.7) * 6, turn: i }))
    .filter(p => nearest(p.x, p.z).edge < -0.8 && !BUILDINGS.some(b => inside(b.shape, p.x, p.z)));
  return copies(g.shape(), [...beside(13, 1.1, 7), ...square].map((p, i) => ({ ...p, turn: i * 2.4, size: 0.85 + chance(i) * 0.35 })));
}

export function makeLamps(): THREE.InstancedMesh {
  const g = new Paint();
  g.box(0, 0, 0, 0.13, 5, 0.13, 0x4a5358); g.box(0.6, 4.95, 0, 1.4, 0.1, 0.1, 0x4a5358); g.box(1.2, 4.8, 0, 0.6, 0.14, 0.24, 0xfff1cc);
  return copies(g.shape(), beside(26, 0.5, 13).map(p => ({ ...p, turn: p.turn + Math.PI / 2 })));
}
