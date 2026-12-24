import { type V3, add, sub, mul, mad, dot, cross, len, dist, norm, mix, lerp, clamp } from './math.ts';
import { Mesh, Builder, type EdgeSel } from './mesh.ts';

export interface BevelOpts {
  width?: number;
  segments?: number;
  angle?: number;
  edges?: EdgeSel;
  profile?: number;
  group?: string;
  clamp?: boolean;
  convexOnly?: boolean;
}
interface Fan {
  v: number;
  cs: number[];
  open: boolean;
}

/** Chanfra/arredonda arestas. Sem `edges`, usa as que têm ângulo maior que `angle` (30°). segments 1 = chanfro, 2+ = arredondado. */
export function bevel(m: Mesh, o: BevelOpts = {}): Mesh {
  const t = m.topo,
    sel =
      o.edges !== undefined && o.edges !== null
        ? m.selEdges(o.edges)
        : m.selEdges((e) => e.angle >= (o.angle ?? 30) && !e.boundary && (!o.convexOnly || e.convex)),
    bev = new Uint8Array(t.nE);
  let any = false;
  for (const e of sel)
    if (t.cnt[e] === 2) {
      bev[e] = 1;
      any = true;
    }
  if (!any) return m;
  let s = Math.max(1, Math.round(o.segments ?? 2));
  if (s > 1 && s % 2) s++;
  const w0 = o.width ?? 0.02,
    FN = m.faceNormals(),
    { s: vs, c: vcc } = t.vc(),
    touched = new Uint8Array(m.nV);
  for (let e = 0; e < t.nE; e++) if (bev[e]) touched[t.ea[e]] = touched[t.eb[e]] = 1;
  const other = (e: number, f: number) => (t.f0[e] === f ? t.f1[e] : t.f0[e]),
    cornerAt = (f: number, v: number, eOut: number) => {
      for (let c = m.S[f]; c < m.S[f + 1]; c++) if (m.C[c] === v && t.ce[c] === eOut) return c;
      return -1;
    };
  // leques ordenados ao redor de cada vértice tocado
  const fans: Fan[] = [],
    fanOf = new Map<number, number>(),
    posOf = new Map<number, number>();
  for (let v = 0; v < m.nV; v++) {
    if (!touched[v]) continue;
    const all = Array.from(vcc.subarray(vs[v], vs[v + 1])),
      left = new Set(all);
    while (left.size) {
      let c0 = left.values().next().value as number;
      for (const c of left)
        if (t.cnt[t.ce[c]] !== 2) {
          c0 = c;
          break;
        } // começa numa borda, se houver
      const cs: number[] = [];
      let c = c0,
        open = false;
      while (c >= 0 && left.has(c)) {
        cs.push(c);
        left.delete(c);
        const ei = t.ce[t.prev(c)];
        if (t.cnt[ei] !== 2) {
          open = true;
          break;
        }
        c = cornerAt(other(ei, t.cf[c]), v, ei);
        if (c < 0) {
          open = true;
          break;
        }
      }
      const id = fans.length;
      fans.push({ v, cs, open });
      cs.forEach((q, i) => {
        fanOf.set(q, id);
        posOf.set(q, i);
      });
    }
  }
  const eo = (c: number) => t.ce[c],
    ei = (c: number) => t.ce[t.prev(c)],
    dirOut = (c: number) => norm(sub(m.p(m.C[t.next(c)]), m.p(m.C[c]))),
    dirIn = (c: number) => norm(sub(m.p(m.C[t.prev(c)]), m.p(m.C[c]))),
    nf = (c: number): V3 => {
      const f = t.cf[c];
      return [FN[4 * f], FN[4 * f + 1], FN[4 * f + 2]];
    };
  // deslocamentos em função da largura (lineares em w): calcula para w=1 e escala depois
  const epT = new Map<string, number>(),
    X = new Map<number, V3>();
  for (let fi = 0; fi < fans.length; fi++) {
    const F = fans[fi];
    if (!F.cs.some((c) => bev[eo(c)] || bev[ei(c)])) continue;
    const dem = new Map<number, number[]>();
    for (const c of F.cs) {
      const a = bev[eo(c)],
        b = bev[ei(c)],
        d1 = dirOut(c),
        d2 = dirIn(c),
        n = nf(c);
      if (a && b) {
        const n1 = cross(n, d1),
          n2 = cross(d2, n),
          k = 1 / Math.max(0.08, 1 + dot(n1, n2));
        X.set(c, mul(add(n1, n2), k));
      } else if (a || b) {
        const sn = Math.max(0.25, len(cross(d1, d2))),
          e = a ? ei(c) : eo(c),
          l = dem.get(e);
        if (l) l.push(1 / sn);
        else dem.set(e, [1 / sn]);
      }
    }
    for (const c of F.cs)
      for (const e of [eo(c), ei(c)])
        if (!bev[e]) {
          const l = dem.get(e);
          epT.set(fi + ':' + e, l ? l.reduce((x, y) => x + y, 0) / l.length : 1);
        }
  }
  let w = w0;
  if (o.clamp !== false) {
    let r = 0;
    for (let c = 0; c < m.C.length; c++) {
      const e = t.ce[c],
        a = m.C[c],
        cn = t.next(c),
        b = m.C[cn],
        L = dist(m.p(a), m.p(b));
      if (L < 1e-12) continue;
      const d = mul(sub(m.p(b), m.p(a)), 1 / L),
        use = (cc: number, dir: V3) => {
          const fi = fanOf.get(cc);
          if (fi === undefined) return 0;
          if (X.has(cc)) return Math.max(0, dot(X.get(cc)!, dir));
          if (!bev[e]) return epT.get(fi + ':' + e) ?? 0;
          const en = eo(cc) === e ? ei(cc) : eo(cc),
            k = epT.get(fi + ':' + en);
          return k === undefined ? 0 : Math.max(0, dot(mul(en === eo(cc) ? dirOut(cc) : dirIn(cc), k), dir));
        };
      r = Math.max(r, (use(c, d) + use(cn, mul(d, -1))) / L);
    }
    if (r * w > 0.96) w = 0.96 / r;
  }
  const b = new Builder(m),
    g = o.group !== undefined ? b.gid(o.group) : -1,
    epV = new Map<string, number>(),
    xV = new Map<number, number>(),
    arcs = new Map<string, number[]>(),
    prof = clamp(o.profile ?? 0.5, 0, 0.98);
  const ep = (fi: number, e: number) => {
    const k = fi + ':' + e;
    let v = epV.get(k);
    if (v === undefined) {
      const o2 = t.ea[e] === fans[fi].v ? t.eb[e] : t.ea[e],
        p = m.p(fans[fi].v),
        L = dist(p, m.p(o2)) || 1,
        u = Math.min(0.98, ((epT.get(k) ?? 1) * w) / L);
      v = b.mix([fans[fi].v, o2], [1 - u, u]);
      epV.set(k, v);
    }
    return v;
  };
  const xv = (c: number) => {
    let v = xV.get(c);
    if (v === undefined) {
      v = b.copy(m.C[c], mad(m.p(m.C[c]), X.get(c)!, w));
      xV.set(c, v);
    }
    return v;
  };
  /** pontos do canto na ordem do leque: primeiro (junto de eo) e último (junto de ei) */
  const first = (fi: number, c: number) => (bev[eo(c)] ? (bev[ei(c)] ? xv(c) : ep(fi, ei(c))) : ep(fi, eo(c))),
    last = (fi: number, c: number) => (bev[ei(c)] ? (bev[eo(c)] ? xv(c) : ep(fi, eo(c))) : ep(fi, ei(c)));
  const arcPts = (A: number, B: number, K: V3, src: number): number[] => {
    if (s === 1) return [A, B];
    const a = b.pos(A),
      q = b.pos(B),
      u = norm(sub(a, K)),
      v = norm(sub(q, K)),
      half = Math.sqrt(Math.max(0, (1 - dot(u, v)) / 2)),
      wt = half * (prof / (1 - prof)),
      L = [A];
    for (let i = 1; i < s; i++) {
      const x = i / s,
        c0 = (1 - x) ** 2,
        c1 = 2 * x * (1 - x) * wt,
        c2 = x * x,
        d = c0 + c1 + c2;
      L.push(b.copy(src, [0, 1, 2].map((j) => (c0 * a[j] + c1 * K[j] + c2 * q[j]) / d) as V3));
    }
    L.push(B);
    return L;
  };
  const proj = (v: number, e: number, A: number, B: number): V3 => {
    const p = m.p(v),
      d = norm(sub(m.p(t.ea[e] === v ? t.eb[e] : t.ea[e]), p));
    return mad(p, d, dot(sub(mix(b.pos(A), b.pos(B), 0.5), p), d));
  };
  const insert = new Map<number, number[]>(),
    polys: { loop: number[]; src: number }[] = [],
    patches: { sides: number[][]; v: number }[] = [];
  for (let fi = 0; fi < fans.length; fi++) {
    const F = fans[fi],
      n = F.cs.length;
    const B = F.cs.filter((c) => bev[ei(c)]).length + (F.open ? 0 : 0);
    if (!F.cs.some((c) => bev[eo(c)] || bev[ei(c)])) continue;
    void B;
    type Side = { kind: 'arc' | 'line'; a: number; b: number; e: number; c: number };
    const sides: Side[] = [];
    for (let i = 0; i < n; i++) {
      const c = F.cs[i];
      if (!bev[eo(c)] && !bev[ei(c)]) sides.push({ kind: 'line', a: ep(fi, eo(c)), b: ep(fi, ei(c)), e: -1, c });
      if (bev[ei(c)] && (i + 1 < n || !F.open)) {
        const d = F.cs[(i + 1) % n];
        sides.push({ kind: 'arc', a: last(fi, c), b: first(fi, d), e: ei(c), c });
      }
    }
    const A = sides.filter((x) => x.kind === 'arc');
    if (A.length === 2 && sides.length === 2 && !F.open) {
      const [p, q] = A,
        K = mix(proj(F.v, p.e, p.a, p.b), proj(F.v, q.e, q.a, q.b), 0.5),
        L = arcPts(p.a, p.b, K, F.v);
      arcs.set(fi + ':' + p.e, L);
      arcs.set(fi + ':' + q.e, L.slice().reverse());
      continue;
    }
    for (const x of A)
      arcs.set(fi + ':' + x.e, arcPts(x.a, x.b, sides.length === 2 ? proj(F.v, x.e, x.a, x.b) : proj(F.v, x.e, x.a, x.b), F.v));
    if (sides.length === 2 && A.length === 1) {
      const ln = sides.find((x) => x.kind === 'line')!;
      insert.set(ln.c, arcs.get(fi + ':' + A[0].e)!.slice(1, -1));
      continue;
    }
    if (sides.length < 3 || F.open) {
      if (F.open && sides.length >= 2) {
        const loop: number[] = [];
        for (const x of sides) loop.push(...(x.kind === 'arc' ? arcs.get(fi + ':' + x.e)! : [x.a, x.b]));
        const u = loop.filter((v, i) => v !== loop[(i + loop.length - 1) % loop.length]);
        if (u.length >= 3) polys.push({ loop: u, src: F.v });
      }
      continue;
    }
    if (s === 1) {
      polys.push({ loop: sides.map((x) => x.a), src: F.v });
      continue;
    }
    const S2 = sides.map((x) => {
      if (x.kind === 'arc') return arcs.get(fi + ':' + x.e)!;
      const L = [x.a];
      for (let i = 1; i < s; i++) L.push(b.mix([x.a, x.b], [1 - i / s, i / s]));
      L.push(x.b);
      insert.set(x.c, L.slice(1, -1).reverse());
      return L;
    });
    patches.push({ sides: S2, v: F.v });
  }
  // faces originais
  for (let f = 0; f < m.nF; f++) {
    let hit = false;
    for (let c = m.S[f]; c < m.S[f + 1]; c++) if (touched[m.C[c]]) hit = true;
    if (!hit) {
      b.keep(f);
      continue;
    }
    const L: number[] = [],
      st: number[] = [],
      uv: number[] = [];
    const put = (v: number, c: number) => {
      if (L[L.length - 1] === v) return;
      L.push(v);
      for (const [A2, O] of [
        [m.uv, uv],
        [m.st, st],
      ] as [Float32Array | null, number[]][])
        if (A2) {
          // projeta no plano do canto para manter as coordenadas
          const p = m.p(m.C[c]),
            q = sub(b.pos(v), p),
            c1 = t.next(c),
            c0 = t.prev(c),
            e1 = sub(m.p(m.C[c1]), p),
            e2 = sub(m.p(m.C[c0]), p),
            g11 = dot(e1, e1),
            g22 = dot(e2, e2),
            g12 = dot(e1, e2),
            dt = g11 * g22 - g12 * g12;
          let x = 0,
            y = 0;
          if (dt > 1e-14 * g11 * g22) {
            const r1 = dot(q, e1),
              r2 = dot(q, e2);
            x = (r1 * g22 - r2 * g12) / dt;
            y = (r2 * g11 - r1 * g12) / dt;
          }
          for (let k = 0; k < 2; k++) O.push(A2[2 * c + k] + x * (A2[2 * c1 + k] - A2[2 * c + k]) + y * (A2[2 * c0 + k] - A2[2 * c + k]));
        }
    };
    for (let c = m.S[f]; c < m.S[f + 1]; c++) {
      const fi = fanOf.get(c);
      if (fi === undefined || !fans[fi].cs.some((q) => bev[eo(q)] || bev[ei(q)])) {
        put(m.C[c], c);
        continue;
      }
      const a = last(fi, c),
        z = first(fi, c);
      if (a === z) put(a, c);
      else {
        put(a, c);
        const ins = insert.get(c);
        if (ins) for (const v of ins) put(v, c);
        put(z, c);
      }
    }
    if (L.length > 1 && L[0] === L[L.length - 1]) {
      L.pop();
      if (m.uv) uv.length -= 2;
      if (m.st) st.length -= 2;
    }
    if (L.length >= 3) b.face(L, m.G[f], uv, st);
    else b.face([L[0] ?? 0, L[0] ?? 0, L[0] ?? 0], m.G[f], [0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]);
  }
  const nw: number[] = [],
    // entre dois grupos vale o mais antigo: num corte, o chanfro fica com o material do corpo
    grp = (...F: number[]) => (g >= 0 ? g : Math.min(...F.map((f) => m.G[f]))),
    around = (v: number) => grp(...Array.from(vcc.subarray(vs[v], vs[v + 1]), (c) => m.topo.cf[c]));
  // faixas das arestas
  for (let e = 0; e < t.nE; e++) {
    if (!bev[e]) continue;
    const va = t.ea[e],
      fL = [t.f0[e], t.f1[e]].find((f) => {
        for (let c = m.S[f]; c < m.S[f + 1]; c++) if (t.ce[c] === e) return m.C[c] === va;
        return false;
      });
    const fR = fL === undefined ? -1 : other(e, fL);
    if (fL === undefined || fR < 0) continue;
    let ca = m.S[fL];
    while (t.ce[ca] !== e) ca++;
    const cb = t.next(ca),
      fa = fanOf.get(ca)!,
      fb = fanOf.get(cb)!;
    let la = arcs.get(fa + ':' + e),
      lb = arcs.get(fb + ':' + e);
    if (!la || !lb) continue;
    la = la.slice().reverse();
    /* em va o arco vem de R para L */ const lenE = dist(m.p(va), m.p(t.eb[e]));
    let u = 0;
    for (let j = 0; j < s; j++) {
      const q = [lb[j], la[j], la[j + 1], lb[j + 1]],
        d = dist(b.pos(la[j]), b.pos(la[j + 1]));
      const uq = q.filter((v, i) => v !== q[(i + 3) % 4]);
      if (uq.length >= 3) nw.push(b.face(uq, grp(fL, fR), null, uq.length === 4 ? [lenE, u, 0, u, 0, u + d, lenE, u + d] : null));
      u += d;
    }
  }
  for (const p of polys)
    nw.push(
      b.face(
        p.loop,
        around(p.src),
        null,
        p.loop.flatMap((v) => {
          const q = b.pos(v);
          return [q[0] + q[2], q[1]];
        }),
      ),
    );
  // cantos arredondados: n grades de quads projetadas na esfera que melhor encaixa
  for (const { sides, v } of patches) {
    const q = sides.length,
      h = s / 2,
      gr = around(v),
      pts = sides.flatMap((x) => x.slice(0, -1).map((i) => b.pos(i))),
      sph = fitSphere(pts),
      onS = (p: V3): V3 => (sph ? add(sph.o, mul(norm(sub(p, sph.o)), sph.r)) : p),
      mids = sides.map((x) => x[h]);
    let c: V3 = [0, 0, 0];
    for (const i of mids) c = add(c, b.pos(i));
    c = mul(c, 1 / q);
    if (!sph) {
      const nod: V3 = mul(
        sides.reduce<V3>((a, x) => add(a, b.pos(x[0])), [0, 0, 0]),
        1 / q,
      );
      c = add(c, mul(sub(c, nod), 0.35));
    }
    const C = b.copy(v, onS(c)),
      rad = mids.map((mi) => {
        const L = [mi];
        for (let i = 1; i < h; i++) L.push(b.copy(v, onS(mix(b.pos(mi), b.pos(C), i / h))));
        L.push(C);
        return L;
      });
    for (let i = 0; i < q; i++) {
      const c0 = sides[i].slice(0, h + 1),
        pr = sides[(i + q - 1) % q],
        d0 = pr.slice(h).reverse(),
        d1 = rad[i],
        c1 = rad[(i + q - 1) % q],
        G: number[][] = [];
      for (let y = 0; y <= h; y++) {
        G.push([]);
        for (let x = 0; x <= h; x++) {
          let id: number;
          if (y === 0) id = c0[x];
          else if (x === 0) id = d0[y];
          else if (x === h) id = d1[y];
          else if (y === h) id = c1[x];
          else {
            const U = x / h,
              V = y / h,
              P = (k: number) => b.pos(k);
            const a = add(mix(P(c0[x]), P(c1[x]), V), mix(P(d0[y]), P(d1[y]), U)),
              bl = mix(mix(P(c0[0]), P(c0[h]), U), mix(P(c1[0]), P(c1[h]), U), V);
            id = b.copy(v, onS(sub(a, bl)));
          }
          G[y].push(id);
        }
      }
      for (let y = 0; y < h; y++)
        for (let x = 0; x < h; x++) nw.push(b.face([G[y][x], G[y][x + 1], G[y + 1][x + 1], G[y + 1][x]], gr, null, null));
    }
  }
  const r = b.build({ bevel: nw });
  r.smooth = m.smooth;
  return r;
}
function fitSphere(P: V3[]): { o: V3; r: number } | null {
  let c: V3 = [0, 0, 0];
  for (const p of P) c = add(c, p);
  c = mul(c, 1 / P.length);
  const A = Array.from({ length: 4 }, () => new Float64Array(5));
  let sc = 0;
  for (const p of P) sc = Math.max(sc, dist(p, c));
  if (sc < 1e-12) return null;
  for (const p of P) {
    const q = mul(sub(p, c), 1 / sc),
      row = [2 * q[0], 2 * q[1], 2 * q[2], 1],
      y = dot(q, q);
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) A[i][j] += row[i] * row[j];
      A[i][4] += row[i] * y;
    }
  }
  for (let i = 0; i < 4; i++) {
    let k = i;
    for (let j = i + 1; j < 4; j++) if (Math.abs(A[j][i]) > Math.abs(A[k][i])) k = j;
    if (Math.abs(A[k][i]) < 1e-7) return null;
    [A[i], A[k]] = [A[k], A[i]];
    for (let j = 0; j < 4; j++)
      if (j !== i) {
        const f = A[j][i] / A[i][i];
        for (let l = i; l < 5; l++) A[j][l] -= f * A[i][l];
      }
  }
  const o = [0, 1, 2].map((i) => A[i][4] / A[i][i]) as V3,
    r2 = A[3][4] / A[3][3] + dot(o, o);
  if (!(r2 > 0)) return null;
  const r = Math.sqrt(r2);
  if (r > 8) return null;
  for (const p of P) if (Math.abs(dist(mul(sub(p, c), 1 / sc), o) - r) > 0.12 * r) return null;
  return { o: add(c, mul(o, sc)), r: r * sc };
}
export { lerp };
