import { expect, test } from "vitest";
import { BUILDINGS, GATES, inShade, inside, isLane, meets, nearest, PAVEMENT, START, STREETS } from "../src/world";

test("seven sunny roads, and shaded lanes and passages", () => {
  expect(STREETS.filter(s => !isLane(s))).toHaveLength(7);
  expect(STREETS.filter(isLane)).toHaveLength(9);
  expect(new Set(STREETS.map(s => s.name)).size).toBe(16);
});

test("no dead ends: both ends of every street lie on another street", () => {
  for (const s of STREETS) for (const p of [s.points[0], s.points.at(-1)!]) {
    const others = STREETS.filter(o => o !== s).some(o => o.points.slice(1).some((b, i) => {
      const a = o.points[i], l = Math.hypot(b.x - a.x, b.z - a.z);
      const t = Math.max(0, Math.min(l, ((p.x - a.x) * (b.x - a.x) + (p.z - a.z) * (b.z - a.z)) / l));
      return Math.hypot(a.x + (b.x - a.x) * t / l - p.x, a.z + (b.z - a.z) * t / l - p.z) < o.width / 2;
    }));
    expect(others, `${s.name} at ${p.x},${p.z}`).toBe(true);
  }
});

test("the start and every gate are on a street", () => {
  for (const p of [START, ...GATES]) expect(nearest(p.x, p.z).edge).toBeGreaterThan(2);
});

test("real buildings, all of them off the streets", () => {
  expect(BUILDINGS.length).toBeGreaterThan(80);
  expect(BUILDINGS.length).toBeLessThan(130);
  for (const b of BUILDINGS) {
    expect(b.height).toBeGreaterThan(3); expect(b.height).toBeLessThan(11);
    b.shape.forEach((p, i) => {
      const q = b.shape[(i + 1) % b.shape.length];
      for (let k = 0; k < 10; k++) expect(nearest(p.x + (q.x - p.x) * k / 10, p.z + (q.z - p.z) * k / 10).edge, `building ${b.x},${b.z}`).toBeLessThan(-PAVEMENT + 0.4);
    });
    expect(STREETS.some(s => s.points.some(p => inside(b.shape, p.x, p.z)))).toBe(false);
  }
});

test("lines and walls meet where they should", () => {
  const b = { shape: [{ x: 0, z: 0 }, { x: 4, z: 0 }, { x: 4, z: 4 }, { x: 0, z: 4 }], x: 2, z: 2, reach: 3, height: 5, real: 0, osm: 0 };
  expect(meets(b, -4, 2, 4, 2)).toBeCloseTo(0.5);
  expect(meets(b, -4, 2, -1, 2)).toBe(Infinity);
  expect(meets(b, -4, 9, 9, 9)).toBe(Infinity);
  expect(meets(b, 2, 2, 9, 9)).toBe(0);
});

test("lanes are shaded, roads are mostly sunny", () => {
  for (const s of STREETS) {
    let shade = 0, all = 0;
    s.points.slice(1).forEach((b, i) => { for (let k = 1; k < 20; k++) { const a = s.points[i]; all++; if (inShade(a.x + (b.x - a.x) * k / 20, a.z + (b.z - a.z) * k / 20)) shade++; } });
    if (isLane(s)) expect(shade / all, s.name).toBeGreaterThan(0.75); else expect(shade / all, s.name).toBeLessThan(0.2);
  }
});
