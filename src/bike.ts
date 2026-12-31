import { nearest, START } from "./world";

export interface Bike {
  x: number; z: number;
  /** 0 is north, and it grows clockwise. */
  heading: number;
  vx: number; vz: number;
  /** Smoothed steering, -1 left to 1 right. Also used to lean the bike. */
  steer: number;
  touching: boolean;
}
export interface Input { steer: number; brake: boolean }

export const MAX_SPEED = 15;
const REVERSE_SPEED = 3;
const RADIUS = 0.7;
const TURN_SLOW = 2.7, TURN_FAST = 1.8;   // radians per second
const BRAKE_TURN = 1.45;                  // braking tightens the corner
const GRIP = 7, BRAKE_GRIP = 2.4;         // lower grip lets the back slide out

export const newBike = (): Bike => ({ x: START.x, z: START.z, heading: START.heading, vx: 0, vz: 0, steer: 0, touching: false });

export const speed = (b: Bike) => Math.hypot(b.vx, b.vz);

export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Move the bike by one small, fixed step of time. */
export function step(b: Bike, input: Input, dt: number): void {
  const want = Math.max(-1, Math.min(1, input.steer));
  b.steer += (want - b.steer) * (1 - Math.exp(-11 * dt));

  let fx = Math.sin(b.heading), fz = -Math.cos(b.heading);
  let forward = b.vx * fx + b.vz * fz;

  // Steering. A slow bike can still turn, so it can always get away from a wall.
  const fast = Math.min(1, Math.abs(forward) / MAX_SPEED);
  const bite = forward < -0.2 ? -0.6 : Math.max(0.4, Math.min(1, forward / 3));
  const tighter = input.brake && forward > 3 ? BRAKE_TURN : 1;
  b.heading = wrap(b.heading + b.steer * (TURN_SLOW + (TURN_FAST - TURN_SLOW) * fast) * bite * tighter * dt);

  // Split the speed into along the bike and sideways. Tyres remove the sideways part.
  fx = Math.sin(b.heading); fz = -Math.cos(b.heading);
  forward = b.vx * fx + b.vz * fz;
  const slip = Math.exp(-(input.brake ? BRAKE_GRIP : GRIP) * dt);
  const sx = (b.vx - forward * fx) * slip, sz = (b.vz - forward * fz) * slip;

  if (!input.brake) forward = Math.min(MAX_SPEED, forward + (2 + 10 * Math.max(0, 1 - forward / MAX_SPEED)) * dt);
  else if (forward > 0) forward = Math.max(0, forward - 17 * dt);
  else forward = Math.max(-REVERSE_SPEED, forward - 5 * dt);

  b.vx = forward * fx + sx; b.vz = forward * fz + sz;
  b.x += b.vx * dt; b.z += b.vz * dt;

  // Street edge: push back in, lose speed, and turn along the edge. Never stop dead.
  const n = nearest(b.x, b.z);
  b.touching = n.edge < RADIUS;
  if (b.touching) {
    b.x += n.inX * (RADIUS - n.edge); b.z += n.inZ * (RADIUS - n.edge);
    const into = -(b.vx * n.inX + b.vz * n.inZ);
    if (into > 0) {
      // The edge runs at a right angle to "in". Follow it the way the bike already points.
      const way = fx * -n.inZ + fz * n.inX >= 0 ? 1 : -1;
      const ax = -n.inZ * way, az = n.inX * way;
      // Take away the speed into the wall, and send part of it along the wall instead.
      const deflect = into > 1 ? into * 0.4 : 0;
      const keep = Math.exp(-2.2 * dt) * (into > 4 ? 0.8 : 1);
      b.vx = (b.vx + n.inX * into) * keep + ax * deflect;
      b.vz = (b.vz + n.inZ * into) * keep + az * deflect;
      if (!input.brake) {
        // Aim slightly inwards, so the bike peels off instead of scraping along.
        const along = Math.atan2(ax + n.inX * 0.12, -(az + n.inZ * 0.12));
        b.heading = wrap(b.heading + wrap(along - b.heading) * (1 - Math.exp(-5 * dt)));
      }
    }
  }
}
