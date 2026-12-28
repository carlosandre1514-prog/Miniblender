/** Pesos do esqueleto: quais ossos levam cada ponto de uma malha, copiados do corpo que está por baixo dela. */
import { bvhOf } from './bvh.ts';
import { type M4, type V3, dot, norm, sub, xf } from './math.ts';
import { Mesh, compact } from './mesh.ts';

/** corpo de referência, já na pose em que as roupas foram modeladas */
export interface Body {
  /** nomes dos ossos */ bones: string[];
  /** índice do osso de cima, ou −1 */ parent: number[];
  /** juntas na pose, em metros */ at: V3[];
  mesh: Mesh;
  /** quatro ossos por vértice de mesh */ j: Uint8Array;
  /** e a parte de cada um, de 0 a 1 */ w: Float32Array;
  /** pele pronta: posição de cada ponto e a parte de todos os ossos nele, na ordem de skinI (que começa em 1) */ skin?: {
    P: Float32Array;
    w: Float32Array;
  };
}
export interface WeighOpts {
  /** leva a malha para o espaço do corpo */ M?: M4;
  /** ossos que podem puxar esta peça; os outros são ignorados */ only?: string[];
  /** passadas de suavização dos pesos ao longo da malha (padrão 4) */ smooth?: number;
  /** pelo e cabelo de groom(): a mecha inteira segue a raiz dela (muito mais rápido, e a mecha não estica na junta) */ strands?: boolean;
  /** ajuste à mão de cada ponto: muda os pesos w, por nome de osso */ edit?: (p: V3, w: Record<string, number>, i: number) => void;
}
const parts = new WeakMap<Body, Map<string, { mesh: Mesh; id: Int32Array }>>();
/** só o pedaço do corpo que obedece aos ossos pedidos */
function portion(b: Body, only: string[]): { mesh: Mesh; id: Int32Array } {
  let m = parts.get(b);
  if (!m) parts.set(b, (m = new Map()));
  const k = [...only].sort().join();
  let r = m.get(k);
  if (r) return r;
  const ok = new Uint8Array(b.bones.length);
  for (const n of only) {
    const i = b.bones.indexOf(n);
    if (i < 0) throw new Error(`pesos: o osso "${n}" não existe. Use: ${b.bones.join(', ')}.`);
    ok[i] = 1;
  }
  const { S, C } = b.mesh,
    S2 = [0],
    C2: number[] = [],
    own = new Float32Array(b.mesh.nV);
  for (let v = 0; v < own.length; v++) for (let q = 0; q < 4; q++) if (ok[b.j[4 * v + q]]) own[v] += b.w[4 * v + q];
  for (let f = 0; f < b.mesh.nF; f++) {
    let s = 0;
    for (let c = S[f]; c < S[f + 1]; c++) s += own[C[c]];
    if (s < 0.5 * (S[f + 1] - S[f])) continue;
    for (let c = S[f]; c < S[f + 1]; c++) C2.push(C[c]);
    S2.push(C2.length);
  }
  if (S2.length < 2) throw new Error(`pesos: nenhuma parte do corpo obedece a ${only.join(', ')}.`);
  const all = new Mesh(b.mesh.P, S2, C2);
  all.attrs = { id: { size: 1, data: Float32Array.from({ length: b.mesh.nV }, (_, i) => i) } };
  const mesh = compact(all);
  m.set(k, (r = { mesh, id: Int32Array.from(mesh.attrs.id.data) }));
  return r;
}

/**
 * Copia para a malha os pesos do ponto mais próximo do corpo que olha para o mesmo lado (a manga não pega o peso do tronco
 * ao lado dela). O resultado vai nos atributos skinJ e skinW, quatro ossos por ponto.
 */
export function weigh(m: Mesh, b: Body, o: WeighOpts = {}): Mesh {
  const nB = b.bones.length,
    nV = m.nV,
    src = o.only ? portion(b, o.only) : null,
    body = src?.mesh ?? b.mesh,
    ok = o.only ? b.bones.map((n) => o.only!.includes(n)) : null,
    tree = bvhOf(body),
    W = new Float32Array(nV * nB),
    N = m.vertNormals(),
    M = o.M,
    FN = body.faceNormals();
  const X = new Float32Array(3 * nV),
    Y = new Float32Array(3 * nV),
    inside = new Uint8Array(nV),
    lead = o.strands ? leads(m) : null;
  let ins = 0;
  // ponto da própria pele do corpo, no lugar dele: o peso já é conhecido
  const I = m.attrs.skinI?.data,
    own = I && b.skin && !lead ? new Uint8Array(nV) : null,
    nS = b.skin ? b.skin.P.length / 3 : 0,
    nW = b.skin ? b.skin.w.length / nS : 0;
  if (own && I)
    for (let v = 0; v < nV; v++) {
      const i = I[v] - 1;
      if (!(i >= 0 && i < nS) || i % 1) continue;
      const p0: V3 = [m.P[3 * v], m.P[3 * v + 1], m.P[3 * v + 2]],
        p = M ? xf(M, p0) : p0,
        S = b.skin!;
      if (Math.hypot(p[0] - S.P[3 * i], p[1] - S.P[3 * i + 1], p[2] - S.P[3 * i + 2]) > 0.08) continue;
      let t = 0;
      for (let j = 0; j < nW; j++) if (!ok || ok[j]) t += W[v * nB + j] = S.w[i * nW + j];
      if (t > 0.3) own[v] = 1;
      else W.fill(0, v * nB, v * nB + nB);
    }
  for (let v = 0; v < nV; v++) {
    if ((lead && lead[v] !== v) || own?.[v]) continue;
    const p0: V3 = [m.P[3 * v], m.P[3 * v + 1], m.P[3 * v + 2]],
      n0: V3 = [N[3 * v], N[3 * v + 1], N[3 * v + 2]],
      p = M ? xf(M, p0) : p0,
      // normal levada pela matriz: giro, escala uniforme e espelho bastam para peças de roupa
      n: V3 = M ? norm(sub(xf(M, [p0[0] + n0[0], p0[1] + n0[1], p0[2] + n0[2]]), p)) : n0,
      h = tree.closest(p);
    X.set(p, 3 * v);
    Y.set(n, 3 * v);
    if (h && h.d > 1e-4 && dot(n, sub(p, h.p)) < 0) ins += inside[v] = 1;
  }
  // roupa com parede dupla tem o avesso virado para o corpo em perto de metade dos pontos. Bem menos que isso é pano de uma
  // camada só passando rente a outro membro (a manga ao lado do tronco, uma perna da calça ao lado da outra): vale o lado de fora
  const lined = ins > 0.3 * nV;
  for (let v = 0; v < nV; v++) {
    if ((lead && lead[v] !== v) || own?.[v]) continue;
    const p: V3 = [X[3 * v], X[3 * v + 1], X[3 * v + 2]],
      k = lined && inside[v] ? -1 : 1,
      n: V3 = [k * Y[3 * v], k * Y[3 * v + 1], k * Y[3 * v + 2]];
    let h = tree.closest(p);
    if (!h) continue;
    if (!lead && dot(n, h.n) < 0.1)
      h = tree.closest(p, Math.max(0.06, h.d * 3), (f) => FN[4 * f] * n[0] + FN[4 * f + 1] * n[1] + FN[4 * f + 2] * n[2] > 0.1) ?? h;
    const c = [1 - h.u - h.v, h.u, h.v];
    for (let k = 0; k < 3; k++) {
      let i = tree.T[3 * h.tri + k];
      if (src) i = src.id[i];
      for (let q = 0; q < 4; q++) {
        const w = b.w[4 * i + q];
        if (w && (!ok || ok[b.j[4 * i + q]])) W[v * nB + b.j[4 * i + q]] += w * c[k];
      }
    }
  }
  const used: number[] = [];
  for (let j = 0; j < nB; j++) {
    let any = false;
    for (let v = 0; v < nV && !any; v++) any = W[v * nB + j] > 0;
    if (any) used.push(j);
  }
  // suaviza ao longo da malha
  const it = lead ? 0 : (o.smooth ?? 4);
  if (it) {
    const { ea, eb, nE } = m.topo,
      deg = new Float32Array(nV),
      X = new Float32Array(nV);
    for (let e = 0; e < nE; e++) {
      deg[ea[e]]++;
      deg[eb[e]]++;
    }
    for (const j of used) {
      for (let k = 0; k < it; k++) {
        X.fill(0);
        for (let e = 0; e < nE; e++) {
          const a = ea[e],
            c = eb[e];
          X[a] += W[c * nB + j];
          X[c] += W[a * nB + j];
        }
        for (let v = 0; v < nV; v++) if (deg[v]) W[v * nB + j] = 0.5 * W[v * nB + j] + (0.5 * X[v]) / deg[v];
      }
    }
  }
  if (o.edit) {
    const r: Record<string, number> = {};
    for (let v = 0; v < nV; v++) {
      if (lead && lead[v] !== v) continue;
      for (const k in r) delete r[k];
      for (const j of used) if (W[v * nB + j] > 1e-4) r[b.bones[j]] = W[v * nB + j];
      const p0: V3 = [m.P[3 * v], m.P[3 * v + 1], m.P[3 * v + 2]];
      o.edit(M ? xf(M, p0) : p0, r, v);
      W.fill(0, v * nB, v * nB + nB);
      for (const k in r) {
        const j = b.bones.indexOf(k);
        if (j < 0) throw new Error(`pesos: o osso "${k}" não existe. Use: ${b.bones.join(', ')}.`);
        W[v * nB + j] = Math.max(0, r[k]);
      }
    }
  }
  if (lead) for (let v = 0; v < nV; v++) if (lead[v] !== v) W.copyWithin(v * nB, lead[v] * nB, lead[v] * nB + nB);
  return top4(m, W, nB);
}
/** primeiro ponto da mecha de cada ponto: groom() põe as mechas em sequência, da raiz (root = 0) para a ponta */
function leads(m: Mesh): Uint32Array {
  const R = m.attrs.root?.data,
    r = new Uint32Array(m.nV);
  if (!R) throw new Error('pesos: strands serve para malha de groom(), que tem o atributo root.');
  for (let v = 0, a = 0; v < m.nV; v++) {
    if (R[v] === 0 && (v === 0 || R[v - 1] > 0)) a = v;
    r[v] = a;
  }
  return r;
}
/** peso total num osso só */
export function stiff(m: Mesh, bone: number): Mesh {
  const J = new Float32Array(4 * m.nV),
    W = new Float32Array(4 * m.nV);
  for (let v = 0; v < m.nV; v++) {
    J[4 * v] = bone;
    W[4 * v] = 1;
  }
  return m.share({ attrs: { ...m.attrs, skinJ: { size: 4, data: J }, skinW: { size: 4, data: W } } });
}
/** guarda os quatro maiores pesos de cada ponto, somando 1 */
function top4(m: Mesh, W: Float32Array, nB: number): Mesh {
  const nV = m.nV,
    J = new Float32Array(4 * nV),
    Q = new Float32Array(4 * nV);
  for (let v = 0; v < nV; v++) {
    let s = 0;
    for (let q = 0; q < 4; q++) {
      let bj = -1,
        bw = 0.004;
      for (let j = 0; j < nB; j++) {
        const w = W[v * nB + j];
        if (w > bw) {
          bw = w;
          bj = j;
        }
      }
      if (bj < 0) break;
      J[4 * v + q] = bj;
      Q[4 * v + q] = bw;
      W[v * nB + bj] = 0;
      s += bw;
    }
    if (!s) Q[4 * v] = s = 1;
    for (let q = 0; q < 4; q++) Q[4 * v + q] /= s;
  }
  return m.share({ attrs: { ...m.attrs, skinJ: { size: 4, data: J }, skinW: { size: 4, data: Q } } });
}
/** deixa só os ossos que a malha usa; devolve a lista deles na nova ordem */
export function tidy(m: Mesh): { mesh: Mesh; bones: number[] } {
  const J = m.attrs.skinJ.data,
    W = m.attrs.skinW.data,
    bones: number[] = [],
    at = new Map<number, number>(),
    J2 = new Float32Array(J.length);
  for (let i = 0; i < J.length; i++) {
    if (!W[i]) continue;
    let k = at.get(J[i]);
    if (k === undefined) {
      at.set(J[i], (k = bones.length));
      bones.push(J[i]);
    }
    J2[i] = k;
  }
  return { mesh: m.share({ attrs: { ...m.attrs, skinJ: { size: 4, data: J2 } } }), bones };
}
