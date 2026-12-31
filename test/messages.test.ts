import { expect, test } from "vitest";
import page from "../index.html?raw";
import { ARABIC, TEXTS } from "../src/messages";
import { type Choice, choose, CHOICES, newShift, ORDERS, type Problem, type Review } from "../src/shift";
import { STREETS } from "../src/streets";

const { en, ar } = TEXTS;
/** Arabic text without English words. Links, tags and the name of the map are fine. */
const latin = (s: string) => s.replace(/<[^>]*>/g, "").replace("OpenStreetMap contributors", "").match(/[A-Za-z]+/g) ?? [];

test("every text on the page has an Arabic version", () => {
  const used = [...page.matchAll(/data-t="(\w+)"/g)].map(m => m[1]);
  expect(used.length).toBeGreaterThan(30);
  expect([...new Set(used)].sort()).toEqual(Object.keys(ar.page).sort());
  for (const [key, text] of Object.entries(ar.page)) expect(latin(text), key).toEqual([]);
});

test("every street, restaurant and dish has an Arabic name", () => {
  for (const x of [...STREETS.map(s => s.name), ...ORDERS.flatMap(o => [o.food, o.restaurant, o.fromStreet, o.toStreet])]) expect(ARABIC[x], x).toMatch(/[\u0600-\u06ff]/);
});

test("every answer and every order can be told in both languages", () => {
  for (const [lang, t] of Object.entries(TEXTS)) {
    const said: string[] = [t.tired, t.waiting, t.moment, t.clock, t.done, t.missed, t.firstLap, t.starsOf(5), t.light(1, 5), t.best("0:40.0"), t.record("0:01.0"), t.bestIs("0:40.0"), t.laps(1), t.laps(2),
      ...Object.values(t.goals), ...Object.values(t.ended), ...Object.values(t.sound), ...Object.values(t.reviews)];
    for (const o of ORDERS) {
      const s = newShift();
      said.push(t.firstOrder(o), t.nextOrder(o), t.collected(o), t.delivered({ ...s, water: true }, o), t.collect(o), t.deliver(o));
    }
    for (const [what, choices] of Object.entries(CHOICES) as [Problem, Choice[]][]) for (const choice of choices) for (const luck of [0.1, 0.9]) {
      const s = newShift(() => luck);
      s.number = ORDERS.findIndex(o => o.problem === what); s.phase = "choice";
      said.push(t.problems[what].title(ORDERS[s.number]), t.problems[what].text, ...t.answers[choice]);
      const { title, text } = t.outcome(choose(s, choice)!, s, ORDERS[0]);
      said.push(title, text, ...t.receipt(s).flatMap(([a, b]) => [a, b]));
    }
    for (const x of said) { expect(x).not.toMatch(/undefined|NaN/); if (lang === "ar") expect(latin(x), x).toEqual([]); }
  }
});

test("reviews and the total are the same in both languages", () => {
  expect(Object.keys(ar.reviews).sort()).toEqual(Object.keys(en.reviews).sort() as Review["key"][]);
  for (const t of [en, ar]) expect(t.receipt(newShift()).filter(r => r[2] === "total")).toHaveLength(1);
});
