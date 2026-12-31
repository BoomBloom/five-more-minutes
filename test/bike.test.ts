import { expect, test } from "vitest";
import { type Bike, type Input, MAX_SPEED, newBike, speed, step, wrap } from "../src/bike";
import { nearest } from "../src/world";

const ride = (b: Bike, input: Input, seconds: number, dt = 1 / 120) => {
  for (let i = 0; i < Math.round(seconds / dt); i++) step(b, input, dt);
  return b;
};
const none = { steer: 0, brake: false };

test("rides forward by itself, up to top speed", () => {
  const b = ride(newBike(), none, 5);
  expect(b.x).toBeGreaterThan(-80 + 45);
  expect(speed(b)).toBeGreaterThan(MAX_SPEED * 0.95);
  expect(speed(b)).toBeLessThanOrEqual(MAX_SPEED + 0.01);
});

test("right turns clockwise, left turns the other way", () => {
  const start = ride(newBike(), none, 1);
  expect(wrap(ride({ ...start }, { steer: 1, brake: false }, 0.4).heading - start.heading)).toBeGreaterThan(0.2);
  expect(wrap(ride({ ...start }, { steer: -1, brake: false }, 0.4).heading - start.heading)).toBeLessThan(-0.2);
});

test("braking slows the bike and turns it tighter", () => {
  const start = ride(newBike(), none, 4);
  const plain = ride({ ...start }, { steer: 1, brake: false }, 0.4), braked = ride({ ...start }, { steer: 1, brake: true }, 0.4);
  expect(speed(braked)).toBeLessThan(speed(plain));
  expect(wrap(braked.heading - start.heading)).toBeGreaterThan(wrap(plain.heading - start.heading) * 1.15);
});

test("never leaves the street and never gets lost, whatever the player does", () => {
  let seed = 3;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const b = newBike();
  for (let i = 0; i < 3000; i++) {
    ride(b, { steer: Math.floor(rnd() * 3) - 1, brake: rnd() < 0.2 }, 0.1);
    expect(Number.isFinite(b.x + b.z + b.heading + b.vx + b.vz)).toBe(true);
    expect(nearest(b.x, b.z).edge).toBeGreaterThan(0);
  }
});

test("hitting a wall head-on never traps the bike", () => {
  for (let i = 0; i < 128; i++) {
    const b = { ...newBike(), heading: wrap(i * Math.PI / 64 + 0.01) };
    ride(b, none, 4);
    const x = b.x, z = b.z;
    // Long enough to hit a wall in this time and still get away.
    ride(b, none, 3);
    expect(Math.hypot(b.x - x, b.z - z), `heading ${i}`).toBeGreaterThan(10);
  }
});

test("steering hard into a wall still lets you ride away", () => {
  const b = ride(newBike(), { steer: 1, brake: false }, 6);
  ride(b, none, 3);
  expect(speed(b)).toBeGreaterThan(8);
});

test("holding the brake stops and then slowly reverses", () => {
  const b = ride(ride(newBike(), none, 3), { steer: 0, brake: true }, 3);
  expect(b.vx).toBeLessThan(0);
  expect(speed(b)).toBeLessThanOrEqual(3.01);
});
