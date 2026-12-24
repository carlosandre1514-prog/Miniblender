/** Pincéis de escultura. A mesma conta serve à mão da pessoa na tela e aos traços que o Claude escreve na receita. */
import { type V3, add, clamp, dist, lerp, mul, norm, sub } from './math.ts';
import type { FaceSel, Mesh } from './mesh.ts';
import { BVH } from './bvh.ts';

export type BrushKind = 'clay' | 'inflate' | 'smooth' | 'crease' | 'flatten' | 'pinch' | 'grab';
export const BRUSHES: BrushKind[] = ['clay', 'inflate', 'smooth', 'crease', 'flatten', 'pinch', 'grab'];
export interface Dab {
  /** raio, em metros */ r: number;
  /** força de 0 a 1 */ k: number;
  /** -1 cava em vez de somar */ sign?: number;
  /** normal da superfície tocada: a parede de trás de peças finas fica de fora */ n?: V3;
  /** direção do traço: vincar e juntar puxam só de lado, sem amontoar pontos ao longo dele */ dir?: V3;
}
const fall = (d2: number, r2: number) => {
  const q = 1 - d2 / r2;
  return q * q;
};

/** Malha em trabalho: posições que mudam, normais em dia e vizinhança pronta. */
export class Clay {
  m: Mesh;
  P: Float32Array;
  /** normal suave por vértice */ N: Float32Array;
  /** normal por face, com comprimento = 2 × área */ FN: Float32Array;
  private vs: Int32Array;
  private vc: Int32Array;
  private ns: Int32Array;
  private nb: Int32Array;
  private rim: Uint8Array;
  private seen: Int32Array;
  private seenF: Int32Array;
  private tick = 0;
  private held: { i: number[]; w: number[]; p: Float32Array; flip: boolean }[] = [];
  constructor(m: Mesh) {
    this.m = m;
    this.P = m.P.slice();
    const t = m.topo,
      { s, c } = t.vc(),
      nV = m.nV;
    this.vs = s;
    this.vc = c;
    this.rim = new Uint8Array(nV);
    const ns = new Int32Array(nV + 1);
    for (let e = 0; e < t.nE; e++) {
      ns[t.ea[e] + 1]++;
      ns[t.eb[e] + 1]++;
      if (t.cnt[e] === 1) this.rim[t.ea[e]] = this.rim[t.eb[e]] = 1;
    }
    for (let i = 0; i < nV; i++) ns[i + 1] += ns[i];
    const o = ns.slice(),
      nb = new Int32Array(t.nE * 2);
    for (let e = 0; e < t.nE; e++) {
      nb[o[t.ea[e]]++] = t.eb[e];
      nb[o[t.eb[e]]++] = t.ea[e];
    }
    this.ns = ns;
    this.nb = nb;
    this.seen = new Int32Array(nV);
    this.seenF = new Int32Array(m.nF);
    this.FN = new Float32Array(m.nF * 3);
    this.N = new Float32Array(nV * 3);
    for (let f = 0; f < m.nF; f++) this.face(f);
    for (let i = 0; i < nV; i++) this.vert(i);
  }
  private face(f: number) {
    const { S, C } = this.m,
      P = this.P,
      s = S[f],
      e = S[f + 1],
      o = 3 * C[s];
    let x = 0,
      y = 0,
      z = 0;
    for (let c = s + 1; c < e - 1; c++) {
      const a = 3 * C[c],
        b = 3 * C[c + 1],
        ax = P[a] - P[o],
        ay = P[a + 1] - P[o + 1],
        az = P[a + 2] - P[o + 2],
        bx = P[b] - P[o],
        by = P[b + 1] - P[o + 1],
        bz = P[b + 2] - P[o + 2];
      x += ay * bz - az * by;
      y += az * bx - ax * bz;
      z += ax * by - ay * bx;
    }
    this.FN[3 * f] = x;
    this.FN[3 * f + 1] = y;
    this.FN[3 * f + 2] = z;
  }
  private vert(i: number) {
    const { vs, vc, FN, N } = this,
      cf = this.m.topo.cf;
    let x = 0,
      y = 0,
      z = 0;
    for (let q = vs[i]; q < vs[i + 1]; q++) {
      const f = 3 * cf[vc[q]];
      x += FN[f];
      y += FN[f + 1];
      z += FN[f + 2];
    }
    const l = Math.sqrt(x * x + y * y + z * z) || 1;
    N[3 * i] = x / l;
    N[3 * i + 1] = y / l;
    N[3 * i + 2] = z / l;
  }
  /** põe normais em dia em volta do que mudou; devolve todos os vértices cuja aparência mudou */
  update(list: number[]): number[] {
    const { vs, vc, seen, seenF } = this,
      { S, C } = this.m,
      cf = this.m.topo.cf,
      k = ++this.tick,
      out: number[] = [],
      F: number[] = [];
    for (const i of list)
      for (let q = vs[i]; q < vs[i + 1]; q++) {
        const f = cf[vc[q]];
        if (seenF[f] === k) continue;
        seenF[f] = k;
        this.face(f);
        F.push(f);
      }
    for (const f of F)
      for (let c = S[f]; c < S[f + 1]; c++) {
        const v = C[c];
        if (seen[v] === k) continue;
        seen[v] = k;
        out.push(v);
      }
    for (const v of out) this.vert(v);
    return out;
  }
  /** vértices a menos de r de c, com o peso do pincel */
  near(c: V3, r: number, n?: V3): { i: number[]; w: number[] } {
    const { P, N } = this,
      r2 = r * r,
      L: number[] = [],
      W: number[] = [],
      [cx, cy, cz] = c;
    for (let i = 0, j = 0; i < P.length; i += 3, j++) {
      const x = P[i] - cx;
      if (x > r || x < -r) continue;
      const y = P[i + 1] - cy;
      if (y > r || y < -r) continue;
      const z = P[i + 2] - cz,
        d = x * x + y * y + z * z;
      if (d >= r2) continue;
      if (n && N[i] * n[0] + N[i + 1] * n[1] + N[i + 2] * n[2] < -0.2) continue;
      L.push(j);
      W.push(fall(d, r2));
    }
    return { i: L, w: W };
  }
  /** uma pincelada; devolve os vértices movidos */
  dab(kind: BrushKind, c: V3, o: Dab): number[] {
    const { P, N, ns, nb, rim } = this,
      { r, k } = o,
      sg = o.sign ?? 1,
      { i: L, w: W } = this.near(c, r, o.n);
    if (!L.length) return L;
    // plano médio do que está sob o pincel
    let nx = 0,
      ny = 0,
      nz = 0,
      px = 0,
      py = 0,
      pz = 0,
      sw = 0;
    for (let q = 0; q < L.length; q++) {
      const v = 3 * L[q],
        w = W[q];
      nx += N[v] * w;
      ny += N[v + 1] * w;
      nz += N[v + 2] * w;
      px += P[v] * w;
      py += P[v + 1] * w;
      pz += P[v + 2] * w;
      sw += w;
    }
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l;
    ny /= l;
    nz /= l;
    px /= sw;
    py /= sw;
    pz /= sw;
    if (kind === 'clay' || kind === 'flatten') {
      const h = kind === 'clay' ? r * 0.16 * sg : 0,
        g = kind === 'clay' ? 0.55 * k : 0.5 * k,
        ox = px + nx * h,
        oy = py + ny * h,
        oz = pz + nz * h;
      for (let q = 0; q < L.length; q++) {
        const v = 3 * L[q];
        let t = (ox - P[v]) * nx + (oy - P[v + 1]) * ny + (oz - P[v + 2]) * nz;
        // argila só soma (ou só cava); o que passou da altura fica
        if (kind === 'clay') t = sg > 0 ? Math.max(0, t) : Math.min(0, t);
        t *= g * W[q];
        P[v] += nx * t;
        P[v + 1] += ny * t;
        P[v + 2] += nz * t;
      }
    } else if (kind === 'inflate') {
      const g = r * 0.07 * k * sg;
      for (let q = 0; q < L.length; q++) {
        const v = 3 * L[q],
          t = g * W[q];
        P[v] += N[v] * t;
        P[v + 1] += N[v + 1] * t;
        P[v + 2] += N[v + 2] * t;
      }
    } else if (kind === 'crease' || kind === 'pinch') {
      // junta os lados na linha do traço; vincar também afunda (ou levanta)
      const h = kind === 'crease' ? -r * 0.09 * k * sg : 0;
      let g = 0.24 * k,
        [tx, ty, tz] = o.dir ?? [0, 0, 0];
      const tn = tx * nx + ty * ny + tz * nz;
      tx -= nx * tn;
      ty -= ny * tn;
      tz -= nz * tn;
      const tl = Math.hypot(tx, ty, tz);
      if (tl > 1e-9) {
        tx /= tl;
        ty /= tl;
        tz /= tl;
      } else if (kind === 'crease') g = 0;
      for (let q = 0; q < L.length; q++) {
        const v = 3 * L[q],
          w = W[q],
          dx = c[0] - P[v],
          dy = c[1] - P[v + 1],
          dz = c[2] - P[v + 2],
          dn = dx * nx + dy * ny + dz * nz,
          dt = dx * tx + dy * ty + dz * tz,
          a = g * w * (kind === 'pinch' ? sg : 1),
          b = h * w * w;
        P[v] += (dx - nx * dn - tx * dt) * a + nx * b;
        P[v + 1] += (dy - ny * dn - ty * dt) * a + ny * b;
        P[v + 2] += (dz - nz * dn - tz * dt) * a + nz * b;
      }
    } else if (kind === 'smooth') {
      const Q = new Float32Array(L.length * 3),
        times = k > 0.6 ? 2 : 1;
      for (let it = 0; it < times; it++) {
        for (let q = 0; q < L.length; q++) {
          const i = L[q],
            v = 3 * i,
            w = Math.min(1, W[q] * 1.4) * Math.min(1, k * 1.2);
          let x = 0,
            y = 0,
            z = 0,
            n = 0;
          for (let e = ns[i]; e < ns[i + 1]; e++) {
            const j = nb[e];
            if (rim[i] && !rim[j]) continue;
            x += P[3 * j];
            y += P[3 * j + 1];
            z += P[3 * j + 2];
            n++;
          }
          if (!n) n = 1;
          Q[3 * q] = P[v] + (x / n - P[v]) * w;
          Q[3 * q + 1] = P[v + 1] + (y / n - P[v + 1]) * w;
          Q[3 * q + 2] = P[v + 2] + (z / n - P[v + 2]) * w;
        }
        for (let q = 0; q < L.length; q++) {
          const v = 3 * L[q];
          P[v] = Q[3 * q];
          P[v + 1] = Q[3 * q + 1];
          P[v + 2] = Q[3 * q + 2];
        }
      }
    }
    return L;
  }
  /** segura a vizinhança de um ponto para puxar; flip = lado espelhado, que se move ao contrário em X */
  hold(c: V3, o: Dab, flip = false): number[] {
    const a = this.near(c, o.r, o.n),
      f = lerp(0.35, 1, clamp(o.k));
    this.held.push({ i: a.i, w: a.w.map((w) => w * f), p: Float32Array.from(a.i.flatMap((i) => this.at(i))), flip });
    return a.i;
  }
  drop() {
    this.held = [];
  }
  /** leva o que está seguro até o deslocamento pedido (contado do começo) */
  pull(d: V3): number[] {
    const P = this.P,
      out: number[] = [];
    for (const h of this.held) for (let q = 0; q < h.i.length; q++) P.set(h.p.subarray(3 * q, 3 * q + 3), 3 * h.i[q]);
    for (const h of this.held)
      for (let q = 0; q < h.i.length; q++) {
        const v = 3 * h.i[q],
          w = h.w[q];
        P[v] += (h.flip ? -d[0] : d[0]) * w;
        P[v + 1] += d[1] * w;
        P[v + 2] += d[2] * w;
        out.push(h.i[q]);
      }
    return out;
  }
  at(i: number): V3 {
    return [this.P[3 * i], this.P[3 * i + 1], this.P[3 * i + 2]];
  }
  mesh(): Mesh {
    return this.m.share({ P: this.P.slice(), last: this.m.last });
  }
}

export interface Stroke {
  brush: BrushKind;
  /** pontos por onde o pincel passa, na superfície ou perto dela */ path?: V3[];
  /** um toque só */ at?: V3;
  /** puxar (grab): deslocamento, em metros */ move?: V3;
  radius: number;
  /** 0 a 1 */ strength?: number;
  /** cava em vez de somar */ invert?: boolean;
  /** repete no outro lado de x = 0 */ mirror?: boolean;
  /** quantas vezes passa por cima */ times?: number;
  sel?: FaceSel;
}
/** Traços de pincel numa malha densa: argila, inflar, alisar, vincar, achatar, juntar e puxar. */
export function sculpt(m: Mesh, strokes: Stroke | Stroke[]): Mesh {
  const c = new Clay(m),
    list = Array.isArray(strokes) ? strokes : [strokes];
  list.forEach((s, q) => {
    const w = `sculpt(), traço ${q + 1}`;
    if (!BRUSHES.includes(s.brush)) throw new Error(`${w}: pincel "${s.brush}" não existe. Use: ${BRUSHES.join(', ')}.`);
    if (!(s.radius > 0)) throw new Error(`${w}: radius é o raio do pincel em metros, maior que zero.`);
    const pts = s.path ?? (s.at ? [s.at] : []);
    if (!pts.length) throw new Error(`${w}: diga por onde passa com path: [[x,y,z],…] ou at: [x,y,z].`);
    const k = clamp(s.strength ?? 0.5),
      sides = s.mirror ? [1, -1] : [1];
    if (s.brush === 'grab') {
      if (!s.move) throw new Error(`${w}: grab precisa de move: [dx,dy,dz].`);
      for (const f of sides) c.hold([pts[0][0] * f, pts[0][1], pts[0][2]], { r: s.radius, k: s.strength === undefined ? 1 : k }, f < 0);
      c.update(c.pull(s.move));
      c.drop();
      return;
    }
    // pinceladas a cada quarto de raio, presas à superfície do momento
    const line: V3[] = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const n = Math.max(1, Math.ceil(dist(pts[i - 1], pts[i]) / (s.radius * 0.25)));
      for (let j = 1; j <= n; j++) line.push(add(pts[i - 1], mul(sub(pts[i], pts[i - 1]), j / n)));
    }
    for (let t = 0; t < (s.times ?? 1); t++) {
      const B = new BVH(c.m.share({ P: c.P }));
      line.forEach((p, i) => {
        const a = line[Math.max(0, i - 1)],
          b = line[Math.min(line.length - 1, i + 1)];
        for (const f of sides) {
          const h = B.closest([p[0] * f, p[1], p[2]]);
          if (!h) continue;
          c.update(
            c.dab(s.brush, h.p, {
              r: s.radius,
              k,
              sign: s.invert ? -1 : 1,
              n: norm(h.n),
              dir: [(b[0] - a[0]) * f, b[1] - a[1], b[2] - a[2]],
            }),
          );
        }
      });
    }
  });
  return c.mesh();
}
