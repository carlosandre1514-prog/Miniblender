import { type V2, TAU, DEG, clamp } from './math.ts';
import { mf } from './wasm.ts';
import { smooth2 } from './curve.ts';

const area2 = (l: V2[]) => {
  let a = 0;
  for (let i = 0; i < l.length; i++) {
    const p = l[i],
      q = l[(i + 1) % l.length];
    a += p[0] * q[1] - p[1] * q[0];
  }
  return a / 2;
};

/** Forma 2D fechada (com furos). Contornos externos anti-horários, furos horários. Unidades em metros. */
export class Shape {
  loops: V2[][];
  constructor(loops: V2[][]) {
    this.loops = loops;
  }
  static of(x: Shape | V2[] | V2[][]): Shape {
    if (x instanceof Shape) return x;
    if (typeof (x as any)[0]?.[0] === 'number') {
      const l = (x as V2[]).slice();
      return new Shape([area2(l) < 0 ? l.reverse() : l]);
    }
    return new Shape(x as V2[][]);
  }
  private cs() {
    return new (mf().CrossSection)(this.loops as any);
  }
  private static back(c: any): Shape {
    const p = c.toPolygons() as V2[][];
    c.delete();
    return new Shape(p.map((l) => l.map((q) => [q[0], q[1]] as V2)));
  }
  private op(o: Shape | V2[], k: 'add' | 'subtract' | 'intersect'): Shape {
    const a = this.cs(),
      b = Shape.of(o).cs(),
      r = a[k](b);
    a.delete();
    b.delete();
    return Shape.back(r);
  }
  union(...o: (Shape | V2[])[]) {
    return o.reduce<Shape>((a, b) => a.op(b, 'add'), this);
  }
  subtract(...o: (Shape | V2[])[]) {
    return o.reduce<Shape>((a, b) => a.op(b, 'subtract'), this);
  }
  intersect(...o: (Shape | V2[])[]) {
    return o.reduce<Shape>((a, b) => a.op(b, 'intersect'), this);
  }
  /** positivo engorda, negativo encolhe */
  offset(d: number, join: 'round' | 'miter' | 'square' = 'round', segs = 32) {
    const a = this.cs(),
      r = a.offset(d, (join[0].toUpperCase() + join.slice(1)) as any, 4, segs);
    a.delete();
    return Shape.back(r);
  }
  /** arredonda cantos internos e externos */
  round(r: number, segs = 32) {
    return this.offset(-r, 'miter')
      .offset(2 * r, 'round', segs)
      .offset(-r, 'round', segs);
  }
  /** contorno vazado com a espessura dada */
  outline(t: number) {
    return this.offset(t / 2).subtract(this.offset(-t / 2));
  }
  map(fn: (p: V2) => V2): Shape {
    const s = new Shape(this.loops.map((l) => l.map(fn)));
    return s;
  }
  move(x: number, y: number) {
    return this.map((p) => [p[0] + x, p[1] + y]);
  }
  scale(x: number, y = x) {
    const s = this.map((p) => [p[0] * x, p[1] * y]);
    return x * y < 0 ? new Shape(s.loops.map((l) => l.reverse())) : s;
  }
  rotate(deg: number) {
    const c = Math.cos(deg * DEG),
      s = Math.sin(deg * DEG);
    return this.map((p) => [p[0] * c - p[1] * s, p[0] * s + p[1] * c]);
  }
  mirror(axis: 'x' | 'y' = 'x') {
    return axis === 'x' ? this.scale(-1, 1) : this.scale(1, -1);
  }
  /** cópias em círculo (união) */
  radial(n: number) {
    let r: Shape = this;
    const L: V2[][] = [];
    for (let i = 0; i < n; i++) L.push(...this.rotate((360 / n) * i).loops);
    r = new Shape(L);
    const c = r.cs();
    return Shape.back(c);
  }
  smooth(per = 6) {
    return new Shape(this.loops.map((l) => smooth2(l, per, true)));
  }
  /** redistribui os pontos do contorno em n partes iguais */
  resample(n: number) {
    return new Shape(this.loops.map((l) => resampleLoop(l, n)));
  }
  get outer(): V2[] {
    let b = this.loops[0],
      a = -Infinity;
    for (const l of this.loops) {
      const x = area2(l);
      if (x > a) {
        a = x;
        b = l;
      }
    }
    return b;
  }
  area() {
    return this.loops.reduce((s, l) => s + area2(l), 0);
  }
  bounds() {
    let a = [Infinity, Infinity],
      b = [-Infinity, -Infinity];
    for (const l of this.loops)
      for (const p of l)
        for (let k = 0; k < 2; k++) {
          a[k] = Math.min(a[k], p[k]);
          b[k] = Math.max(b[k], p[k]);
        }
    return { min: a as V2, max: b as V2, size: [b[0] - a[0], b[1] - a[1]] as V2 };
  }
  center() {
    const b = this.bounds();
    return this.move(-(b.min[0] + b.max[0]) / 2, -(b.min[1] + b.max[1]) / 2);
  }
}
export function resampleLoop(l: V2[], n: number): V2[] {
  const m = l.length,
    L = [0];
  for (let i = 0; i < m; i++) {
    const p = l[i],
      q = l[(i + 1) % m];
    L.push(L[i] + Math.hypot(q[0] - p[0], q[1] - p[1]));
  }
  const o: V2[] = [];
  let j = 0;
  for (let i = 0; i < n; i++) {
    const s = (i / n) * L[m];
    while (j < m - 1 && L[j + 1] < s) j++;
    const u = (s - L[j]) / (L[j + 1] - L[j] || 1),
      p = l[j],
      q = l[(j + 1) % m];
    o.push([p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]);
  }
  return o;
}
export const rect = (w = 1, h = w, r = 0, segs = 6): Shape => {
  const x = w / 2,
    y = h / 2;
  r = Math.min(r, x, y);
  if (r <= 1e-9)
    return new Shape([
      [
        [-x, -y],
        [x, -y],
        [x, y],
        [-x, y],
      ],
    ]);
  const p: V2[] = [],
    c: V2[] = [
      [x - r, -y + r],
      [x - r, y - r],
      [-x + r, y - r],
      [-x + r, -y + r],
    ];
  for (let k = 0; k < 4; k++)
    for (let i = 0; i <= segs; i++) {
      const a = (-90 + k * 90 + (90 * i) / segs) * DEG;
      p.push([c[k][0] + Math.cos(a) * r, c[k][1] + Math.sin(a) * r]);
    }
  return new Shape([p]);
};
export const circle = (r = 0.5, segs = 32): Shape =>
  new Shape([Array.from({ length: segs }, (_, i) => [Math.cos((i / segs) * TAU) * r, Math.sin((i / segs) * TAU) * r] as V2)]);
/** elipse; exp > 2 deixa mais quadrada (superelipse), < 2 mais losango */
export const ellipse = (rx = 0.5, ry = 0.3, exp = 2, segs = 32): Shape =>
  new Shape([
    Array.from({ length: segs }, (_, i) => {
      const a = (i / segs) * TAU,
        c = Math.cos(a),
        s = Math.sin(a),
        e = 2 / exp;
      return [Math.sign(c) * Math.abs(c) ** e * rx, Math.sign(s) * Math.abs(s) ** e * ry] as V2;
    }),
  ]);
export const ngon = (n = 6, r = 0.5, rot = 0): Shape => circle(r, n).rotate(rot);
export const star = (n = 5, r = 0.5, inner = 0.45): Shape =>
  new Shape([
    Array.from({ length: n * 2 }, (_, i) => {
      const a = (i / (n * 2)) * TAU + Math.PI / 2,
        q = i % 2 ? r * inner : r;
      return [Math.cos(a) * q, Math.sin(a) * q] as V2;
    }),
  ]);
/** engrenagem: dentes trapezoidais */
export const gear = (o: { teeth?: number; radius?: number; depth?: number; hole?: number; width?: number } = {}): Shape => {
  const { teeth = 16, radius = 0.5, depth = radius * 0.16, hole = 0, width = 0.5 } = o,
    p: V2[] = [],
    st = TAU / teeth,
    ri = radius - depth;
  for (let i = 0; i < teeth; i++) {
    const a = i * st,
      w = st * width;
    for (const [d, r] of [
      [-w * 0.62, ri],
      [-w * 0.34, radius],
      [w * 0.34, radius],
      [w * 0.62, ri],
    ] as V2[])
      p.push([Math.cos(a + d) * r, Math.sin(a + d) * r]);
  }
  const s = new Shape([p]);
  return hole > 0 ? new Shape([p, circle(hole, 48).loops[0].slice().reverse()]) : s;
};
/** Lê o atributo d de um <path> SVG (M L H V C S Q T A Z, abs./rel.). O Y do SVG aponta para baixo, então é invertido. */
export function svgPath(d: string, o: { scale?: number; segs?: number; center?: boolean } = {}): Shape {
  const { scale = 1, segs = 10 } = o,
    tk = d.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi) ?? [],
    loops: V2[][] = [];
  let i = 0,
    x = 0,
    y = 0,
    sx = 0,
    sy = 0,
    cmd = '',
    px = 0,
    py = 0,
    cur: V2[] = [];
  const num = () => +tk[i++],
    P = (a: number, b: number) => {
      cur.push([a * scale, -b * scale]);
      x = a;
      y = b;
    };
  const flush = () => {
    if (cur.length > 1) {
      const a = cur[0],
        b = cur[cur.length - 1];
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-9) cur.pop();
    }
    if (cur.length > 2) loops.push(cur);
    cur = [];
  };
  const cub = (x1: number, y1: number, x2: number, y2: number, x3: number, y3: number) => {
    const x0 = x,
      y0 = y;
    for (let k = 1; k <= segs; k++) {
      const t = k / segs,
        w = 1 - t;
      P(
        w ** 3 * x0 + 3 * w * w * t * x1 + 3 * w * t * t * x2 + t ** 3 * x3,
        w ** 3 * y0 + 3 * w * w * t * y1 + 3 * w * t * t * y2 + t ** 3 * y3,
      );
    }
    px = x2;
    py = y2;
  };
  while (i < tk.length) {
    if (/[a-z]/i.test(tk[i])) cmd = tk[i++];
    const r = cmd === cmd.toLowerCase(),
      ox = r ? x : 0,
      oy = r ? y : 0,
      C = cmd.toUpperCase();
    if (C === 'M') {
      flush();
      const a = ox + num(),
        b = oy + num();
      P(a, b);
      sx = a;
      sy = b;
      cmd = r ? 'l' : 'L';
    } else if (C === 'L') P(ox + num(), oy + num());
    else if (C === 'H') P(ox + num(), y);
    else if (C === 'V') P(x, oy + num());
    else if (C === 'C') cub(ox + num(), oy + num(), ox + num(), oy + num(), ox + num(), oy + num());
    else if (C === 'S') {
      const a = 2 * x - px,
        b = 2 * y - py;
      cub(a, b, ox + num(), oy + num(), ox + num(), oy + num());
    } else if (C === 'Q' || C === 'T') {
      let qx: number, qy: number;
      if (C === 'Q') {
        qx = ox + num();
        qy = oy + num();
      } else {
        qx = 2 * x - px;
        qy = 2 * y - py;
      }
      const ex = ox + num(),
        ey = oy + num(),
        x0 = x,
        y0 = y;
      cub(x0 + (2 / 3) * (qx - x0), y0 + (2 / 3) * (qy - y0), ex + (2 / 3) * (qx - ex), ey + (2 / 3) * (qy - ey), ex, ey);
      px = qx;
      py = qy;
    } else if (C === 'A') {
      let rx = Math.abs(num()),
        ry = Math.abs(num());
      const ph = num() * DEG,
        la = num(),
        sw = num(),
        ex = ox + num(),
        ey = oy + num(),
        c = Math.cos(ph),
        s = Math.sin(ph),
        dx = (x - ex) / 2,
        dy = (y - ey) / 2,
        x1 = c * dx + s * dy,
        y1 = -s * dx + c * dy,
        lam = x1 ** 2 / rx ** 2 + y1 ** 2 / ry ** 2;
      if (lam > 1) {
        rx *= Math.sqrt(lam);
        ry *= Math.sqrt(lam);
      }
      const q =
          Math.sqrt(
            Math.max(0, (rx * rx * ry * ry - rx * rx * y1 * y1 - ry * ry * x1 * x1) / (rx * rx * y1 * y1 + ry * ry * x1 * x1 || 1)),
          ) * (la === sw ? -1 : 1),
        cx1 = (q * rx * y1) / ry,
        cy1 = (-q * ry * x1) / rx,
        cx = c * cx1 - s * cy1 + (x + ex) / 2,
        cy = s * cx1 + c * cy1 + (y + ey) / 2;
      const a0 = Math.atan2((y1 - cy1) / ry, (x1 - cx1) / rx);
      let da = Math.atan2((-y1 - cy1) / ry, (-x1 - cx1) / rx) - a0;
      if (sw && da < 0) da += TAU;
      if (!sw && da > 0) da -= TAU;
      const n = Math.max(2, Math.ceil((Math.abs(da) / TAU) * segs * 4));
      for (let k = 1; k <= n; k++) {
        const a = a0 + (da * k) / n,
          u = rx * Math.cos(a),
          v = ry * Math.sin(a);
        P(c * u - s * v + cx, s * u + c * v + cy);
      }
    } else if (C === 'Z') {
      x = sx;
      y = sy;
      flush();
      cur = [];
      if (i < tk.length && !/[a-z]/i.test(tk[i])) i++;
      else cmd = 'M';
      if (i < tk.length && /[a-ln-y]/i.test(tk[i]) && !/m/i.test(tk[i])) cur.push([x * scale, -y * scale]);
    } else throw new Error(`Comando SVG não suportado: ${cmd}`);
    if (C !== 'C' && C !== 'S' && C !== 'Q' && C !== 'T') {
      px = x;
      py = y;
    }
  }
  flush();
  if (!loops.length) throw new Error('svgPath(): o caminho não tem nenhum contorno fechado.');
  const c = (mf().CrossSection as any).evenOdd(loops),
    pol = c.toPolygons() as V2[][];
  c.delete();
  const s = new Shape(pol.map((l) => l.map((q) => [q[0], q[1]] as V2)));
  return o.center === false ? s : s.center();
}
export { area2, clamp };
