import * as THREE from 'three';
import type { V3 } from '../kernel/math.ts';

export interface CamState {
  az: number;
  el: number;
  dist: number;
  target: V3;
  fov: number;
  /** abertura em graus de desfoque; 0 desliga */ blur?: number;
  focus?: number;
}
const D = Math.PI / 180;

/** Câmera orbital com inércia: um dedo gira, dois dedos movem e aproximam; roda do mouse aproxima do cursor. */
export class OrbitCam {
  cam = new THREE.PerspectiveCamera(32, 1, 0.01, 1000);
  s: CamState = { az: 32, el: 18, dist: 4, target: [0, 0.5, 0], fov: 32 };
  private to: CamState = structuredClone(this.s);
  private pts = new Map<number, { x: number; y: number }>();
  private vel = { az: 0, el: 0 };
  private el: HTMLElement;
  private mode = '';
  private last = { x: 0, y: 0, d: 0 };
  /** devolve true quando a interface quer o gesto para si (pincel, gizmo…) */ grab: (e: PointerEvent) => boolean = () => false;
  onChange = () => {};
  onTap: (e: PointerEvent) => void = () => {};
  private moved = 0;
  private downAt = 0;
  constructor(el: HTMLElement) {
    this.el = el;
    el.style.touchAction = 'none';
    el.addEventListener('pointerdown', this.down);
    el.addEventListener('pointermove', this.move);
    el.addEventListener('pointerup', this.up);
    el.addEventListener('pointercancel', this.up);
    el.addEventListener('wheel', this.wheel, { passive: false });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  private down = (e: PointerEvent) => {
    if (this.pts.size === 0 && this.grab(e)) return;
    try {
      this.el.setPointerCapture(e.pointerId);
    } catch {
      /* ponteiro sintético */
    }
    this.pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    this.vel.az = this.vel.el = 0;
    if (this.pts.size === 1) {
      this.moved = 0;
      this.downAt = performance.now();
      this.mode = e.button === 2 || e.button === 1 || e.shiftKey ? 'pan' : 'orbit';
    } else this.mode = 'pinch';
    this.sync();
  };
  /** passa a cuidar de um dedo que estava com outra ferramenta */
  take(id: number, x: number, y: number) {
    this.pts.set(id, { x, y });
    this.moved = 9;
    this.sync();
  }
  private sync() {
    const p = [...this.pts.values()];
    if (!p.length) return;
    const x = p.reduce((a, q) => a + q.x, 0) / p.length,
      y = p.reduce((a, q) => a + q.y, 0) / p.length;
    this.last = { x, y, d: p.length > 1 ? Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) : 0 };
  }
  private move = (e: PointerEvent) => {
    const q = this.pts.get(e.pointerId);
    if (!q) return;
    q.x = e.clientX;
    q.y = e.clientY;
    const o = this.last;
    this.sync();
    const dx = this.last.x - o.x,
      dy = this.last.y - o.y;
    this.moved += Math.abs(dx) + Math.abs(dy) + Math.abs(this.last.d - o.d);
    if (this.moved < 4) return;
    if (this.mode === 'orbit') {
      const k = 0.32;
      this.to.az -= dx * k;
      this.to.el = Math.max(-89, Math.min(89, this.to.el + dy * k));
      this.vel.az = -dx * k;
      this.vel.el = dy * k;
      this.s.az = this.to.az;
      this.s.el = this.to.el;
    } else {
      this.pan(dx, dy);
      if (this.mode === 'pinch' && o.d > 0 && this.last.d > 0) this.zoom(o.d / this.last.d, this.last.x, this.last.y);
      this.s.target = [...this.to.target];
      this.s.dist = this.to.dist;
    }
    this.onChange();
  };
  private up = (e: PointerEvent) => {
    if (!this.pts.delete(e.pointerId)) return;
    if (this.pts.size) {
      this.mode = this.pts.size > 1 ? 'pinch' : 'pan';
      this.sync();
      return;
    }
    if (this.moved < 6 && performance.now() - this.downAt < 450 && e.type === 'pointerup') this.onTap(e);
    if (Math.abs(this.vel.az) + Math.abs(this.vel.el) > 0.4 && this.mode === 'orbit') {
      this.to.az += this.vel.az * 6;
      this.to.el = Math.max(-89, Math.min(89, this.to.el + this.vel.el * 5));
    }
    this.mode = '';
    this.onChange();
  };
  private wheel = (e: WheelEvent) => {
    e.preventDefault();
    if (e.ctrlKey || !e.shiftKey)
      this.zoom(Math.exp((e.deltaY * (e.deltaMode ? 24 : 1) * (e.ctrlKey ? 3 : 1)) / 900), e.clientX, e.clientY);
    else this.pan(-e.deltaX, -e.deltaY);
    this.onChange();
  };
  private axes() {
    const { az, el } = this.to,
      a = az * D,
      b = el * D,
      z = new THREE.Vector3(Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)),
      x = new THREE.Vector3(Math.cos(a), 0, -Math.sin(a)),
      y = new THREE.Vector3().crossVectors(z, x);
    return { x, y, z };
  }
  pan(dx: number, dy: number) {
    const h = this.el.clientHeight || 1,
      k = (2 * Math.tan((this.to.fov * D) / 2) * this.to.dist) / h,
      { x, y } = this.axes(),
      t = this.to.target;
    for (let i = 0; i < 3; i++) t[i] += (-x.getComponent(i) * dx + y.getComponent(i) * dy) * k;
  }
  zoom(f: number, cx?: number, cy?: number) {
    const d0 = this.to.dist,
      d1 = Math.max(0.002, Math.min(5000, d0 * f));
    if (cx !== undefined && cy !== undefined) {
      const r = this.el.getBoundingClientRect(),
        k = (2 * Math.tan((this.to.fov * D) / 2)) / r.height,
        mx = (cx - r.left - r.width / 2) * k,
        my = -(cy - r.top - r.height / 2) * k,
        { x, y } = this.axes();
      for (let i = 0; i < 3; i++) this.to.target[i] += (x.getComponent(i) * mx + y.getComponent(i) * my) * (d0 - d1);
    }
    this.to.dist = d1;
  }
  set(s: Partial<CamState>, now = false) {
    Object.assign(this.to, structuredClone(s));
    let d = (this.to.az - this.s.az) % 360;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    this.to.az = this.s.az + d;
    if (now) this.s = structuredClone(this.to);
    this.onChange();
  }
  get state(): CamState {
    return structuredClone(this.to);
  }
  /** avança a suavização; devolve true enquanto a câmera ainda se move */
  step(dt: number): boolean {
    const k = 1 - Math.exp(-dt * 14),
      a = this.s,
      b = this.to;
    let e = 0;
    for (const p of ['az', 'el', 'fov'] as const) {
      const d = b[p] - a[p];
      a[p] += d * k;
      e += Math.abs(d) / 40;
    }
    const d = b.dist / a.dist;
    a.dist *= d ** k;
    e += Math.abs(Math.log(d));
    for (let i = 0; i < 3; i++) {
      const q = b.target[i] - a.target[i];
      a.target[i] += q * k;
      e += Math.abs(q) / a.dist;
    }
    a.blur = b.blur;
    a.focus = b.focus;
    if (e < 2e-4) {
      this.s = structuredClone(b);
      return this.pts.size > 0 && this.moved > 4;
    }
    return true;
  }
  apply(aspect: number, radius: number) {
    applyCam(this.cam, this.s, aspect, radius);
  }
}
/** Posiciona uma câmera three a partir do estado orbital. Em telas em pé o campo de visão se adapta. */
export function applyCam(c: THREE.PerspectiveCamera, s: CamState, aspect: number, radius: number) {
  const a = s.az * D,
    b = s.el * D,
    t = s.target;
  c.position.set(t[0] + s.dist * Math.sin(a) * Math.cos(b), t[1] + s.dist * Math.sin(b), t[2] + s.dist * Math.cos(a) * Math.cos(b));
  c.up.set(0, 1, 0);
  c.lookAt(t[0], t[1], t[2]);
  c.fov = aspect < 1 ? (2 * Math.atan(Math.tan((s.fov * D) / 2) / Math.max(0.45, aspect)) * 180) / Math.PI : s.fov;
  c.aspect = aspect;
  const far = s.dist + radius * 14 + 1;
  c.near = Math.max(far / 40000, Math.min(s.dist * 0.05, Math.max(s.dist - radius * 3, s.dist * 0.01)));
  c.far = far;
  c.updateProjectionMatrix();
  c.updateMatrixWorld();
}
/** distância para enquadrar uma esfera */
export const frameDist = (radius: number, fov: number) => (radius / Math.sin((fov * D) / 2)) * 1.06;
/** Enquadra pontos do mundo vistos de um ângulo: devolve alvo e distância justos, com margem. */
export function frame(
  pts: ArrayLike<number>,
  az: number,
  el: number,
  fov: number,
  aspect: number,
  margin = 1.1,
  /** fração de baixo do quadro coberta por algo */ low = 0,
): { target: V3; dist: number } {
  const a = az * D,
    b = el * D,
    z = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)],
    x = [Math.cos(a), 0, -Math.sin(a)],
    y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]],
    n = pts.length / 3;
  if (!n) return { target: [0, 0, 0], dist: 3 };
  const f = aspect < 1 ? Math.atan(Math.tan((fov * D) / 2) / Math.max(0.45, aspect)) : (fov * D) / 2,
    ty = (Math.tan(f) / margin) * (1 - low),
    tx = (Math.tan(f) / margin) * aspect;
  let cx = 0,
    cy = 0,
    cz = 0,
    d = 0;
  const q = new Float64Array(3 * n);
  let z0 = Infinity,
    z1 = -Infinity;
  for (let i = 0; i < n; i++) {
    const p = [pts[3 * i], pts[3 * i + 1], pts[3 * i + 2]];
    for (let k = 0; k < 3; k++) {
      const e = k === 0 ? x : k === 1 ? y : z;
      q[3 * i + k] = p[0] * e[0] + p[1] * e[1] + p[2] * e[2];
    }
    z0 = Math.min(z0, q[3 * i + 2]);
    z1 = Math.max(z1, q[3 * i + 2]);
  }
  cz = (z0 + z1) / 2;
  // cada lado do quadro dá um plano; o ponto de vista é o cruzamento mais próximo que contém tudo
  let l = -Infinity,
    r = -Infinity,
    u = -Infinity,
    w = -Infinity;
  for (let i = 0; i < n; i++) {
    const X = q[3 * i],
      Y = q[3 * i + 1],
      Z = q[3 * i + 2];
    r = Math.max(r, X / tx + Z);
    l = Math.max(l, -X / tx + Z);
    u = Math.max(u, Y / ty + Z);
    w = Math.max(w, -Y / ty + Z);
  }
  const zx = (l + r) / 2,
    zy = (u + w) / 2,
    eye = Math.max(zx, zy);
  cx = ((r - l) / 2) * tx;
  cy = ((u - w) / 2) * ty;
  d = Math.max(1e-3, eye - cz);
  cy -= d * Math.tan(f) * low;
  return { target: [x[0] * cx + y[0] * cy + z[0] * cz, x[1] * cx + y[1] * cy + z[1] * cz, x[2] * cx + y[2] * cy + z[2] * cz], dist: d };
}
