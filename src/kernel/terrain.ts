/** Terreno de mapa: relevo com erosão, caminhos, rios, platôs para construir e pontos para espalhar coisas. */
import { type V3, clamp, lerp, norm } from './math.ts';
import { Mesh } from './mesh.ts';
import { Rng, fbm, noise3, ridged } from './noise.ts';
import type { Spot } from './bvh.ts';

export type LandKind = 'hills' | 'mountain' | 'island' | 'valley' | 'canyon' | 'dunes' | 'flat';
export interface TerrainOpts {
  /** metros: lado, ou [x, z] */ size?: number | [number, number];
  /** quadrados no lado maior */ res?: number;
  kind?: LandKind;
  /** metros entre o ponto mais baixo e o mais alto */ height?: number;
  seed?: number;
  /** tamanho das formas: 2 = morros duas vezes mais largos */ scale?: number;
  /** marcas de chuva 0..1 */ erosion?: number;
  /** relevo próprio, em metros; entra no lugar do tipo pronto */ fn?: (x: number, z: number) => number;
}
export type P2 = [number, number];
export interface LandSpots {
  seed?: number;
  /** distância mínima entre pontos, em metros */ dist?: number;
  /** inclinação aceita, em graus */ slope?: [number, number];
  /** altura aceita, em metros */ height?: [number, number];
  /** distância mínima de caminhos e água, em metros */ avoid?: number;
  /** só perto de: 'path', 'water' ou 'cliff' */ near?: 'path' | 'water' | 'cliff';
  /** quanto é perto, em metros */ reach?: number;
  /** 0..1 em cada lugar: agrupa ou abre clareiras */ density?: (x: number, z: number, y: number) => number;
  /** círculos proibidos [x, z, raio] */ clear?: [number, number, number][];
  /** só dentro do círculo [x, z, raio] */ area?: [number, number, number];
  /** afasta das bordas do mapa */ margin?: number;
}
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const PRE: Record<LandKind, { h: number; e: number }> = {
  hills: { h: 5, e: 0.35 },
  mountain: { h: 26, e: 0.8 },
  island: { h: 9, e: 0.5 },
  valley: { h: 14, e: 0.6 },
  canyon: { h: 14, e: 0.35 },
  dunes: { h: 4, e: 0 },
  flat: { h: 0.8, e: 0.1 },
};
/** linha suave passando pelos pontos, com um ponto a cada `step` metros */
function line(pts: P2[], step: number): P2[] {
  const o: P2[] = [pts[0]];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[Math.max(0, i - 1)],
      b = pts[i],
      c = pts[i + 1],
      d = pts[Math.min(pts.length - 1, i + 2)],
      n = Math.max(1, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
    for (let k = 1; k <= n; k++) {
      const t = k / n,
        t2 = t * t,
        t3 = t2 * t;
      o.push(
        [0, 1].map(
          (x) =>
            0.5 * (2 * b[x] + (c[x] - a[x]) * t + (2 * a[x] - 5 * b[x] + 4 * c[x] - d[x]) * t2 + (3 * b[x] - a[x] - 3 * c[x] + d[x]) * t3),
        ) as P2,
      );
    }
  }
  return o;
}
export class Terrain {
  /** lados em metros */ w: number;
  d: number;
  /** vértices em cada lado */ nx: number;
  nz: number;
  dx: number;
  dz: number;
  /** alturas */ H: Float32Array;
  /** 0..1: chão batido */ road: Float32Array;
  /** altura da água em cada ponto; NaN onde não há */ level: Float32Array;
  /** 0..1: por onde a chuva escorre */ flow: Float32Array;
  /** 0..1: marca livre, pintada com .paint() */ mark: Float32Array;
  seed: number;
  /** linhas dos caminhos e rios, já no relevo */ lines: { kind: 'path' | 'river'; width: number; p: V3[] }[] = [];
  private rd: Float32Array | null = null;
  private wd: Float32Array | null = null;
  constructor(o: TerrainOpts = {}) {
    const s = o.size ?? 60;
    [this.w, this.d] = typeof s === 'number' ? [s, s] : s;
    const res = Math.max(8, Math.min(700, Math.round(o.res ?? 140))),
      big = Math.max(this.w, this.d);
    this.nx = Math.max(8, Math.round((res * this.w) / big)) + 1;
    this.nz = Math.max(8, Math.round((res * this.d) / big)) + 1;
    this.dx = this.w / (this.nx - 1);
    this.dz = this.d / (this.nz - 1);
    const n = this.nx * this.nz,
      kind = o.kind ?? 'hills',
      K = PRE[kind];
    if (!K) throw new Error(`terrain(): kind "${kind}" não existe. Use: ${Object.keys(PRE).join(', ')}.`);
    this.H = new Float32Array(n);
    this.road = new Float32Array(n);
    this.level = new Float32Array(n).fill(NaN);
    this.flow = new Float32Array(n);
    this.mark = new Float32Array(n);
    this.seed = o.seed ?? 1;
    const h = o.height ?? K.h,
      q = 1 / (big * 0.42 * (o.scale ?? 1)),
      sd = this.seed * 17.31,
      F = o.fn ?? ((x: number, z: number) => h * shape(kind, x, z, q, sd, this.w, this.d));
    this.each((x, z, i) => (this.H[i] = F(x, z)));
    const e = o.erosion ?? (o.fn ? 0 : K.e);
    if (e > 0) this.erode(e);
  }
  private each(f: (x: number, z: number, i: number) => void) {
    for (let j = 0; j < this.nz; j++)
      for (let i = 0; i < this.nx; i++) f(i * this.dx - this.w / 2, j * this.dz - this.d / 2, j * this.nx + i);
  }
  private grid(A: Float32Array, x: number, z: number) {
    const u = clamp((x + this.w / 2) / this.dx, 0, this.nx - 1.0001),
      v = clamp((z + this.d / 2) / this.dz, 0, this.nz - 1.0001),
      i = u | 0,
      j = v | 0,
      a = u - i,
      b = v - j,
      k = j * this.nx + i;
    return (A[k] * (1 - a) + A[k + 1] * a) * (1 - b) + (A[k + this.nx] * (1 - a) + A[k + this.nx + 1] * a) * b;
  }
  /** altura do chão */
  y(x: number, z: number): number {
    return this.grid(this.H, x, z);
  }
  /** ponto no chão, com ajuste de altura */
  at(x: number, z: number, up = 0): V3 {
    return [x, this.y(x, z) + up, z];
  }
  normal(x: number, z: number): V3 {
    const e = Math.max(this.dx, this.dz);
    return norm([this.y(x - e, z) - this.y(x + e, z), 2 * e, this.y(x, z - e) - this.y(x, z + e)]);
  }
  /** inclinação em graus */
  slope(x: number, z: number): number {
    return (Math.acos(clamp(this.normal(x, z)[1], -1, 1)) * 180) / Math.PI;
  }
  /** altura da água, ou null onde é seco */
  water(x: number, z: number): number | null {
    const i = Math.round((x + this.w / 2) / this.dx),
      j = Math.round((z + this.d / 2) / this.dz);
    if (i < 0 || j < 0 || i >= this.nx || j >= this.nz) return null;
    const l = this.level[j * this.nx + i];
    return l > this.H[j * this.nx + i] ? l : null;
  }
  /** troca a altura ponto a ponto */
  edit(f: (x: number, z: number, y: number) => number): this {
    this.each((x, z, i) => (this.H[i] = f(x, z, this.H[i])));
    return this;
  }
  /** marca livre 0..1, lida no material com attr('mark') */
  paint(f: (x: number, z: number, y: number) => number): this {
    this.each((x, z, i) => (this.mark[i] = clamp(f(x, z, this.H[i]), 0, 1)));
    return this;
  }
  /** platô para construir: plano dentro do raio e descida suave em volta */
  flatten(c: P2, r: number | [number, number], o: { y?: number; fall?: number; rotate?: number; road?: number } = {}): this {
    const box = Array.isArray(r),
      fall = o.fall ?? Math.max(2, (box ? Math.max(r[0], r[1]) / 2 : r) * 0.7),
      a = ((o.rotate ?? 0) * Math.PI) / 180;
    let y = o.y;
    if (y === undefined) {
      let s = 0,
        n = 0;
      this.each((x, z, i) => {
        if (Math.hypot(x - c[0], z - c[1]) < (box ? Math.max(r[0], r[1]) / 2 : r) + this.dx) {
          s += this.H[i];
          n++;
        }
      });
      y = n ? s / n : this.y(c[0], c[1]);
    }
    this.each((x, z, i) => {
      const X = (x - c[0]) * Math.cos(a) - (z - c[1]) * Math.sin(a),
        Z = (x - c[0]) * Math.sin(a) + (z - c[1]) * Math.cos(a),
        d = box ? Math.hypot(Math.max(0, Math.abs(X) - r[0] / 2), Math.max(0, Math.abs(Z) - r[1] / 2)) : Math.max(0, Math.hypot(X, Z) - r),
        t = 1 - smooth(0, fall, d);
      this.H[i] = lerp(this.H[i], y!, t);
      if (o.road)
        this.road[i] = Math.max(this.road[i], o.road * (1 - smooth(0, Math.min(fall, 1.6), d + 0.7 * fbm(x * 0.8, 3, z * 0.8, 3))));
    });
    return this;
  }
  /** percorre os pontos da grade perto da linha */
  private along(L: P2[], reach: number, f: (i: number, d: number, k: number, x: number, z: number) => void) {
    const best = new Map<number, [number, number]>();
    for (let s = 0; s < L.length - 1; s++) {
      const [ax, az] = L[s],
        [bx, bz] = L[s + 1],
        ux = bx - ax,
        uz = bz - az,
        l2 = ux * ux + uz * uz || 1e-9,
        i0 = Math.max(0, Math.floor((Math.min(ax, bx) - reach + this.w / 2) / this.dx)),
        i1 = Math.min(this.nx - 1, Math.ceil((Math.max(ax, bx) + reach + this.w / 2) / this.dx)),
        j0 = Math.max(0, Math.floor((Math.min(az, bz) - reach + this.d / 2) / this.dz)),
        j1 = Math.min(this.nz - 1, Math.ceil((Math.max(az, bz) + reach + this.d / 2) / this.dz));
      for (let j = j0; j <= j1; j++)
        for (let i = i0; i <= i1; i++) {
          const x = i * this.dx - this.w / 2,
            z = j * this.dz - this.d / 2,
            t = clamp(((x - ax) * ux + (z - az) * uz) / l2, 0, 1),
            d = Math.hypot(x - ax - ux * t, z - az - uz * t);
          if (d > reach) continue;
          const q = j * this.nx + i,
            b = best.get(q);
          if (!b || d < b[0]) best.set(q, [d, s + t]);
        }
    }
    for (const [i, [d, k]] of best) f(i, d, k, (i % this.nx) * this.dx - this.w / 2, ((i / this.nx) | 0) * this.dz - this.d / 2);
  }
  /** estrada ou trilha: aplaina ao longo da linha e marca o chão batido */
  path(pts: P2[], o: { width?: number; fall?: number; depth?: number; smooth?: number } = {}): this {
    const w = o.width ?? 2.2,
      fall = o.fall ?? w * 0.9,
      step = Math.min(this.dx, this.dz),
      L = line(pts, step),
      k = Math.max(2, Math.round((o.smooth ?? 5) / step));
    let y = L.map(([x, z]) => this.y(x, z));
    // o leito não acompanha cada ondulação do terreno
    for (let it = 0; it < 2; it++) {
      const s = [0];
      for (const v of y) s.push(s[s.length - 1] + v);
      y = y.map((_, i) => {
        const r = Math.min(k, i, y.length - 1 - i),
          a = i - r,
          b = i + r + 1;
        return (s[b] - s[a]) / (b - a);
      });
    }
    this.along(L, w / 2 + fall, (i, d, q, x, z) => {
      const a = q | 0,
        h = lerp(y[a], y[Math.min(y.length - 1, a + 1)], q - a) - (o.depth ?? 0.05) * (1 - smooth(w * 0.3, w * 0.62, d));
      if (!(this.level[i] > this.H[i])) this.H[i] = lerp(this.H[i], h, 1 - smooth(w / 2, w / 2 + fall, d));
      this.road[i] = Math.max(this.road[i], 1 - smooth(w * 0.34, w * 0.66, d + 0.28 * w * fbm(x * 0.7, this.seed, z * 0.7, 3)));
    });
    this.lines.push({ kind: 'path', width: w, p: L.map(([x, z], i) => [x, y[i], z]) });
    this.rd = null;
    return this;
  }
  /** rio: cava o leito e enche, sempre descendo do primeiro ao último ponto */
  river(pts: P2[], o: { width?: number; depth?: number; bank?: number; drop?: number } = {}): this {
    const w = o.width ?? 4,
      dp = o.depth ?? Math.max(0.5, w * 0.22),
      bank = o.bank ?? w * 0.9,
      step = Math.min(this.dx, this.dz),
      L = line(pts, step),
      y: number[] = [];
    let last = Infinity;
    for (const [x, z] of L) {
      // nível abaixo das duas margens
      let m = Infinity;
      for (const [a, b] of [
        [0, 0],
        [w * 0.7, 0],
        [-w * 0.7, 0],
        [0, w * 0.7],
        [0, -w * 0.7],
      ])
        m = Math.min(m, this.y(x + a, z + b));
      last = Math.min(last - (o.drop ?? 0.002) * step, m - 0.28);
      y.push(last);
    }
    // sem degraus: o nível cai aos poucos
    for (let it = 0; it < 30; it++) for (let i = 1; i < y.length - 1; i++) y[i] = Math.min(y[i], (y[i - 1] + y[i + 1]) / 2);
    this.along(L, w / 2 + bank * 1.6, (i, d, q, x, z) => {
      const a = q | 0,
        l = lerp(y[a], y[Math.min(y.length - 1, a + 1)], q - a),
        e = d + w * 0.16 * fbm(x * 0.45, 5 + this.seed, z * 0.45, 3),
        r = e / (w / 2);
      if (r < 1) {
        const bed = l - dp * Math.pow(1 - r * r, 0.75) - 0.02;
        this.H[i] = Math.min(this.H[i], bed);
      } else {
        const up = l + 0.06 + 0.5 * dp * smooth(0, bank * 0.6, e - w / 2),
          t = smooth(0, bank * 1.4, e - w / 2);
        this.H[i] = Math.max(l + 0.05, lerp(Math.min(this.H[i], up), this.H[i], t));
      }
      if (d < w / 2 + 2.2 * Math.max(this.dx, this.dz) + w * 0.12)
        this.level[i] = Number.isNaN(this.level[i]) ? l : Math.max(this.level[i], l);
      if (d < w * 0.6) this.road[i] = 0;
    });
    this.lines.push({ kind: 'river', width: w, p: L.map(([x, z], i) => [x, y[i], z]) });
    this.wd = null;
    return this;
  }
  /** lago redondo e irregular */
  lake(c: P2, r: number, o: { depth?: number; level?: number } = {}): this {
    const dp = o.depth ?? Math.max(0.8, r * 0.18);
    let l = o.level ?? Infinity;
    const D = (x: number, z: number) => Math.hypot(x - c[0], z - c[1]) * (1 + 0.22 * fbm(x * (1.4 / r), 9 + this.seed, z * (1.4 / r), 3));
    if (o.level === undefined) {
      this.each((x, z, i) => {
        const d = D(x, z);
        if (d > r * 0.9 && d < r * 1.25) l = Math.min(l, this.H[i]);
      });
      l -= 0.2;
    }
    this.each((x, z, i) => {
      const d = D(x, z) / r;
      if (d < 1) this.H[i] = Math.min(this.H[i], l - dp * Math.pow(1 - d * d, 0.8) - 0.02);
      else if (d < 1.6) this.H[i] = Math.max(l + 0.05, lerp(l + 0.06 + (d - 1) * 0.8, this.H[i], smooth(1, 1.5, d)));
      if (d < 1.05 + (2 * this.dx) / r) this.level[i] = l;
    });
    this.wd = null;
    return this;
  }
  /** mar ou enchente: água em todo ponto abaixo do nível */
  sea(level = 0): this {
    for (let i = 0; i < this.H.length; i++) this.level[i] = Number.isNaN(this.level[i]) ? level : Math.max(level, this.level[i]);
    this.wd = null;
    return this;
  }
  /** distância até o caminho ou a água mais perto, em metros */
  private away(kind: 'path' | 'water'): Float32Array {
    const old = kind === 'path' ? this.rd : this.wd;
    if (old) return old;
    const n = this.H.length,
      D = new Float32Array(n).fill(1e6),
      { nx, nz } = this,
      s = (this.dx + this.dz) / 2;
    for (let i = 0; i < n; i++) if (kind === 'path' ? this.road[i] > 0.4 : this.level[i] > this.H[i]) D[i] = 0;
    for (const dir of [1, -1])
      for (let a = 0; a < n; a++) {
        const i = dir > 0 ? a : n - 1 - a,
          x = i % nx,
          z = (i / nx) | 0;
        for (const [p, q, k] of [
          [-1, 0, 1],
          [0, -1, 1],
          [-1, -1, 1.414],
          [1, -1, 1.414],
        ]) {
          const X = x + p * dir,
            Z = z + q * dir;
          if (X >= 0 && Z >= 0 && X < nx && Z < nz) D[i] = Math.min(D[i], D[Z * nx + X] + k * s);
        }
      }
    return kind === 'path' ? (this.rd = D) : (this.wd = D);
  }
  /** pontos no chão para espalhar árvores, pedras e capim; o resultado entra em instances */
  scatter(count: number, o: LandSpots = {}): Spot[] {
    const R = new Rng((o.seed ?? 1) * 7717 + this.seed),
      out: Spot[] = [],
      dist = o.dist ?? 0,
      cell = Math.max(dist, 0.01),
      G = new Map<number, number[]>(),
      key = (a: number, b: number) => a * 73856093 + b * 19349663,
      rd = this.away('path'),
      wd = this.away('water'),
      av = o.avoid ?? 0,
      mg = o.margin ?? 0.5;
    for (let t = 0; t < count * 30 && out.length < count; t++) {
      let x: number, z: number;
      if (o.area) {
        const a = R.range(0, 6.2832),
          r = o.area[2] * Math.sqrt(R.next());
        x = o.area[0] + Math.cos(a) * r;
        z = o.area[1] + Math.sin(a) * r;
      } else {
        x = R.range(-this.w / 2 + mg, this.w / 2 - mg);
        z = R.range(-this.d / 2 + mg, this.d / 2 - mg);
      }
      const pick = R.next();
      if (Math.abs(x) > this.w / 2 - mg || Math.abs(z) > this.d / 2 - mg) continue;
      const y = this.y(x, z),
        rr = this.grid(rd, x, z),
        ww = this.grid(wd, x, z);
      if (rr <= av || ww <= av) continue;
      if (o.height && (y < o.height[0] || y > o.height[1])) continue;
      const sl = this.slope(x, z);
      if (sl < (o.slope?.[0] ?? 0) || sl > (o.slope?.[1] ?? (o.near === 'cliff' ? 90 : 38))) continue;
      const reach = o.reach ?? 3;
      if (o.near === 'path' && rr > reach) continue;
      if (o.near === 'water' && ww > reach) continue;
      if (o.near === 'cliff' && sl < 32) continue;
      if (o.clear?.some(([a, b, r]) => Math.hypot(x - a, z - b) < r)) continue;
      if (o.density && pick > o.density(x, z, y)) continue;
      const a = Math.floor(x / cell),
        b = Math.floor(z / cell);
      if (dist) {
        let bad = false;
        for (let p = -1; p <= 1 && !bad; p++)
          for (let q = -1; q <= 1 && !bad; q++)
            for (const k of G.get(key(a + p, b + q)) ?? []) if (Math.hypot(out[k].p[0] - x, out[k].p[2] - z) < dist) bad = true;
        if (bad) continue;
        const k = key(a, b);
        G.has(k) ? G.get(k)!.push(out.length) : G.set(k, [out.length]);
      }
      const th = R.range(0, 6.2832);
      out.push({ p: [x, y, z], n: this.normal(x, z), t: [Math.cos(th), 0, Math.sin(th)], face: -1, i: out.length, r: R.next() });
    }
    return out;
  }
  /** chuva: gotas que descem, cavam e largam o que carregam */
  erode(k = 0.5, drops = Math.round(this.nx * this.nz * 1.6 * k)): this {
    const { nx, nz, H } = this,
      R = new Rng(this.seed * 9176 + 3),
      s = (this.dx + this.dz) / 2,
      // em unidades de célula, para o resultado não depender do tamanho do mapa
      U = H.map((v) => v / s),
      rad = 2,
      brush: [number, number, number][] = [];
    let bw = 0;
    for (let a = -rad; a <= rad; a++)
      for (let b = -rad; b <= rad; b++) {
        const w = Math.max(0, rad + 0.5 - Math.hypot(a, b));
        if (w) brush.push([a, b, w]);
        bw += w;
      }
    for (let q = 0; q < drops; q++) {
      let x = R.range(1, nx - 2.01),
        z = R.range(1, nz - 2.01),
        vx = 0,
        vz = 0,
        v = 1,
        w = 1,
        sed = 0;
      for (let it = 0; it < 48; it++) {
        const i = x | 0,
          j = z | 0,
          a = x - i,
          b = z - j,
          c = j * nx + i,
          h00 = U[c],
          h10 = U[c + 1],
          h01 = U[c + nx],
          h11 = U[c + nx + 1],
          gx = (h10 - h00) * (1 - b) + (h11 - h01) * b,
          gz = (h01 - h00) * (1 - a) + (h11 - h10) * a,
          h = (h00 * (1 - a) + h10 * a) * (1 - b) + (h01 * (1 - a) + h11 * a) * b;
        vx = vx * 0.1 - gx * 0.9;
        vz = vz * 0.1 - gz * 0.9;
        const l = Math.hypot(vx, vz);
        if (l < 1e-5) break;
        vx /= l;
        vz /= l;
        x += vx;
        z += vz;
        if (x < 1 || z < 1 || x > nx - 2.01 || z > nz - 2.01) break;
        this.flow[c] += w;
        const I = x | 0,
          J = z | 0,
          A = x - I,
          B = z - J,
          C = J * nx + I,
          dh = (U[C] * (1 - A) + U[C + 1] * A) * (1 - B) + (U[C + nx] * (1 - A) + U[C + nx + 1] * A) * B - h,
          cap = Math.max(-dh, 0.01) * v * w * 4;
        if (dh > 0 || sed > cap) {
          const dep = dh > 0 ? Math.min(dh, sed) : (sed - cap) * 0.3;
          sed -= dep;
          U[c] += dep * (1 - a) * (1 - b);
          U[c + 1] += dep * a * (1 - b);
          U[c + nx] += dep * (1 - a) * b;
          U[c + nx + 1] += dep * a * b;
        } else {
          const er = Math.min((cap - sed) * 0.28, -dh);
          for (const [p, r, g] of brush) {
            const X = i + p,
              Z = j + r;
            if (X > 0 && Z > 0 && X < nx - 1 && Z < nz - 1) U[Z * nx + X] -= (er * g) / bw;
          }
          sed += er;
        }
        v = Math.sqrt(Math.max(0, v * v - dh * 4));
        w *= 0.985;
      }
    }
    for (let i = 0; i < H.length; i++) H[i] = U[i] * s;
    // marcas de escoamento em escala 0..1
    let m = 0;
    for (const f of this.flow) m += f;
    m = m / this.flow.length || 1;
    for (let i = 0; i < H.length; i++) this.flow[i] = 1 - Math.exp(-this.flow[i] / (m * 4));
    return this;
  }
  /** alisa o relevo */
  soften(n = 1): this {
    const { nx, nz } = this;
    for (let it = 0; it < n; it++) {
      const A = this.H.slice();
      for (let j = 1; j < nz - 1; j++)
        for (let i = 1; i < nx - 1; i++) {
          const k = j * nx + i;
          this.H[k] = A[k] * 0.4 + (A[k - 1] + A[k + 1] + A[k - nx] + A[k + nx]) * 0.15;
        }
    }
    return this;
  }
  /**
   * Malha do chão. base: espessura do bloco abaixo do ponto mais baixo (laterais no grupo "lado").
   * Atributos: path (chão batido), wet (perto da água), flow (escoamento), mark (pintura livre), deep (sob a água).
   */
  mesh(o: { base?: number } = {}): Mesh {
    const { nx, nz, H } = this,
      P: number[] = [],
      S = [0],
      C: number[] = [],
      G: number[] = [],
      st: number[] = [],
      n = nx * nz,
      wd = this.away('water'),
      A: Record<string, number[]> = { path: [], wet: [], flow: [], mark: [], deep: [] };
    let lo = Infinity;
    this.each((x, z, i) => {
      P.push(x, H[i], z);
      lo = Math.min(lo, H[i]);
      const l = this.level[i],
        under = l > H[i];
      A.path.push(this.road[i]);
      A.wet.push(under ? 1 : Math.exp(-wd[i] * 0.9) * (Number.isNaN(l) ? 0.8 : 1 - smooth(0, 0.7, H[i] - l)));
      A.flow.push(this.flow[i]);
      A.mark.push(this.mark[i]);
      A.deep.push(under ? l - H[i] : 0);
    });
    const quad = (a: number, b: number, c: number, d: number, g: number, u: number[]) => {
      C.push(a, b, c, d);
      S.push(C.length);
      G.push(g);
      st.push(...u);
    };
    for (let j = 0; j < nz - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const a = j * nx + i,
          x = i * this.dx,
          z = -j * this.dz;
        quad(a + nx, a + nx + 1, a + 1, a, 0, [x, z - this.dz, x + this.dx, z - this.dz, x + this.dx, z, x, z]);
      }
    if (o.base !== undefined) {
      const y0 = lo - Math.max(0.05, o.base),
        ring: number[] = [];
      for (let i = 0; i < nx - 1; i++) ring.push(i);
      for (let j = 0; j < nz - 1; j++) ring.push(j * nx + nx - 1);
      for (let i = nx - 1; i > 0; i--) ring.push((nz - 1) * nx + i);
      for (let j = nz - 1; j > 0; j--) ring.push(j * nx);
      const m = ring.length;
      for (const r of ring) {
        P.push(P[3 * r], y0, P[3 * r + 2]);
        for (const k in A) A[k].push(k === 'path' || k === 'mark' ? 0 : A[k][r] * (k === 'wet' ? 1 : 0));
      }
      let s = 0;
      for (let k = 0; k < m; k++) {
        const a = ring[k],
          b = ring[(k + 1) % m],
          c = n + k,
          d = n + ((k + 1) % m),
          e = Math.hypot(P[3 * a] - P[3 * b], P[3 * a + 2] - P[3 * b + 2]);
        quad(a, b, d, c, 1, [-s, P[3 * a + 1], -s - e, P[3 * b + 1], -s - e, y0, -s, y0]);
        s += e;
      }
      for (let k = 0; k < m; k++) {
        C.push(n + k);
        st.push(P[3 * (n + k)], P[3 * (n + k) + 2]);
      }
      S.push(C.length);
      G.push(2);
    }
    const M = new Mesh(P, S, C, G);
    M.groups = o.base !== undefined ? ['*', 'lado', 'fundo'] : ['*'];
    M.st = Float32Array.from(st);
    M.smooth = 60;
    for (const k in A) M.attrs[k] = { size: 1, data: Float32Array.from(A[k]) };
    return M;
  }
  /** superfície da água; attr depth diz quanto há embaixo. base: fecha as laterais do bloco */
  waterMesh(o: { base?: boolean } = {}): Mesh | null {
    const { nx, nz, H, level } = this,
      id = new Int32Array(nx * nz).fill(-1),
      P: number[] = [],
      S = [0],
      C: number[] = [],
      G: number[] = [],
      st: number[] = [],
      D: number[] = [],
      vert = (i: number) => {
        if (id[i] < 0) {
          id[i] = D.length;
          P.push((i % nx) * this.dx - this.w / 2, level[i], ((i / nx) | 0) * this.dz - this.d / 2);
          D.push(level[i] - H[i]);
        }
        return id[i];
      };
    for (let j = 0; j < nz - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const q = [j * nx + i + nx, j * nx + i + nx + 1, j * nx + i + 1, j * nx + i];
        if (q.some((k) => Number.isNaN(level[k])) || !q.some((k) => level[k] > H[k])) continue;
        for (const k of q) {
          C.push(vert(k));
          st.push((k % nx) * this.dx, -((k / nx) | 0) * this.dz);
        }
        S.push(C.length);
        G.push(0);
      }
    if (!D.length) return null;
    if (o.base) {
      const side = (a: number, b: number) => {
        if (id[a] < 0 || id[b] < 0 || (level[a] <= H[a] && level[b] <= H[b])) return;
        const c = D.length;
        for (const k of [a, b]) {
          P.push((k % nx) * this.dx - this.w / 2, Math.min(level[k], H[k]), ((k / nx) | 0) * this.dz - this.d / 2);
          D.push(3);
        }
        C.push(id[a], id[b], c + 1, c);
        st.push(0, level[a], this.dx, level[b], this.dx, H[b], 0, H[a]);
        S.push(C.length);
        G.push(1);
      };
      for (let i = 0; i < nx - 1; i++) {
        side(i, i + 1);
        side((nz - 1) * nx + i + 1, (nz - 1) * nx + i);
      }
      for (let j = 0; j < nz - 1; j++) {
        side(j * nx + nx - 1, (j + 1) * nx + nx - 1);
        side((j + 1) * nx, j * nx);
      }
    }
    const M = new Mesh(P, S, C, G);
    M.groups = o.base ? ['*', 'lado'] : ['*'];
    M.st = Float32Array.from(st);
    M.smooth = 60;
    M.attrs.depth = { size: 1, data: Float32Array.from(D) };
    return M;
  }
}
/** relevo de cada tipo, em 0..1 aproximadamente */
function shape(kind: LandKind, x: number, z: number, q: number, sd: number, w: number, d: number): number {
  const X = x * q,
    Z = z * q,
    f = (s: number, o: number, y = 0) => fbm(X * s + sd, y + sd * 0.37, Z * s - sd, o),
    // distância normalizada ao centro, 1 na borda
    r = Math.hypot(x / (w / 2), z / (d / 2));
  switch (kind) {
    case 'flat':
      return 0.5 + 0.9 * f(1.1, 4);
    case 'hills':
      return 0.45 + 0.62 * f(1, 5) + 0.12 * f(3.1, 4, 5);
    case 'mountain': {
      const m = Math.max(0, 1 - Math.pow(r / 1.05, 1.5)),
        g = ridged(X * 0.95 + sd, 1, Z * 0.95 - sd, 6);
      return 0.1 * (0.5 + f(1.2, 4)) + m * (0.32 + 0.62 * g + 0.2 * f(1.7, 4, 3));
    }
    case 'island': {
      const e = r + 0.32 * f(1.1, 4);
      return (
        (1 - smooth(0.25, 0.92, e)) * (0.55 + 0.75 * Math.max(0, 0.35 + f(1.25, 5, 4))) - 0.3 * smooth(0.6, 1.1, e) + 0.03 * f(4, 3, 8)
      );
    }
    case 'valley': {
      const c = 0.22 * Math.sin(z * q * 1.7 + sd) + 0.1 * f(0.9, 3, 9),
        t = Math.abs(x / (w / 2) - c);
      return smooth(0.18, 1, t) * (0.62 + 0.5 * ridged(X * 1.2 + sd, 2, Z * 1.2, 5)) + 0.05 * (0.5 + f(2, 4));
    }
    case 'canyon': {
      const c = 0.35 * Math.sin(z * q * 1.5 + sd) + 0.25 * f(0.9, 3, 9),
        t = smooth(0.1, 0.42, Math.abs(x / (w / 2) - c) + 0.16 * f(2.3, 4)),
        n = 5,
        s = t * n,
        k = Math.floor(s);
      return ((k + smooth(0.55, 1, s - k)) / n) * 0.9 + 0.05 * f(3, 4) + 0.1 * noise3(X * 0.8, 3, Z * 0.8) * t;
    }
    case 'dunes': {
      const a = x * q * 2.4 + 0.9 * f(0.7, 3) + z * q * 0.6,
        u = a - Math.floor(a),
        v = u < 0.72 ? smooth(0, 0.72, u) : 1 - smooth(0.72, 1, u);
      return 0.2 + v * (0.6 + 0.5 * f(0.8, 3, 6)) + 0.03 * f(6, 2);
    }
  }
}
