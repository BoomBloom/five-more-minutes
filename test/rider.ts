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
