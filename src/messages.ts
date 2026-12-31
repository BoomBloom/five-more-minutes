import { type Choice, FINE, GOALS, type Order, PAY, type Problem, type Result, type Review, type Shift } from "./shift";
import { STREETS } from "./streets";

// Every text of the game, in English and Arabic. The Arabic needs Mohannad's approval.

export type Lang = "en" | "ar";

export interface Texts {
  title: string;
  /** Names of food, restaurants and streets. The rules use the English ones. */
  name: (english: string) => string;
  problems: Record<Problem, { title: (o: Order) => string; text: string }>;
  answers: Record<Choice, [string, string]>;
  firstOrder: (o: Order) => string;
  nextOrder: (o: Order) => string;
  collected: (o: Order) => string;
  delivered: (s: Shift, o: Order) => string;
  outcome: (r: Result, s: Shift, next: Order | null) => { title: string; text: string };
  collect: (o: Order) => string;
  deliver: (o: Order) => string;
  purse: (money: number, rating: string) => string;
  energy: (left: number, shade: boolean) => string;
  tired: string; waiting: string; moment: string; clock: string;
  goals: Record<keyof typeof GOALS, string>;
  done: string; missed: string;
  ended: Record<"time" | "energy", string>;
  /** The receipt as rows, for the screen and for the saved picture. The row with the total is marked. */
  receipt: (s: Shift) => [string, string, "total"?][];
  reviews: Record<Review["key"], string>;
  starsOf: (n: number) => string;
  light: (n: number, all: number) => string;
  best: (time: string) => string;
  firstLap: string; record: (time: string) => string; bestIs: (time: string) => string;
  laps: (n: number) => string;
  sound: Record<"on" | "off", string>;
  /** Texts that are already in the page, by their data-t name. English stays as it is written there. */
  page: Record<string, string>;
}

const water = "The customer gave you cold water. Energy +10.";
const en: Texts = {
  title: "Five More Minutes",
  name: x => x,
  problems: {
    late: { title: o => o.restaurant, text: "Sorry, the food is not ready. Five more minutes! Please wait outside." },
    pin: { title: () => "Nobody is here", text: "You are at the map pin, but this is not the customer's door." },
    park: { title: () => "No parking at the door", text: `The sign says: no stopping, fine QAR ${FINE}.` },
  },
  answers: {
    trust: ["Wait", "It may be quick. It may not."],
    message: ["Message the customer, then wait", "Takes 2 seconds more."],
    leave: ["Leave this order", "No pay for it, and a small rating loss."],
    call: ["Call the customer", "Quick, if they answer."],
    search: ["Look for the door yourself", "Can be quick. Can be very slow."],
    door: ["Stop at the door anyway", "Takes 1 second. You may get a fine."],
    legal: ["Park legally and walk", "Takes 6 seconds. Always safe."],
  },
  firstOrder: o => `First order: ${from(o)}`,
  nextOrder: o => `Next: ${from(o)}`,
  collected: o => `Collected. Bring it to ${o.toStreet}.`,
  delivered: (s, o) => `Delivered. QAR ${PAY} earned.${s.water ? ` ${water}` : ""} ${en.nextOrder(o)}`,
  outcome(r, s, next) {
    const took = `It took ${r.cost} seconds.`;
    const [title, text] = ({
      leave: ["You left the order", `Your rating is now ${s.rating.toFixed(2)}.`],
      trust: ["The food is ready", `You waited ${r.cost} seconds without pay. ${r.good ? "That was quick." : "The customer is asking where you are."}`],
      message: ["The food is ready", `You waited ${r.cost} seconds without pay. The customer knows why.`],
      call: r.good ? ["They answered", `They told you the right door. ${took}`] : ["No answer", `Then a message came with the right address. ${took}`],
      search: r.good ? ["You found the door", took] : ["That was a long search", `${took} The customer is not happy.`],
      door: r.good ? ["No one checked", took] : [`Parking fine: QAR ${FINE}`, "You lost more than this delivery pays."],
      legal: ["Parked safely", took],
    } satisfies Record<Choice, string[]>)[r.choice];
    return { title, text: [text, r.delivered && `Delivered. QAR ${PAY} earned.`, r.delivered && s.water && water, next && en.nextOrder(next)].filter(Boolean).join(" ") };
  },
  collect: o => `Collect: ${o.restaurant}`,
  deliver: o => `Deliver: ${o.toStreet}`,
  purse: (money, rating) => `QAR ${money}/${GOALS.money} · Rating ${rating}`,
  energy: (left, shade) => `Energy ${left} · ${shade ? "in the shade" : "in the sun"}`,
  tired: "Your energy is getting low. The dark lanes are shaded.",
  waiting: "Waiting outside", moment: "One moment", clock: "The clock is running.",
  goals: { money: `Earn QAR ${GOALS.money}`, rating: `Rating ${GOALS.rating} or higher`, energy: `Energy ${GOALS.energy} or more` },
  done: "Done", missed: "Missed",
  ended: { time: "Time is up.", energy: "You ran out of energy, so the shift ended early." },
  receipt: s => [
    [`${s.delivered} ${s.delivered === 1 ? "delivery" : "deliveries"}, QAR ${PAY} each`, `QAR ${s.delivered * PAY}`],
    ...(s.fines ? [["Parking fine", `-QAR ${s.fines}`] as [string, string]] : []),
    ...(s.left ? [[`${s.left} ${s.left === 1 ? "order" : "orders"} left`, "QAR 0"] as [string, string]] : []),
    ["Total", s.money < 0 ? `-QAR ${-s.money}` : `QAR ${s.money}`, "total"],
    ["Waiting without pay", `${s.waited} seconds`],
    ["Rating", s.rating.toFixed(2)],
    ["Energy left", String(Math.floor(s.energy))],
  ],
  reviews: {
    lost: "The rider could not find me for a long time.", waited: "Long wait, and nobody told me why.",
    told: "Told me the kitchen was late. Food was hot.", called: "The map was wrong, so they called me. Easy.",
    parked: "Polite, and careful with the parking.", hot: "Food was hot. Thank you!", quick: "Quick and friendly.",
  },
  starsOf: n => `${n} of 5 stars`,
  light: (n, all) => `Light ${n} of ${all}`,
  best: t => `Best ${t}`,
  firstLap: "That is your first lap time.", record: t => `New best lap, ${t} faster.`, bestIs: t => `Best lap is ${t}.`,
  laps: n => `${n === 1 ? "You rode 1 lap" : `You rode ${n} laps`}. "Another lap" was chosen ${n === 2 ? "1 time" : `${n - 1} times`}.`,
  sound: { on: "Sound is on", off: "Sound is off" },
  page: {},
};
function from(o: Order) { return `${o.food.toLowerCase()} from the ${o.restaurant.toLowerCase()}, ${o.fromStreet}.`; }

/** Keeps a number or a sum in one piece inside Arabic text, with its minus sign in front. */
const n = (x: number | string) => `\u2066${x}\u2069`;
/** Arabic has its own forms for one, two and three to ten. */
const count = (x: number, one: string, two: string, few: string, many: string) => x === 1 ? one : x === 2 ? two : x >= 3 && x <= 10 ? `${n(x)} ${few}` : `${n(x)} ${many}`;
const seconds = (x: number) => count(x, "ثانية واحدة", "ثانيتين", "ثوانٍ", "ثانية");
const riyal = (x: number) => `${n(x)} ريال`;

export const ARABIC: Record<string, string> = {
  ...Object.fromEntries(STREETS.map(s => [s.name, s.arabic])),
  "Corner bakery": "مخبز الزاوية", "Noodle kitchen": "مطبخ النودلز", "Market grill": "مشويات السوق", "Juice bar": "ركن العصير",
  "Fresh bread and cheese": "خبز طازج وجبن", "Two bowls of noodles": "طبقان من النودلز", "Grilled chicken and rice": "دجاج مشوي ورز",
  "Salad and lemon juice": "سلطة وعصير ليمون", "Noodle soup": "شوربة نودلز",
};
const name = (x: string) => ARABIC[x] ?? x;
const waterAr = `أعطاك الزبون ماءً بارداً. الطاقة ${n("+10")}.`;
const ar: Texts = {
  title: "خمس دقايق بس",
  name,
  problems: {
    late: { title: o => name(o.restaurant), text: "عذراً، الطلب غير جاهز. خمس دقايق بس! انتظر في الخارج من فضلك." },
    pin: { title: () => "لا أحد هنا", text: "وصلت إلى الموقع على الخريطة، لكن هذا ليس باب الزبون." },
    park: { title: () => "ممنوع الوقوف عند الباب", text: `اللوحة تقول: ممنوع الوقوف، المخالفة ${riyal(FINE)}.` },
  },
  answers: {
    trust: ["الانتظار", "قد يكون سريعاً، وقد لا يكون."],
    message: ["مراسلة الزبون ثم الانتظار", "تأخذ ثانيتين إضافيتين."],
    leave: ["ترك الطلب", "بلا أجر، مع خسارة صغيرة في التقييم."],
    call: ["الاتصال بالزبون", "حل سريع إذا ردّ."],
    search: ["البحث عن الباب", "قد يكون سريعاً، وقد يطول كثيراً."],
    door: ["الوقوف عند الباب رغم ذلك", "يأخذ ثانية واحدة، مع احتمال مخالفة."],
    legal: ["الوقوف في مكان مسموح ثم المشي", `يأخذ ${seconds(6)}. آمن دائماً.`],
  },
  firstOrder: o => `الطلب الأول: ${fromAr(o)}`,
  nextOrder: o => `الطلب التالي: ${fromAr(o)}`,
  collected: o => `تم الاستلام. التوصيل إلى ${name(o.toStreet)}.`,
  delivered: (s, o) => `تم التوصيل. كسبت ${riyal(PAY)}.${s.water ? ` ${waterAr}` : ""} ${ar.nextOrder(o)}`,
  outcome(r, s, next) {
    const took = `استغرق ذلك ${seconds(r.cost)}.`;
    const [title, text] = ({
      leave: ["تركت الطلب", `تقييمك الآن ${n(s.rating.toFixed(2))}.`],
      trust: ["الطلب جاهز", `انتظرت ${seconds(r.cost)} بلا أجر. ${r.good ? "كان ذلك سريعاً." : "الزبون يسأل: أين أنت؟"}`],
      message: ["الطلب جاهز", `انتظرت ${seconds(r.cost)} بلا أجر. الزبون يعرف السبب.`],
      call: r.good ? ["ردّ الزبون", `دلّك على الباب الصحيح. ${took}`] : ["لا يوجد رد", `ثم وصلت رسالة بالعنوان الصحيح. ${took}`],
      search: r.good ? ["وجدت الباب", took] : ["بحث طويل", `${took} الزبون غير راضٍ.`],
      door: r.good ? ["لم ينتبه أحد", took] : [`مخالفة وقوف: ${riyal(FINE)}`, "خسرت أكثر من أجر هذا الطلب."],
      legal: ["وقوف آمن", took],
    } satisfies Record<Choice, string[]>)[r.choice];
    return { title, text: [text, r.delivered && `تم التوصيل. كسبت ${riyal(PAY)}.`, r.delivered && s.water && waterAr, next && ar.nextOrder(next)].filter(Boolean).join(" ") };
  },
  collect: o => `الاستلام: ${name(o.restaurant)}`,
  deliver: o => `التوصيل: ${name(o.toStreet)}`,
  purse: (money, rating) => `${n(`${money}/${GOALS.money}`)} ريال · التقييم ${n(rating)}`,
  energy: (left, shade) => `الطاقة ${n(left)} · ${shade ? "في الظل" : "في الشمس"}`,
  tired: "طاقتك تنخفض. الأزقة الداكنة فيها ظل.",
  waiting: "الانتظار في الخارج", moment: "لحظة", clock: "الوقت يمر.",
  goals: { money: `كسب ${riyal(GOALS.money)}`, rating: `تقييم ${n(GOALS.rating)} أو أعلى`, energy: `طاقة ${n(GOALS.energy)} أو أكثر` },
  done: "تحقق", missed: "لم يتحقق",
  ended: { time: "انتهى الوقت.", energy: "نفدت طاقتك، فانتهت الوردية مبكراً." },
  receipt: s => [
    [`${count(s.delivered, "توصيلة واحدة", "توصيلتان", "توصيلات", "توصيلة")}، ${riyal(PAY)} لكل توصيلة`, riyal(s.delivered * PAY)],
    ...(s.fines ? [["مخالفة وقوف", riyal(-s.fines)] as [string, string]] : []),
    ...(s.left ? [[count(s.left, "طلب واحد متروك", "طلبان متروكان", "طلبات متروكة", "طلباً متروكاً"), riyal(0)] as [string, string]] : []),
    ["المجموع", riyal(s.money), "total"],
    ["انتظار بلا أجر", count(s.waited, "ثانية واحدة", "ثانيتان", "ثوانٍ", "ثانية")],
    ["التقييم", n(s.rating.toFixed(2))],
    ["الطاقة المتبقية", n(Math.floor(s.energy))],
  ],
  reviews: {
    lost: "تأخر كثيراً حتى وجدني.", waited: "انتظار طويل، ولم يخبرني أحد بالسبب.",
    told: "أخبرني أن المطبخ تأخر. وصل الأكل ساخناً.", called: "الموقع كان خاطئاً فاتصل بي. الأمر بسيط.",
    parked: "مهذب، وينتبه أين يوقف دراجته.", hot: "وصل الأكل ساخناً. شكراً!", quick: "سريع ولطيف.",
  },
  starsOf: x => `${x} من 5 نجوم`,
  light: (x, all) => `الضوء ${n(x)} من ${n(all)}`,
  best: t => `الأفضل ${n(t)}`,
  firstLap: "هذا وقت أول جولة لك.", record: t => `أفضل جولة جديدة، أسرع بفارق ${n(t)}.`, bestIs: t => `أفضل جولة ${n(t)}.`,
  laps: x => `عدد الجولات: ${n(x)}. عدد مرات اختيار "جولة أخرى": ${n(x - 1)}.`,
  sound: { on: "الصوت يعمل", off: "الصوت متوقف" },
  page: {
    title: "خمس دقايق بس",
    intro: "توصّل الطعام بالدراجة النارية. الدراجة تتحرك وحدها، وأنت توجهها. لديك ثلاث دقائق.",
    g1: `★ كسب ${riyal(GOALS.money)}`, g2: `★ الحفاظ على تقييم ${n(GOALS.rating)} أو أعلى`, g3: `★ إنهاء الوردية بطاقة ${n(GOALS.energy)} أو أكثر`,
    roads: '<b class="sunny">الشوارع الواسعة</b> سريعة، لكن الشمس تستهلك الطاقة. <b class="shady">الأزقة الداكنة</b> فيها ظل، لكنها أطول.',
    steer: "التوجيه", or: "أو", brake: "الفرامل", steerThumb: "اضغط يمين الشاشة أو يسارها", brakeThumb: "اضغط الجانبين معاً",
    start: "ابدأ الوردية", practice: "جولة تدريب فقط",
    credit: 'شوارع ومبانٍ حقيقية من مشيرب وسوق واقف في الدوحة. بيانات الخريطة <span dir="ltr">© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a></span>',
    pause: "إيقاف", paused: "متوقفة مؤقتاً", resume: "متابعة القيادة", restart: "البدء من جديد", go: "تابع",
    receipt: "إيصال الوردية", more: "وردية أخرى", keep: "حفظ كصورة", made: "كيف صُنعت هذه اللعبة (بالإنجليزية)", back: "العودة إلى البداية",
    again: "جولة أخرى", stop: "انتهيت", thanks: "شكراً على القيادة", next: "الشخص التالي",
    left: "يسار", right: "يمين",
    broken: "لا يمكن تشغيل اللعبة هنا", brokenText: "هذا المتصفح لا يستطيع عرض الرسوم ثلاثية الأبعاد. جرّب متصفحاً أحدث، أو فعّل تسريع الأجهزة من الإعدادات.",
  },
};
function fromAr(o: Order) { return `${name(o.food)} من ${name(o.restaurant)}، ${name(o.fromStreet)}.`; }

export const TEXTS: Record<Lang, Texts> = { en, ar };

const KEY = "five-more-minutes.language";
/** A link can ask for a language. Then comes the last choice on this device, then the language of the browser. */
export function firstLang(): Lang {
  const asked = new URLSearchParams(location.search).get("lang");
  if (asked === "ar" || asked === "en") return asked;
  try { const kept = localStorage.getItem(KEY); if (kept === "ar" || kept === "en") return kept; } catch { /* blocked storage is fine */ }
  return navigator.language.startsWith("ar") ? "ar" : "en";
}
export function keepLang(lang: Lang): void { try { localStorage.setItem(KEY, lang); } catch { /* not saved, still works */ } }
