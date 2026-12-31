import * as THREE from "three";
import { buildings, isLane, PAVEMENT, type Street, STREETS, SUN, type Point } from "./world";
import { MAX_SPEED, wrap } from "./bike";

/** What the scene needs to know about the bike for one picture. */
export interface Pose { x: number; z: number; heading: number; steer: number; speed: number }

/** Where the player has to go, and the colour of its light. */
export interface Goal extends Point { color: string }

const SKY = 0xcfd6da;

/** A flat strip along these streets, with round corners, as one shape. */
function ribbon(streets: Street[], extra: number, color: number, order: number, shaded = false): THREE.Mesh {
  const pos: number[] = [];
  const tri = (a: Point, b: Point, c: Point) => {
    // Keep every triangle facing up.
    const up = (b.z - a.z) * (c.x - a.x) - (b.x - a.x) * (c.z - a.z) > 0;
    for (const p of up ? [a, b, c] : [a, c, b]) pos.push(p.x, 0, p.z);
  };
  for (const s of streets) {
    const r = s.width / 2 + extra;
    s.points.forEach((a, i) => {
      for (let k = 0; k < 20; k++) {
        const at = (n: number) => ({ x: a.x + r * Math.cos(n * Math.PI / 10), z: a.z + r * Math.sin(n * Math.PI / 10) });
        tri(a, at(k), at(k + 1));
      }
      const b = s.points[i + 1];
      if (!b) return;
      const len = Math.hypot(b.x - a.x, b.z - a.z), nx = -(b.z - a.z) / len * r, nz = (b.x - a.x) / len * r;
      const p = [{ x: a.x + nx, z: a.z + nz }, { x: a.x - nx, z: a.z - nz }, { x: b.x - nx, z: b.z - nz }, { x: b.x + nx, z: b.z + nz }];
      tri(p[0], p[1], p[2]); tri(p[0], p[2], p[3]);
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  // The strips lie on top of each other, so draw them in order instead of by depth.
  // A shaded lane is dark everywhere, so building shadows must not darken it twice.
  const m = new THREE.Mesh(g, shaded ? new THREE.MeshBasicMaterial({ color, depthWrite: false }) : new THREE.MeshLambertMaterial({ color, depthWrite: false }));
  m.renderOrder = order; m.receiveShadow = true;
  return m;
}

/** Short painted lines along the middle of each street. They show how fast the bike is going. */
function dashes(): THREE.InstancedMesh {
  const at: THREE.Matrix4[] = [], up = new THREE.Vector3(0, 1, 0);
  for (const s of STREETS) s.points.slice(1).forEach((b, i) => {
    const a = s.points[i], len = Math.hypot(b.x - a.x, b.z - a.z);
    for (let d = 9; d < len - 8; d += 6) {
      const turn = new THREE.Quaternion().setFromAxisAngle(up, Math.atan2(b.x - a.x, b.z - a.z));
      at.push(new THREE.Matrix4().compose(new THREE.Vector3(a.x + (b.x - a.x) * d / len, 0, a.z + (b.z - a.z) * d / len), turn, new THREE.Vector3(1, 1, 1)));
    }
  });
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.22, 2.4).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xc4c6c6, depthWrite: false }), at.length);
  at.forEach((x, i) => m.setMatrixAt(i, x));
  m.renderOrder = -0.5; m.receiveShadow = true; m.frustumCulled = false;
  return m;
}

/** A simple motorbike and rider. It faces north, which is -z. */
function makeBike(): { root: THREE.Group; lean: THREE.Group } {
  const root = new THREE.Group(), lean = new THREE.Group();
  root.add(lean);
  const part = (g: THREE.BufferGeometry, color: number, x: number, y: number, z: number, tilt = 0) => {
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color }));
    m.position.set(x, y, z); m.rotation.x = tilt; m.castShadow = true; lean.add(m);
    return m;
  };
  const wheel = new THREE.CylinderGeometry(0.36, 0.36, 0.17, 18).rotateZ(Math.PI / 2);
  part(wheel, 0x24282c, 0, 0.36, -0.78); part(wheel, 0x24282c, 0, 0.36, 0.72);
  part(new THREE.BoxGeometry(0.34, 0.42, 1.25), 0x3f6b8c, 0, 0.72, 0);
  part(new THREE.BoxGeometry(0.12, 0.8, 0.12), 0x3f6b8c, 0, 0.82, -0.72, 0.35);
  part(new THREE.BoxGeometry(0.8, 0.07, 0.07), 0x24282c, 0, 1.2, -0.58);
  part(new THREE.BoxGeometry(0.46, 0.72, 0.34), 0x4d565e, 0, 1.36, 0.02, -0.18);
  for (const s of [-1, 1]) {
    part(new THREE.BoxGeometry(0.13, 0.13, 0.62), 0x4d565e, s * 0.3, 1.36, -0.3, 0.35);
    part(new THREE.BoxGeometry(0.17, 0.55, 0.22), 0x343b41, s * 0.26, 0.76, -0.08, 0.3);
  }
  part(new THREE.SphereGeometry(0.25, 18, 12), 0xf4f1ea, 0, 1.92, -0.08);
  part(new THREE.BoxGeometry(0.76, 0.72, 0.68), 0xe8642a, 0, 1.36, 0.72);
  return { root, lean };
}

export class CityScene {
  readonly renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(50, 1, 0.5, 420);
  private bike = makeBike();
  private blocks: THREE.Mesh<THREE.BoxGeometry, THREE.MeshLambertMaterial>[] = [];
  private gate = new THREE.Group();
  private arrow: THREE.Mesh;
  private tints: THREE.Color[] = [];
  private ray = new THREE.Raycaster();
  private yaw: number | null = null;
  private portrait = false;
  private size = "";

  /** Throws if the browser cannot draw 3D. */
  constructor(private canvas: HTMLCanvasElement, private calm: () => boolean) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.shadowMap.enabled = true;
    const s = this.scene;
    s.background = new THREE.Color(SKY);
    s.fog = new THREE.Fog(SKY, 90, 260);
    s.add(new THREE.HemisphereLight(0xffffff, 0xb9b0a2, 1.7));
    const sun = new THREE.DirectionalLight(0xfff3df, 2.3);
    sun.position.set(SUN.x, SUN.y, SUN.z); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0;
    Object.assign(sun.shadow.camera, { left: -150, right: 150, top: 130, bottom: -130, near: 1, far: 320 });
    s.add(sun);

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xc9c5bc, depthWrite: false }));
    ground.renderOrder = -4; ground.receiveShadow = true;
    s.add(ground, ribbon(STREETS, PAVEMENT, 0xdedad0, -3), ribbon(STREETS, 0.3, 0xf6f4ee, -2),
      ribbon(STREETS.filter(isLane), 0, 0x565f69, -1, true), ribbon(STREETS.filter(x => !isLane(x)), 0, 0x8d8f8f, -0.9), dashes());

    const greys = [0xb4b7b9, 0xa7abae, 0xc0c1bf, 0x9da2a6];
    buildings().forEach((b, i) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), new THREE.MeshLambertMaterial({ color: greys[i % 4], transparent: true }));
      m.position.set(b.x, b.h / 2, b.z); m.rotation.y = -b.angle;
      m.castShadow = m.receiveShadow = true;
      this.blocks.push(m); s.add(m);
    });

    const light = new THREE.MeshBasicMaterial({ color: 0xf07a2e, transparent: true, opacity: 0.38, depthWrite: false, side: THREE.DoubleSide, fog: false });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 34, 28, 1, true), light);
    beam.position.y = 17;
    const ring = new THREE.Mesh(new THREE.RingGeometry(3, 3.7, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf07a2e, depthWrite: false }));
    ring.position.y = 0.05;
    this.gate.add(beam, ring);

    const shape = new THREE.Shape([[0, 1], [0.8, -0.1], [0.3, -0.1], [0.3, -0.9], [-0.3, -0.9], [-0.3, -0.1], [-0.8, -0.1]].map(([x, y]) => new THREE.Vector2(x, y)));
    const flat = new THREE.ExtrudeGeometry(shape, { depth: 0.2, bevelEnabled: false }).rotateX(-Math.PI / 2);
    this.arrow = new THREE.Mesh(flat, new THREE.MeshLambertMaterial({ color: 0xf07a2e, emissive: 0x7a2f08 }));
    this.arrow.position.y = 3.3;
    this.tints = [light.color, ring.material.color, (this.arrow.material as THREE.MeshLambertMaterial).color, (this.arrow.material as THREE.MeshLambertMaterial).emissive];
    s.add(this.bike.root, this.gate, this.arrow);
  }

  /** Point the camera straight behind the bike at once, for a new lap. */
  resetCamera() { this.yaw = null; }

  private fit() {
    const w = this.canvas.clientWidth || 1, h = this.canvas.clientHeight || 1, ratio = Math.min(devicePixelRatio || 1, 2);
    const size = `${w} ${h} ${ratio}`;
    if (size === this.size) return;
    this.size = size;
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.portrait = w < h;
  }

  draw(p: Pose, g: Goal, dt: number) {
    this.fit();
    const { root, lean } = this.bike;
    root.position.set(p.x, 0, p.z); root.rotation.y = -p.heading;
    lean.rotation.z = -p.steer * 0.42 * Math.min(1, p.speed / 8);

    this.tints.forEach(t => t.set(g.color));
    this.tints[3].multiplyScalar(0.35);
    this.gate.position.set(g.x, 0, g.z);
    this.arrow.position.x = p.x; this.arrow.position.z = p.z;
    this.arrow.rotation.y = -Math.atan2(g.x - p.x, -(g.z - p.z));

    this.yaw = this.yaw === null ? p.heading : wrap(this.yaw + wrap(p.heading - this.yaw) * (1 - Math.exp(-3.4 * dt)));
    const fx = Math.sin(this.yaw), fz = -Math.cos(this.yaw), back = this.portrait ? 13 : 11.5, up = this.portrait ? 13.5 : 10.5, ahead = this.portrait ? 11 : 8.5;
    this.camera.position.set(p.x - fx * back, up, p.z - fz * back);
    this.camera.lookAt(p.x + fx * ahead, 0.5, p.z + fz * ahead);
    const base = this.portrait ? 60 : 50, fov = base + (this.calm() ? 0 : 6 * Math.min(1, p.speed / MAX_SPEED));
    this.camera.fov = this.camera.fov + (fov - this.camera.fov) * (1 - Math.exp(-3 * dt));
    this.camera.updateProjectionMatrix();

    this.fade(p, fx, fz, dt);
    this.renderer.render(this.scene, this.camera);
  }

  /** Buildings between the camera and the road around the bike become see-through. */
  private fade(p: Pose, fx: number, fz: number, dt: number) {
    const hidden = new Set<THREE.Object3D>(), eye = this.camera.position, to = new THREE.Vector3();
    for (const [ahead, side] of [[0, 0], [7, 0], [3, 3.5], [3, -3.5]]) {
      to.set(p.x + fx * ahead - fz * side, 1, p.z + fz * ahead + fx * side).sub(eye);
      this.ray.far = to.length();
      this.ray.set(eye, to.normalize());
      for (const hit of this.ray.intersectObjects(this.blocks, false)) hidden.add(hit.object);
    }
    for (const b of this.blocks) {
      // The camera can be inside a tall building, where a ray does not always hit.
      const m = b.material, inside = b.geometry.parameters.height > eye.y - 2 && Math.hypot(b.position.x - eye.x, b.position.z - eye.z) < 11;
      m.opacity += ((hidden.has(b) || inside ? 0.2 : 1) - m.opacity) * (1 - Math.exp(-9 * dt));
      m.depthWrite = m.opacity > 0.95;
    }
  }
}
