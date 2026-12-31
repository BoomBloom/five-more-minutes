import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { makeBuilding, makeFar, makeLamps, makeLandmarks, makePalms, makeSky, makeSkyline } from "./city";
import { makeSigns } from "./signs";
import { type Building, BUILDINGS, inShade, isLane, meets, PAVEMENT, type Street, STREETS, SUN, type Point } from "./world";
import { MAX_SPEED, wrap } from "./bike";

/** What the scene needs to know about the bike for one picture. */
export interface Pose { x: number; z: number; heading: number; steer: number; speed: number }

/** Where the player has to go, and the colour of its light. */
export interface Goal extends Point { color: string }

const SKY = 0xf5e6d3;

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
    m.position.set(x, y, z); m.rotation.x = tilt; lean.add(m);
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
  private camera = new THREE.PerspectiveCamera(50, 1, 0.5, 520);
  private bike = makeBike();
  private blocks: { b: Building; mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial> }[] = [];
  private shadow: THREE.Mesh<THREE.CircleGeometry, THREE.MeshBasicMaterial>;
  private gate = new THREE.Group();
  private arrow: THREE.Mesh;
  private tints: THREE.Color[] = [];
  private sky: THREE.Mesh;
  private clock = 0;
  /** Lower when this computer cannot keep up, so the ride stays smooth. */
  private sharp = 1;
  private pace = { frames: 0, time: 0 };
  private yaw: number | null = null;
  private portrait = false;
  private size = "";

  /** Throws if the browser cannot draw 3D. */
  constructor(private canvas: HTMLCanvasElement, private calm: () => boolean) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.shadowMap.enabled = true;
    const s = this.scene;
    s.background = new THREE.Color(SKY);
    s.fog = new THREE.Fog(SKY, 110, 330);
    s.add(new THREE.HemisphereLight(0xf7f3f2, 0xd0b7a2, 1.75));
    const sun = new THREE.DirectionalLight(0xffe3bd, 2.35);
    sun.position.set(SUN.x * 1.6, SUN.y * 1.6, SUN.z * 1.6); sun.castShadow = true;
    sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.2;
    Object.assign(sun.shadow.camera, { left: -175, right: 175, top: 150, bottom: -150, near: 1, far: 420 });
    s.add(sun);

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(1200, 1200).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xe6d7bf, depthWrite: false }));
    ground.renderOrder = -5; ground.receiveShadow = true;
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(1200, 150).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0x7fbdbb, depthWrite: false }));
    sea.position.z = -255; sea.renderOrder = -4;
    s.add(ground, sea, ribbon(STREETS, PAVEMENT, 0xeee3d0, -3), ribbon(STREETS, 0.3, 0xfbf7ee, -2),
      ribbon(STREETS.filter(isLane), 0, 0x545862, -1, true), ribbon(STREETS.filter(x => !isLane(x)), 0, 0xa19d9a, -0.9), dashes());

    // Each building is one mesh, so it can become see-through. One extra mesh makes all the shadows.
    const paint = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    const shapes = BUILDINGS.map(makeBuilding);
    BUILDINGS.forEach((b, i) => {
      const mesh = new THREE.Mesh(shapes[i], paint.clone());
      mesh.receiveShadow = true;
      this.blocks.push({ b, mesh }); s.add(mesh);
    });
    const landmarks = new THREE.Mesh(mergeGeometries([makeLandmarks(), makeFar()]), paint);
    landmarks.receiveShadow = true;
    const caster = new THREE.Mesh(mergeGeometries([...shapes, landmarks.geometry]), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }));
    caster.castShadow = true;
    s.add(landmarks, caster, makePalms(), makeLamps(), makeSigns(), new THREE.Mesh(makeSkyline(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.DoubleSide })));

    this.sky = new THREE.Mesh(makeSky(SKY), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, side: THREE.BackSide, depthWrite: false }));
    this.sky.renderOrder = -9;
    s.add(this.sky);

    // Nothing but the bike moves, so the shadows are drawn once. The bike has its own simple shadow.
    this.renderer.shadowMap.autoUpdate = false; this.renderer.shadowMap.needsUpdate = true;
    this.shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x3d3238, transparent: true, opacity: 0.4, depthWrite: false }));
    this.shadow.renderOrder = -0.4;
    s.add(this.shadow);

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
    const w = this.canvas.clientWidth || 1, h = this.canvas.clientHeight || 1, ratio = Math.min(devicePixelRatio || 1, 2) * this.sharp;
    const size = `${w} ${h} ${ratio}`;
    if (size === this.size) return;
    this.size = size;
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.portrait = w < h;
  }

  private keepUp(dt: number) {
    const p = this.pace;
    if (dt <= 0 || document.hidden) return;
    p.frames++; p.time += dt;
    if (p.time < 1.5) return;
    if (p.frames / p.time < 45 && this.sharp > 0.5) this.sharp *= 0.8;
    p.frames = p.time = 0;
  }

  draw(p: Pose, g: Goal, dt: number, intro = false) {
    this.keepUp(dt);
    this.fit();
    this.clock += this.calm() ? 0 : dt;
    const { root, lean } = this.bike;
    root.position.set(p.x, 0, p.z); root.rotation.y = -p.heading;
    lean.rotation.z = -p.steer * 0.42 * Math.min(1, p.speed / 8);

    this.tints.forEach(t => t.set(g.color));
    this.tints[3].multiplyScalar(0.35);
    this.gate.position.set(g.x, 0, g.z);
    this.arrow.position.x = p.x; this.arrow.position.z = p.z;
    this.arrow.rotation.y = -Math.atan2(g.x - p.x, -(g.z - p.z));

    this.gate.visible = this.arrow.visible = !intro;
    const flat = this.shadow, shade = inShade(p.x, p.z);
    flat.position.set(p.x - SUN.x / SUN.y * 0.45, 0, p.z - SUN.z / SUN.y * 0.45);
    flat.rotation.y = -p.heading; flat.scale.set(shade ? 0.5 : 0.65, 1, 1.25);
    flat.material.opacity += ((shade ? 0.25 : 0.42) - flat.material.opacity) * (1 - Math.exp(-8 * dt));
    if (intro) return this.view();

    this.yaw = this.yaw === null ? p.heading : wrap(this.yaw + wrap(p.heading - this.yaw) * (1 - Math.exp(-3.4 * dt)));
    const fx = Math.sin(this.yaw), fz = -Math.cos(this.yaw), back = this.portrait ? 13.5 : 12.5, up = this.portrait ? 12 : 9, ahead = this.portrait ? 13 : 11;
    this.camera.position.set(p.x - fx * back, up, p.z - fz * back);
    this.camera.lookAt(p.x + fx * ahead, 0.8, p.z + fz * ahead);
    const base = this.portrait ? 60 : 50, fov = base + (this.calm() ? 0 : 6 * Math.min(1, p.speed / MAX_SPEED));
    this.camera.fov = this.camera.fov + (fov - this.camera.fov) * (1 - Math.exp(-3 * dt));
    this.camera.updateProjectionMatrix();

    this.sky.position.copy(this.camera.position);
    this.fade(p, fx, fz, dt);
    this.renderer.render(this.scene, this.camera);
  }

  /** A slow look over the souq towards the bay, behind the start card. */
  private view() {
    const sway = Math.sin(this.clock * 0.12) * 16;
    this.camera.position.set(38 + sway, 26, 74); this.camera.lookAt(8 + sway * 0.4, 5, -40);
    this.camera.fov = this.portrait ? 62 : 48; this.camera.updateProjectionMatrix();
    this.sky.position.copy(this.camera.position);
    for (const { mesh } of this.blocks) { const m = mesh.material; if (m.transparent) { m.opacity = 1; m.transparent = false; m.depthWrite = true; m.side = THREE.DoubleSide; m.needsUpdate = true; } }
    this.renderer.render(this.scene, this.camera);
  }

  /** Buildings between the camera and the road around the bike become see-through. */
  private fade(p: Pose, fx: number, fz: number, dt: number) {
    const eye = this.camera.position;
    const look = [[0, 0], [7, 0], [13, 0], [3, 3], [3, -3]].map(([ahead, side]) => [p.x + fx * ahead - fz * side, p.z + fz * ahead + fx * side]);
    for (const { b, mesh } of this.blocks) {
      // Where the line of sight leaves the building, it is lowest. Is it under the roof there?
      const hides = look.some(([x, z]) => { const t = meets(b, x, z, eye.x, eye.z); return t <= 1 && 1 + (eye.y - 1) * t < b.height + 0.6; });
      const m = mesh.material;
      m.opacity += ((hides ? 0.14 : 1) - m.opacity) * (1 - Math.exp(-9 * dt));
      if (m.opacity > 0.985) m.opacity = 1;
      const clear = m.opacity < 1;
      if (clear !== m.transparent) { m.transparent = clear; m.depthWrite = !clear; m.side = clear ? THREE.FrontSide : THREE.DoubleSide; m.needsUpdate = true; }
    }
  }
}
