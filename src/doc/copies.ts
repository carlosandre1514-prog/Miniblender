/** Cópias de uma peça já contando os grupos repetidos em que ela está. */
import { type M4, type V3, mmul, rotationEuler, scaling, translation } from '../kernel/math.ts';

interface Node {
  at: V3;
  rot: V3;
  scale: V3;
  parent: string | null;
  inst?: string;
}
export const localOf = (o: { at: V3; rot: V3; scale: V3 }): M4 => mmul(translation(o.at), mmul(rotationEuler(o.rot), scaling(o.scale)));
/** inversa de uma matriz afim */
export function inverse(M: ArrayLike<number>): M4 {
  const [a, b, c, , d, e, f, , g, h, i, , x, y, z] = Array.from(M),
    A = e * i - f * h,
    B = f * g - d * i,
    C = d * h - e * g,
    D = a * A + b * B + c * C || 1e-30,
    r = [
      A / D,
      (c * h - b * i) / D,
      (b * f - c * e) / D,
      B / D,
      (a * i - c * g) / D,
      (c * d - a * f) / D,
      C / D,
      (b * g - a * h) / D,
      (a * e - b * d) / D,
    ];
  return [
    r[0],
    r[1],
    r[2],
    0,
    r[3],
    r[4],
    r[5],
    0,
    r[6],
    r[7],
    r[8],
    0,
    -(r[0] * x + r[3] * y + r[6] * z),
    -(r[1] * x + r[4] * y + r[7] * z),
    -(r[2] * x + r[5] * y + r[8] * z),
    1,
  ] as M4;
}
const mulInto = (A: ArrayLike<number>, i: number, B: ArrayLike<number>, j: number, o: Float32Array, k: number) => {
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++)
      o[k + 4 * c + r] =
        A[i + r] * B[j + 4 * c] + A[i + 4 + r] * B[j + 4 * c + 1] + A[i + 8 + r] * B[j + 4 * c + 2] + A[i + 12 + r] * B[j + 4 * c + 3];
};
/** grupos repetidos acima da peça, do mais de fora para o mais de dentro */
export function repeated(get: (id: string) => Node | undefined, o: Node): boolean {
  let p = o.parent,
    g = 0;
  while (p && g++ < 60) {
    const q = get(p);
    if (!q) return false;
    if (q.inst) return true;
    p = q.parent;
  }
  return false;
}
/**
 * Matrizes de todas as cópias, no espaço da própria peça: mundo = matriz(peça) × cópia.
 * Sem grupo repetido por cima, é a lista da própria peça; null quando ela é única.
 */
export function copies(
  get: (id: string) => Node | undefined,
  blob: (id: string) => Float32Array | undefined,
  o: Node,
): Float32Array | null {
  const own = o.inst ? (blob(o.inst) ?? null) : null;
  if (!repeated(get, o)) return own;
  const chain: Node[] = [o];
  let p = o.parent,
    top = 0,
    g = 0;
  while (p && g++ < 60) {
    const q = get(p);
    if (!q) break;
    chain.push(q);
    if (q.inst) top = chain.length;
    p = q.parent;
  }
  chain.length = top;
  // de fora para dentro: conjunto de transformações relativas ao grupo mais de fora
  let S = blob(chain[top - 1].inst!) ?? new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
    L: M4 = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  for (let i = top - 2; i >= 0; i--) {
    const M = localOf(chain[i]),
      I = chain[i].inst ? blob(chain[i].inst!) : null,
      n = S.length / 16,
      k = I ? I.length / 16 : 1,
      out = new Float32Array(16 * n * k),
      t = new Float32Array(16);
    L = mmul(L, M);
    for (let a = 0; a < n; a++) {
      mulInto(S, 16 * a, M, 0, t, 0);
      if (!I) out.set(t, 16 * a);
      else for (let b = 0; b < k; b++) mulInto(t, 0, I, 16 * b, out, 16 * (a * k + b));
    }
    S = out;
  }
  const V = inverse(L),
    R = new Float32Array(S.length);
  for (let a = 0; a < S.length; a += 16) mulInto(V, 0, S, a, R, a);
  return R;
}
/** muda quando muda qualquer coisa que altere as cópias */
export function copyKey(get: (id: string) => Node | undefined, o: Node): string {
  if (!repeated(get, o)) return o.inst ?? '';
  let s = (o.inst ?? '') + '|' + [o.at, o.rot, o.scale].join(),
    p = o.parent,
    g = 0;
  while (p && g++ < 60) {
    const q = get(p);
    if (!q) break;
    s += '|' + (q.inst ?? '') + [q.at, q.rot, q.scale].join();
    p = q.parent;
  }
  return s;
}
