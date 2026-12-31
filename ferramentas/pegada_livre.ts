/**
 * Pegadas que não são de fuzil nem de pistola de carregador: cabo de faca e de espada, punho e corda de arco, tubo de lança-foguete, granada
 * de mão, e as peças que uma mão acompanha na recarga (braço do tambor, tampa, cartucho, pino). As medidas saem do modelo, como as outras.
 * Quem chama é ferramentas/postura.ts.
 */
import * as M from '../src/kernel/math.ts';
import { field } from '../src/runtime/field.ts';
import { type DigitWish, type Digit, type Dist, type Grip, grasp, type HandModel } from '../src/runtime/grasp.ts';
import { shifted } from '../src/runtime/measure.ts';
import { pegasDoClipe } from '../jogo/acoes.js';
import { cilindroNaMao, DADOS, type Maos, melhor, type Pegada, pontaDe, type Pose } from './pegada.ts';
import { Glb } from './pegada/glb.ts';

type V3 = M.V3;
type Side = 'L' | 'R';
export interface Estacao {
  em: string;
  p: number[];
  q: number[];
  d?: number[][];
}
/** um cabo para a mão abraçar, nos eixos da arma a partir do ponto da mão direita */
interface Cabo {
  /** ponto do cabo onde a palma encosta */ c: V3;
  /** para onde o polegar aponta ao longo do cabo */ eixo: V3;
  /** para onde a palma olha */ olha: V3;
  /** peças que não contam */ sem?: RegExp;
  dedos?: Partial<Record<Digit, DigitWish>>;
  /** giros a tentar em volta do cabo, em graus */ rola?: number[];
  /** quanto os nós dos dedos se inclinam para a ponta do polegar: um cabo de lâmina cruza a palma na diagonal */ cruza?: number[];
  /** meia largura do cabo, quando não é para medir */ raio?: number;
}
const junta = (g: Glb, ok: (n: string) => boolean) => {
    const L = g.parts().filter((p) => ok(p.path.join('/'))),
      r = new Float32Array(L.reduce((a, p) => a + p.tris.length, 0));
    let k = 0;
    for (const p of L) {
      r.set(p.tris, k);
      k += p.tris.length;
    }
    return r;
  },
  caixa = (T: Float32Array) => {
    const lo: V3 = [9, 9, 9],
      hi: V3 = [-9, -9, -9];
    for (let i = 0; i < T.length; i++) [lo[i % 3], hi[i % 3]] = [Math.min(lo[i % 3], T[i]), Math.max(hi[i % 3], T[i])];
    return { c: [0, 1, 2].map((i) => (lo[i] + hi[i]) / 2) as V3, meio: [0, 1, 2].map((i) => (hi[i] - lo[i]) / 2) as V3 };
  };
/** a mão fechada em volta de um cabo. T = malha da arma com a origem no ponto da mão direita */
export function abraca(H: HandModel, T: Float32Array, o: Cabo): Grip {
  const e = M.norm(o.eixo),
    n0 = M.norm(M.sub(o.olha, M.mul(e, M.dot(o.olha, e)))),
    s = Math.sign(M.dot(M.cross(H.f, H.n), H.t)),
    k = H.long / 0.109;
  // o meio do cabo naquela altura, e quanto ele tem do meio até a palma
  let raio = o.raio ?? 0,
    c = o.c;
  if (!raio) {
    const l = M.cross(n0, e),
      b = 0.05,
      d = field(T, { min: M.sub(o.c, [b, b, b]), max: M.add(o.c, [b, b, b]), cell: 0.002 }),
      a = [9, -9, 9, -9];
    // corta o cabo em três alturas e vê até onde ele vai para cada lado
    for (const x of [-0.02, 0, 0.02])
      for (let y = -0.045; y <= 0.045; y += 0.0015)
        for (let z = -0.045; z <= 0.045; z += 0.0015)
          if (Math.hypot(y, z) < 0.045 && d(M.add(o.c, M.add(M.mul(e, x), M.add(M.mul(n0, y), M.mul(l, z))))) < 0.0012)
            a[0] = Math.min(a[0], y), a[1] = Math.max(a[1], y), a[2] = Math.min(a[2], z), a[3] = Math.max(a[3], z);
    if (a[1] < a[0]) throw new Error(`não há cabo em ${o.c}`);
    raio = (a[1] - a[0]) / 2;
    c = M.add(o.c, M.add(M.mul(n0, (a[0] + a[1]) / 2), M.mul(l, (a[2] + a[3]) / 2)));
  }
  const b = 0.13,
    d = field(T, { min: M.sub(c, [b, b, b]), max: M.add(c, [b, b, b]), cell: 0.002 }),
    L: (() => [Grip, number])[] = [];
  for (const rola of o.rola ?? [-25, 0, 25])
    for (const sobe of [-0.008, 0.008])
      for (const cruza of o.cruza ?? [-6, 8])
        L.push(() => {
          const n = M.xf(M.rotationAxis(e, rola * M.DEG), n0),
            // os nós dos dedos cruzam o cabo um pouco de través
            f = M.add(M.mul(M.cross(n, e), s * Math.cos(cruza * M.DEG)), M.mul(e, Math.sin(cruza * M.DEG))),
            at = M.sub(M.add(c, M.mul(e, sobe)), M.add(M.mul(f, 0.08 * k), M.mul(n, raio + 0.024 * k)));
          return [
            grasp(H, { at, fingers: f, palm: n }, d, { hold: d, slide: [0.018, 0.012, 0.018], turn: [10, 10, 10], wish: o.dedos }),
            0.3 * (rola / 25) ** 2,
          ];
        });
  return melhor(L);
}
/** entre o polegar e os dois primeiros dedos, por um lado da peça (1 = direito) */
function belisca(H: HandModel, T: Float32Array, l: number): Grip {
  const [cx, cy, cz] = pontaDe(T, l, 0.016),
    c: V3 = [cx, cy, cz - l * 0.007],
    d = field(T, { min: M.sub(c, [0.06, 0.06, 0.05]), max: M.add(c, [0.06, 0.06, 0.05]), cell: 0.0015 }),
    k = H.long / 0.109,
    L: (() => [Grip, number])[] = [];
  for (const sobe of [-10, 15])
    for (const vira of [-40, -20])
      for (const rola of [-30, 0, 30])
        L.push(() => {
          const [a, b] = [sobe * M.DEG, l * vira * M.DEG],
            f: V3 = [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)],
            n0 = M.norm(M.sub([0, 0, -l], M.mul(f, -l * f[2]))),
            q = M.xf(M.rotationAxis(f, l * rola * M.DEG), n0);
          return [
            grasp(H, { at: M.sub(c, M.add(M.mul(f, 0.118 * k), M.mul(q, 0.045 * k))), fingers: f, palm: q }, d, {
              hold: d,
              slide: [0.02, 0.02, 0.02],
              turn: [10, 10, 10],
              wish: { ring: { mode: 'rest' }, pinky: { mode: 'rest' } },
            }),
            0,
          ];
        });
  return melhor(L);
}
const REDONDA = /^(cartuchos?|capsula|granada|cartucho_direito)$/;
/** as mãos nas peças que elas acompanham na recarga: 'peça:mão' → lugar a partir do eixo da peça */
export async function pegasDe(id: string, M_: Maos, x: any, pente?: Grip): Promise<Record<string, Estacao>> {
  const g = await Glb.open(`${DADOS}${id}.glb`),
    dir = g.at('soquete_mao_direita')!,
    r: Record<string, Estacao> = {},
    L: [Side, string][] = pegasDoClipe(x) as any;
  if (x.pino) L.push(['L', x.pino.replace('eixo_', '')]);
  for (const [l, n] of L) {
    const no = 'eixo_' + n,
      at = g.at(no);
    if (!at) throw new Error(`${id}: não tem ${no}`);
    const T = shifted(
        junta(g, (p) => p.split('/').includes(no)),
        dir,
      ),
      casa = M.sub(at, dir);
    if (!T.length) throw new Error(`${id}: ${no} está vazia`);
    let G: Grip;
    if (n === 'carregador' && pente && l === 'L') G = pente;
    else if (REDONDA.test(n)) {
      const b = caixa(T),
        olha: V3 = l === 'L' ? (id === 'win1887' ? [0, -0.7, 0.7] : id === 'rpg7' ? [0, 0.4, 0.9] : [0, 0, 1]) : [0, -0.75, -0.65];
      // de um foguete, só o corpo do meio
      const raio = Math.min(0.043, Math.max(b.meio[1], b.meio[2])),
        G0 = cilindroNaMao(M_.mao[l], raio, Math.min(0.06, b.meio[0]), olha);
      G = { ...G0, at: M.add(G0.at, b.c) };
    } else G = belisca(M_.mao[l], T, l === 'L' ? -1 : 1);
    const p = M_.pose(l, G, casa);
    r[n + ':' + l] = { em: no, p: p.p, q: p.q, d: p.d };
  }
  return r;
}
/** onde cada mão pega, para o que não se segura como fuzil; o ponto é a partir do soquete da mão direita */
const APONTA = { index: { mode: 'along' as const, dir: [1, 0.05, -0.03] as V3 } };
function cabosDe(id: string, x: any, no: (n: string) => V3): { D: Cabo; E?: Cabo } {
  const O: V3 = [0, 0, 0];
  if (x.tipo === 'branca') {
    if (x.jeito === 'garra') return { D: { c: O, eixo: [-1, 0, 0], olha: [0, 0.1, -1], cruza: [5, 20] } };
    const D: Cabo = { c: O, eixo: [1, 0, 0], olha: [0, -0.25, -1], sem: /bainha/, cruza: [18, 32] };
    // na espada, a esquerda fecha o fim do cabo pelo outro lado
    return x.duas ? { D, E: { c: no('soquete_mao_esquerda'), eixo: [1, 0, 0], olha: [0, -0.25, 1], sem: /bainha/, cruza: [18, 32] } } : { D };
  }
  if (x.tipo === 'granada') return { D: { c: O, eixo: [0, 1, 0], olha: [0.25, 0, -1], rola: x.cabo ? [-25, 0, 25] : [-15, 15] } };
  if (x.jeito === 'quadril')
    return { D: { c: O, eixo: [0.25, 1, 0], olha: [0.12, 0, -1], dedos: APONTA }, E: { c: no('soquete_mao_esquerda'), eixo: [-1, 0, 0], olha: [0, -1, 0.15] } };
  if (id === 'at4')
    // a direita deitada no lado de cima do tubo, com o polegar para o botão; a esquerda no punho dobrável
    return {
      D: { c: [-0.005, -0.046, 0.018], eixo: [0.15, 0.77, -0.64], olha: [0, -0.64, -0.77], raio: 0.004, rola: [-12, 0, 12], cruza: [0, 14] },
      E: { c: no('soquete_mao_esquerda'), eixo: [0, 1, 0], olha: [0.25, 0, 1] },
    };
  return {
    D: { c: O, eixo: [0.25, 1, 0], olha: [0.12, 0, -1], dedos: APONTA },
    // por baixo do tubo, à frente do punho do gatilho
    E: { c: [0.145, no('soquete_boca')[1], 0], eixo: [1, 0, 0], olha: [0, 1, 0.2], sem: /granada|massa/, cruza: [30, 44] },
  };
}
export async function pegadaLivre(id: string, M_: Maos, x: any): Promise<Pegada> {
  const g = await Glb.open(`${DADOS}${id}.glb`),
    dir = g.at('soquete_mao_direita')!,
    no = (n: string) => M.sub(g.at(n)!, dir) as V3,
    malha = (sem?: RegExp) =>
      shifted(
        junta(g, (n) => !/capsula|eixo_bainha/.test(n) && !sem?.test(n)),
        dir,
      ),
    r = {} as Pegada;
  if (x.tipo === 'arco') {
    // três dedos na corda, por trás dela, e a esquerda empurrando o punho
    const H = M_.mao.R,
      k = H.long / 0.109,
      corda: Dist = (p) => Math.hypot(p[0], p[2]) - 0.0045,
      D = melhor(
        [-20, 0, 20].flatMap((rola) =>
          [0.092, 0.1, 0.107].map((longe) => () => {
            const f: V3 = [1, 0, 0],
              n = M.xf(M.rotationAxis(f, rola * M.DEG), [0, 0, -1] as V3);
            return [
              grasp(H, { at: M.sub([0, -0.004, 0], M.add(M.mul(f, longe * k), M.mul(n, 0.016 * k))), fingers: f, palm: n }, corda, {
                hold: corda,
                slide: [0.02, 0.014, 0.012],
                turn: [8, 8, 8],
                wish: { thumb: { mode: 'rest' }, pinky: { mode: 'rest' } },
              }),
              0,
            ] as [Grip, number];
          }),
        ),
      ),
      p = M_.pose('R', D);
    r.D = { ...p, no: p.d.slice(3, 6), puxa: p.d.slice(3, 6) };
    r.E = M_.pose('L', abraca(M_.mao.L, malha(/corda|flecha/), { c: no('soquete_mao_esquerda'), eixo: [0, 1, 0], olha: [0.45, 0, 0.9] }));
    return r;
  }
  const C = cabosDe(id, x, no),
    D = abraca(M_.mao.R, malha(C.D.sem), C.D),
    p: Pose = M_.pose('R', D);
  let puxa = p.d.slice(3, 6);
  if (C.D.dedos) {
    // o mesmo aperto, com o indicador fechado no gatilho
    const T = shifted(
        junta(g, (n) => n.includes('eixo_gatilho')),
        dir,
      ),
      b = caixa(T),
      casco = field(malha(), { min: [-0.1, -0.1, -0.08], max: [0.13, 0.13, 0.08], cell: 0.002 }),
      a = grasp(M_.mao.R, { at: D.at, fingers: D.fingers, palm: D.palm }, casco, {
        hold: casco,
        wish: { index: { mode: 'touch', point: [b.c[0] + b.meio[0] + 0.005, b.c[1] - 0.004, 0.002], dir: [-0.15, 0, -1] } },
      });
    puxa = M_.dedo('R', 'index', a.curl.index);
  }
  r.D = { ...p, no: puxa, puxa };
  if (C.E) r.E = M_.pose('L', abraca(M_.mao.L, malha(C.E.sem), C.E));
  return r;
}
