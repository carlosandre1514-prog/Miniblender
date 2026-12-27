/** Coisas soltas que caem: cápsulas e carregador. Um corpo rígido simples contra um chão plano, com quique, atrito e giro. */
import * as THREE from 'three';

/** forma de um corpo: os pontos que tocam o chão, em volta do centro de massa */
export interface Shape {
  points: THREE.Vector3[];
  /** inverso do momento de inércia em cada eixo, para massa 1 */ inv: THREE.Vector3;
}
/** forma de uma caixa; os cantos entram um pouco, para rolar em vez de cair chapado */
export function boxShape(half: THREE.Vector3, round = 0): Shape {
  const points: THREE.Vector3[] = [],
    k = 1 - round;
  for (const x of [-1, 1])
    for (const y of [-1, 1]) for (const z of [-1, 1]) points.push(new THREE.Vector3(x * half.x, y * half.y * k, z * half.z * k));
  if (round)
    for (const x of [-1, 1])
      points.push(
        new THREE.Vector3(x * half.x, half.y, 0),
        new THREE.Vector3(x * half.x, -half.y, 0),
        new THREE.Vector3(x * half.x, 0, half.z),
        new THREE.Vector3(x * half.x, 0, -half.z),
      );
  const I = (a: number, b: number) => 3 / (a * a + b * b);
  return { points, inv: new THREE.Vector3(I(half.y, half.z), I(half.x, half.z), I(half.x, half.y)) };
}
const r = new THREE.Vector3(),
  v = new THREE.Vector3(),
  t = new THREE.Vector3(),
  a = new THREE.Vector3(),
  q = new THREE.Quaternion(),
  dq = new THREE.Quaternion();
export class Body {
  p = new THREE.Vector3();
  q = new THREE.Quaternion();
  v = new THREE.Vector3();
  w = new THREE.Vector3();
  age = 0;
  /** parado de vez */ asleep = false;
  /** quantas vezes já bateu */ hits = 0;
  private still = 0;
  shape: Shape;
  bounce: number;
  grip: number;
  constructor(shape: Shape, bounce = 0.38, grip = 0.35) {
    this.shape = shape;
    this.bounce = bounce;
    this.grip = grip;
  }
  /** giro que um empurrão no ponto r causa: I⁻¹·(r × j) */
  private spin(r: THREE.Vector3, j: THREE.Vector3, out: THREE.Vector3) {
    out.crossVectors(r, j).applyQuaternion(q.copy(this.q).invert()).multiply(this.shape.inv).applyQuaternion(this.q);
  }
  /** anda dt segundos; devolve a força da maior pancada no chão, em m/s */
  step(dt: number, floor: number): number {
    this.age += dt;
    if (this.asleep) return 0;
    let hit = 0;
    const n = Math.max(1, Math.ceil(dt / 0.006)),
      h = dt / n;
    for (let s = 0; s < n; s++) {
      this.v.y -= 9.81 * h;
      this.p.addScaledVector(this.v, h);
      const w = this.w.length();
      if (w > 1e-6) this.q.premultiply(dq.setFromAxisAngle(a.copy(this.w).divideScalar(w), w * h)).normalize();
      let deep = 0;
      for (const c of this.shape.points) {
        r.copy(c).applyQuaternion(this.q);
        const y = this.p.y + r.y - floor;
        if (y >= 0) continue;
        deep = Math.min(deep, y);
        v.crossVectors(this.w, r).add(this.v);
        if (v.y >= 0) continue;
        const push = (d: THREE.Vector3, k: number) => {
            // massa sentida nessa direção
            this.spin(r, d, a);
            const j = k / (1 + a.cross(r).dot(d));
            t.copy(d).multiplyScalar(j);
            this.v.add(t);
            this.spin(r, t, a);
            this.w.add(a);
            return j;
          },
          down = -v.y,
          e = down > 0.35 ? this.bounce : 0;
        hit = Math.max(hit, down);
        const j = push(UP, down * (1 + e));
        v.crossVectors(this.w, r).add(this.v);
        v.y = 0;
        const slide = v.length();
        if (slide > 1e-4) push(v.clone().multiplyScalar(-1 / slide), Math.min(slide, j * this.grip * 1.6));
      }
      this.p.y -= deep * 0.7;
      if (deep < 0) {
        this.w.multiplyScalar(Math.exp(-h * 5));
        this.v.multiplyScalar(Math.exp(-h * 1.2));
      }
    }
    this.still = this.v.lengthSq() < 0.0025 && this.w.lengthSq() < 0.4 ? this.still + dt : 0;
    if (this.still > 0.25) this.asleep = true;
    if (hit > 0.25) this.hits++;
    return hit;
  }
}
const UP = new THREE.Vector3(0, 1, 0);

/** cápsulas vazias: uma malha só, copiada; as mais velhas dão lugar às novas */
export class Casings {
  mesh: THREE.InstancedMesh;
  /** bateu no chão pela primeira vez */ onLand: (at: THREE.Vector3, speed: number) => void = () => {};
  private all: Body[] = [];
  private shape: Shape;
  private room: number;
  private m = new THREE.Matrix4();
  private one = new THREE.Vector3(1, 1, 1);
  constructor(geo: THREE.BufferGeometry, mat: THREE.Material, room = 60) {
    // o centro de massa no meio do estojo
    const g = geo.clone(),
      b = geo.boundingBox!,
      c = b.getCenter(new THREE.Vector3());
    g.translate(-c.x, -c.y, -c.z);
    this.room = room;
    this.shape = boxShape(b.getSize(new THREE.Vector3()).multiplyScalar(0.5), 0.35);
    this.mesh = new THREE.InstancedMesh(g, mat, room);
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  }
  throw(at: THREE.Vector3, q: THREE.Quaternion, v: THREE.Vector3, w: THREE.Vector3): Body {
    const b = new Body(this.shape, 0.42, 0.3);
    b.p.copy(at);
    b.q.copy(q);
    b.v.copy(v);
    b.w.copy(w);
    this.all.push(b);
    if (this.all.length > this.room) this.all.shift();
    return b;
  }
  step(dt: number, floor: number) {
    this.all.forEach((b, i) => {
      const was = b.hits,
        s = b.step(dt, floor);
      if (!was && b.hits) this.onLand(b.p, s);
      // as que estão para sair encolhem
      const k = Math.min(1, (i + this.room - this.all.length) / 6 + 0.001);
      this.mesh.setMatrixAt(i, this.m.compose(b.p, b.q, this.one.setScalar(k)));
    });
    this.mesh.count = this.all.length;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  get moving() {
    return this.all.some((b) => !b.asleep);
  }
  clear() {
    this.all.length = 0;
  }
}
