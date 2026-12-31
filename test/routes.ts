import { inShade, STREETS, type Point } from "../src/world";

/** Finds a way through the streets for the robot riders. A higher `avoidSun` accepts a longer way in the shade. */
interface Node extends Point { street: number; links: [number, number][]; sun: number }
export const nodes: Node[] = [];
STREETS.forEach((s, street) => {
  let last = -1;
  s.points.slice(1).forEach((b, i) => {
    const a = s.points[i], n = Math.round(Math.hypot(b.x - a.x, b.z - a.z) / 4);
    for (let k = i ? 1 : 0; k <= n; k++) {
      const x = a.x + (b.x - a.x) * k / n, z = a.z + (b.z - a.z) * k / n, me = nodes.length;
      nodes.push({ x, z, street, links: [], sun: inShade(x, z) ? 0 : 1 });
      if (last >= 0) { const d = Math.hypot(nodes[last].x - x, nodes[last].z - z) / 14.3; nodes[last].links.push([me, d]); nodes[me].links.push([last, d]); }
      last = me;
    }
  });
});
nodes.forEach(a => nodes.forEach((b, j) => {
  const d = Math.hypot(a.x - b.x, a.z - b.z);
  if (a.street !== b.street && d < 4.5) a.links.push([j, 1.1 + d / 14.3]);
}));
const near = (p: Point) => nodes.reduce((best, n, i) => Math.hypot(n.x - p.x, n.z - p.z) < Math.hypot(nodes[best].x - p.x, nodes[best].z - p.z) ? i : best, 0);

export function way(from: Point, to: Point, avoidSun: number): [number, number][] {
  const a = near(from), b = near(to), cost = nodes.map(() => Infinity), back = nodes.map(() => -1), open = new Set([a]);
  cost[a] = 0;
  while (open.size) {
    let u = -1;
    for (const i of open) if (u < 0 || cost[i] < cost[u]) u = i;
    if (u === b) break;
    open.delete(u);
    for (const [v, d] of nodes[u].links) {
      const c = cost[u] + d * (1 + avoidSun * (nodes[u].sun + nodes[v].sun) / 2);
      if (c < cost[v]) { cost[v] = c; back[v] = u; open.add(v); }
    }
  }
  const out: [number, number][] = [[to.x, to.z]];
  for (let v = b; v !== a && v >= 0; v = back[v]) out.unshift([nodes[v].x, nodes[v].z]);
  return out;
}
