import { GATES, STREETS } from "./world";

/** A small map with north at the top. */
export function makeMap(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!, W = canvas.width, H = canvas.height, scale = 1.12;
  const X = (x: number) => W / 2 + x * scale, Z = (z: number) => H / 2 + (z - 2) * scale;
  const dot = (x: number, z: number, r: number, color: string) => {
    ctx.fillStyle = color; ctx.beginPath(); ctx.arc(X(x), Z(z), r, 0, Math.PI * 2); ctx.fill();
  };
  return (x: number, z: number, heading: number, next: number) => {
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = ctx.lineJoin = "round"; ctx.strokeStyle = "#7d858b";
    for (const s of STREETS) {
      ctx.lineWidth = Math.max(3, s.width * scale * 0.8);
      ctx.beginPath(); s.points.forEach(p => ctx.lineTo(X(p.x), Z(p.z))); ctx.stroke();
    }
    const g = GATES[Math.min(next, GATES.length - 1)];
    dot(g.x, g.z, 11, "#fff"); dot(g.x, g.z, 8, "#d9560f");
    ctx.save(); ctx.translate(X(x), Z(z)); ctx.rotate(heading);
    ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(10, 10); ctx.lineTo(0, 5); ctx.lineTo(-10, 10); ctx.closePath();
    ctx.fillStyle = "#14466e"; ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.stroke(); ctx.fill(); ctx.restore();
  };
}
