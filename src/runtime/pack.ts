/** Malhas em forma transportável (só vetores), resumo de conteúdo e "cozimento" para a GPU. */
import { type Attr, Mesh } from '../kernel/mesh.ts';
import { unwrap } from '../kernel/unwrap.ts';
import { unwrapTwins } from '../kernel/twins.ts';
import { buffers } from '../kernel/render.ts';
import { geoMaps } from '../material/geomaps.ts';
import type { BakeGeo } from '../material/baker.ts';

export interface Packed {
  P: Float32Array;
  S: Uint32Array;
  C: Uint32Array;
  G: Uint16Array;
  groups: string[];
  attrs: Record<string, Attr>;
  uv: Float32Array | null;
  st: Float32Array | null;
  crease: Float64Array | null;
  smooth: number;
  stRaw?: boolean;
  uvKeep?: number;
  twin?: boolean;
}
export function pack(m: Mesh): Packed {
  return {
    P: m.P,
    S: m.S,
    C: m.C,
    G: m.G,
    groups: m.groups,
    attrs: m.attrs,
    uv: m.uv,
    st: m.st,
    crease: m.crease?.size ? Float64Array.from([...m.crease].flat()) : null,
    smooth: m.smooth,
    ...(m.stRaw ? { stRaw: true } : {}),
    ...(m.uvKeep ? { uvKeep: m.uvKeep } : {}),
    ...(m.twin ? { twin: true } : {}),
  };
}
export function unpack(p: Packed): Mesh {
  const m = new Mesh(p.P, p.S, p.C, p.G);
  m.groups = p.groups;
  m.attrs = p.attrs;
  m.uv = p.uv;
  m.st = p.st;
  m.smooth = p.smooth;
  m.stRaw = !!p.stRaw;
  m.uvKeep = p.uvKeep ?? 0;
  m.twin = !!p.twin;
  if (p.crease) {
    m.crease = new Map();
    for (let i = 0; i < p.crease.length; i += 2) m.crease.set(p.crease[i], p.crease[i + 1]);
  }
  return m;
}
/** resumo de 64 bits do conteúdo */
export function digest(parts: (ArrayBufferView | string | number | null | undefined)[]): string {
  let a = 0x9e3779b9 | 0,
    b = 0x85ebca6b | 0;
  const w = (x: number) => {
    a = Math.imul(a ^ x, 0xcc9e2d51);
    a ^= a >>> 15;
    b = Math.imul(b + x, 0x1b873593) ^ (a >>> 3);
  };
  for (const p of parts) {
    if (p === null || p === undefined) {
      w(7);
      continue;
    }
    if (typeof p === 'number') {
      w(p | 0);
      w(Math.round((p % 1) * 1e6));
      continue;
    }
    if (typeof p === 'string') {
      w(p.length);
      for (let i = 0; i < p.length; i++) w(p.charCodeAt(i));
      continue;
    }
    w(p.byteLength);
    const n = p.byteLength >> 2;
    if (p.byteOffset % 4 === 0) {
      const u = new Int32Array(p.buffer, p.byteOffset, n);
      for (let i = 0; i < n; i++) w(u[i]);
      for (let i = n * 4; i < p.byteLength; i++) w(new Uint8Array(p.buffer, p.byteOffset)[i]);
    } else {
      const u = new Uint8Array(p.buffer, p.byteOffset, p.byteLength);
      for (let i = 0; i < u.length; i++) w(u[i]);
    }
  }
  b ^= b >>> 13;
  a ^= b << 7;
  const h = (x: number) => (x >>> 0).toString(36).padStart(7, '0');
  return h(a) + h(Math.imul(b, 0xc2b2ae35) ^ a);
}
export const meshId = (p: Packed) =>
  'm' +
  digest([
    p.P,
    p.S,
    p.C,
    p.G,
    p.groups.join('\n'),
    ...Object.keys(p.attrs)
      .sort()
      .flatMap((k) => [k, p.attrs[k].data]),
    p.uv,
    p.st,
    p.crease,
    p.smooth,
    ...(p.uvKeep ? [p.uvKeep] : []),
    ...(p.twin ? ['twin'] : []),
  ]);
export interface Cooked extends BakeGeo {
  /** vértice da malha de cada vértice de render */ src: Uint32Array;
  /** face da malha de cada triângulo */ triFace: Uint32Array;
  edges: Uint32Array | Float32Array | null;
  stretch: number;
  charts: number;
  coverage: number;
}
/** abre UV, separa cantos, calcula tangentes e mapas de aresta/cavidade */
export function cook(m: Mesh): Cooked {
  const t =
      m.uv && m.uvKeep
        ? { mesh: m, info: { density: density(m), charts: 0, coverage: 0, stretch: 1, flipped: 0 } }
        : (m.twin ? unwrapTwins : unwrap)(m, m.stRaw ? { useSt: false } : {}),
    b = buffers(t.mesh),
    bb = m.bounds(),
    attrs: Record<string, Float32Array> = {};
  for (const k in m.attrs)
    if (m.attrs[k].size === 1) {
      const d = m.attrs[k].data,
        o = new Float32Array(b.src.length);
      for (let i = 0; i < o.length; i++) o[i] = d[b.src[i]];
      attrs[k] = o;
    }
  let bones: Pick<Cooked, 'joints' | 'weights'> = {};
  if (m.attrs.skinJ && m.attrs.skinW) {
    const J = m.attrs.skinJ.data,
      W = m.attrs.skinW.data,
      joints = new Uint16Array(4 * b.src.length),
      weights = new Float32Array(4 * b.src.length);
    for (let i = 0; i < b.src.length; i++)
      for (let q = 0; q < 4; q++) {
        joints[4 * i + q] = J[4 * b.src[i] + q];
        weights[4 * i + q] = W[4 * b.src[i] + q];
      }
    bones = { joints, weights };
  }
  return {
    position: b.position,
    normal: b.normal,
    uv: b.uv,
    tangent: b.tangent,
    metric: b.metric,
    st: b.st,
    color: b.color,
    index: b.index,
    groups: b.groups,
    attrs,
    geo: m.uvKeep > 0 ? { data: new Uint8Array([0, 0, 128, 255]), res: 1, radius: 0.01 } : geoMaps(t.mesh, { density: t.info.density }),
    ...(m.uvKeep === 1 ? { tiled: true } : m.uvKeep > 0 ? { maxRes: m.uvKeep } : {}),
    ...(m.twin ? { twin: true } : {}),
    density: t.info.density,
    min: bb.min,
    size: bb.size,
    src: b.src,
    triFace: b.triFace,
    edges: b.edges as any,
    stretch: t.info.stretch,
    charts: t.info.charts,
    coverage: t.info.coverage,
    ...bones,
  };
}
/** unidades de UV por metro de uma malha que já veio com UV */
export function density(m: Mesh): number {
  let a = 0,
    u = 0;
  const N = m.faceNormals();
  for (let f = 0; f < m.nF; f++) {
    a += N[4 * f + 3];
    let s = 0;
    for (let c = m.S[f] + 1; c < m.S[f + 1] - 1; c++) {
      const q = m.uv!,
        o = m.S[f];
      s += (q[2 * c] - q[2 * o]) * (q[2 * c + 3] - q[2 * o + 1]) - (q[2 * c + 1] - q[2 * o + 1]) * (q[2 * c + 2] - q[2 * o]);
    }
    u += Math.abs(s) / 2;
  }
  return Math.sqrt(u / (a || 1)) || 1;
}
/** lista os buffers para transferência sem cópia */
export function transfers(o: any, out = new Set<ArrayBuffer>()): ArrayBuffer[] {
  if (!o || typeof o !== 'object') return [...out];
  if (ArrayBuffer.isView(o)) {
    if (o.buffer instanceof ArrayBuffer) out.add(o.buffer);
    return [...out];
  }
  for (const v of Object.values(o)) transfers(v, out);
  return [...out];
}
