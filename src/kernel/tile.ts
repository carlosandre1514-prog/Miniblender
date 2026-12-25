import { type V3 } from './math.ts';
import { hash1 } from './noise.ts';
import { Mesh } from './mesh.ts';

/**
 * Textura em repetição: um quadro de w × h metros que se repete pela superfície, como nos cenários de jogo.
 * by: de onde sai a posição no quadro. 'box' projeta pelos eixos da cena; 'st' usa as medidas da própria forma (canos, tambores);
 * 'tabua' deita o veio no comprimento de cada pedaço solto da malha e sorteia o lugar dele no quadro.
 */
export interface TileSpec {
  w: number;
  h: number;
  by: 'box' | 'st' | 'tabua';
  /** gira o desenho em 90° */ turn?: boolean;
  /** deslocamento em metros */ shift?: [number, number];
}
/** pedaços ligados entre si, por face */
function pieces(m: Mesh): Uint32Array {
  const p = new Uint32Array(m.nV);
  for (let i = 0; i < p.length; i++) p[i] = i;
  const root = (x: number) => {
    while (p[x] !== x) x = p[x] = p[p[x]];
    return x;
  };
  for (let f = 0; f < m.nF; f++)
    for (let c = m.S[f] + 1; c < m.S[f + 1]; c++) {
      const a = root(m.C[m.S[f]]),
        b = root(m.C[c]);
      if (a !== b) p[Math.max(a, b)] = Math.min(a, b);
    }
  return Uint32Array.from({ length: m.nF }, (_, f) => root(m.C[m.S[f]]));
}
/** Escreve o UV de uma malha toda feita de materiais em repetição: uma unidade = um quadro. */
export function tileUV(m: Mesh, of: (group: string) => TileSpec | undefined): Mesh {
  const T = m.groups.map((g) => of(g)),
    N = m.faceNormals(),
    uv = new Float32Array(m.C.length * 2),
    need = T.some((t, i) => t?.by === 'tabua' && m.G.includes(i)),
    id = need ? pieces(m) : null,
    ext = new Map<number, { lo: V3; hi: V3 }>();
  if (id)
    for (let f = 0; f < m.nF; f++) {
      let e = ext.get(id[f]);
      if (!e) ext.set(id[f], (e = { lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9] }));
      for (let c = m.S[f]; c < m.S[f + 1]; c++)
        for (let k = 0; k < 3; k++) {
          const x = m.P[3 * m.C[c] + k];
          if (x < e.lo[k]) e.lo[k] = x;
          if (x > e.hi[k]) e.hi[k] = x;
        }
    }
  for (let f = 0; f < m.nF; f++) {
    const t = T[m.G[f]];
    if (!t) continue;
    const nx = N[4 * f],
      ny = N[4 * f + 1],
      nz = N[4 * f + 2],
      ax = Math.abs(nx),
      ay = Math.abs(ny),
      az = Math.abs(nz);
    let sx = t.shift?.[0] ?? 0,
      sy = t.shift?.[1] ?? 0,
      long = -1;
    if (t.by === 'tabua') {
      const k = id![f],
        e = ext.get(k)!,
        d = [0, 1, 2].map((i) => e.hi[i] - e.lo[i]);
      long = d[0] >= d[1] && d[0] >= d[2] ? 0 : d[1] >= d[2] ? 1 : 2;
      const q =
        Math.round((e.lo[0] + e.hi[0]) * 53) * 7.13 +
        Math.round((e.lo[1] + e.hi[1]) * 53) * 3.71 +
        Math.round((e.lo[2] + e.hi[2]) * 53) * 1.93;
      sx += hash1(q) * t.w;
      sy += hash1(q + 31.7) * t.h;
    }
    for (let c = m.S[f]; c < m.S[f + 1]; c++) {
      const v = 3 * m.C[c],
        x = m.P[v],
        y = m.P[v + 1],
        z = m.P[v + 2];
      let u: number, w: number;
      if (t.by === 'st' && m.st) {
        u = m.st[2 * c];
        w = m.st[2 * c + 1];
      } else if (ay >= ax && ay >= az) {
        u = x;
        w = -z * Math.sign(ny || 1);
        if (long === 2) [u, w] = [-w, u];
      } else if (ax >= az) {
        u = -z * Math.sign(nx || 1);
        w = y;
        if (long === 1) [u, w] = [w, -u];
      } else {
        u = x * Math.sign(nz || 1);
        w = y;
        if (long === 1) [u, w] = [w, -u];
      }
      if (t.turn) [u, w] = [w, -u];
      uv[2 * c] = (u + sx) / t.w;
      uv[2 * c + 1] = (w + sy) / t.h;
    }
  }
  const r = m.share();
  r.uv = uv;
  r.uvKeep = 1;
  return r;
}
