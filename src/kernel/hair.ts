/** Penteado: fios em fita que nascem no couro, seguem o pente, caem com o peso e não atravessam o corpo. */
import { type V3, add, clamp, cross, dot, lerp, mad, mul, norm, sub, len as mag } from './math.ts';
import { Mesh } from './mesh.ts';
import type { Spot } from './bvh.ts';
import { gridOf } from './cloth.ts';
import { Rng, noise3 } from './noise.ts';
import { strandAtlas } from './detail.ts';

export interface Lock {
  /** comprimento, em metros */ len: number;
  /** direção do pente na raiz */ comb: V3;
  /** 0 deitado, 1 em pé */ lift: number;
  /** peso */ fall: number;
}
export interface GroomOpts {
  collide?: Mesh;
  /** o que fazer em cada raiz; null pula o fio */ lock?: (s: Spot, i: number) => Lock | null;
  /** caminho pronto do fio, no lugar do penteado */ path?: (s: Spot, i: number, t: number) => V3;
  /** descarta fios pelo caminho: devolva false para tirar */ keep?: (pts: V3[], s: Spot) => boolean;
  /** novo penteado para o fio recusado por keep, na tentativa k (1, 2, 3…); null desiste */ redo?: (
    L: Lock,
    k: number,
    s: Spot,
  ) => Lock | null;
  /** lado de fora em cada ponto (padrão: para longe do corpo) */ out?: (p: V3) => V3;
  segments?: number;
  width?: number;
  tip?: number;
  /** espessura da camada de cabelo sobre a cabeça */ volume?: number;
  /** ondas: amplitude e comprimento, em metros */ wave?: number;
  waveLen?: number;
  /** cachos: raio e passo, em metros */ curl?: number;
  curlLen?: number;
  frizz?: number;
  /** mechas: 0 soltos, 1 juntos na ponta; tamanho da mecha */ clump?: number;
  clumpSize?: number;
  /** corrige cada ponto do fio, para não entrar numa região (o rosto, por exemplo) */ guard?: (p: V3, root: V3) => V3;
  /** direção que continua puxando ao longo do fio */ flow?: (p: V3, t: number) => V3 | null;
  seed?: number;
}
export function groom(spots: Spot[], o: GroomOpts): Mesh {
  const n = o.segments ?? 12,
    g = o.collide ? gridOf(o.collide) : null,
    R = new Rng(o.seed ?? 5),
    w0 = o.width ?? 0.0009,
    tip = o.tip ?? 0.2,
    vol = o.volume ?? 0.012,
    nv = [0, 1, 0],
    cs = o.clumpSize ?? 0.016,
    leads = new Map<string, V3[]>(),
    P: number[] = [],
    At: number[] = [],
    Id: number[] = [],
    F: number[] = [];
  const path = (s: Spot, L: Lock, lay: number): V3[] => {
    let d = norm(add(mul(s.n, L.lift), mul(norm(sub(L.comb, mul(s.n, dot(L.comb, s.n)))), 1 - L.lift))),
      p: V3 = mad(s.p, s.n, -0.0008);
    const out: V3[] = [p],
      st = L.len / n;
    for (let i = 1; i <= n; i++) {
      const t = i / n,
        fl = o.flow?.(p, t);
      // perto da raiz o fio obedece ao pente; o peso manda conforme ele avança
      d = norm(add(d, [0, -L.fall * (0.08 + 0.92 * clamp((t * L.len) / 0.075)) * Math.min(1, st / 0.012), 0]));
      if (fl) d = norm(add(d, fl));
      if (o.frizz) {
        const f = o.frizz,
          k = 55;
        d = norm(
          add(d, [
            noise3(p[0] * k + s.r * 31, p[1] * k, p[2] * k) * f,
            noise3(p[0] * k, p[1] * k + s.r * 31, p[2] * k + 7) * f,
            noise3(p[0] * k + 13, p[1] * k, p[2] * k + s.r * 31) * f,
          ]),
        );
      }
      p = mad(p, d, st);
      if (g) {
        const need = 0.0008 + lay * clamp(t * 3.2),
          q = g.at(p[0], p[1], p[2]);
        if (q < need) {
          g.normal(p[0], p[1], p[2], nv);
          const nn = nv as V3,
            m = Math.min(need - q, st * 0.8 + 0.001);
          p = mad(p, nn, m);
          const a = dot(d, nn);
          if (a < 0) d = norm(mad(d, nn, -a));
        }
      }
      if (o.guard) {
        const q = o.guard(p, s.p);
        if (q !== p) {
          const e = sub(q, out[i - 1]);
          if (mag(e) > 1e-6) d = norm(add(d, norm(e)));
          p = q;
        }
      }
      out.push(p);
    }
    return out;
  };
  let v = 0;
  spots.forEach((s, si) => {
    const L = o.lock ? o.lock(s, si) : null;
    if (!o.path && (!L || L.len < 1e-4)) return;
    const r1 = R.next(),
      r2 = R.next();
    const lay = vol * (0.15 + 0.85 * r1);
    let pts = o.path ? Array.from({ length: n + 1 }, (_, i) => o.path!(s, si, i / n)) : path(s, L!, lay);
    if (o.keep && !o.keep(pts, s)) {
      let ok = false;
      for (let k = 1; k < 6 && !ok && L && o.redo; k++) {
        const q = o.redo(L, k, s);
        if (!q) break;
        pts = path(s, q, lay);
        ok = o.keep(pts, s);
      }
      if (!ok) return;
    }
    // mecha: raiz vizinha e mesmo lado da queda, para a risca não juntar fios que vão para lados opostos
    const key = s.p.map((x) => Math.floor(x / cs)).join() + '|' + pts[n >> 1].map((x) => Math.round(x / (cs * 5))).join(),
      lead = leads.get(key);
    if (!lead) leads.set(key, pts);
    const seed = Math.floor(s.p[0] / cs) * 1.7 + Math.floor(s.p[1] / cs) * 2.9 + Math.floor(s.p[2] / cs) * 4.3;
    if (o.clump && lead) pts = pts.map((p, i) => add(p, mul(sub(lead[i], p), o.clump! * (i / n) ** 1.2)));
    // comprimento percorrido, para ondas e cachos com passo constante
    if (o.wave || o.curl) {
      let acc = 0;
      // mechas vizinhas ondulam quase juntas
      const ph = o.curl ? seed * 1.3 + r2 * 0.9 : noise3(s.p[0] * 16, s.p[1] * 16, s.p[2] * 16 + 3) * 4 + r1 * 0.9 + r2 * 0.5;
      pts = pts.map((p, i) => {
        if (i) acc += mag(sub(pts[i], pts[i - 1]));
        const T = norm(sub(pts[Math.min(n, i + 1)], pts[Math.max(0, i - 1)])),
          up: V3 = Math.abs(T[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0],
          a = norm(cross(T, up)),
          b = cross(T, a),
          k = clamp((i / n) * 2.5);
        let q = p;
        if (o.wave) {
          const w = (acc / (o.waveLen ?? 0.05)) * 6.2832 + ph;
          q = add(q, add(mul(a, Math.sin(w) * o.wave * k), mul(b, Math.cos(w) * o.wave * 0.45 * k)));
        }
        if (o.curl) {
          const w = (acc / (o.curlLen ?? 0.014)) * 6.2832 + ph;
          q = add(q, add(mul(a, Math.cos(w) * o.curl * k), mul(b, Math.sin(w) * o.curl * k)));
        }
        return q;
      });
    }
    const b0 = v;
    let side: V3 = [1, 0, 0];
    for (let i = 0; i <= n; i++) {
      const T = norm(sub(pts[Math.min(n, i + 1)], pts[Math.max(0, i - 1)])),
        q = pts[i],
        t = i / n;
      let out: V3 = s.n;
      if (o.out) out = o.out(q);
      else if (g && !o.curl) {
        g.normal(q[0], q[1], q[2], nv);
        if (nv[0] || nv[1] || nv[2]) out = [nv[0], nv[1], nv[2]];
      }
      // cada fita gira um pouco: a luz quebra como em cabelo de verdade
      const w = norm(cross(T, out)),
        w2 = mag(w) > 0.5 ? w : side,
        tw = (r2 - 0.5) * 1.5,
        s2 = norm(add(mul(w2, Math.cos(tw)), mul(cross(T, w2), Math.sin(tw))));
      side = w2;
      const k = (w0 / 2) * (t < 0.1 ? 0.6 + 4 * t : lerp(1, tip, ((t - 0.1) / 0.9) ** 1.5));
      P.push(q[0] - s2[0] * k, q[1] - s2[1] * k, q[2] - s2[2] * k, q[0] + s2[0] * k, q[1] + s2[1] * k, q[2] + s2[2] * k);
      At.push(t, t);
      Id.push(r2, r2);
      v += 2;
    }
    for (let i = 0; i < n; i++) {
      const a = b0 + 2 * i;
      F.push(a, a + 1, a + 3, a + 2);
    }
  });
  const nF = F.length / 4,
    S = new Uint32Array(nF + 1);
  for (let i = 0; i <= nF; i++) S[i] = 4 * i;
  const m = new Mesh(Float32Array.from(P), S, F);
  m.groups = ['strand'];
  m.attrs.root = { size: 1, data: Float32Array.from(At) };
  m.attrs.strand = { size: 1, data: Float32Array.from(Id) };
  m.smooth = 180;
  return nF ? strandAtlas(m, nF / n, n, 0, w0) : m;
}
