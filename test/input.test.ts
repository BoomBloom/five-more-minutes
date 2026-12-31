import { expect, test } from "vitest";
import { Controls } from "../src/input";

test("keys steer and brake, and opposite keys cancel out", () => {
  const c = new Controls();
  c.key("ArrowLeft", true); expect(c.read()).toEqual({ steer: -1, brake: false });
  c.key("KeyD", true); expect(c.read().steer).toBe(0);
  c.key("ArrowLeft", false); expect(c.read().steer).toBe(1);
  c.key("Space", true); expect(c.read()).toEqual({ steer: 1, brake: true });
  expect(c.key("KeyQ", true)).toBe(false);
});

test("one thumb steers, two thumbs brake", () => {
  const c = new Controls();
  c.thumbDown(1, "left"); expect(c.read()).toEqual({ steer: -1, brake: false });
  c.thumbDown(2, "right"); expect(c.read()).toEqual({ steer: 0, brake: true });
  c.thumbUp(1); expect(c.read()).toEqual({ steer: 1, brake: false });
});

test("leaving the window lets go of everything", () => {
  const c = new Controls();
  c.key("KeyS", true); c.thumbDown(1, "left"); c.clear();
  expect(c.read()).toEqual({ steer: 0, brake: false });
});
