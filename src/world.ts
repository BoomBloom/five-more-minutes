import city from "./city.json";
import { type Point, type Street, STREETS } from "./streets";

// Where the bike can ride, where the buildings are, and where the shade is.
// x is east, z is south, in game metres. Everything within half a width of a street line can be ridden on.

export { type Point, type Street, STREETS };

/** The practice lap: ride to each of these in order. The last one is the start line. */
export const GATES: Point[] = [{ x: 13.6, z: 65.6 }, { x: 74, z: 45 }, { x: 134, z: -28 }, { x: 51, z: -19.4 }, { x: -60, z: -35.5 }];
export const GATE_RADIUS = 8;
export const START = { x: -60, z: -35.5, heading: Math.PI / 2 };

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

export interface Building { shape: Point[]; x: number; z: number; reach: number; height: number; real: number; osm: number }

export const PAVEMENT = 1.8;

/** Real shapes, but lower than life, so the camera can see over them. Real heights are only known for some. */
const lower = (real: number, size: number) => real ? 3.6 + Math.min(45, real) * 0.15 : size < 60 ? 3.6 : 4.8;
const area = (p: Point[]) => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a.x * b.z - b.x * a.z; }, 0)) / 2;

const make = (b: { height: number; shape: number[][]; osm?: number }): Building => {
  const shape = b.shape.map(([x, z]) => ({ x, z })), xs = shape.map(p => p.x), zs = shape.map(p => p.z);
  const x = (Math.min(...xs) + Math.max(...xs)) / 2, z = (Math.min(...zs) + Math.max(...zs)) / 2;
  return { shape, x, z, reach: Math.max(...shape.map(p => Math.hypot(p.x - x, p.z - z))), height: lower(b.height, area(shape)), real: b.height, osm: b.osm ?? 0 };
};
export const BUILDINGS: Building[] = city.buildings.map(make);
/** Only for the picture. They are too far from the streets to give shade. */
export const FAR: Building[] = city.far.map(make);

export function inside(shape: Point[], x: number, z: number): boolean {
  let odd = false;
  shape.forEach((a, i) => {
    const b = shape[(i + 1) % shape.length];
    if (a.z > z !== b.z > z && x < a.x + (z - a.z) / (b.z - a.z) * (b.x - a.x)) odd = !odd;
  });
  return odd;
}

/** How far along the line from a to b (0 to 1) it first meets the wall of a building. Infinity if it never does. */
export function meets(b: Building, ax: number, az: number, bx: number, bz: number): number {
  const dx = bx - ax, dz = bz - az, len2 = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((b.x - ax) * dx + (b.z - az) * dz) / len2));
  if (Math.hypot(ax + dx * t - b.x, az + dz * t - b.z) > b.reach) return Infinity;
  if (inside(b.shape, ax, az)) return 0;
  let first = Infinity;
  b.shape.forEach((p, i) => {
    const q = b.shape[(i + 1) % b.shape.length], ex = q.x - p.x, ez = q.z - p.z, cross = dx * ez - dz * ex;
    if (Math.abs(cross) < 1e-9) return;
    const u = ((p.x - ax) * ez - (p.z - az) * ex) / cross, v = ((p.x - ax) * dz - (p.z - az) * dx) / cross;
    if (u >= 0 && u <= 1 && v >= 0 && v <= 1) first = Math.min(first, u);
  });
  return first;
}

/** Direction to the sun, late in the afternoon. The picture and the energy rules both use it. */
export const SUN = { x: -80, y: 88, z: 26 };

/** Narrow lanes are shaded. Wide roads are sunny. */
export const isLane = (s: Street) => s.width <= 8;

function offStreet(s: Segment, x: number, z: number): boolean {
  const px = x - s.a.x, pz = z - s.a.z, t = Math.max(0, Math.min(s.len, px * s.dx + pz * s.dz));
  return Math.hypot(s.a.x + s.dx * t - x, s.a.z + s.dz * t - z) > s.half;
}
const ROADS = SEGMENTS.filter(s => s.half > 4);

export function inShade(x: number, z: number): boolean {
  if (ROADS.every(s => offStreet(s, x, z))) return true;
  // On a road, look towards the sun and see if a building is in the way.
  return BUILDINGS.some(b => meets(b, x, z, x + SUN.x * b.height / SUN.y, z + SUN.z * b.height / SUN.y) < Infinity);
}
