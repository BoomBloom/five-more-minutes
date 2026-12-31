import { expect, test } from "vitest";
import { buildings, GATES, nearest, outline, overlap, PAVEMENT, START, STREETS } from "../src/world";

test("eight streets and three shortcuts", () => {
  expect(STREETS.filter(s => !s.shortcut)).toHaveLength(8);
  expect(STREETS.filter(s => s.shortcut)).toHaveLength(3);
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

test("50 to 80 buildings, none on a street or inside another", () => {
  const all = buildings();
  expect(all.length).toBeGreaterThanOrEqual(50);
  expect(all.length).toBeLessThanOrEqual(80);
  for (const b of all) for (const p of outline(b)) expect(nearest(p.x, p.z).edge).toBeLessThanOrEqual(-PAVEMENT);
  all.forEach((a, i) => all.slice(i + 1).forEach(b => expect(overlap(a, b)).toBe(false)));
  expect(buildings()).toEqual(all);
});
