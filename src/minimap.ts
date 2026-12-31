import type { Goal } from "./scene";
import { isLane, STREETS } from "./world";

/** A small map with north at the top. */
export function makeMap(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!, W = canvas.width, H = canvas.height, scale = 1.12;
  const X = (x: number) => W / 2 + x * scale, Z = (z: number) => H / 2 + (z - 2) * scale;
  const dot = (x: number, z: number, r: number, color: string) => {
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(X(x), Z(z), r, 0, Math.PI * 2); ctx.fill();
  };
  return (x: number, z: number, heading: number, g: Goal) => {
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = ctx.lineJoin = "round";
    // Shaded lanes are dark, sunny roads are yellow. Roads go on top, as in the city.
    for (const s of [...STREETS].sort((a, b) => a.width - b.width)) {
      ctx.strokeStyle = isLane(s) ? "#4d5a68" : "#dba63a";
      ctx.lineWidth = Math.max(3, s.width * scale * 0.8);
      ctx.beginPath(); s.points.forEach(p => ctx.lineTo(X(p.x), Z(p.z))); ctx.stroke();
    }
    dot(g.x, g.z, 11, "#fff"); dot(g.x, g.z, 8, g.color);
    ctx.save(); ctx.translate(X(x), Z(z)); ctx.rotate(heading);
    ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(10, 10); ctx.lineTo(0, 5); ctx.lineTo(-10, 10); ctx.closePath();
    ctx.fillStyle = "#14466e"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.stroke(); ctx.fill(); ctx.restore();
  };
}
