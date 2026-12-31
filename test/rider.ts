import type { Bike, Input } from "../src/bike";
import { wrap } from "../src/bike";

/** A simple robot rider for tests. It follows points and uses the same buttons as a player. */
export const ROUTE: [number, number][] = [
  [40, -80], [52, -66], [60, -6], [46, -3], [8, 6], [3, 18], [19, 80], [6, 87], [-40, 90], [-108, 73], [-120, 58], [-120, 10], [-120, -66], [-106, -80], [-78, -80],
];
export function robot(points = ROUTE) {
  let i = 0;
  return (b: Bike): Input => {
    while (i < points.length - 1 && Math.hypot(points[i][0] - b.x, points[i][1] - b.z) < 9) i++;
    const [x, z] = points[i], off = wrap(Math.atan2(x - b.x, -(z - b.z)) - b.heading);
    return { steer: Math.abs(off) < 0.06 ? 0 : Math.sign(off), brake: Math.abs(off) > 0.7 && Math.hypot(b.vx, b.vz) > 7 };
  };
}

/** A rider with a reaction delay and a wobbly aim, who may never brake. The same seed rides the same way. */
export function clumsy(delay: number, wobble: number, brakes: boolean, seed: number, route = ROUTE) {
  let r = seed, i = 0, n = 0, aim = 0;
  const waiting: Input[] = [], gap = (k: number, x: number, z: number) => Math.hypot(route[k][0] - x, route[k][1] - z);
  return (b: Bike): Input => {
    // Move on when close to a point, or when it was missed and the next one is nearer.
    while (i < route.length - 1 && (gap(i, b.x, b.z) < 9 || gap(i + 1, b.x, b.z) < gap(i + 1, ...route[i]) - 3)) i++;
    if (n++ % 60 === 0) { r = (r * 16807) % 2147483647; aim = (r / 2147483647 - 0.5) * 2 * wobble; }
    const off = wrap(Math.atan2(route[i][0] - b.x, -(route[i][1] - b.z)) - b.heading + aim - b.steer * 1.3 * delay);
    waiting.push({ steer: Math.abs(off) < 0.14 ? 0 : Math.sign(off), brake: brakes && Math.abs(off) > 0.7 && Math.hypot(b.vx, b.vz) > 7 });
    return waiting.length > delay * 120 ? waiting.shift()! : { steer: 0, brake: false };
  };
}
