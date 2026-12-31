import { GATES, GATE_RADIUS } from "./world";

export interface Lap { next: number; time: number }
export const newLap = (): Lap => ({ next: 0, time: 0 });

export function updateLap(lap: Lap, x: number, z: number, dt: number): "riding" | "gate" | "done" {
  if (lap.next >= GATES.length) return "done";
  lap.time += dt;
  const g = GATES[lap.next];
  if (Math.hypot(x - g.x, z - g.z) > GATE_RADIUS) return "riding";
  lap.next++;
  return lap.next === GATES.length ? "done" : "gate";
}

const KEY = "five-more-minutes.best-lap";

/** The best lap on this device. Browsers may block storage, and that is fine. */
export function loadBest(): number | null {
  try {
    const t = Number(localStorage.getItem(KEY));
    return Number.isFinite(t) && t > 0 ? t : null;
  } catch { return null; }
}
export function saveBest(time: number): void {
  try { localStorage.setItem(KEY, String(time)); } catch { /* not saved, still playable */ }
}

export function formatTime(t: number): string {
  const tenths = Math.round(t * 10), m = Math.floor(tenths / 600);
  return `${m}:${((tenths % 600) / 10).toFixed(1).padStart(4, "0")}`;
}
