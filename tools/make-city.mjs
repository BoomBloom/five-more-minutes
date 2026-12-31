// Makes src/city.json from an OpenStreetMap download (Overpass JSON with "out body geom").
// Usage: node tools/make-city.mjs <download.json>
// Map data © OpenStreetMap contributors, Open Database License (ODbL).
import { readFileSync, writeFileSync } from "node:fs";
import clip from "polygon-clipping";
import { place, STREETS } from "../src/streets.ts";

const PAVEMENT = 1.8, GAP = 0.3, LAT = 25.2872, LON = 51.53, kx = 111320 * Math.cos(LAT * Math.PI / 180);
const toGame = g => { const p = place((g.lon - LON) * kx, -(g.lat - LAT) * 110800); return [p.x, p.z]; };
const area = r => Math.abs(r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2);

// Everything a street needs, as one shape.
const parts = [];
for (const s of STREETS) {
  const r = s.width / 2 + PAVEMENT + GAP;
  s.points.forEach((a, i) => {
    parts.push([[...Array(16)].map((_, k) => [a.x + r * 1.02 * Math.cos(k * Math.PI / 8), a.z + r * 1.02 * Math.sin(k * Math.PI / 8)])]);
    const b = s.points[i + 1]; if (!b) return;
    const L = Math.hypot(b.x - a.x, b.z - a.z), nx = -(b.z - a.z) / L * r, nz = (b.x - a.x) / L * r;
    parts.push([[[a.x + nx, a.z + nz], [a.x - nx, a.z - nz], [b.x - nx, b.z - nz], [b.x + nx, b.z + nz]]]);
  });
}
const streets = clip.union(...parts);

function simplify(ring) {
  let r = ring.slice(0, -1);
  for (let again = true; again && r.length > 4;) {
    again = false;
    for (let i = 0; i < r.length; i++) {
      const a = r[(i + r.length - 1) % r.length], b = r[i], c = r[(i + 1) % r.length];
      const L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1e-9, off = Math.abs((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / L;
      if (off < 0.35 || Math.hypot(b[0] - c[0], b[1] - c[1]) < 0.5) { r.splice(i, 1); again = true; break; }
    }
  }
  return r;
}

const data = JSON.parse(readFileSync(process.argv[2], "utf8")), found = [];
for (const e of data.elements) {
  const t = e.tags ?? {}; if (!t.building || t.building === "roof" || t.layer < 0) continue;
  const rings = e.type === "relation" ? e.members.filter(m => m.role === "outer" && m.geometry && m.geometry.length > 3).map(m => m.geometry) : [e.geometry];
  const height = parseFloat(t.height) || (parseFloat(t["building:levels"]) || 0) * 4 || 0;
  for (const g of rings) {
    if (!g) continue;
    const ring = g.map(toGame), same = ring[0][0] === ring.at(-1)[0] && ring[0][1] === ring.at(-1)[1];
    if (!same) continue;
    let left; try { left = clip.difference([ring], streets); } catch { continue; }
    for (const poly of left) {
      const shape = simplify(poly[0]), size = area(shape);
      if (shape.length < 3 || size < 14) continue;
      const cx = shape.reduce((s, p) => s + p[0], 0) / shape.length, cz = shape.reduce((s, p) => s + p[1], 0) / shape.length;
      found.push({ id: e.id, name: t["name:en"] ?? t.name ?? "", height, size, cx, cz, shape });
    }
  }
}
// Keep what a rider can see: buildings close to a street.
const near = p => Math.min(...STREETS.flatMap(s => s.points.slice(1).map((b, i) => {
  const a = s.points[i], dx = b.x - a.x, dz = b.z - a.z, t = Math.max(0, Math.min(1, ((p[0] - a.x) * dx + (p[1] - a.z) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(a.x + dx * t - p[0], a.z + dz * t - p[1]) - s.width / 2;
})));
const kept = found.filter(b => Math.min(...b.shape.map(near)) < 14);
console.log("found", found.length, "kept", kept.length, "points", kept.reduce((s, b) => s + b.shape.length, 0));
// Buildings further away are only a background. The landmarks among them are made by hand in src/city.ts.
const LANDMARKS = [10664399, 769149389, 220089109];
const middle = LANDMARKS.map(id => found.find(b => b.id === id)).filter(Boolean);
const far = found.filter(b => { const d = Math.min(...b.shape.map(near)); return d >= 14 && d < 75 && b.size > 24 && !middle.some(m => Math.hypot(m.cx - b.cx, m.cz - b.cz) < 16); });
console.log("far", far.length, "points", far.reduce((s, b) => s + b.shape.length, 0), middle.map(m => [m.id, m.cx, m.cz, m.size].map(Math.round)));
const round = n => Math.round(n * 100) / 100;
writeFileSync(new URL("../src/city.json", import.meta.url), JSON.stringify({
  source: "© OpenStreetMap contributors, Open Database License (ODbL). openstreetmap.org/copyright", date: data.osm3s.timestamp_osm_base.slice(0, 10),
  buildings: kept.map(b => ({ osm: b.id, height: b.height, shape: b.shape.map(p => p.map(round)) })),
  far: far.map(b => ({ height: b.height, shape: b.shape.map(p => p.map(n => Math.round(n * 10) / 10)) })),
}).replaceAll('{"osm"', '\n{"osm"').replaceAll('{"height"', '\n{"height"'));
if (process.argv[3]) {
  const S = 4.6, X = x => 760 + x * S, Z = z => 640 + z * S; let o = `<svg xmlns="http://www.w3.org/2000/svg" width="1500" height="1250" style="background:#efe7d8;font:11px sans-serif">`;
  for (const s of STREETS) o += `<polyline points="${s.points.map(p => X(p.x) + "," + Z(p.z)).join(" ")}" fill="none" stroke="${s.width > 8 ? "#dba63a" : "#4d5a68"}" stroke-width="${s.width * S}" stroke-linejoin="round" stroke-linecap="round"/>`;
  for (const b of kept) o += `<polygon points="${b.shape.map(p => X(p[0]) + "," + Z(p[1])).join(" ")}" fill="#c9a68c" stroke="#543"/><text x="${X(b.cx)}" y="${Z(b.cz)}">${b.name.replace("&", "&amp;").slice(0, 14)} ${b.height || ""}</text>`;
  for (let i = -140; i <= 140; i += 20) o += `<text x="${X(i)}" y="12" fill="red">${i}</text><text x="2" y="${Z(i)}" fill="red">${i}</text>`;
  writeFileSync(process.argv[3], o + "</svg>");
}
