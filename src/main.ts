import { newBike, speed, step, wrap } from "./bike";
import { Controls } from "./input";
import { formatTime, loadBest, newLap, saveBest, updateLap } from "./lap";
import { makeMap } from "./minimap";
import { CityScene } from "./scene";
import { GATES } from "./world";

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const STEP = 1 / 120;
type State = "ready" | "riding" | "paused" | "end" | "summary";

function play(scene: CityScene) {
  const controls = new Controls(), drawMap = makeMap($<HTMLCanvasElement>("map"));
  let state: State = "ready", bike = newBike(), before = { ...bike }, lap = newLap();
  let best = loadBest(), laps: number[] = [], spare = 0, last = performance.now();

  function show(next: State) {
    state = next;
    for (const id of ["ready", "paused", "end", "summary"]) $(id).hidden = id !== next;
    $("hud").hidden = next === "ready" || next === "summary";
    $("pause").hidden = next !== "riding";
    controls.clear();
    // A button that keeps the focus would swallow the steering keys.
    (document.activeElement as HTMLElement | null)?.blur();
    if (next !== "riding" && next !== "end") $(next).querySelector("button")?.focus();
  }
  function ride() {
    bike = newBike(); before = { ...bike }; lap = newLap(); spare = 0;
    scene.resetCamera(); show("riding");
  }
  function finish() {
    const record = best === null || lap.time < best;
    laps.push(lap.time);
    $("end-time").textContent = formatTime(lap.time);
    $("end-note").textContent = best === null ? "That is your first lap time."
      : record ? `New best lap, ${formatTime(best - lap.time)} faster.` : `Best lap is ${formatTime(best)}.`;
    if (record) { best = lap.time; saveBest(best); }
    show("end");
    // Wait a moment, so a finger or key that is still braking does not choose for the player.
    const buttons = [$<HTMLButtonElement>("again"), $<HTMLButtonElement>("stop")];
    buttons.forEach(b => b.disabled = true);
    setTimeout(() => { buttons.forEach(b => b.disabled = false); if (state === "end") $("again").focus(); }, 600);
  }
  function summary() {
    $("summary-note").textContent = `${laps.length === 1 ? "You rode 1 lap" : `You rode ${laps.length} laps`}. "Another lap" was chosen ${laps.length === 2 ? "1 time" : `${laps.length - 1} times`}.`;
    $("laps").replaceChildren(...laps.map(t => Object.assign(document.createElement("li"), { textContent: formatTime(t) })));
    show("summary");
  }
  const pause = () => { if (state === "riding") show("paused"); };

  $("start").onclick = $("restart").onclick = $("again").onclick = ride;
  $("resume").onclick = () => show("riding");
  $("pause").onclick = pause;
  $("stop").onclick = summary;
  $("next").onclick = () => { laps = []; bike = newBike(); before = { ...bike }; lap = newLap(); scene.resetCamera(); show("ready"); };

  addEventListener("keydown", e => {
    // A key held down since the ride must not press a button.
    if (e.repeat && (e.target as HTMLElement).closest?.("button")) { e.preventDefault(); return; }
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === "KeyP" || e.code === "Escape") { if (state === "paused") show("riding"); else pause(); }
    else if (state === "ready" && /^(Arrow(Left|Right|Down)|Key[AD])$/.test(e.code)) { e.preventDefault(); ride(); }
  });
  addEventListener("blur", pause);
  document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
  controls.attach($("game"));
  show("ready");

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
        if (updateLap(lap, bike.x, bike.z, STEP) === "done") finish();
      }
    }
    // Draw between the last two steps, so the ride is smooth on every screen.
    const k = spare / STEP, x = before.x + (bike.x - before.x) * k, z = before.z + (bike.z - before.z) * k;
    const heading = before.heading + wrap(bike.heading - before.heading) * k;
    scene.draw({ x, z, heading, steer: bike.steer, speed: speed(bike) }, lap.next, dt);
    if ($("hud").hidden) return;
    $("time").textContent = formatTime(lap.time);
    $("info").textContent = `Light ${Math.min(lap.next + 1, GATES.length)} of ${GATES.length}${best === null ? "" : ` · Best ${formatTime(best)}`}`;
    drawMap(x, z, heading, lap.next);
  }
  requestAnimationFrame(frame);
  // For the browser test only. Not in the built game.
  if (import.meta.env.DEV) Object.assign(window, { __fmm: { bike: () => bike, lap: () => lap, state: () => state, info: scene.renderer.info } });
}

const calm = matchMedia("(prefers-reduced-motion: reduce)");
let scene: CityScene | null = null;
try { scene = new CityScene($<HTMLCanvasElement>("view"), () => calm.matches); }
catch (e) { console.warn("3D is not available", e); $("ready").hidden = true; $("broken").hidden = false; }
if (scene) play(scene);
