import { expect, test } from "vitest";
import { newBike, step } from "../src/bike";
import { ARRIVE, choose, type Choice, type Job, newJob, ORDERS, review, rideOn, target } from "../src/order";
import { nearest, START } from "../src/world";
import { robot } from "./rider";

const arrive = (j: Job) => rideOn(j, target(j).x, target(j).z, 0);
const late = () => { const j = newJob(); arrive(j); return j; };
const short = () => 0.9, long = () => 0.1;

test("every place is on a street, and never where the bike already is", () => {
  for (const o of ORDERS) {
    for (const p of [o.from, o.to]) expect(nearest(p.x, p.z).edge, o.restaurant).toBeGreaterThan(1);
    expect(Math.hypot(o.from.x - o.to.x, o.from.z - o.to.z)).toBeGreaterThan(60);
  }
  expect(Math.hypot(START.x - ORDERS[0].from.x, START.z - ORDERS[0].from.z)).toBeGreaterThan(60);
  // After leaving the first restaurant, the player still has to ride to the second.
  expect(Math.hypot(ORDERS[0].from.x - ORDERS[1].from.x, ORDERS[0].from.z - ORDERS[1].from.z)).toBeGreaterThan(ARRIVE * 3);
});

test("the clock runs while riding, and only the right place counts", () => {
  const j = newJob();
  expect(rideOn(j, START.x, START.z, 0.5)).toBe(false);
  expect(rideOn(j, j.order.to.x, j.order.to.z, 0.5)).toBe(false);
  expect(j).toMatchObject({ phase: "collect", time: 1 });
  expect(arrive(j)).toBe(true);
  expect(j.phase).toBe("late");
  expect(rideOn(j, 0, 0, 5)).toBe(false);
  expect(j.time).toBe(1);
});

test("trusting a short wait: paid and happy", () => {
  const j = late();
  expect(choose(j, "trust", short)).toBe(5);
  arrive(j);
  expect(j).toMatchObject({ phase: "done", money: 14, waited: 5 });
  expect(j.rating).toBeCloseTo(4.82);
  expect(review(j).stars).toBe(5);
});

test("trusting a long wait: paid, but the customer complains", () => {
  const j = late();
  expect(choose(j, "trust", long)).toBe(12);
  arrive(j);
  expect(j.money).toBe(14);
  expect(j.rating).toBeCloseTo(4.72);
  expect(review(j).stars).toBe(2);
});

test("messaging costs two seconds more and avoids the complaint", () => {
  const j = late();
  expect(choose(j, "message", long)).toBe(14);
  arrive(j);
  expect(j.rating).toBeCloseTo(4.82);
  expect(review(j).text).toContain("Told me");
});

test("leaving: a small rating loss, then food that is ready", () => {
  const j = late();
  expect(choose(j, "leave")).toBe(2);
  expect(j).toMatchObject({ phase: "collect", money: 0, waited: 0 });
  expect(j.rating).toBeCloseTo(4.76);
  arrive(j);
  expect(j.phase).toBe("deliver");
  arrive(j);
  expect(j).toMatchObject({ phase: "done", money: 14 });
  expect(j.rating).toBeCloseTo(4.78);
});

test("a second click on a choice changes nothing", () => {
  const j = late();
  choose(j, "message", short);
  const after = { ...j };
  expect(choose(j, "leave")).toBe(0);
  expect(j).toEqual(after);
});

test("no choice is the best at everything", () => {
  const play = (choice: Choice, luck: () => number) => {
    const j = newJob(), b = newBike();
    const legs: [number, number][][] = [[[40, -80], [52, -66], [60, -6]], ...(choice === "leave" ? [[[100, -9], [118, 0], [120, 20]]] as [number, number][][] : []),
      choice === "leave" ? [[120, 46], [108, 65], [60, 84], [-40, 90], [-85, 77]] : [[60, 60], [58, 76], [46, 86], [-40, 90], [-85, 77]]];
    for (const leg of legs) {
      const rider = robot(leg);
      for (let t = 0; t < 60; t += 1 / 120) { step(b, rider(b), 1 / 120); if (rideOn(j, b.x, b.z, 1 / 120)) break; }
      if (j.phase === "late") { b.vx = b.vz = 0; choose(j, choice, luck); }
    }
    expect(j.phase, choice).toBe("done");
    return j;
  };
  const quick = play("trust", short), slow = play("trust", long), told = play("message", long), left = play("leave", short);
  console.log("times", [quick, slow, told, left].map(j => j.time.toFixed(1)), "ratings", [quick, slow, told, left].map(j => j.rating.toFixed(2)));
  // Trusting can be the fastest or the worst rated. Leaving beats neither a short wait nor a message on rating.
  expect(quick.time).toBeLessThan(left.time);
  expect(slow.rating).toBeLessThan(left.rating);
  expect(left.rating).toBeLessThan(told.rating);
});
