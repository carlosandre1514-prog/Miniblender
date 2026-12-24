/**
 * Reduz malhas de quadriláteros do jeito que um artista faz: tirando anéis e tiras inteiras de arestas, do que menos
 * aparece para o que mais aparece. Tubos, tornos, caixas arredondadas e perfis continuam com linhas limpas.
 */
export interface Poly {
  P: ArrayLike<number>;
  S: ArrayLike<number>;
  C: ArrayLike<number>;
}
interface Loop {
  E: number[];
  V: number[];
}
export class Loops {
  /** triângulos agora */ tris = 0;
  /** desvio e triângulos depois de cada retirada */ steps: { cost: number; tris: number }[] = [];
  private P: ArrayLike<number>;
  private F: (number[] | null)[] = [];
  private cls: ArrayLike<number> | null;
  private ea: number[] = [];
  private eb: number[] = [];
  private f0: number[] = [];
  private f1: number[] = [];
  /** desvio acumulado dentro de cada face */ private dev: number[] = [];
  private lock: number[] = [];
  private VE: number[][];
  /** vetor-área de cada face */ private na: number[] = [];
  /** tira de cada aresta e uma aresta viva de cada tira */ private lid: Int32Array;
  private rep: number[] = [];
  private tick = 0;
  private onE: Int32Array;
  private onF: Int32Array;
  private from: number;
  /** cls: jeito de desenhar de cada face; st: coordenadas de construção por canto (a emenda delas não sai) */
  constructor(m: Poly, o: { cls?: ArrayLike<number>; st?: ArrayLike<number> | null } = {}) {
    this.P = m.P;
    this.cls = o.cls ?? null;
    const nV = m.P.length / 3,
      { ea, eb, f0, f1, dev, lock, F } = this,
      st = o.st,
      VE: number[][] = (this.VE = Array.from({ length: nV }, () => [])),
      key = new Map<number, number>(),
      sc: number[] = [];
    for (let f = 0; f + 1 < m.S.length; f++) {
      const s = m.S[f],
        e = m.S[f + 1],
        L: number[] = [];
      for (let c = s; c < e; c++) L.push(m.C[c]);
      F.push(L);
      dev.push(0);
      let x = 0,
        y = 0,
        z = 0;
      for (let c = s; c < e; c++) {
        const a = 3 * m.C[c],
          b = 3 * m.C[c + 1 < e ? c + 1 : s];
        x += (m.P[a + 1] - m.P[b + 1]) * (m.P[a + 2] + m.P[b + 2]);
        y += (m.P[a + 2] - m.P[b + 2]) * (m.P[a] + m.P[b]);
        z += (m.P[a] - m.P[b]) * (m.P[a + 1] + m.P[b + 1]);
      }
      this.na.push(x, y, z);
      this.tris += L.length - 2;
      for (let c = s; c < e; c++) {
        const d = c + 1 < e ? c + 1 : s,
          a = m.C[c],
          b = m.C[d],
          k = a < b ? a * 134217728 + b : b * 134217728 + a,
          i = key.get(k);
        if (i === undefined) {
          const n = ea.length;
          key.set(k, n);
          ea.push(a);
          eb.push(b);
          f0.push(f);
          f1.push(-1);
          lock.push(0);
          VE[a].push(n);
          VE[b].push(n);
          sc.push(c, d);
        } else if (f1[i] === -1) {
          f1[i] = f;
          if (st) {
            const [p, q] = m.C[sc[2 * i]] === a ? [sc[2 * i], sc[2 * i + 1]] : [sc[2 * i + 1], sc[2 * i]],
              z =
                Math.abs(st[2 * p] - st[2 * c]) +
                Math.abs(st[2 * p + 1] - st[2 * c + 1]) +
                Math.abs(st[2 * q] - st[2 * d]) +
                Math.abs(st[2 * q + 1] - st[2 * d + 1]);
            if (z > 1e-5) lock[i] = 1;
          }
        } else f1[i] = -2;
      }
    }
    this.from = this.tris;
    this.lid = new Int32Array(ea.length).fill(-1);
    this.onE = new Int32Array(ea.length);
    this.onF = new Int32Array(F.length);
  }
  private other(e: number, v: number) {
    return this.ea[e] === v ? this.eb[e] : this.ea[e];
  }
  private shares(a: number, b: number) {
    const { f0, f1 } = this;
    return f0[a] === f0[b] || (f1[a] >= 0 && (f1[a] === f0[b] || f1[a] === f1[b])) || (f1[b] >= 0 && f0[a] === f1[b]);
  }
  /** segue a aresta oposta em cada vértice de quatro arestas */
  private trace(e0: number): Loop | null {
    const { VE, f0, f1, ea, eb } = this;
    if (f0[e0] < 0 || f1[e0] < 0) return null;
    const E = [e0],
      V = [ea[e0], eb[e0]],
      E2: number[] = [],
      V2: number[] = [];
    for (let back = 0; back < 2; back++) {
      let e = e0,
        v = back ? ea[e0] : eb[e0];
      for (let g = 0; g < 100000; g++) {
        const L = VE[v];
        if (L.length !== 4) break;
        let nx = -1,
          n = 0;
        for (let i = 0; i < 4; i++) {
          const x = L[i];
          if (x === e) continue;
          if (f1[x] < 0) n = 9;
          else if (!this.shares(x, e)) {
            nx = x;
            n++;
          }
        }
        if (n !== 1) break;
        if (nx === e0) {
          V.pop();
          return { E, V };
        }
        e = nx;
        v = this.other(e, v);
        if (back) {
          E2.push(e);
          V2.push(v);
        } else {
          E.push(e);
          V.push(v);
        }
      }
    }
    return E2.length ? { E: [...E2.reverse(), ...E], V: [...V2.reverse(), ...V] } : { E, V };
  }
  /** distância de v ao segmento a–b */
  private gap(v: number, a: number, b: number) {
    const P = this.P,
      ax = P[3 * a],
      ay = P[3 * a + 1],
      az = P[3 * a + 2],
      dx = P[3 * b] - ax,
      dy = P[3 * b + 1] - ay,
      dz = P[3 * b + 2] - az,
      px = P[3 * v] - ax,
      py = P[3 * v + 1] - ay,
      pz = P[3 * v + 2] - az,
      l = dx * dx + dy * dy + dz * dz,
      t = l > 0 ? Math.min(1, Math.max(0, (px * dx + py * dy + pz * dz) / l)) : 0,
      x = px - dx * t,
      y = py - dy * t,
      z = pz - dz * t;
    return Math.sqrt(x * x + y * y + z * z);
  }
  /** custo de tirar a tira: maior desvio dos pontos que somem; Infinity quando não pode */
  private cost(L: Loop): number {
    const { VE, F, f0, f1, dev, lock, cls, onE, onF } = this,
      k = ++this.tick;
    for (const e of L.E) {
      if (lock[e] || f1[e] < 0) return Infinity;
      const a = f0[e],
        b = f1[e];
      if (cls && cls[a] !== cls[b]) return Infinity;
      if (onF[a] === k || onF[b] === k || a === b) return Infinity;
      onF[a] = onF[b] = k;
      onE[e] = k;
    }
    const nb = new Set<number>(),
      less = new Map<number, number>(),
      gap = new Map<number, number>();
    for (const v of L.V) {
      const Q = VE[v];
      let r = -1,
        s = -1,
        n = 0;
      for (const x of Q)
        if (onE[x] !== k) {
          if (r < 0) r = x;
          else s = x;
          n++;
        }
      if (n < 2) return Infinity;
      if (n > 2) continue;
      const a = this.other(r, v),
        b = this.other(s, v);
      if (a === b || lock[r] !== lock[s]) return Infinity;
      const z = a < b ? a * 134217728 + b : b * 134217728 + a;
      if (nb.has(z)) return Infinity;
      nb.add(z);
      for (const x of VE[a]) if (this.other(x, a) === b) return Infinity;
      // face além da ponta da tira perde um lado
      for (const f of [f0[r], f1[r]])
        if (f >= 0 && onF[f] !== k && (f === f0[s] || f === f1[s])) {
          const q = (less.get(f) ?? 0) + 1;
          less.set(f, q);
          if (F[f]!.length - q < 3) return Infinity;
        }
      gap.set(v, this.gap(v, a, b));
    }
    if (!gap.size) return Infinity;
    // a face nova herda o desvio das duas que ela junta, mais o quanto a borda andou
    let c = 0;
    for (const e of L.E) {
      const p = f0[e],
        q = f1[e],
        a = gap.get(this.ea[e]),
        b = gap.get(this.eb[e]),
        d = Math.max(dev[p], dev[q]) + Math.max(a ?? 0, b ?? 0) + this.warp(p, q, gap);
      if (F[p]!.length + F[q]!.length - 2 - (a === undefined ? 0 : 1) - (b === undefined ? 0 : 1) < 3) return Infinity;
      if (d > c) c = d;
    }
    return c;
  }
  /** empeno da face que nasce de p e q: metade da distância entre os cantos mais altos e os mais baixos */
  private warp(p: number, q: number, gone: Map<number, number>): number {
    const { P, F, na } = this,
      x = na[3 * p] + na[3 * q],
      y = na[3 * p + 1] + na[3 * q + 1],
      z = na[3 * p + 2] + na[3 * q + 2],
      l = Math.sqrt(x * x + y * y + z * z);
    if (l < 1e-20) return 0;
    let lo = Infinity,
      hi = -Infinity;
    for (let k = 0; k < 2; k++)
      for (const v of F[k ? q : p]!) {
        if (gone.has(v)) continue;
        const d = P[3 * v] * x + P[3 * v + 1] * y + P[3 * v + 2] * z;
        if (d < lo) lo = d;
        if (d > hi) hi = d;
      }
    return hi > lo ? (hi - lo) / l / 2 : 0;
  }
  private remove(L: Loop) {
    const onE = this.onE,
      k = ++this.tick,
      { VE, F, f0, f1, ea, eb, dev, na, lid, rep } = this,
      gap = new Map<number, number>(),
      drop = (v: number, e: number) => {
        const q = VE[v],
          i = q.indexOf(e);
        if (i >= 0) q.splice(i, 1);
      };
    for (const e of L.E) onE[e] = k;
    for (const v of L.V) {
      const R = VE[v].filter((x) => onE[x] !== k);
      if (R.length === 2) gap.set(v, this.gap(v, this.other(R[0], v), this.other(R[1], v)));
    }
    for (const e of L.E) {
      const p = f0[e],
        q = f1[e],
        a = ea[e],
        b = eb[e],
        A = F[p]!,
        B = F[q]!;
      // A termina em …x,y e B em …y,x: costura as duas voltas
      let i = A.indexOf(a),
        y = b;
      if (A[(i + 1) % A.length] !== b) {
        i = A.indexOf(b);
        y = a;
      }
      const j = B.indexOf(y),
        n: number[] = [];
      for (let k = 1; k <= A.length; k++) n.push(A[(i + k) % A.length]);
      for (let k = 2; k < B.length; k++) n.push(B[(j + k) % B.length]);
      this.tris += n.length - 2 - (A.length - 2) - (B.length - 2);
      F[p] = n;
      F[q] = null;
      dev[p] = Math.max(dev[p], dev[q]) + Math.max(gap.get(a) ?? 0, gap.get(b) ?? 0);
      for (let k = 0; k < 3; k++) na[3 * p + k] += na[3 * q + k];
      for (const v of B)
        for (const z of VE[v]) {
          if (f0[z] === q) f0[z] = p;
          if (f1[z] === q) f1[z] = p;
        }
      drop(a, e);
      drop(b, e);
      f0[e] = f1[e] = -9;
    }
    for (const v of L.V) {
      const R = VE[v];
      if (R.length !== 2) continue;
      const [r, s] = R,
        a = this.other(r, v),
        b = this.other(s, v),
        g = f0[r],
        h = f1[r];
      for (let k = 0; k < 2; k++) {
        const f = k ? h : g;
        if (f < 0 || (k && h === g)) continue;
        const Q = F[f]!,
          i = Q.indexOf(v);
        if (i >= 0) {
          Q.splice(i, 1);
          this.tris--;
          dev[f] = Math.max(dev[f], gap.get(v)!);
        }
      }
      drop(b, s);
      drop(a, r);
      ea[r] = a;
      eb[r] = b;
      VE[a].push(r);
      VE[b].push(r);
      VE[v] = [];
      f0[s] = f1[s] = -9;
      if (lid[s] >= 0) rep[lid[s]] = r;
      if (lid[r] >= 0) rep[lid[r]] = r;
    }
  }
  /** retira tiras até o desvio limite; guarda o caminho em steps */
  run(max: number): this {
    const { lid, rep } = this,
      // empate de desvio sai na ordem das tiras: uma sim, uma não
      rank = (c: number, id: number) => Math.round(Math.log2(c + 1e-9) * 24) + id * 1e-7,
      hk: number[] = [],
      hv: number[] = [],
      push = (k: number, v: number) => {
        let i = hk.length;
        hk.push(k);
        hv.push(v);
        while (i > 0) {
          const p = (i - 1) >> 1;
          if (hk[p] <= k) break;
          hk[i] = hk[p];
          hv[i] = hv[p];
          i = p;
        }
        hk[i] = k;
        hv[i] = v;
      },
      pop = (): [number, number] => {
        const k0 = hk[0],
          v0 = hv[0],
          k = hk.pop()!,
          v = hv.pop()!;
        if (hk.length) {
          let i = 0;
          for (;;) {
            let c = 2 * i + 1;
            if (c >= hk.length) break;
            if (c + 1 < hk.length && hk[c + 1] < hk[c]) c++;
            if (hk[c] >= k) break;
            hk[i] = hk[c];
            hv[i] = hv[c];
            i = c;
          }
          hk[i] = k;
          hv[i] = v;
        }
        return [k0, v0];
      };
    for (let e = 0; e < this.ea.length; e++) {
      if (lid[e] >= 0) continue;
      const L = this.trace(e);
      if (!L) continue;
      const id = rep.length;
      rep.push(e);
      for (const x of L.E) lid[x] = id;
      const c = this.cost(L);
      if (c <= max) push(rank(c, id), id);
    }
    let top = 0;
    while (hk.length) {
      const [k, id] = pop(),
        L = this.trace(rep[id]);
      if (!L) continue;
      const c = this.cost(L);
      if (c > max) continue;
      const n = rank(c, id);
      if (n > k + 1e-9) {
        push(n, id);
        continue;
      }
      this.remove(L);
      if (c > top) top = c;
      this.steps.push({ cost: top, tris: this.tris });
    }
    return this;
  }
  /** triângulos restantes se o desvio aceito for e */
  at(e: number): number {
    let a = 0,
      b = this.steps.length;
    while (a < b) {
      const m = (a + b) >> 1;
      if (this.steps[m].cost <= e) a = m + 1;
      else b = m;
    }
    return a ? this.steps[a - 1].tris : this.from;
  }
  /** faces que sobraram, com a face de origem de cada uma */
  faces(): { loop: number[]; from: number }[] {
    const o: { loop: number[]; from: number }[] = [];
    this.F.forEach((L, f) => L && L.length > 2 && o.push({ loop: L, from: f }));
    return o;
  }
}
