import { expect, test } from "vitest";
import { newBike, step } from "../src/bike";
import { type Choice, choose, newShift, problem, rideOn, START_HEADING, stars, target } from "../src/shift";
import { inShade } from "../src/world";
import { clumsy } from "./rider";
import { way } from "./routes";

// Robot riders play whole shifts on the real streets. This checks the rules, not the fun.
interface Style { shade: number; answers: Choice[]; delay?: number; wobble?: number }
const careful: Choice[] = ["message", "call", "legal"], average = { delay: 0.3, wobble: 0.2 };
const STYLES: Record<string, Style> = {
  "mix of sun and shade": { ...average, shade: 0.5, answers: careful },
  "always shade": { ...average, shade: 1, answers: careful },
  "always sun": { ...average, shade: 0, answers: careful },
  "good rider, leaves late orders": { shade: 0.5, answers: ["leave", "call", "legal"] },
  "good rider, stops at the door": { shade: 0.5, answers: ["message", "call", "door"] },
  "good rider, careful": { shade: 0.5, answers: careful },
  "rushes everything": { shade: 0, answers: ["trust", "search", "door"] },
  "slow beginner": { shade: 0.5, answers: careful, delay: 0.4, wobble: 0.35 },
};

export function playShift(style: Style, seed: number) {
  let r = seed * 7919 + 13; const random = () => (r = (r * 16807) % 2147483647) / 2147483647;
  random(); random();
  const s = newShift(random), b = newBike(START_HEADING), dt = 1 / 120;
  let leg = 0;
  while (s.phase !== "over") {
    // Half shade: every second trip.
    const shady = style.shade === 1 || (style.shade === 0.5 && (leg + seed) % 2 === 0); leg++;
    const rider = clumsy(style.delay ?? 0.2, style.wobble ?? 0.1, true, seed * 77 + leg, way(b, target(s), shady ? 1.6 : 0));
    let event = null;
    while (!event) { step(b, rider(b), dt); event = rideOn(s, b.x, b.z, inShade(b.x, b.z), dt); }
    if (problem(s)) { b.vx = b.vz = 0; for (const a of style.answers) if (choose(s, a)) break; }
  }
  const got = stars(s);
  return { s, all: got.money && got.rating && got.energy, count: Number(got.money) + Number(got.rating) + Number(got.energy) };
}

test("different ways to play give different results", () => {
  const rows = Object.entries(STYLES).map(([name, style]) => {
    const runs = Array.from({ length: 12 }, (_, i) => playShift(style, i + 1)), mean = (f: (x: typeof runs[0]) => number) => runs.reduce((a, x) => a + f(x), 0) / runs.length;
    return { name, all: mean(x => Number(x.all)), stars: mean(x => x.count), orders: mean(x => x.s.delivered), money: mean(x => x.s.money), rating: mean(x => x.s.rating), energy: mean(x => x.s.energy) };
  });
  console.log(rows.map(r => `BAL ${r.name.padEnd(32)} all ${(r.all * 100).toFixed(0).padStart(3)}%  stars ${r.stars.toFixed(1)}  orders ${r.orders.toFixed(1)}  QAR ${r.money.toFixed(0)}  rating ${r.rating.toFixed(2)}  energy ${r.energy.toFixed(0)}`).join("\n"));
  const all = (name: string) => rows.find(r => r.name === name)!;
  // Mixing beats both simple habits, and careful answers beat shortcuts.
  expect(all("mix of sun and shade").all).toBeGreaterThan(all("always shade").all);
  expect(all("mix of sun and shade").all).toBeGreaterThan(all("always sun").all);
  expect(all("good rider, careful").all).toBeGreaterThan(all("good rider, leaves late orders").all);
  expect(all("good rider, careful").all).toBeGreaterThan(all("good rider, stops at the door").all);
  expect(all("rushes everything").all).toBeLessThan(0.1);
  // A beginner still goes home with something.
  expect(all("slow beginner").stars).toBeGreaterThanOrEqual(1.5);
}, 50000);
