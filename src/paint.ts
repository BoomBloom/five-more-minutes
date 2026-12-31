import * as THREE from "three";

type V = [number, number, number];

/** Collects coloured faces and turns them into one shape, so a whole building is one thing to draw. */
export class Paint {
  private pos: number[] = [];
  private col: number[] = [];
  private c = new THREE.Color();

  tri(a: V, b: V, c: V, color: number, low = 1, high = 1) {
    // Faces get a little darker near the ground, like a model on a table.
    const bottom = Math.min(a[1], b[1], c[1]);
    this.c.set(color);
    for (const p of [a, b, c]) {
      const k = p[1] === bottom ? low : high;
      this.pos.push(...p); this.col.push(this.c.r * k, this.c.g * k, this.c.b * k);
    }
  }
  /** A flat piece of roof, always facing up. */
  top(a: { x: number; y: number }, b: { x: number; y: number }, c: { x: number; y: number }, y: number, color: number, light = 1) {
    const up = (b.y - a.y) * (c.x - a.x) - (b.x - a.x) * (c.y - a.y) > 0, [p, q] = up ? [b, c] : [c, b];
    this.tri([a.x, y, a.y], [p.x, y, p.y], [q.x, y, q.y], color, light, light);
  }
  /** Corners in order, counterclockwise when seen from the front. */
  quad(a: V, b: V, c: V, d: V, color: number, low = 1, high = 1) { this.tri(a, b, c, color, low, high); this.tri(a, c, d, color, low, high); }

  /** An upright box with its middle at x, z. "turn" is the direction of its width. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, color: number, tx = 1, tz = 0) {
    const at = (i: number, j: number, k: number): V => [x + tx * i * w / 2 - tz * k * d / 2, y + j * h, z + tz * i * w / 2 + tx * k * d / 2];
    const q = (...n: number[]) => this.quad(at(n[0], n[1], n[2]), at(n[3], n[4], n[5]), at(n[6], n[7], n[8]), at(n[9], n[10], n[11]), color);
    q(-1, 0, 1, 1, 0, 1, 1, 1, 1, -1, 1, 1); q(1, 0, -1, -1, 0, -1, -1, 1, -1, 1, 1, -1);
    q(1, 0, 1, 1, 0, -1, 1, 1, -1, 1, 1, 1); q(-1, 0, -1, -1, 0, 1, -1, 1, 1, -1, 1, -1);
    q(-1, 1, 1, 1, 1, 1, 1, 1, -1, -1, 1, -1); q(-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1);
  }
  /** A round tower. "rings" are radius and height pairs from the ground up. */
  round(x: number, z: number, rings: [number, number][], color: number, sides = 14) {
    const at = (r: number, y: number, k: number): V => [x + r * Math.sin(k * 2 * Math.PI / sides), y, z + r * Math.cos(k * 2 * Math.PI / sides)];
    rings.slice(1).forEach(([r, y], i) => {
      const [r0, y0] = rings[i];
      for (let k = 0; k < sides; k++) this.quad(at(r0, y0, k), at(r0, y0, k + 1), at(r, y, k + 1), at(r, y, k), color);
    });
  }
  shape(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.col, 3));
    g.computeVertexNormals();
    return g;
  }
}
