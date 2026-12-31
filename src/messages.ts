import { type Choice, FINE, GOALS, type Order, PAY, type Problem, type Result, type Shift } from "./shift";

// Every text the shift can show, in one place, so it can be translated later.

export const PROBLEMS: Record<Problem, { title: (o: Order) => string; text: string }> = {
  late: { title: o => o.restaurant, text: "Sorry, the food is not ready. Five more minutes! Please wait outside." },
  pin: { title: () => "Nobody is here", text: "You are at the map pin, but this is not the customer's door." },
  park: { title: () => "No parking at the door", text: `The sign says: no stopping, fine QAR ${FINE}.` },
};
export const ANSWERS: Record<Choice, [string, string]> = {
  trust: ["Wait", "It may be quick. It may not."],
  message: ["Message the customer, then wait", "Takes 2 seconds more."],
  leave: ["Leave this order", "No pay for it, and a small rating loss."],
  call: ["Call the customer", "Quick, if they answer."],
  search: ["Look for the door yourself", "Can be quick. Can be very slow."],
  door: ["Stop at the door anyway", "Takes 1 second. You may get a fine."],
  legal: ["Park legally and walk", "Takes 6 seconds. Always safe."],
};
export const nextOrder = (o: Order) => `Next: ${o.food.toLowerCase()} from the ${o.restaurant.toLowerCase()}, ${o.fromStreet}.`;
export const WATER = "The customer gave you cold water. Energy +10.";
export const delivered = (s: Shift, o: Order) => `Delivered. QAR ${PAY} earned.${s.water ? ` ${WATER}` : ""} ${nextOrder(o)}`;

export function outcome(r: Result, s: Shift): { title: string; text: string } {
  const took = `It took ${r.cost} seconds.`;
  switch (r.choice) {
    case "leave": return { title: "You left the order", text: `Your rating is now ${s.rating.toFixed(2)}.` };
    case "trust": case "message": return { title: "The food is ready", text: `You waited ${r.cost} seconds without pay. ${s.told ? "The customer knows why." : r.good ? "That was quick." : "The customer is asking where you are."}` };
    case "call": return { title: r.good ? "They answered" : "No answer", text: r.good ? `They told you the right door. ${took}` : `Then a message came with the right address. ${took}` };
    case "search": return { title: r.good ? "You found the door" : "That was a long search", text: r.good ? took : `${took} The customer is not happy.` };
    case "door": return { title: r.good ? "No one checked" : `Parking fine: QAR ${FINE}`, text: r.good ? took : "You lost more than this delivery pays." };
    case "legal": return { title: "Parked safely", text: took };
  }
}
export const GOAL_TEXT: Record<keyof typeof GOALS, string> = {
  money: `Earn QAR ${GOALS.money}`, rating: `Rating ${GOALS.rating} or higher`, energy: `Energy ${GOALS.energy} or more`,
};
export const ENDED = { time: "Time is up.", energy: "You ran out of energy, so the shift ended early." };

/** The receipt as rows, for the screen and for the saved picture. */
export const receiptRows = (s: Shift): [string, string][] => [
  [`${s.delivered} ${s.delivered === 1 ? "delivery" : "deliveries"}, QAR ${PAY} each`, `QAR ${s.delivered * PAY}`],
  ...(s.fines ? [["Parking fine", `-QAR ${s.fines}`] as [string, string]] : []),
  ...(s.left ? [[`${s.left} ${s.left === 1 ? "order" : "orders"} left`, "QAR 0"] as [string, string]] : []),
  ["Total", s.money < 0 ? `-QAR ${-s.money}` : `QAR ${s.money}`],
  ["Waiting without pay", `${s.waited} seconds`],
  ["Rating", s.rating.toFixed(2)],
  ["Energy left", String(Math.floor(s.energy))],
];
