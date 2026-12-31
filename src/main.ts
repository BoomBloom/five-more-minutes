import { newBike, speed, step, wrap } from "./bike";
import { Controls } from "./input";
import { formatTime, loadBest, newLap, saveBest, updateLap } from "./lap";
import { makeMap } from "./minimap";
import { firstLang, keepLang, type Lang, TEXTS } from "./messages";
import { keepPicture } from "./picture";
import { CityScene, type Goal } from "./scene";
import { bestReviews, type Choice, CHOICES, choose, type Event, newShift, order, problem, rideOn, stars, target } from "./shift";
import { Sound } from "./sound";
import { GATES, inShade } from "./world";

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const STEP = 1 / 120;
const CARDS = ["ready", "paused", "choice", "news", "receipt", "end", "summary"] as const;
type State = "riding" | typeof CARDS[number];
const COLLECT = "#0f7f86", DELIVER = "#d9560f";

/** Shows the texts of the page in one language. The English ones are kept from the page itself. */
const english = new Map([...document.querySelectorAll<HTMLElement>("[data-t]")].map(e => [e, e.innerHTML]));
function translate(lang: Lang) {
  document.documentElement.lang = lang; document.documentElement.dir = lang === "ar" ? "rtl" : "ltr"; document.title = TEXTS[lang].title;
  for (const [e, text] of english) e.innerHTML = TEXTS[lang].page[e.dataset.t!] ?? text;
}

function play(scene: CityScene, calm: () => boolean) {
  const controls = new Controls(), drawMap = makeMap($<HTMLCanvasElement>("map"));
  const sound = new Sound();
  let lang: Lang = firstLang(), t = TEXTS[lang];
  let state: State = "ready", mode: "shift" | "lap" = "shift";
  let bike = newBike(), before = { ...bike }, shift = newShift(), lap = newLap();
  let shade = false, warned = false, toastLeft = 0;
  let best = loadBest(), laps: number[] = [], spare = 0, last = performance.now(), shown = 0;

  function show(next: State) {
    state = next;
    const card = ++shown;
    for (const id of CARDS) $(id).hidden = id !== next;
    $("hud").hidden = next === "ready" || next === "summary" || next === "receipt";
    $("pause").hidden = next !== "riding";
    controls.clear(); sound.ride(null);
    // A button that keeps the focus would swallow the steering keys.
    (document.activeElement as HTMLElement | null)?.blur();
    if (next === "riding") return;
    const buttons = [...$(next).querySelectorAll("button")];
    // With a real choice, no answer is selected in advance.
    const focus = () => (next === "choice" ? $(next) : next === "ready" ? $("start") : buttons[0])?.focus({ preventScroll: true });
    if (next === "ready" || next === "paused" || next === "summary") return focus();
    // These cards appear during the ride. Wait a moment, so a finger or key that is still steering does not answer.
    buttons.forEach(b => b.disabled = true);
    setTimeout(() => { buttons.forEach(b => b.disabled = false); if (card === shown) focus(); }, 600);
  }
  function reset() {
    bike = newBike(); before = { ...bike }; shift = newShift(); lap = newLap(); spare = 0;
    warned = false; toast("");
    scene.resetCamera();
  }
  function speak(next: Lang) {
    lang = next; t = TEXTS[lang];
    translate(lang);
    $("language").textContent = lang === "ar" ? "English" : "العربية"; $("language").lang = lang === "ar" ? "en" : "ar";
    showSound();
  }
  function showSound() {
    for (const b of document.querySelectorAll<HTMLElement>(".sound")) { b.classList.toggle("off", !sound.on); b.title = t.sound[sound.on ? "on" : "off"]; b.setAttribute("aria-label", b.title); }
  }
  function toast(text: string) { $("toast").textContent = text; $("toast").hidden = !text; toastLeft = text ? 5 : 0; }
  const ride = () => { reset(); show("riding"); if (mode === "shift") { toast(t.firstOrder(order(shift))); sound.play("order"); } };
  const begin = (what: typeof mode) => { sound.wake(); mode = what; ride(); };
  const home = () => { laps = []; mode = "shift"; reset(); show("ready"); };
  const pause = () => { if (state === "riding") show("paused"); };
  const rows = (list: [string, string, "total"?][]) => list.flatMap(([a, b]) => [
    Object.assign(document.createElement("dt"), { textContent: a }), Object.assign(document.createElement("dd"), { textContent: b })]);

  // The shift
  function happened(event: Event) {
    if (event === "collected") { sound.play("collected"); return toast(t.collected(order(shift))); }
    if (event === "delivered") { sound.play("delivered"); return toast(t.delivered(shift, order(shift))); }
    if (event === "over") return receipt();
    const what = problem(shift);
    if (event !== "choice" || !what) return;
    bike.vx = bike.vz = 0; before = { ...bike }; toast(""); sound.play("problem");
    $("choice-title").textContent = t.problems[what].title(order(shift));
    $("choice-text").textContent = t.problems[what].text;
    $("answers").replaceChildren(...CHOICES[what].map(c => {
      const b = Object.assign(document.createElement("button"), { type: "button", className: "choice", id: c, textContent: t.answers[c][0] });
      b.append(Object.assign(document.createElement("small"), { textContent: t.answers[c][1] }));
      b.onclick = () => answer(c);
      return b;
    }));
    show("choice");
  }
  function answer(choice: Choice) {
    if (state !== "choice") return;
    const from = shift.time, result = choose(shift, choice);
    if (!result) return;
    const said = t.outcome(result, shift, shift.phase === "collect" ? order(shift) : null);
    $("news-title").textContent = choice === "trust" || choice === "message" ? t.waiting : t.moment;
    $("news-text").textContent = t.clock;
    $("go").hidden = true;
    show("news");
    // Play the lost time quickly on the clock, then tell what happened.
    const card = shown, began = performance.now(), length = calm() ? 0 : 500 + result.cost * 130;
    (function tick() {
      if (card !== shown) return;
      const k = length ? Math.min(1, (performance.now() - began) / length) : 1;
      $("news-clock").textContent = formatTime(from + (shift.time - from) * k);
      if (k < 1) return void requestAnimationFrame(tick);
      if (shift.phase === "over" && !result.delivered) return receipt();
      $("news-title").textContent = said.title;
      $("news-text").textContent = said.text;
      sound.play(shift.complaint || choice === "leave" || (choice === "search" || choice === "door") && !result.good ? "bad" : result.delivered ? "delivered" : "collected");
      $("go").hidden = false; $("go").focus();
    })();
  }
  function receipt() {
    toast("");
    const got = stars(shift), all = got.money && got.rating && got.energy;
    sound.play(all ? "stars" : "end");
    $("ended").textContent = t.ended[shift.ended ?? "time"];
    $("goals").replaceChildren(...(["money", "rating", "energy"] as const).map(k => {
      const li = Object.assign(document.createElement("li"), { textContent: `${got[k] ? "★" : "☆"} ${t.goals[k]}` });
      li.append(Object.assign(document.createElement("b"), { textContent: ` ${got[k] ? t.done : t.missed}` }));
      return li;
    }));
    $("lines").replaceChildren(...rows(t.receipt(shift)));
    $("reviews").replaceChildren(...bestReviews(shift).map(r => {
      const q = document.createElement("blockquote"), s = Object.assign(document.createElement("span"), { textContent: "★".repeat(r.stars) + "☆".repeat(5 - r.stars) });
      s.setAttribute("role", "img"); s.setAttribute("aria-label", t.starsOf(r.stars));
      q.append(s, `"${t.reviews[r.key]}"`);
      return q;
    }));
    show("receipt"); $("receipt").scrollTop = 0;
  }

  // The practice lap
  function finishLap() {
    const record = best === null || lap.time < best;
    laps.push(lap.time);
    $("end-time").textContent = formatTime(lap.time);
    $("end-note").textContent = best === null ? t.firstLap : record ? t.record(formatTime(best - lap.time)) : t.bestIs(formatTime(best));
    sound.play(record ? "stars" : "delivered");
    if (record) { best = lap.time; saveBest(best); }
    show("end");
  }
  function summary() {
    $("summary-note").textContent = t.laps(laps.length);
    $("laps").replaceChildren(...laps.map(t => Object.assign(document.createElement("li"), { textContent: formatTime(t) })));
    show("summary");
  }

  $("start").onclick = () => begin("shift");
  $("practice").onclick = () => begin("lap");
  $("restart").onclick = $("again").onclick = $("more").onclick = ride;
  $("resume").onclick = () => { sound.wake(); show("riding"); };
  $("go").onclick = () => { if (shift.phase === "over") receipt(); else show("riding"); };
  $("keep").onclick = () => void keepPicture(shift, t, lang === "ar");
  $("language").onclick = () => { speak(lang === "ar" ? "en" : "ar"); keepLang(lang); };
  const quiet = () => { sound.toggle(); showSound(); };
  for (const b of document.querySelectorAll<HTMLElement>(".sound")) {
    b.onclick = () => { quiet(); if (state === "riding") b.blur(); };
    // A tap on this button is not a thumb that steers.
    b.addEventListener("pointerdown", e => e.stopPropagation());
  }
  $("pause").onclick = pause;
  $("stop").onclick = summary;
  $("next").onclick = $("back").onclick = home;

  addEventListener("keydown", e => {
    // A key held down since the ride must not press a button.
    if (e.repeat && (e.target as HTMLElement).closest?.("button")) { e.preventDefault(); return; }
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === "KeyM") return quiet();
    if (e.code === "KeyP" || e.code === "Escape") { if (state === "paused") show("riding"); else pause(); }
    else if (state === "ready" && /^(Arrow(Left|Right|Down)|Key[AD])$/.test(e.code)) { e.preventDefault(); begin("shift"); }
  });
  addEventListener("blur", pause);
  document.addEventListener("visibilitychange", () => { if (document.hidden) { pause(); sound.sleep(); } else sound.wake(); });
  controls.attach($("game"));
  speak(lang);
  show("ready");

  function goal(): Goal {
    if (mode === "lap") return { ...GATES[Math.min(lap.next, GATES.length - 1)], color: DELIVER };
    const to = target(shift);
    return { ...to, color: to.collect ? COLLECT : DELIVER };
  }
  function hud() {
    const lapping = mode === "lap", o = order(shift);
    $("time").textContent = formatTime(lapping ? lap.time : shift.time);
    $("time").classList.toggle("short", !lapping && shift.time < 20);
    $("info").textContent = lapping ? t.light(Math.min(lap.next + 1, GATES.length), GATES.length)
      : target(shift).collect ? t.collect(o) : t.deliver(o);
    $("purse").textContent = lapping ? (best === null ? "" : t.best(formatTime(best))) : t.purse(shift.money, shift.rating.toFixed(2));
    $("energy").hidden = lapping;
    $("energy").className = shade ? "" : "sun";
    $("energy-bar").style.transform = `scaleX(${shift.energy / 100})`;
    $("energy-text").textContent = t.energy(Math.floor(shift.energy), shade);
  }

  function frame(now: number) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    if (state === "riding") {
      spare += dt;
      const input = controls.read(), left = Math.ceil(shift.time);
      while (spare >= STEP && state === "riding") {
        spare -= STEP; before = { ...bike };
        step(bike, input, STEP);
        if (mode === "shift") {
          shade = inShade(bike.x, bike.z);
          happened(rideOn(shift, bike.x, bike.z, shade, STEP));
          if (!warned && shift.energy < 35 && state === "riding") { warned = true; toast(t.tired); }
        }
        else {
          const at = updateLap(lap, bike.x, bike.z, STEP);
          if (at === "gate") sound.play("collected"); else if (at === "done") finishLap();
        }
      }
      if (state === "riding") {
        sound.ride({ speed: speed(bike), steer: bike.steer, brake: input.brake, touching: bike.touching });
        if (mode === "shift" && left <= 10 && Math.ceil(shift.time) < left) sound.play("tick");
      }
    }
    // Draw between the last two steps, so the ride is smooth on every screen.
    const k = spare / STEP, x = before.x + (bike.x - before.x) * k, z = before.z + (bike.z - before.z) * k;
    const heading = before.heading + wrap(bike.heading - before.heading) * k, to = goal();
    scene.draw({ x, z, heading, steer: bike.steer, speed: speed(bike) }, to, dt, state === "ready");
    if (state === "riding" && toastLeft > 0 && (toastLeft -= dt) <= 0) toast("");
    if ($("hud").hidden) return;
    // During the wait, the big clock on the card tells the time.
    if (state !== "news") hud();
    drawMap(x, z, heading, to);
  }
  requestAnimationFrame(frame);
  // For the browser test only. Not in the built game.
  if (import.meta.env.DEV) Object.assign(window, { __fmm: { sound, bike: () => bike, lap: () => lap, shift: () => shift, state: () => state, scene } });
}

const motion = matchMedia("(prefers-reduced-motion: reduce)"), calm = () => motion.matches;
let scene: CityScene | null = null;
try { scene = new CityScene($<HTMLCanvasElement>("view"), calm); }
catch (e) { console.warn("3D is not available", e); translate(firstLang()); $("ready").hidden = true; $("broken").hidden = false; }
if (scene) play(scene, calm);
