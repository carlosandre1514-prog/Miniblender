import { type V3, type M4 } from './math.ts';
import { Mesh, triangulateCorners, weld, join, remapVerts } from './mesh.ts';
import { dissolve } from './ops.ts';
import { Rng } from './noise.ts';
import { mf } from './wasm.ts';

/** Converte para sólido do Manifold. Lança erro claro quando a malha não é fechada. */
export function toManifold(m: Mesh, nome = 'malha', idBase = 0): any {
  const M = mf(),
    { tri, face } = triangulateCorners(m),
    nT = face.length,
    triVerts = new Uint32Array(tri.length);
  for (let i = 0; i < tri.length; i++) triVerts[i] = m.C[tri[i]];
  const keys = Object.keys(m.attrs),
    numProp = 3 + keys.reduce((s, k) => s + m.attrs[k].size, 0),
    vp = new Float32Array(m.nV * numProp);
  for (let i = 0; i < m.nV; i++) {
    vp[i * numProp] = m.P[3 * i];
    vp[i * numProp + 1] = m.P[3 * i + 1];
    vp[i * numProp + 2] = m.P[3 * i + 2];
    let o = 3;
    for (const k of keys) {
      const { size, data } = m.attrs[k];
      for (let j = 0; j < size; j++) vp[i * numProp + o++] = data[i * size + j];
    }
  }
  const faceID = new Uint32Array(nT);
  for (let i = 0; i < nT; i++) faceID[i] = face[i];
  void idBase;
  const mk = (tol: number) => {
    const id = M.Manifold.reserveIDs(1),
      me = new M.Mesh({
        numProp,
        vertProperties: vp,
        triVerts,
        faceID,
        runOriginalID: new Uint32Array([id]),
        runIndex: new Uint32Array([0, triVerts.length]),
      }) as any;
    const g = tol >= 0 ? (me.merge(tol) ?? me) : me;
    return { man: new M.Manifold(g), id };
  };
  try {
    return mk(-1);
  } catch {
    try {
      return mk(0);
    } catch {
      try {
        return mk(1e-4);
      } catch (e: any) {
        const t = m.topo;
        let open = 0,
          nm = 0;
        for (let i = 0; i < t.nE; i++) {
          if (t.cnt[i] === 1) open++;
          else if (t.cnt[i] > 2) nm++;
        }
        throw new Error(
          `Booleana: a ${nome} não é um sólido fechado (${open} arestas abertas, ${nm} arestas com mais de 2 faces). Feche com fillHoles() ou dê espessura com solidify().`,
        );
      }
    }
  }
}
/** Volta para malha poligonal, recuperando grupos de face e atributos e limpando n-gons coplanares. */
export function fromManifold(man: any, src: Map<number, Mesh>, clean = true): Mesh {
  const me = man.getMesh(),
    np = me.numProp,
    n = me.vertProperties.length / np,
    P = new Float32Array(n * 3),
    first = src.values().next().value as Mesh | undefined;
  for (let i = 0; i < n; i++) {
    P[3 * i] = me.vertProperties[i * np];
    P[3 * i + 1] = me.vertProperties[i * np + 1];
    P[3 * i + 2] = me.vertProperties[i * np + 2];
  }
  const nT = me.triVerts.length / 3,
    S = new Uint32Array(nT + 1),
    G = new Uint16Array(nT),
    groups = [''];
  for (let i = 0; i <= nT; i++) S[i] = 3 * i;
  let smooth = 40;
  if (me.runIndex)
    for (let r = 0; r < me.runOriginalID.length; r++) {
      const m = src.get(me.runOriginalID[r]);
      if (!m) continue;
      smooth = Math.min(smooth, m.smooth);
      const gm = m.groups.map((g) => {
        let i = groups.indexOf(g);
        if (i < 0) {
          i = groups.length;
          groups.push(g);
        }
        return i;
      });
      for (let t = me.runIndex[r] / 3; t < me.runIndex[r + 1] / 3; t++) G[t] = gm[m.G[me.faceID[t]] ?? 0] ?? 0;
    }
  let m = new Mesh(P, S, me.triVerts.slice(), G);
  m.groups = groups;
  m.smooth = smooth;
  if (first && np > 3) {
    let o = 3;
    for (const k of Object.keys(first.attrs)) {
      const { size } = first.attrs[k],
        d = new Float32Array(n * size);
      for (let i = 0; i < n; i++) for (let j = 0; j < size; j++) d[i * size + j] = o + j < np ? me.vertProperties[i * np + o + j] : 0;
      m.attrs[k] = { size, data: d };
      o += size;
    }
  }
  if (me.mergeFromVert?.length) {
    const map = new Int32Array(n);
    for (let i = 0; i < n; i++) map[i] = i;
    for (let i = 0; i < me.mergeFromVert.length; i++) map[me.mergeFromVert[i]] = me.mergeToVert[i];
    for (let i = 0; i < n; i++) {
      let r = i;
      while (map[r] !== r) r = map[r];
      map[i] = r;
    }
    m = remapVerts(m, map);
  }
  return clean ? dissolve(m) : m;
}
/** garante os mesmos atributos em todas as peças */
function align(ms: Mesh[]): Mesh[] {
  const names = new Map<string, number>();
  for (const m of ms) for (const k in m.attrs) names.set(k, m.attrs[k].size);
  if (!names.size) return ms;
  return ms.map((m) => {
    const a: Mesh['attrs'] = {};
    for (const [k, size] of names) a[k] = m.attrs[k] ?? { size, data: new Float32Array(m.nV * size).fill(k === 'color' ? 1 : 0) };
    return m.share({ attrs: a });
  });
}
function run(op: 'union' | 'difference' | 'intersection', ms: Mesh[], clean = true): Mesh {
  ms = align(ms.filter((m) => m.nF));
  if (!ms.length) return Mesh.empty();
  const src = new Map<number, Mesh>(),
    L = ms.map((m, i) => {
      const { man, id } = toManifold(m, `peça ${i + 1}`);
      src.set(id, m);
      return man;
    });
  const r = (mf().Manifold as any)[op](L),
    out = fromManifold(r, src, clean);
  for (const x of L) x.delete();
  r.delete();
  return out;
}
export const union = (...m: Mesh[]): Mesh => run('union', m.flat() as Mesh[]);
export const subtract = (a: Mesh, ...b: Mesh[]): Mesh => run('difference', [a, ...(b.flat() as Mesh[])]);
export const intersect = (...m: Mesh[]): Mesh => run('intersection', m.flat() as Mesh[]);
/** Casco convexo de malhas e/ou pontos. */
export function hull(...x: (Mesh | V3)[]): Mesh {
  const pts: V3[] = [];
  for (const q of x.flat(1) as any[]) {
    if (q instanceof Mesh) for (let i = 0; i < q.nV; i++) pts.push(q.p(i));
    else if (Array.isArray(q)) pts.push(q as V3);
  }
  const flat = x.every((q) => typeof q === 'number') ? null : pts;
  const h = (mf().Manifold as any).hull(flat ?? pts),
    r = fromManifold(h, new Map());
  h.delete();
  return r;
}
/** Bloco lascado em volta de uma nuvem de pontos: poucas faces planas e irregulares, como pedra ou cristal bruto. */
export function facet(P: V3[], o: { cuts?: number; rough?: number; grow?: number; seed?: number } = {}): Mesh {
  if (P.length < 4) throw new Error('facet(): são necessários 4 pontos ou mais.');
  const R = new Rng(o.seed ?? 1),
    n = o.cuts ?? 30,
    k = o.rough ?? 0.5,
    lo: V3 = [Infinity, Infinity, Infinity],
    hi: V3 = [-Infinity, -Infinity, -Infinity];
  for (const p of P)
    for (let c = 0; c < 3; c++) {
      lo[c] = Math.min(lo[c], p[c]);
      hi[c] = Math.max(hi[c], p[c]);
    }
  const big = 1.5 * Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) + 1e-3;
  let m = (mf().Manifold as any).cube([big, big, big], true).translate([0, 1, 2].map((c) => (lo[c] + hi[c]) / 2));
  for (let i = 0; i < n; i++) {
    // direções espalhadas por igual na esfera, um pouco tortas
    const y = 1 - (2 * (i + 0.5)) / n,
      a = i * 2.39996 + 0.6 * R.next(),
      q = Math.sqrt(Math.max(0, 1 - y * y)),
      d0: V3 = [q * Math.cos(a) + 0.25 * (R.next() - 0.5), y + 0.2 * (R.next() - 0.5), q * Math.sin(a) + 0.25 * (R.next() - 0.5)],
      l = Math.hypot(...d0),
      d: V3 = [d0[0] / l, d0[1] / l, d0[2] / l];
    let far = -Infinity,
      near = Infinity;
    for (const p of P) {
      const h = p[0] * d[0] + p[1] * d[1] + p[2] * d[2];
      if (h > far) far = h;
      if (h < near) near = h;
    }
    // lasca: algumas faces entram mais do que as outras
    const at = far + (o.grow ?? 0) - k * 0.16 * (far - near) * R.next() ** 2,
      t = m.trimByPlane([-d[0], -d[1], -d[2]], -at);
    m.delete();
    m = t;
  }
  const r = fromManifold(m, new Map());
  m.delete();
  r.smooth = 18;
  return r;
}
/** Soma de Minkowski: engorda a peça com o formato da outra (cantos arredondados reais). */
export function minkowski(a: Mesh, b: Mesh): Mesh {
  const x = toManifold(a).man,
    y = toManifold(b).man,
    r = x.minkowskiSum(y),
    o = fromManifold(r, new Map());
  x.delete();
  y.delete();
  r.delete();
  return o;
}
export { join, weld };
export type { M4 };
