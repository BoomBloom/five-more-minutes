import * as THREE from "three";
import { Paint } from "./paint";
import { ORDERS } from "./shift";
import { nearest, type Point, STREETS } from "./world";

// Signs in Arabic and English: the names of the streets, and the four restaurants of the game.

const RESTAURANTS: Record<string, { arabic: string; cloth: number }> = {
  "Corner bakery": { arabic: "مخبز الزاوية", cloth: 0xc98a2f },
  "Noodle kitchen": { arabic: "مطبخ النودلز", cloth: 0xb24a3c },
  "Market grill": { arabic: "مشويات السوق", cloth: 0x7d4a63 },
  "Juice bar": { arabic: "ركن العصير", cloth: 0x3a9a96 },
};

interface Board { x: number; z: number; /** Direction the front looks in. */ nx: number; nz: number; w: number; h: number; y: number; row: number }

const W = 512, H = 128, POST = 0x4a5358, CREAM = 0xf5eddc;
const clear = (p: Point, room: number) => nearest(p.x, p.z).edge < -room;

export function makeSigns(): THREE.Group {
  const texts: { arabic: string; english: string; back: string }[] = [], boards: Board[] = [], g = new Paint();

  for (const s of STREETS) {
    const row = texts.push({ arabic: s.arabic, english: s.name, back: s.width > 8 ? "#1f5a86" : "#7a4a33" }) - 1;
    for (const way of [s.points, [...s.points].reverse()]) {
      const [a, b] = way, len = Math.hypot(b.x - a.x, b.z - a.z), tx = (b.x - a.x) / len, tz = (b.z - a.z) / len;
      // The first free place on the right, for a rider who turns into this street.
      for (let d = 9; d < Math.min(24, len); d += 1) {
        const r = s.width / 2 + 0.9, p = { x: a.x + tx * d - tz * r, z: a.z + tz * d + tx * r };
        if (!clear(p, 0.7)) continue;
        for (const way of [1, -1]) boards.push({ x: p.x - tx * way * 0.05, z: p.z - tz * way * 0.05, nx: -tx * way, nz: -tz * way, w: 4, h: 1, y: 2.3, row });
        g.box(p.x, 0, p.z, 0.12, 2.3, 0.08, POST, -tz, tx);
        break;
      }
    }
  }

  const done = new Set<string>();
  for (const o of ORDERS) {
    if (done.has(o.restaurant)) continue;
    done.add(o.restaurant);
    const look = RESTAURANTS[o.restaurant], row = texts.push({ arabic: look.arabic, english: o.restaurant, back: `#${look.cloth.toString(16).padStart(6, "0")}` }) - 1;
    const near = nearest(o.from.x, o.from.z), street = STREETS.find(s => s.name === o.fromStreet)!;
    const middle = street.width / 2 - near.edge, mx = o.from.x + near.inX * middle, mz = o.from.z + near.inZ * middle;
    for (const side of [1, -1]) {
      const nx = near.alongZ * side, nz = -near.alongX * side, r = street.width / 2 + 0.95, x = mx - nx * r, z = mz - nz * r;
      if (!clear({ x, z }, 0.8) && side === 1) continue;
      stall(x, z, nx, nz, look.cloth);
      boards.push({ x: x + nx * 0.72, z: z + nz * 0.72, nx, nz, w: 4.4, h: 1.1, y: 2.75, row });
      // Two more above the pavement, so riders see them from both directions.
      for (const way of [1, -1]) boards.push({ x: x + nx * 1.3 + nz * way * 0.05, z: z + nz * 1.3 - nx * way * 0.05, nx: nz * way, nz: -nx * way, w: 3.4, h: 0.85, y: 4, row });
      g.box(x - nx * 0.3, 0, z - nz * 0.3, 0.12, 4.9, 0.12, POST);
      break;
    }
  }

  /** A small open shop with a counter and a striped cloth. */
  function stall(x: number, z: number, nx: number, nz: number, cloth: number) {
    const tx = nz, tz = -nx, at = (i: number, y: number, o: number): [number, number, number] => [x + tx * i + nx * o, y, z + tz * i + nz * o];
    g.box(x + nx * 0.2, 0, z + nz * 0.2, 4, 1, 0.7, CREAM, tx, tz); g.box(x + nx * 0.2, 1, z + nz * 0.2, 4.2, 0.1, 0.9, 0x6d4a30, tx, tz);
    g.box(x - nx * 0.75, 0, z - nz * 0.75, 4.4, 2.9, 0.1, 0xe5cfa8, tx, tz);
    for (const i of [-2.1, 2.1]) { const [px, , pz] = at(i, 0, 0.6); g.box(px, 0, pz, 0.14, 2.8, 0.14, 0x6d4a30); }
    for (let s = 0; s < 10; s++) {
      const a = -2.4 + s * 0.48;
      g.quad(at(a, 2.25, 1.5), at(a + 0.48, 2.25, 1.5), at(a + 0.48, 2.8, -0.8), at(a, 2.8, -0.8), s % 2 ? CREAM : cloth);
    }
    for (let s = 0; s < 6; s++) { const [px, , pz] = at(-1.5 + s * 0.6, 0, 0.25); g.box(px, 1.1, pz, 0.36, 0.24, 0.36, [0xd98a3a, 0x9cb35a, 0xc4543f][s % 3], tx, tz); }
  }

  const canvas = document.createElement("canvas"), rows = Math.ceil(texts.length / 2);
  canvas.width = W * 2; canvas.height = H * rows;
  const c = canvas.getContext("2d")!;
  const write = (text: string, x: number, y: number, size: number, font: string) => {
    c.font = `${font} ${size}px "Segoe UI", "Noto Naskh Arabic", Tahoma, system-ui, sans-serif`;
    c.fillText(text, x, y, W - 44);
  };
  texts.forEach((t, i) => {
    const x = i % 2 * W, y = Math.floor(i / 2) * H;
    c.fillStyle = t.back; c.fillRect(x, y, W, H);
    c.strokeStyle = "#ffffff"; c.lineWidth = 4; c.strokeRect(x + 7, y + 7, W - 14, H - 14);
    c.fillStyle = "#ffffff"; c.textAlign = "center"; c.textBaseline = "middle";
    c.direction = "rtl"; write(t.arabic, x + W / 2, y + 42, 50, "700");
    c.direction = "ltr"; write(t.english, x + W / 2, y + 92, 36, "600");
  });
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;

  const pos: number[] = [], uv: number[] = [];
  for (const b of boards) {
    const tx = b.nz, tz = -b.nx, u = b.row % 2 / 2, v = 1 - (Math.floor(b.row / 2) + 1) / rows;
    for (const [i, j] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) {
      pos.push(b.x + tx * i * b.w / 2, b.y + j * b.h, b.z + tz * i * b.w / 2);
      uv.push(u + (i + 1) / 4, v + j / rows);
    }
    g.box(b.x - b.nx * 0.04, b.y, b.z - b.nz * 0.04, b.w, b.h, 0.06, POST, tx, tz);
  }
  const faces = new THREE.BufferGeometry();
  faces.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  faces.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  const group = new THREE.Group(), solid = new THREE.Mesh(g.shape(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  solid.castShadow = true;
  group.add(solid, new THREE.Mesh(faces, new THREE.MeshBasicMaterial({ map })));
  return group;
}
