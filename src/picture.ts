import type { Texts } from "./messages";
import { bestReviews, type Shift, stars } from "./shift";

/** Draws the receipt as a picture the player can keep or send. */
export function drawReceipt(s: Shift, t: Texts, rtl: boolean): HTMLCanvasElement {
  const rows = t.receipt(s), goals = stars(s), reviews = bestReviews(s), W = 720, H = 372 + rows.length * 44 + reviews.length * 74;
  const c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d")!, font = (size: number, weight = 400) => { g.font = `${weight} ${size}px system-ui, sans-serif`; };
  g.fillStyle = "#fff"; g.fillRect(0, 0, W, H); g.fillStyle = "#e8642a"; g.fillRect(0, 0, W, 14);
  g.direction = rtl ? "rtl" : "ltr";
  // In Arabic everything starts on the right side.
  const text = (words: string, x: number, y: number, end = false) => { g.textAlign = end !== rtl ? "right" : "left"; g.fillText(words, rtl ? W - x : x, y, W - 100); };
  const rule = (y: number) => { g.strokeStyle = "#b9c1c7"; g.lineWidth = 2; g.setLineDash([8, 7]); g.beginPath(); g.moveTo(50, y); g.lineTo(W - 50, y); g.stroke(); };
  g.fillStyle = "#23272b"; font(40, 700); text(t.title, 50, 82);
  font(22); g.fillStyle = "#4b5258"; text(t.ended[s.ended ?? "time"], 50, 118);
  let y = 172;
  for (const k of ["money", "rating", "energy"] as const) {
    g.fillStyle = "#b8440f"; font(32); text(goals[k] ? "★" : "☆", 50, y);
    g.fillStyle = "#23272b"; font(24); text(t.goals[k], 98, y - 2); y += 42;
  }
  rule(y - 10); y += 34;
  for (const [a, b, total] of rows) { font(24, total ? 700 : 400); text(a, 50, y); font(24, 700); text(b, W - 50, y, true); y += 44; }
  rule(y - 18); y += 26;
  for (const r of reviews) {
    g.fillStyle = "#b8440f"; font(22); text("★".repeat(r.stars) + "☆".repeat(5 - r.stars), 50, y);
    g.fillStyle = "#23272b"; font(23); text(`"${t.reviews[r.key]}"`, 50, y + 32); y += 74;
  }
  g.fillStyle = "#4b5258"; font(18); text("boombloom.github.io/five-more-minutes", 50, H - 24);
  return c;
}

/** Phones get their share menu. Computers get a download. */
export async function keepPicture(s: Shift, t: Texts, rtl: boolean): Promise<void> {
  const blob = await new Promise<Blob | null>(done => drawReceipt(s, t, rtl).toBlob(done, "image/png"));
  if (!blob) return;
  const name = "five-more-minutes-receipt.png", file = new File([blob], name, { type: "image/png" });
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; }
    catch (e) { if ((e as Error).name === "AbortError") return; }
  }
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
