import type { V3 } from '../kernel/math.ts';

/** como o valor chega a uma chave, a partir da anterior */
export type Ease = 'suave' | 'linear' | 'entra' | 'sai' | 'passo';
export const EASES: Ease[] = ['suave', 'linear', 'entra', 'sai', 'passo'];
/** Chave de animação. Posição e giro são somados ao repouso da peça, nos eixos do pai (posição) e dela mesma (giro, em graus). */
export interface Key {
  t: number;
  at?: V3;
  rot?: V3;
  show?: boolean;
  ease?: Ease;
}
export interface Clip {
  name: string;
  seconds: number;
  loop?: boolean;
  tracks: Record<string, Key[]>;
  /** momentos marcados, para som e lógica do jogo: [segundo, nome] */ cues?: [number, string][];
}
export interface Pose {
  at: V3;
  rot: V3;
  show: boolean;
}
const curve = (e: Ease | undefined, k: number) =>
  e === 'linear' ? k : e === 'entra' ? k * k : e === 'sai' ? k * (2 - k) : e === 'passo' ? (k < 1 ? 0 : 1) : k * k * (3 - 2 * k);
function channel(K: Key[], c: 'at' | 'rot', t: number): V3 {
  let a: Key | null = null;
  for (const q of K) {
    if (!q[c]) continue;
    if (q.t > t) {
      if (!a) return q[c]!;
      const k = curve(q.ease, (t - a.t) / (q.t - a.t)),
        u = a[c]!,
        v = q[c]!;
      return [u[0] + (v[0] - u[0]) * k, u[1] + (v[1] - u[1]) * k, u[2] + (v[2] - u[2]) * k];
    }
    a = q;
  }
  return a ? a[c]! : [0, 0, 0];
}
/** deslocamento de cada peça animada no segundo t */
export function poseAt(c: Clip, t: number): Map<string, Pose> {
  const u = c.loop && c.seconds > 0 ? ((t % c.seconds) + c.seconds) % c.seconds : Math.min(Math.max(t, 0), c.seconds),
    M = new Map<string, Pose>();
  for (const k in c.tracks) {
    const K = c.tracks[k];
    let show = K.find((q) => q.show !== undefined)?.show ?? true;
    for (const q of K) if (q.show !== undefined && q.t <= u + 1e-6) show = q.show;
    M.set(k, { at: channel(K, 'at', u), rot: channel(K, 'rot', u), show });
  }
  return M;
}
/** instantes onde a curva precisa de amostra: as chaves e, entre elas, passos de 1/fps */
export function sampleTimes(c: Clip, id: string, fps = 30): number[] {
  const K = c.tracks[id],
    T = new Set<number>([0, c.seconds]);
  for (let i = 0; i < K.length; i++) {
    T.add(K[i].t);
    if (!i) continue;
    const a = K[i - 1].t,
      n = Math.ceil((K[i].t - a) * fps);
    if (K[i].ease === 'linear' && K[i].rot === undefined) continue;
    for (let j = 1; j < n; j++) T.add(a + ((K[i].t - a) * j) / n);
  }
  return [...T].filter((t) => t >= 0 && t <= c.seconds).sort((a, b) => a - b);
}
const v3 = (v: any): v is V3 => Array.isArray(v) && v.length === 3 && v.every((x) => Number.isFinite(x));
/** confere e arruma um clipe vindo de uma receita */
export function makeClip(
  name: string,
  o: { seconds?: number; loop?: boolean; cues?: [number, string][] },
  tracks: Record<string, any[]>,
): Clip {
  const w = `anim("${name}")`,
    out: Record<string, Key[]> = {};
  let end = 0;
  for (const k in tracks) {
    const L = tracks[k];
    if (!Array.isArray(L) || !L.length)
      throw new Error(`${w}: a trilha "${k}" deve ser uma lista de chaves [segundo, {at, rot, show, ease}].`);
    out[k] = L.map((q, i) => {
      const [t, p] = Array.isArray(q) ? q : [q?.t, q];
      if (!Number.isFinite(t) || t < 0) throw new Error(`${w}: a chave ${i + 1} de "${k}" não tem um tempo válido.`);
      const { at, rot, show, ease } = p ?? {};
      if (at !== undefined && !v3(at)) throw new Error(`${w}: at da chave ${i + 1} de "${k}" deve ser [x,y,z].`);
      if (rot !== undefined && !v3(rot)) throw new Error(`${w}: rot da chave ${i + 1} de "${k}" deve ser [x,y,z] em graus.`);
      if (ease !== undefined && !EASES.includes(ease)) throw new Error(`${w}: ease "${ease}" não existe. Use: ${EASES.join(', ')}.`);
      end = Math.max(end, t);
      return { t, ...(at && { at }), ...(rot && { rot }), ...(show !== undefined && { show: !!show }), ...(ease && { ease }) };
    }).sort((a, b) => a.t - b.t);
  }
  const seconds = o.seconds ?? end;
  if (!(seconds > 0)) throw new Error(`${w}: a duração precisa ser maior que zero.`);
  return { name, seconds, ...(o.loop && { loop: true }), tracks: out, ...(o.cues?.length && { cues: o.cues }) };
}
