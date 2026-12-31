// The streets, as centre lines with a width. x is east, z is south, in metres.
// Everything the bike can ride on is within half a width of a centre line.

export interface Point { x: number; z: number }
export interface Street { name: string; width: number; points: Point[]; shortcut?: boolean }

const line = (...n: number[]): Point[] =>
  Array.from({ length: n.length / 2 }, (_, i) => ({ x: n[i * 2], z: n[i * 2 + 1] }));

export const STREETS: Street[] = [
  { name: "North road", width: 14, points: line(-120, -80, 120, -80) },
  { name: "West road", width: 12, points: line(-120, -80, -120, 70) },
  { name: "South road", width: 12, points: line(-120, 70, -40, 90, 60, 84, 120, 60) },
  { name: "East road", width: 12, points: line(120, -80, 120, 60) },
  { name: "Market lane", width: 8, points: line(-120, 0, -60, -10, 0, 8, 60, -6, 120, -10) },
  { name: "Old lane", width: 8, points: line(-50, -80, -60, -10, -40, 90) },
  { name: "New lane", width: 8, points: line(50, -80, 60, -6, 60, 84) },
  { name: "Slanted lane", width: 7, points: line(0, 8, 20, 86.4) },
  { name: "West shortcut", width: 4.5, shortcut: true, points: line(-88, -80, -90, -5) },
  { name: "Middle shortcut", width: 4.5, shortcut: true, points: line(0, -80, 0, 8) },
  { name: "East shortcut", width: 4.5, shortcut: true, points: line(90, -8, 92, 71.2) },
];

/** The lap: ride to each of these in order. The last one is the start line. */
export const GATES: Point[] = line(60, -6, 20, 86.4, -120, 10, -80, -80);
export const GATE_RADIUS = 8;
export const START = { x: -80, z: -80, heading: Math.PI / 2 };

export interface Near {
  /** Distance to the edge of the street. Negative means off the street. */
  edge: number;
  /** Direction towards the middle of the street. */
  inX: number; inZ: number;
  /** Direction the street runs in. */
  alongX: number; alongZ: number;
}

interface Segment { a: Point; dx: number; dz: number; len: number; half: number }
const SEGMENTS: Segment[] = STREETS.flatMap(s =>
  s.points.slice(1).map((b, i) => {
    const a = s.points[i], len = Math.hypot(b.x - a.x, b.z - a.z);
    return { a, dx: (b.x - a.x) / len, dz: (b.z - a.z) / len, len, half: s.width / 2 };
  }));

export function nearest(x: number, z: number): Near {
  let best: Near = { edge: -Infinity, inX: 0, inZ: 0, alongX: 1, alongZ: 0 };
  for (const s of SEGMENTS) {
    const px = x - s.a.x, pz = z - s.a.z;
    const t = Math.max(0, Math.min(s.len, px * s.dx + pz * s.dz));
    const ox = s.a.x + s.dx * t - x, oz = s.a.z + s.dz * t - z;
    const d = Math.hypot(ox, oz), edge = s.half - d;
    if (edge > best.edge) {
      best = { edge, inX: d ? ox / d : 0, inZ: d ? oz / d : 0, alongX: s.dx, alongZ: s.dz };
    }
  }
  return best;
}

export interface Building extends Point { w: number; d: number; h: number; angle: number }

/** Small repeatable random numbers, so the city is the same every time. */
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Points around and inside a building, used to keep it off the streets. */
export function outline(b: Building): Point[] {
  const c = Math.cos(b.angle), s = Math.sin(b.angle), out: Point[] = [];
  for (const u of [-0.5, -0.25, 0, 0.25, 0.5]) for (const v of [-0.5, -0.25, 0, 0.25, 0.5]) {
    const lx = u * b.w, lz = v * b.d;
    out.push({ x: b.x + lx * c - lz * s, z: b.z + lx * s + lz * c });
  }
  return out;
}

export function overlap(a: Building, b: Building, gap = 0): boolean {
  for (const o of [a.angle, a.angle + Math.PI / 2, b.angle, b.angle + Math.PI / 2]) {
    const ax = Math.cos(o), az = Math.sin(o);
    const reach = (r: Building) =>
      Math.abs(Math.cos(r.angle) * ax + Math.sin(r.angle) * az) * r.w / 2 +
      Math.abs(-Math.sin(r.angle) * ax + Math.cos(r.angle) * az) * r.d / 2;
    if (Math.abs((b.x - a.x) * ax + (b.z - a.z) * az) >= reach(a) + reach(b) + gap) return false;
  }
  return true;
}

export const PAVEMENT = 1.8;
const MAX_BUILDINGS = 78;

export function buildings(): Building[] {
  const rnd = random(7), out: Building[] = [];
  const tryAdd = (b: Building) => {
    if (out.length >= MAX_BUILDINGS) return;
    if (outline(b).some(p => nearest(p.x, p.z).edge > -PAVEMENT)) return;
    if (out.some(o => overlap(o, b, 0.8))) return;
    out.push(b);
  };
  // Line the streets first, on both sides.
  for (const s of SEGMENTS) {
    for (const side of [-1, 1]) {
      for (let t = 9; t < s.len - 6; t += 17 + rnd() * 6) {
        const w = 11 + rnd() * 6, d = 9 + rnd() * 6, off = side * (s.half + PAVEMENT + 0.3 + d / 2);
        tryAdd({
          x: s.a.x + s.dx * t - s.dz * off, z: s.a.z + s.dz * t + s.dx * off,
          w, d, h: 4.5 + rnd() * 5.5, angle: Math.atan2(s.dz, s.dx),
        });
      }
    }
  }
  return out;
}

/** Direction to the sun. The picture and the energy rules both use it. */
export const SUN = { x: -70, y: 110, z: 50 };

/** Narrow lanes are shaded. Wide roads are sunny. */
export const isLane = (s: Street) => s.width <= 8;

function offStreet(s: Segment, x: number, z: number): boolean {
  const px = x - s.a.x, pz = z - s.a.z, t = Math.max(0, Math.min(s.len, px * s.dx + pz * s.dz));
  return Math.hypot(s.a.x + s.dx * t - x, s.a.z + s.dz * t - z) > s.half;
}
const ROADS = SEGMENTS.filter(s => s.half > 4);
const HOUSES = buildings();

export function inShade(x: number, z: number): boolean {
  if (ROADS.every(s => offStreet(s, x, z))) return true;
  // On a road, look towards the sun and see if a building is in the way.
  return HOUSES.some(b => {
    if (Math.abs(b.x - x) > 20 || Math.abs(b.z - z) > 20) return false;
    const c = Math.cos(b.angle), s = Math.sin(b.angle), px = x - b.x, pz = z - b.z;
    let from = 0, to = b.h / SUN.y;
    for (const [p, d, half] of [[px * c + pz * s, SUN.x * c + SUN.z * s, b.w / 2], [-px * s + pz * c, -SUN.x * s + SUN.z * c, b.d / 2]]) {
      if (Math.abs(d) < 1e-9) { if (Math.abs(p) > half) return false; continue; }
      const u = (-half - p) / d, v = (half - p) / d;
      from = Math.max(from, Math.min(u, v)); to = Math.min(to, Math.max(u, v));
    }
    return from < to;
  });
}
