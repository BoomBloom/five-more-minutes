import type { Point } from "./world";

// One shift: three minutes, up to five orders and four problems. No graphics here.

export type Problem = "late" | "pin" | "park";
export interface Order { food: string; restaurant: string; from: Point; fromStreet: string; to: Point; toStreet: string; problem: Problem | null }

const NOODLES = { restaurant: "Noodle kitchen", from: { x: 21, z: -119 }, fromStreet: "Abdulla Bin Jasim Street" };
/** The order of the problems is always the same, so players can be compared. */
export const ORDERS: Order[] = [
  { food: "Fresh bread and cheese", restaurant: "Corner bakery", from: { x: -9, z: 53 }, fromStreet: "Sikkat Wadi Msheireb", to: { x: 134, z: -8 }, toStreet: "Grand Hamad Street", problem: null },
  { food: "Two bowls of noodles", ...NOODLES, to: { x: 119, z: -28 }, toStreet: "Gold passage", problem: "late" },
  { food: "Grilled chicken and rice", restaurant: "Market grill", from: { x: 97, z: 39 }, fromStreet: "Ali Bin Abdulla Street", to: { x: -89, z: 108 }, toStreet: "Abdullah Bin Thani Street", problem: "pin" },
  { food: "Salad and lemon juice", restaurant: "Juice bar", from: { x: -55, z: -35 }, fromStreet: "Al Rayyan Road", to: { x: -24, z: 58 }, toStreet: "Sikkat Wadi Msheireb", problem: "park" },
  { food: "Noodle soup", ...NOODLES, to: { x: 94, z: -44 }, toStreet: "Souq Waqif", problem: "late" },
];

export const SHIFT = 180, ARRIVE = 7;
export const PAY = 14, FINE = 15, START_RATING = 4.8;
export const GOALS = { money: 50, rating: 4.75, energy: 20 };
const GOOD = 0.02, COMPLAINT = -0.08, CANCEL = -0.04;
const DELIVERY_ENERGY = 12, SUN_PER_SECOND = 0.4, WATER = 10;

export type Choice = "trust" | "message" | "leave" | "call" | "search" | "door" | "legal";
export const CHOICES: Record<Problem, Choice[]> = { late: ["trust", "message", "leave"], pin: ["call", "search"], park: ["door", "legal"] };

export interface Review { text: string; stars: number }
export interface Shift {
  phase: "collect" | "deliver" | "choice" | "over";
  number: number;          // how many orders were finished or left
  time: number; money: number; fines: number; rating: number; energy: number;
  waited: number; delivered: number; left: number;
  reviews: Review[];
  ended: "time" | "energy" | null;
  told: boolean; complaint: boolean;
  /** The last customer gave the rider water. */
  water: boolean;
  /** The noodle kitchen is slow or quick for the whole shift, so players can learn from the first visit. */
  slowKitchen: boolean;
  random: () => number;
}
export const newShift = (random: () => number = Math.random): Shift => ({
  phase: "collect", number: 0, time: SHIFT, money: 0, fines: 0, rating: START_RATING, energy: 100, waited: 0, delivered: 0, left: 0,
  reviews: [], ended: null, told: false, complaint: false, water: false, slowKitchen: random() < 0.4, random,
});

export const order = (s: Shift): Order => ORDERS[s.number % ORDERS.length];
/** Late food is a problem at the restaurant. The others happen at the customer's door. */
export const problem = (s: Shift): Problem | null => s.phase === "choice" ? order(s).problem : null;
const collecting = (s: Shift) => s.phase === "collect" || problem(s) === "late";
export const target = (s: Shift): Point & { collect: boolean } => ({ ...(collecting(s) ? order(s).from : order(s).to), collect: collecting(s) });
export const stars = (s: Shift) => ({
  money: s.money >= GOALS.money, rating: Math.round(s.rating * 100) >= GOALS.rating * 100, energy: s.energy >= GOALS.energy,
});

function spend(s: Shift, seconds: number, energy = 0) {
  s.time = Math.max(0, s.time - seconds); s.energy = Math.max(0, s.energy - energy);
  if (s.time <= 0 || s.energy <= 0) { s.phase = "over"; s.ended = s.energy <= 0 ? "energy" : "time"; }
}
function next(s: Shift) { s.number++; s.told = s.complaint = false; if (s.phase !== "over") s.phase = "collect"; }

export type Event = "collected" | "choice" | "delivered" | "over" | null;

/** One small step of riding. */
export function rideOn(s: Shift, x: number, z: number, shade: boolean, dt: number): Event {
  if (s.phase !== "collect" && s.phase !== "deliver") return null;
  spend(s, dt, shade ? 0 : SUN_PER_SECOND * dt);
  if (s.ended) return "over";
  const t = target(s), what = order(s).problem;
  if (Math.hypot(x - t.x, z - t.z) > ARRIVE) return null;
  if (s.phase === "collect") {
    s.phase = what === "late" ? "choice" : "deliver";
    return s.phase === "choice" ? "choice" : "collected";
  }
  if (what === "pin" || what === "park") { s.phase = "choice"; return "choice"; }
  handOver(s, s.told ? "Told me the kitchen was late. Food was hot." : s.complaint ? "Long wait, and nobody told me why." : s.number % 2 ? "Quick and friendly." : "Food was hot. Thank you!");
  giveWater(s, s.told);
  next(s);
  return s.ended ? "over" : "delivered";
}

function handOver(s: Shift, text: string) {
  s.money += PAY; s.delivered++;
  s.rating = Math.min(5, s.rating + (s.complaint ? COMPLAINT : GOOD));
  s.reviews.push({ text, stars: s.complaint ? 2 : 5 });
  spend(s, 0, DELIVERY_ENERGY);
}

/** A kind moment: a customer who was kept informed sometimes has cold water ready. */
function giveWater(s: Shift, informed: boolean) {
  s.water = !s.ended && informed && s.random() < 0.5;
  if (s.water) s.energy = Math.min(100, s.energy + WATER);
}

export interface Result { choice: Choice; cost: number; good: boolean; delivered: boolean }

/** Answer a problem. Returns null if there is nothing to answer. */
export function choose(s: Shift, choice: Choice): Result | null {
  const what = problem(s);
  if (!what || !CHOICES[what].includes(choice)) return null;
  const result = (cost: number, good: boolean, delivered = false): Result => ({ choice, cost, good, delivered });

  if (choice === "leave") {
    s.left++; s.rating += CANCEL; spend(s, 2); next(s);
    return result(2, false);
  }
  if (what === "late") {
    const cost = (s.slowKitchen ? 12 : 5) + (choice === "message" ? 2 : 0);
    s.told = choice === "message"; s.complaint = s.slowKitchen && !s.told; s.waited += cost;
    s.phase = "deliver"; spend(s, cost);
    return result(cost, !s.slowKitchen);
  }

  const luck = s.random();
  const [cost, good] = choice === "call" ? (luck < 0.6 ? [4, true] : [8, false]) : choice === "search" ? (luck < 0.45 ? [4, true] : [14, false])
    : choice === "door" ? [1, luck >= 0.4] : [6, true];
  s.complaint = choice === "search" && !good;
  spend(s, cost);
  if (s.ended) return result(cost, good);
  if (choice === "door" && !good) { s.money -= FINE; s.fines += FINE; }
  handOver(s, s.complaint ? "The rider could not find me for a long time." : choice === "call" ? "The map was wrong, so they called me. Easy." : choice === "legal" ? "Polite, and careful with the parking." : "Quick and friendly.");
  giveWater(s, choice === "call");
  next(s);
  return result(cost, good, true);
}

/** Up to three reviews for the receipt: complaints first, then the ones that explain most. */
export const bestReviews = (s: Shift): Review[] => {
  const seen = new Set<string>();
  return [...s.reviews].sort((a, b) => a.stars - b.stars || b.text.length - a.text.length).filter(r => !seen.has(r.text) && seen.add(r.text)).slice(0, 3);
};
