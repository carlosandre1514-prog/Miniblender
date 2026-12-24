/** Métodos encadeáveis nas malhas: box().bevel({width:.01}).move(0,1,0). Cada um devolve uma malha nova. */
import {
  type ColorIn,
  type M4,
  type V3,
  DEG,
  alignY,
  mmul,
  rotationAxis,
  rotationEuler,
  scaling,
  srgb,
  translation,
} from '../kernel/math.ts';
import {
  type EdgeSel,
  type FaceInfo,
  type FaceSel,
  Mesh,
  type VertSel,
  flipFaces,
  join,
  separate,
  triangulate,
  weld,
} from '../kernel/mesh.ts';
import * as O from '../kernel/ops.ts';
import { bevel, type BevelOpts } from '../kernel/bevel.ts';
import * as X from '../kernel/csg.ts';
import { type InstOpts, type Spot, instance, scatter, shrinkwrap } from '../kernel/bvh.ts';
import * as D from '../kernel/detail.ts';
import { cloth } from '../kernel/cloth.ts';
import { sculpt } from '../kernel/sculpt.ts';
import type { Shape } from '../kernel/shape2d.ts';
import type { CPt, Curve } from '../kernel/curve.ts';

type Tail<F> = F extends (m: Mesh, ...a: infer A) => infer R ? (...a: A) => R : never;
type Pin = { x?: 'min' | 'center' | 'max' | false; y?: 'min' | 'center' | 'max' | false; z?: 'min' | 'center' | 'max' | false };
type VInfo = { i: number; x: number; y: number; z: number; nx: number; ny: number; nz: number };

declare module '../kernel/mesh.ts' {
  interface Mesh {
    move(x: number | V3, y?: number, z?: number): Mesh;
    rotate(x: number | V3, y?: number, z?: number): Mesh;
    rotateAxis(axis: V3, deg: number, center?: V3): Mesh;
    scale(x: number | V3, y?: number, z?: number): Mesh;
    align(dir: V3, at?: V3): Mesh;
    center(o?: Pin): Mesh;
    ground(): Mesh;
    fit(size: number | V3): Mesh;
    extrude: Tail<typeof O.extrude>;
    inset: Tail<typeof O.inset>;
    delete: Tail<typeof O.deleteFaces>;
    keep: Tail<typeof O.keepFaces>;
    poke: Tail<typeof O.poke>;
    fillHoles: Tail<typeof O.fillHoles>;
    bridge: Tail<typeof O.bridge>;
    cut: Tail<typeof O.cut>;
    clip: Tail<typeof O.clip>;
    region: Tail<typeof O.region>;
    cloth: Tail<typeof cloth>;
    loopCut: Tail<typeof O.loopCut>;
    subdivide: Tail<typeof O.subdivide>;
    sharpen(sel: EdgeSel, value?: number): Mesh;
    mirror: Tail<typeof O.mirror>;
    array: Tail<typeof O.array>;
    radial: Tail<typeof O.radial>;
    solidify: Tail<typeof O.solidify>;
    extend: Tail<typeof O.extend>;
    warp: Tail<typeof O.warp>;
    displace: Tail<typeof O.displace>;
    relax: Tail<typeof O.smoothVerts>;
    soft: Tail<typeof O.soft>;
    /** pontos por igual: divide só as arestas mais longas que edge, sem mudar a forma */ refine: Tail<typeof O.refine>;
    /** traços de pincel: argila, inflar, alisar, vincar, achatar, juntar, puxar */ sculpt: Tail<typeof sculpt>;
    bend: Tail<typeof O.bend>;
    twist: Tail<typeof O.twist>;
    taper: Tail<typeof O.taper>;
    lattice: Tail<typeof O.lattice>;
    spherify: Tail<typeof O.spherify>;
    toQuads: Tail<typeof O.trisToQuads>;
    dissolve: Tail<typeof O.dissolve>;
    fixNormals: Tail<typeof O.fixNormals>;
    dropSmall: Tail<typeof O.dropSmall>;
    wireframe: Tail<typeof O.wireframe>;
    bevel(o?: BevelOpts | number): Mesh;
    union(...m: Mesh[]): Mesh;
    subtract(...m: Mesh[]): Mesh;
    intersect(...m: Mesh[]): Mesh;
    join(...m: Mesh[]): Mesh;
    shrinkwrap: Tail<typeof shrinkwrap>;
    scatter: Tail<typeof scatter>;
    instance(spots: (Spot | V3)[], o?: InstOpts): Mesh;
    carve(c: Curve | CPt[] | (Curve | CPt[])[], o?: D.CarveOpts): Mesh;
    emboss(s: Shape, o: Parameters<typeof D.emboss>[2]): Mesh;
    remesh: Tail<typeof D.remesh>;
    decimate: Tail<typeof D.decimate>;
    weld: Tail<typeof weld>;
    flip: Tail<typeof flipFaces>;
    triangulate(): Mesh;
    separate(): Mesh[];
    /** ângulo (graus) acima do qual a aresta aparece viva */
    shade(angle: number): Mesh;
    /** cor por vértice: cor única ou função (v)=>cor|null */
    color(c: ColorIn | ((v: VInfo) => ColorIn | null), sel?: VertSel): Mesh;
    /** máscara por vértice 0..1, usada nos materiais */
    mask(name: string, fn: (v: VInfo) => number): Mesh;
    /** renomeia grupos: {antigo:novo} */
    regroup(map: Record<string, string> | ((f: FaceInfo) => string)): Mesh;
  }
}
const v3 = (x: number | V3, y = 0, z = 0): V3 => (Array.isArray(x) ? x : [x, y, z]),
  P = Mesh.prototype as any,
  def = (o: Record<string, Function>) => {
    for (const k in o) Object.defineProperty(P, k, { value: o[k], writable: true, configurable: true, enumerable: false });
  };
const tail = (f: Function) =>
  function (this: Mesh, ...a: any[]) {
    return f(this, ...a);
  };
const need = (p: V3, w: string) => {
  for (const q of p) if (!Number.isFinite(q)) throw new Error(`${w}: esperava números, recebi ${JSON.stringify(p)}.`);
  return p;
};
def({
  move(this: Mesh, x: any, y = 0, z = 0) {
    return this.transform(translation(need(v3(x, y, z), 'move')));
  },
  rotate(this: Mesh, x: any, y = 0, z = 0) {
    return this.transform(rotationEuler(need(v3(x, y, z), 'rotate')));
  },
  rotateAxis(this: Mesh, ax: V3, deg: number, c?: V3) {
    const R = rotationAxis(ax, deg * DEG);
    return this.transform(c ? mmul(translation(c), mmul(R, translation([-c[0], -c[1], -c[2]]))) : R);
  },
  scale(this: Mesh, x: any, y?: number, z?: number) {
    return this.transform(scaling(need(Array.isArray(x) ? (x as V3) : [x, y ?? x, z ?? x], 'scale')));
  },
  align(this: Mesh, dir: V3, at: V3 = [0, 0, 0]) {
    return this.transform(alignY(dir, at));
  },
  center(this: Mesh, o: Pin = {}) {
    const b = this.bounds(),
      t: V3 = [0, 0, 0];
    (['x', 'y', 'z'] as const).forEach((k, i) => {
      const w = o[k] ?? 'center';
      if (w) t[i] = -(w === 'min' ? b.min[i] : w === 'max' ? b.max[i] : b.center[i]);
    });
    return this.transform(translation(t));
  },
  ground(this: Mesh) {
    return this.transform(translation([0, -this.bounds().min[1], 0]));
  },
  fit(this: Mesh, s: number | V3) {
    const b = this.bounds().size;
    return this.transform(
      scaling(Array.isArray(s) ? (s.map((q, i) => q / (b[i] || 1)) as V3) : (Array(3).fill(s / (Math.max(...b) || 1)) as any)),
    );
  },
  extrude: tail(O.extrude),
  inset: tail(O.inset),
  delete: tail(O.deleteFaces),
  keep: tail(O.keepFaces),
  poke: tail(O.poke),
  fillHoles: tail(O.fillHoles),
  bridge: tail(O.bridge),
  cut: tail(O.cut),
  clip: tail(O.clip),
  region: tail(O.region),
  cloth: tail(cloth),
  loopCut: tail(O.loopCut),
  subdivide: tail(O.subdivide),
  sharpen: tail(O.crease),
  mirror: tail(O.mirror),
  array: tail(O.array),
  radial: tail(O.radial),
  solidify: tail(O.solidify),
  extend: tail(O.extend),
  warp: tail(O.warp),
  displace: tail(O.displace),
  relax: tail(O.smoothVerts),
  soft: tail(O.soft),
  refine: tail(O.refine),
  sculpt: tail(sculpt),
  bend: tail(O.bend),
  twist: tail(O.twist),
  taper: tail(O.taper),
  lattice: tail(O.lattice),
  spherify: tail(O.spherify),
  toQuads: tail(O.trisToQuads),
  dissolve: tail(O.dissolve),
  fixNormals: tail(O.fixNormals),
  dropSmall: tail(O.dropSmall),
  wireframe: tail(O.wireframe),
  bevel(this: Mesh, o: any = {}) {
    return bevel(this, typeof o === 'number' ? { width: o } : o);
  },
  union(this: Mesh, ...m: Mesh[]) {
    return X.union(this, ...m);
  },
  subtract(this: Mesh, ...m: Mesh[]) {
    return X.subtract(this, ...m);
  },
  intersect(this: Mesh, ...m: Mesh[]) {
    return X.intersect(this, ...m);
  },
  join(this: Mesh, ...m: Mesh[]) {
    return join([this, ...(m.flat() as Mesh[])]);
  },
  shrinkwrap: tail(shrinkwrap),
  scatter: tail(scatter),
  instance: tail(instance),
  carve: tail(D.carve),
  emboss: tail(D.emboss),
  remesh: tail(D.remesh),
  decimate: tail(D.decimate),
  weld: tail(weld),
  flip: tail(flipFaces),
  triangulate: tail(triangulate),
  separate: tail(separate),
  shade(this: Mesh, a: number) {
    return this.share({ smooth: a });
  },
  color(this: Mesh, c: any, sel?: VertSel) {
    const f = typeof c === 'function' ? c : () => c,
      S = sel ? new Set(this.selVerts(sel)) : null,
      had = !!this.attrs.color;
    return this.attr('color', 3, (v, old) => {
      const q = !S || S.has(v.i) ? f(v) : null;
      return q === null || q === undefined ? (had ? old : [1, 1, 1]) : srgb(q);
    });
  },
  mask(this: Mesh, n: string, fn: any) {
    if (!/^[a-z]\w*$/i.test(n)) throw new Error(`mask(): nome "${n}" inválido (use letras e números).`);
    return this.attr(n, 1, (v) => fn(v));
  },
  regroup(this: Mesh, m: any) {
    if (typeof m !== 'function') {
      const g = this.groups.map((q) => m[q] ?? q),
        u = [...new Set(g)],
        ix = g.map((q) => u.indexOf(q));
      return this.share({ groups: u, G: this.G.map((q) => ix[q]), last: this.last });
    }
    const u = this.groups.slice(),
      G = this.G.slice();
    for (let f = 0; f < this.nF; f++) {
      const n = m(this.faceInfo(f));
      let i = u.indexOf(n);
      if (i < 0) {
        i = u.length;
        u.push(n);
      }
      G[f] = i;
    }
    return this.share({ G, groups: u, last: this.last });
  },
});
export { Mesh, type M4 };
