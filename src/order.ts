import type { Point } from "./world";

// One delivery: collect the food, handle a late kitchen, bring it to the customer.

export interface Order { food: string; restaurant: string; from: Point; street: string; to: Point; ready: boolean }

/** The first food is late. The second order is only offered if the player leaves the first. It is a detour, so leaving is not free. */
export const ORDERS: Order[] = [
  { food: "Two bowls of noodles", restaurant: "Noodle kitchen", from: { x: 60, z: -6 }, street: "South road", to: { x: -85, z: 77 }, ready: false },
  { food: "Grilled chicken and rice", restaurant: "Market grill", from: { x: 120, z: 20 }, street: "South road", to: { x: -85, z: 77 }, ready: true },
];

export const PAY = 14, ARRIVE = 7;
export const START_RATING = 4.8, GOOD = 0.02, COMPLAINT = -0.08, CANCEL = -0.04;
const SHORT_WAIT = 5, LONG_WAIT = 12, LONG_CHANCE = 0.4, MESSAGE_TIME = 2, LEAVE_TIME = 2;

export type Choice = "trust" | "message" | "leave";
export type Phase = "collect" | "late" | "deliver" | "done";

export interface Job {
  phase: Phase; order: Order;
  time: number; waited: number;
  money: number; rating: number;
  told: boolean; complaint: boolean; left: boolean;
}
export const newJob = (): Job => ({
  phase: "collect", order: ORDERS[0], time: 0, waited: 0, money: 0, rating: START_RATING, told: false, complaint: false, left: false,
});

/** Where the player has to go now. */
export const target = (j: Job): Point => j.phase === "collect" || j.phase === "late" ? j.order.from : j.order.to;

/** Move the clock while riding. Returns true when the bike has just arrived somewhere. */
export function rideOn(j: Job, x: number, z: number, dt: number): boolean {
  if (j.phase !== "collect" && j.phase !== "deliver") return false;
  j.time += dt;
  const t = target(j);
  if (Math.hypot(x - t.x, z - t.z) > ARRIVE) return false;
  if (j.phase === "collect") j.phase = j.order.ready ? "deliver" : "late";
  else {
    j.phase = "done"; j.money += PAY;
    j.rating = Math.min(5, j.rating + (j.complaint ? COMPLAINT : GOOD));
  }
  return true;
}

/** Answer "five more minutes". Returns the seconds it cost. */
export function choose(j: Job, choice: Choice, random = Math.random): number {
  if (j.phase !== "late") return 0;
  if (choice === "leave") {
    j.left = true; j.rating += CANCEL; j.time += LEAVE_TIME;
    j.order = ORDERS[1]; j.phase = "collect";
    return LEAVE_TIME;
  }
  const long = random() < LONG_CHANCE;
  const cost = (long ? LONG_WAIT : SHORT_WAIT) + (choice === "message" ? MESSAGE_TIME : 0);
  j.told = choice === "message"; j.complaint = long && !j.told;
  j.waited += cost; j.time += cost; j.phase = "deliver";
  return cost;
}

/** What the customer writes afterwards. */
export function review(j: Job): { text: string; stars: number } {
  if (j.complaint) return { text: "Long wait, and nobody told me why.", stars: 2 };
  if (j.told) return { text: "Told me the kitchen was late. Food was hot.", stars: 5 };
  return { text: "Quick and friendly. Food was hot.", stars: 5 };
}
