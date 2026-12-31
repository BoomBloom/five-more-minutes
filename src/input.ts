import type { Input } from "./bike";

type Side = "left" | "right";
const KEYS: Record<string, Side | "brake"> = {
  ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right",
  ArrowDown: "brake", KeyS: "brake", Space: "brake",
};

/** Keyboard keys and thumbs, turned into one steering answer. */
export class Controls {
  private keys = new Set<string>();
  private thumbs = new Map<number, Side>();

  /** Returns true if this key belongs to the game. */
  key(code: string, down: boolean): boolean {
    if (!(code in KEYS)) return false;
    if (down) this.keys.add(code); else this.keys.delete(code);
    return true;
  }
  thumbDown(id: number, side: Side) { this.thumbs.set(id, side); }
  thumbUp(id: number) { this.thumbs.delete(id); }
  clear() { this.keys.clear(); this.thumbs.clear(); }

  read(): Input {
    const on = (what: string) => [...this.keys].some(k => KEYS[k] === what);
    const sides = new Set(this.thumbs.values());
    const both = sides.size === 2;
    const left = on("left") || (sides.has("left") && !both), right = on("right") || (sides.has("right") && !both);
    return { steer: Number(right) - Number(left), brake: on("brake") || both };
  }

  attach(area: HTMLElement) {
    addEventListener("keydown", e => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest?.("button")) return;
      if (this.key(e.code, true)) e.preventDefault();
    });
    addEventListener("keyup", e => this.key(e.code, false));
    addEventListener("blur", () => this.clear());
    area.addEventListener("pointerdown", e => {
      if (e.pointerType === "mouse") return;
      this.thumbDown(e.pointerId, e.clientX < innerWidth / 2 ? "left" : "right");
    });
    for (const end of ["pointerup", "pointercancel"] as const) {
      addEventListener(end, e => this.thumbUp(e.pointerId));
    }
    area.addEventListener("contextmenu", e => e.preventDefault());
  }
}
