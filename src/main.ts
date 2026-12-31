import { newBike, speed, step, wrap } from "./bike";
import { Controls } from "./input";
import { formatTime, loadBest, newLap, saveBest, updateLap } from "./lap";
import { makeMap } from "./minimap";
import { choose, type Choice, newJob, PAY, review, rideOn, START_RATING, target } from "./order";
import { CityScene, type Goal } from "./scene";
import { GATES } from "./world";

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const STEP = 1 / 120;
const CARDS = ["ready", "paused", "late", "news", "receipt", "end", "summary"] as const;
type State = "riding" | typeof CARDS[number];
const COLLECT = "#0f7f86", DELIVER = "#d9560f";

function play(scene: CityScene, calm: () => boolean) {
  const controls = new Controls(), drawMap = makeMap($<HTMLCanvasElement>("map"));
  let state: State = "ready", mode: "delivery" | "lap" = "delivery";
  let bike = newBike(), before = { ...bike }, job = newJob(), lap = newLap();
  let best = loadBest(), laps: number[] = [], spare = 0, last = performance.now(), shown = 0;

  function show(next: State) {
    state = next;
    const card = ++shown;
    for (const id of CARDS) $(id).hidden = id !== next;
    $("hud").hidden = next === "ready" || next === "summary";
    $("pause").hidden = next !== "riding";
    controls.clear();
    // A button that keeps the focus would swallow the steering keys.
    (document.activeElement as HTMLElement | null)?.blur();
    if (next === "riding") return;
    const buttons = [...$(next).querySelectorAll("button")];
    // With a real choice, no answer is selected in advance.
    const focus = () => (next === "late" ? $(next) : buttons[0])?.focus();
    if (next === "ready" || next === "paused" || next === "summary") return focus();
    // These cards appear during the ride. Wait a moment, so a finger or key that is still steering does not answer.
    buttons.forEach(b => b.disabled = true);
    setTimeout(() => { buttons.forEach(b => b.disabled = false); if (card === shown) focus(); }, 600);
  }
  function reset() {
    bike = newBike(); before = { ...bike }; job = newJob(); lap = newLap(); spare = 0;
    scene.resetCamera();
  }
  const ride = () => { reset(); show("riding"); };
  const begin = (what: typeof mode) => { mode = what; ride(); };
  const home = () => { laps = []; mode = "delivery"; reset(); show("ready"); };
  const pause = () => { if (state === "riding") show("paused"); };
  const rows = (list: [string, string][]) => list.flatMap(([a, b]) => [
    Object.assign(document.createElement("dt"), { textContent: a }), Object.assign(document.createElement("dd"), { textContent: b })]);

  // The delivery
  function arrived() {
    if (job.phase === "deliver") return;   // food was ready: collect it and ride on
    bike.vx = bike.vz = 0; before = { ...bike };
    if (job.phase === "late") { $("late-from").textContent = job.order.restaurant; show("late"); return; }
    const said = review(job);
    $("lines").replaceChildren(...rows([
      ["Delivery pay", `QAR ${PAY}`], ["Waiting without pay", `${job.waited} seconds`],
      ...(job.left ? [["Order you left", "QAR 0"] as [string, string]] : []),
      ["Total time", formatTime(job.time)], ["Rating", `${START_RATING.toFixed(2)} → ${job.rating.toFixed(2)}`]]));
    $("stars").textContent = "★".repeat(said.stars) + "☆".repeat(5 - said.stars);
    $("stars").setAttribute("aria-label", `${said.stars} of 5 stars`);
    $("review").textContent = `"${said.text}"`;
    show("receipt");
  }
  function answer(choice: Choice) {
    if (state !== "late") return;
    const from = job.time, cost = choose(job, choice), left = choice === "leave";
    $("news-title").textContent = left ? "New order" : "Waiting outside";
    $("news-clock").hidden = left;
    $("news-text").textContent = left
      ? `${job.order.food} from the ${job.order.restaurant.toLowerCase()}. The food is ready. Your rating is now ${job.rating.toFixed(2)}.`
      : "You are not paid for this time.";
    $("go").textContent = left ? "Ride there" : "Ride to the customer";
    $("go").hidden = !left;
    show("news");
    if (left) return;
    // Play the wait quickly on the clock, then hand over the food.
    const card = shown, began = performance.now(), length = calm() ? 0 : cost * 170;
    (function tick() {
      if (card !== shown) return;
      const k = length ? Math.min(1, (performance.now() - began) / length) : 1;
      $("news-clock").textContent = formatTime(from + cost * k);
      if (k < 1) return void requestAnimationFrame(tick);
      $("news-title").textContent = "The food is ready";
      $("news-text").textContent = `You waited ${cost} seconds without pay. ${job.told ? "The customer knows why you are late." : job.complaint ? "The customer is asking where you are." : "That was quick."}`;
      $("go").hidden = false; $("go").focus();
    })();
  }

  // The practice lap
  function finishLap() {
    const record = best === null || lap.time < best;
    laps.push(lap.time);
    $("end-time").textContent = formatTime(lap.time);
    $("end-note").textContent = best === null ? "That is your first lap time."
      : record ? `New best lap, ${formatTime(best - lap.time)} faster.` : `Best lap is ${formatTime(best)}.`;
    if (record) { best = lap.time; saveBest(best); }
    show("end");
  }
  function summary() {
    $("summary-note").textContent = `${laps.length === 1 ? "You rode 1 lap" : `You rode ${laps.length} laps`}. "Another lap" was chosen ${laps.length === 2 ? "1 time" : `${laps.length - 1} times`}.`;
    $("laps").replaceChildren(...laps.map(t => Object.assign(document.createElement("li"), { textContent: formatTime(t) })));
    show("summary");
  }

  $("start").onclick = () => begin("delivery");
  $("practice").onclick = () => begin("lap");
  $("restart").onclick = $("again").onclick = $("more").onclick = ride;
  $("resume").onclick = $("go").onclick = () => show("riding");
  $("pause").onclick = pause;
  $("stop").onclick = summary;
  $("next").onclick = $("back").onclick = home;
  for (const c of ["trust", "message", "leave"] as const) $(c).onclick = () => answer(c);

  addEventListener("keydown", e => {
    // A key held down since the ride must not press a button.
    if (e.repeat && (e.target as HTMLElement).closest?.("button")) { e.preventDefault(); return; }
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === "KeyP" || e.code === "Escape") { if (state === "paused") show("riding"); else pause(); }
    else if (state === "ready" && /^(Arrow(Left|Right|Down)|Key[AD])$/.test(e.code)) { e.preventDefault(); begin("delivery"); }
  });
  addEventListener("blur", pause);
  document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
  controls.attach($("game"));
  show("ready");

  function goal(): Goal {
    if (mode === "lap") return { ...GATES[Math.min(lap.next, GATES.length - 1)], color: DELIVER };
    return { ...target(job), color: job.phase === "collect" || job.phase === "late" ? COLLECT : DELIVER };
  }
  function hud() {
    $("time").textContent = formatTime(mode === "lap" ? lap.time : job.time);
    $("info").textContent = mode === "lap" ? `Light ${Math.min(lap.next + 1, GATES.length)} of ${GATES.length}`
      : job.phase === "collect" || job.phase === "late" ? `Collect: ${job.order.restaurant}` : `Deliver: ${job.order.street}`;
    $("purse").textContent = mode === "lap" ? (best === null ? "" : `Best ${formatTime(best)}`) : `QAR ${job.money} · Rating ${job.rating.toFixed(2)}`;
  }

  function frame(now: number) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    if (state === "riding") {
      spare += dt;
      const input = controls.read();
      while (spare >= STEP && state === "riding") {
        spare -= STEP; before = { ...bike };
        step(bike, input, STEP);
        if (mode === "delivery") { if (rideOn(job, bike.x, bike.z, STEP)) arrived(); }
        else if (updateLap(lap, bike.x, bike.z, STEP) === "done") finishLap();
      }
    }
    // Draw between the last two steps, so the ride is smooth on every screen.
    const k = spare / STEP, x = before.x + (bike.x - before.x) * k, z = before.z + (bike.z - before.z) * k;
    const heading = before.heading + wrap(bike.heading - before.heading) * k, to = goal();
    scene.draw({ x, z, heading, steer: bike.steer, speed: speed(bike) }, to, dt);
    if ($("hud").hidden) return;
    // During the wait, the big clock on the card tells the time.
    if (state !== "news") hud();
    drawMap(x, z, heading, to);
  }
  requestAnimationFrame(frame);
  // For the browser test only. Not in the built game.
  if (import.meta.env.DEV) Object.assign(window, { __fmm: { bike: () => bike, lap: () => lap, job: () => job, state: () => state } });
}

const motion = matchMedia("(prefers-reduced-motion: reduce)"), calm = () => motion.matches;
let scene: CityScene | null = null;
try { scene = new CityScene($<HTMLCanvasElement>("view"), calm); }
catch (e) { console.warn("3D is not available", e); $("ready").hidden = true; $("broken").hidden = false; }
if (scene) play(scene, calm);
