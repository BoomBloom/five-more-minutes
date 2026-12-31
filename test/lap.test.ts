import { afterEach, expect, test, vi } from "vitest";
import { newBike, step } from "../src/bike";
import { formatTime, loadBest, newLap, saveBest, updateLap } from "../src/lap";
import { GATES } from "../src/world";
import { clumsy, robot } from "./rider";

afterEach(() => vi.unstubAllGlobals());

test("gates only count in order", () => {
  const lap = newLap(), last = GATES.at(-1)!;
  expect(updateLap(lap, last.x, last.z, 0.1)).toBe("riding");
  expect(GATES.map(g => updateLap(lap, g.x, g.z, 0.1))).toEqual([...GATES.slice(1).map(() => "gate"), "done"]);
});

test("a robot rider finishes a lap in a sensible time, at any screen speed", () => {
  for (const dt of [1 / 120, 1 / 60]) {
    const b = newBike(), lap = newLap(), drive = robot();
    let touches = 0;
    for (let t = 0; t < 120; t += dt) {
      step(b, drive(b), dt);
      touches += Number(b.touching);
      if (updateLap(lap, b.x, b.z, dt) === "done") break;
    }
    console.log(`robot lap ${formatTime(lap.time)}, against a wall for ${(touches * dt).toFixed(1)}s`);
    expect(lap.next).toBe(GATES.length);
    expect(lap.time).toBeGreaterThan(30);
    expect(lap.time).toBeLessThan(70);
  }
});

test("best time survives blocked or broken storage", () => {
  vi.stubGlobal("localStorage", { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("blocked"); } });
  expect(loadBest()).toBeNull();
  expect(() => saveBest(40)).not.toThrow();
  vi.stubGlobal("localStorage", { getItem: () => "banana" });
  expect(loadBest()).toBeNull();
});

test("times read naturally", () => {
  expect(formatTime(41.26)).toBe("0:41.3");
  expect(formatTime(59.97)).toBe("1:00.0");
  expect(formatTime(65)).toBe("1:05.0");
});

test("clumsy riders finish too, even if they never brake", () => {
  const worst: Record<string, number> = {};
  for (const [name, delay, wobble, brakes, limit] of [["average", 0.3, 0.2, true, 80], ["never brakes", 0.3, 0.2, false, 80], ["beginner", 0.4, 0.35, true, 150]] as const) {
    for (let seed = 1; seed <= 12; seed++) {
      const bike = newBike(), lap = newLap(), rider = clumsy(delay, wobble, brakes, seed * 77);
      while (lap.time < limit) { step(bike, rider(bike), 1 / 120); if (updateLap(lap, bike.x, bike.z, 1 / 120) === "done") break; }
      worst[name] = Math.max(worst[name] ?? 0, lap.time);
    }
    expect(worst[name], name).toBeLessThan(limit);
  }
  console.log("slowest laps", worst);
});
