import { expect, test } from "vitest";
import { ARRIVE, bestReviews, CHOICES, choose, newShift, order, ORDERS, problem, rideOn, type Shift, stars, target } from "../src/shift";
import { inShade, nearest, START, STREETS } from "../src/world";

const go = (s: Shift) => rideOn(s, target(s).x, target(s).z, true, 0);
/** A shift that has reached the problem of order n (counting from 0). */
function at(n: number, luck: number | (() => number) = 0.9) {
  const s = newShift(typeof luck === "number" ? () => luck : luck);
  while (s.number < n) { go(s); const p = problem(s); if (p) choose(s, CHOICES[p][0]); }
  while (!problem(s)) go(s);
  return s;
}

test("every place is on its street, and trips are long enough", () => {
  let last: { x: number; z: number } = START;
  for (const o of ORDERS) {
    for (const [p, name] of [[o.from, o.fromStreet], [o.to, o.toStreet]] as const) {
      expect(nearest(p.x, p.z).edge, o.food).toBeGreaterThan(2);
      const street = STREETS.find(s => s.name === name)!;
      const off = Math.min(...street.points.slice(1).map((b, i) => {
        const a = street.points[i], dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz)));
        return Math.hypot(a.x + dx * t - p.x, a.z + dz * t - p.z);
      }));
      expect(off, `${o.food} on ${name}`).toBeLessThan(3);
    }
    expect(Math.hypot(last.x - o.from.x, last.z - o.from.z)).toBeGreaterThan(ARRIVE * 4);
    expect(Math.hypot(o.to.x - o.from.x, o.to.z - o.from.z)).toBeGreaterThan(80);
    last = o.to;
  }
});

test("lanes are shaded, roads are sunny except next to buildings", () => {
  expect(inShade(-60, -10)).toBe(true);
  expect(inShade(50, -60)).toBe(true);
  expect(inShade(0, -80)).toBe(false);
  const road = Array.from({ length: 220 }, (_, i) => inShade(-110 + i, -80));
  expect(road.filter(Boolean).length / road.length).toBeLessThan(0.15);
});

test("the first order has no problem", () => {
  const s = newShift(() => 0.9);
  expect(go(s)).toBe("collected");
  expect(go(s)).toBe("delivered");
  expect(s).toMatchObject({ money: 14, energy: 88, delivered: 1, number: 1, phase: "collect" });
  expect(s.rating).toBeCloseTo(4.82);
});

test("the clock always runs, and only the sun costs energy while riding", () => {
  const s = newShift(() => 0.9);
  rideOn(s, 0, -80, false, 10);
  expect(s.time).toBe(170); expect(s.energy).toBeCloseTo(96.5);
  rideOn(s, 0, -80, true, 10);
  expect(s.time).toBe(160); expect(s.energy).toBeCloseTo(96.5);
});

test("five more minutes: trust, message or leave", () => {
  const quick = at(1); expect(choose(quick, "trust")).toMatchObject({ cost: 5, good: true });
  go(quick); expect(quick.reviews.at(-1)!.stars).toBe(5);

  const slow = at(1, 0.1); expect(choose(slow, "trust")).toMatchObject({ cost: 12, good: false });
  const before = slow.rating; go(slow);
  expect(slow.rating - before).toBeCloseTo(-0.08); expect(slow.reviews.at(-1)!.stars).toBe(2);

  const told = at(1, 0.1); expect(choose(told, "message")).toMatchObject({ cost: 14 });
  go(told); expect(told.reviews.at(-1)).toMatchObject({ stars: 5 }); expect(told.water).toBe(true); expect(told.waited).toBe(14);

  const left = at(1); const r = left.rating; expect(choose(left, "leave")).toMatchObject({ cost: 2 });
  expect(left).toMatchObject({ number: 2, phase: "collect", money: 14, left: 1 }); expect(left.rating - r).toBeCloseTo(-0.04);
});

test("the same kitchen is as slow as the first time", () => {
  let n = 0; const rolls = [0.1, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9];
  const s = at(4, () => rolls[n++] ?? 0.9);
  expect(order(s).restaurant).toBe("Noodle kitchen");
  expect(choose(s, "message")).toMatchObject({ cost: 14 });
});

test("wrong pin: call or search", () => {
  expect(choose(at(2, 0.1), "call")).toMatchObject({ cost: 4, delivered: true });
  expect(choose(at(2, 0.9), "call")).toMatchObject({ cost: 8, good: false, delivered: true });
  expect(choose(at(2, 0.1), "search")).toMatchObject({ cost: 4, good: true });
  const s = at(2, 0.9), r = s.rating; choose(s, "search");
  expect(s.rating - r).toBeCloseTo(-0.08); expect(s.number).toBe(3);
});

test("parking: a fine is possible at the door, never when parking legally", () => {
  const fined = at(3, 0.1), m = fined.money; choose(fined, "door");
  expect(fined.money - m).toBe(14 - 15); expect(fined.fines).toBe(15);
  const lucky = at(3, 0.9); choose(lucky, "door"); expect(lucky.fines).toBe(0);
  const legal = at(3, 0.1); expect(choose(legal, "legal")).toMatchObject({ cost: 6 }); expect(legal.fines).toBe(0);
});

test("wrong answers and second clicks change nothing", () => {
  const s = at(1), copy = { ...s };
  expect(choose(s, "door")).toBe(null); expect(s).toEqual(copy);
  choose(s, "trust"); const after = { ...s };
  expect(choose(s, "leave")).toBe(null); expect(s).toEqual(after);
});

test("the shift ends when the time or the energy is gone", () => {
  const s = newShift(() => 0.9);
  expect(rideOn(s, 0, -80, true, 500)).toBe("over");
  expect(s).toMatchObject({ ended: "time", time: 0 }); expect(go(s)).toBe(null);
  const hot = { ...newShift(() => 0.9), energy: 5 };
  expect(rideOn(hot, 0, -80, false, 20)).toBe("over"); expect(hot.ended).toBe("energy");
  // Running out of time while waiting or searching means no pay.
  const late = at(2); late.time = 3; const m = late.money; choose(late, "call");
  expect(late).toMatchObject({ phase: "over", money: m });
});

test("one star for each goal, and complaints come first on the receipt", () => {
  const s = newShift(() => 0.9);
  expect(stars(s)).toEqual({ money: false, rating: true, energy: true });
  Object.assign(s, { money: 50, rating: 4.7499999999, energy: 19.9 });
  expect(stars(s)).toEqual({ money: true, rating: true, energy: false });
  s.reviews = [{ text: "a", stars: 5 }, { text: "bbb", stars: 5 }, { text: "bbb", stars: 5 }, { text: "bad", stars: 2 }, { text: "cc", stars: 5 }];
  expect(bestReviews(s).map(r => r.text)).toEqual(["bad", "bbb", "cc"]);
});
