/**
 * Pegada medida: para cada arma, mede a espessura onde cada mão vai ficar e calcula quanto cada dedo do operador fecha até encostar.
 *   node ferramentas/pegada.ts [id …]        (sem nomes: todas as armas de jogo/dados)
 * Lê jogo/dados/<id>.glb e jogo/dados/bracos.glb; grava jogo/dados/pegadas.json, que o jogo usa. Toda arma nova passa por aqui.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import * as M from '../src/kernel/math.ts';
import { field } from '../src/runtime/field.ts';
import {
  type Bend,
  DIGITS,
  type Digit,
  type Dist,
  type Grip,
  grasp,
  type HandModel,
  handModel,
  matrixOf,
  measureHand,
} from '../src/runtime/grasp.ts';
import { Mesh } from '../src/kernel/mesh.ts';
import { fullHold } from '../src/runtime/body.ts';
import { Grips, HANDGUN, measurePistol } from '../src/runtime/hold.ts';
import { measureWeapon, shifted, type WeaponMeasure } from '../src/runtime/measure.ts';
import { Glb, quatOf } from './pegada/glb.ts';

type V3 = M.V3;
type M4 = M.M4;
type Side = 'L' | 'R';
type Q4 = number[];
export const RAIZ = new URL('..', import.meta.url).pathname,
  DADOS = RAIZ + 'jogo/dados/',
  SAIDA = DADOS + 'pegadas.json',
  LADO = { L: 'Left', R: 'Right' } as const,
  DEDO: Record<Digit, string> = { thumb: 'Thumb', index: 'Index', middle: 'Middle', ring: 'Ring', pinky: 'Little' },
  JUNTA = ['Proximal', 'Intermediate', 'Distal'];
/** uma mão pronta para o jogo: pulso e giro nos eixos da arma (ou da peça) e o giro de cada junta dos dedos dentro do osso de cima */
export interface Pose {
  p: number[];
  q: Q4;
  /** polegar, indicador, médio, anelar e mínimo, três juntas cada */ d: Q4[];
  /** nota da pegada: quanto menor, melhor encosta; e a pior folga e o pior aperto, em mm */ nota: number;
  folga: number;
  aperto: number;
}
export interface Pegada {
  /** mão direita no cabo, com o indicador ao longo da arma; no = encostado no gatilho, puxa = apertando */
  D: Pose & { no: Q4[]; puxa: Q4[]; /** no retém do carregador, quando ele fica do lado direito */ solta?: Q4[] };
  /** mão esquerda no guarda-mão */ E?: Pose;
  /** mão esquerda no carregador, a partir do eixo dele */ P?: Pose;
  /** mão esquerda no carregador novo, quando ela não é a mesma de tirar o velho */ N?: Pose;
  /** mão direita na bola do ferrolho, a partir do eixo dela; bola = onde ela fica */ F?: Pose & { bola?: V3 };
  /** mão esquerda na alavanca de armar do lado esquerdo, a partir do eixo dela */ G?: Pose;
  /** polegar esquerdo no retém do ferrolho; livre = ainda sem apertar */ R?: Pose & { livre: Q4[] };
  /** a mão que municia com um cartucho entre os dedos, a partir do meio dele */ C?: Pose;
  /** caminho do carregador para fora da arma, do lugar até solto: [frente, cima, giro em graus] */ trilho?: number[][];
  medidas?: Record<string, number | Record<string, number>>;
}
export class Maos {
  mao: Record<Side, HandModel>;
  private osso: Record<string, M4>;
  private constructor(osso: Record<string, M4>, pele: (s: Side) => Float32Array) {
    this.osso = osso;
    const at = (b: string): V3 => {
        const [, d, n, s] = /^([a-z]+)([23]?)_([LR])$/.exec(b)!,
          nome = d in DEDO ? DEDO[d as Digit] + JUNTA[n ? +n - 1 : 0] : { hand: 'Hand', forearm: 'LowerArm', upperarm: 'UpperArm' }[d]!;
        return osso[LADO[s as Side] + nome].slice(12, 15) as V3;
      },
      faz = (s: Side) => {
        const t = pele(s),
          n = t.length / 9,
          m = new Mesh(
            t,
            Uint32Array.from({ length: n + 1 }, (_, i) => 3 * i),
            Uint32Array.from({ length: 3 * n }, (_, i) => i),
          );
        return handModel(at, s, measureHand(at, s, [m]));
      };
    this.mao = { L: faz('L'), R: faz('R') };
  }
  static async abre(arquivo = DADOS + 'bracos.glb'): Promise<Maos> {
    const k = (await Glb.open(arquivo)).skin();
    return new Maos(k.bone, (s) => k.tris(new RegExp(`^${LADO[s]}(Hand|Thumb|Index|Middle|Ring|Little)`)));
  }
  /** giros dos três ossos de um dedo, cada um dentro do osso de cima */
  dedo(s: Side, d: Digit, b: Bend): Q4[] {
    const D = this.mao[s].digits[d],
      lado = M.rotationAxis(D.turn, b[3] * M.DEG);
    let cima = this.osso[LADO[s] + 'Hand'],
      g = 0;
    return JUNTA.map((j, i) => {
      g += b[i];
      const R = M.mmul(lado, M.mmul(M.rotationAxis(D.bend, g * M.DEG), this.osso[LADO[s] + DEDO[d] + j])),
        q = quatOf(M.mmul(M.invert(cima), R));
      cima = R;
      return q.map((v) => +v.toFixed(4));
    });
  }
  /** a pegada nos eixos da arma, a partir de o */
  pose(s: Side, g: Grip, o: V3 = [0, 0, 0]): Pose {
    const X = matrixOf(this.mao[s], g);
    return {
      p: M.sub(g.at, o).map((v) => +v.toFixed(5)),
      q: quatOf(M.mmul(X, this.osso[LADO[s] + 'Hand'])).map((v) => +v.toFixed(5)),
      d: DIGITS.flatMap((d) => this.dedo(s, d, g.curl[d])),
      nota: +g.cost.toFixed(2),
      folga: +(1000 * Math.max(0, ...DIGITS.map((d) => g.gap[d]))).toFixed(1),
      aperto: +(1000 * Math.max(...DIGITS.map((d) => g.sunk[d]))).toFixed(1),
    };
  }
}
const melhor = <T extends Grip>(L: (() => [T, number])[]): T => {
  let b: [T, number] | null = null;
  for (const f of L) {
    const r = f();
    if (!b || r[0].cost + r[1] < b[0].cost + b[1]) b = r;
  }
  return b![0];
};
/** o que muda de uma arma para outra e a malha não conta */
export interface Jeito {
  /** onde a mão de apoio fica, à frente do cabo */ apoio?: number;
  pistola?: boolean;
  /** peça do ferrolho que a mão direita pega */ ferrolho?: string;
  /** retém do carregador que o indicador direito aperta */ solta?: string;
  /** o carregador sai tombando para a frente, com o polegar no retém */ tomba?: boolean;
  /** alavanca de armar que a mão esquerda pega */ alavanca?: string;
  /** retém do ferrolho que o polegar esquerdo aperta */ retem?: string;
  /** municia um cartucho por vez com esta mão */ cartucho?: Side;
  /** a mão de apoio que a postura pediu: por onde abraça, través e distância do cabo (ferramentas/postura.ts) */ E?: [
    number,
    number,
    number,
  ];
  /** a mão do gatilho: quanto os dedos descem e quanto abrem para fora */ D?: [number, number];
  /** recebe a arma medida e diz como a postura quer as duas mãos */ pede?: (m: WeaponMeasure) => {
    E: [number, number, number];
    D: [number, number];
  };
}
export async function pegadaDe(
  id: string,
  M_: Maos,
  o: Jeito = {},
): Promise<{ pegada: Pegada; medida: WeaponMeasure; grips: Grips; D: Grip; E: Grip }> {
  const g = await Glb.open(`${DADOS}${id}.glb`),
    P = g.parts().filter((p) => !/capsula|cartucho|municao/.test(p.name)),
    junta = (ok: (n: string) => boolean) => {
      const L = P.filter((p) => ok(p.path.join('/'))),
        r = new Float32Array(L.reduce((a, p) => a + p.tris.length, 0));
      let k = 0;
      for (const p of L) {
        r.set(p.tris, k);
        k += p.tris.length;
      }
      return r;
    },
    dir = g.at('soquete_mao_direita'),
    esq = g.at('soquete_mao_esquerda');
  if (!dir || !esq) throw new Error(`${id}: faltam os pontos soquete_mao_direita e soquete_mao_esquerda no modelo`);
  // faces dos retens, para o indicador direito e para o polegar esquerdo
  const lado = (n: string | undefined, l: number): V3 | null => {
      const t = n ? junta((k) => k.includes(n)) : null;
      return t?.length ? ponta(shifted(t, dir), l, 0.0035) : null;
    },
    release = lado(o.solta, 1),
    catch_ = lado(o.retem, -1);
  let m = measureWeapon(
    {
      all: junta(() => true),
      fixed: junta((n) => !/eixo_(alavanca|gatilho|carregador|giro|bipe|monope|argola)/.test(n)),
      mag: junta((n) => /eixo_carregador/.test(n)),
      trigger: junta((n) => /eixo_gatilho/.test(n)),
    },
    dir,
    esq,
    {
      ...(o.E ? { reach: o.E[2], support: undefined } : o.apoio ? { reach: o.apoio, support: undefined } : {}),
      release,
      catch: catch_,
    },
  );
  if (o.pede) {
    const q = o.pede(m);
    o = { ...o, ...q };
    m = m.at(q.E[2]);
  }
  const G = new Grips((s) => M_.mao[s], m.hold, m.field),
    a = (90 - m.hold.rake) * M.DEG,
    desce = Math.min(46, m.hold.rake - 18),
    alturas = [-0.005, 0.005, 0.015, 0.025, 0.035].filter((t) => t <= m.top),
    k = M_.mao.R.long / 0.109,
    // sem pedido da postura, a mão assenta do jeito mais reto; com ele, procura em volta do que o braço quer
    giros = o.D
      ? [-4, 0, 5].flatMap((e) => [-3, 0, 5].map((f) => [o.D![0] + e, o.D![1] + f, 0.4 * (e / 5) ** 2 + 0.4 * (f / 5) ** 2]))
      : [-6, 0, 6].flatMap((e) => [0, 7].map((f) => [desce + e, f, 0.4 * (e / 6) ** 2])),
    D = melhor(
      alturas.flatMap((t) =>
        giros.map(([d, abre, pena]) => () => {
          const f = Math.min(0, abre) * M.DEG,
            // palma mais por trás do cabo: o pulso sai para a direita
            r = G.right(abre, d, [
              m.centre[0] -
                0.01 +
                Math.cos(a) * t +
                0.088 * k * Math.cos(Math.max(0, d - 4) * M.DEG) * (1 - Math.cos(f)) -
                0.024 * k * Math.sin(f),
              m.centre[1] + 0.003 + Math.sin(a) * t,
              -0.088 * k * Math.sin(f) + 0.024 * k * (Math.cos(f) - 1),
            ]);
          return [r, pena] as [typeof r, number];
        }),
      ),
    ),
    sx = m.hold.support[0],
    [w0, s0] = o.E ?? [35, 53],
    E = melhor(
      [-0.012, 0, 0.012].flatMap((x) =>
        [-9, 0, 9].flatMap((w) =>
          [-7, 0, 7].map((s) => () => {
            const r = G.support(w0 + w, s0 + s, sx + x);
            return [r, 0.5 * (w / 10) ** 2 + 0.5 * (s / 9) ** 2 + 0.2 * (x / 0.012) ** 2] as [typeof r, number];
          }),
        ),
      ),
    ),
    r: Pegada = {
      D: { ...M_.pose('R', D), no: M_.dedo('R', 'index', D.on), puxa: M_.dedo('R', 'index', D.pulled) },
      E: M_.pose('L', E),
    },
    eixo = g.at('eixo_carregador');
  if (release) r.D.solta = M_.dedo('R', 'index', D.release);
  if (eixo && m.mag)
    r.P = M_.pose(
      'L',
      o.tomba
        ? pelaFrente(
            M_.mao.L,
            junta((n) => /eixo_carregador/.test(n)),
            m.field.whole,
            dir,
            M.sub(g.at('eixo_retem')!, dir),
          )
        : G.magazine(),
      M.sub(eixo, dir),
    );
  // o que se tomba para fora sai com o polegar na alavanca; o novo vem do colete seguro pela base
  if (eixo && m.mag && o.tomba) r.N = M_.pose('L', G.magazine(), M.sub(eixo, dir));
  if (catch_) {
    const c = G.boltCatch();
    r.R = { ...M_.pose('L', c), livre: M_.dedo('L', 'thumb', c.off) };
  }
  if (o.alavanca) {
    const dobra = g.at('eixo_dobra_alavanca'),
      fixa = junta((n) => n.includes(o.alavanca!) && !n.includes('eixo_dobra_alavanca')),
      solta = junta((n) => n.includes('eixo_dobra_alavanca'));
    // a do FAL fica deitada ao longo da arma e abre para o lado quando se puxa
    if (dobra) {
      const X = M.rotationAxis([0, 1, 0], -80 * M.DEG);
      for (let i = 0; i < solta.length; i += 3) solta.set(M.add(dobra, M.xf(X, M.sub([solta[i], solta[i + 1], solta[i + 2]], dobra))), i);
    }
    const t = new Float32Array(fixa.length + solta.length);
    t.set(fixa);
    t.set(solta, fixa.length);
    const c = bola(M_.mao.L, t, dir, m, -1);
    r.G = M_.pose('L', c, M.sub(g.at(o.alavanca)!, dir));
  }
  if (o.cartucho) {
    const t = g.parts().find((p) => p.path.join('/').includes('eixo_cartucho'))!.tris,
      [lo, hi]: V3[] = [
        [9, 9, 9],
        [-9, -9, -9],
      ];
    for (let i = 0; i < t.length; i++) [lo[i % 3], hi[i % 3]] = [Math.min(lo[i % 3], t[i]), Math.max(hi[i % 3], t[i])];
    r.C = M_.pose(
      o.cartucho,
      cartuchoNaMao(M_.mao[o.cartucho], (hi[1] - lo[1]) / 2, (hi[0] - lo[0]) / 2, o.cartucho === 'L' ? [0, 1, 0] : [0, 0, -1]),
    );
  }
  if (o.ferrolho) {
    const F = bola(
      M_.mao.R,
      junta((n) => n.includes(o.ferrolho!)),
      dir,
      m,
    );
    const casa = M.sub(g.at(o.ferrolho)!, dir),
      [x, y, z] = ponta(
        shifted(
          junta((n) => n.includes(o.ferrolho!)),
          dir,
        ),
        1,
        0.016,
      );
    r.F = { ...M_.pose('R', F, casa), bola: M.sub([x, y, z - 0.009], casa).map((v) => +v.toFixed(4)) as V3 };
  }
  const mm = (v: number) => Math.round(v * 1000),
    c = m.grip.filter((k) => k.t >= -0.04 && k.t <= 0.01),
    med = (f: (k: (typeof c)[0]) => number) => mm(c.map(f).sort((x, y) => x - y)[c.length >> 1]),
    gm = m.guard.reduce((x, y) => (Math.abs(y.x - sx) < Math.abs(x.x - sx) ? y : x));
  r.medidas = {
    cabo: { fundo: med((k) => k.deep), largo: med((k) => k.wide), volta: med((k) => k.round), inclina: Math.round(m.hold.rake) },
    gatilho: { frente: mm(m.hold.trigger[0]), alto: mm(m.hold.trigger[1]) },
    apoio: { frente: mm(E.at[0] + 0.075 * E.fingers[0]), alto: mm(gm.tall), largo: mm(gm.wide), volta: mm(gm.round) },
    ...(m.mag && { carregador: { fundo: mm(m.mag.deep), largo: mm(m.mag.wide) } }),
  };
  return { pegada: r, medida: m, grips: G, D, E };
}
/** a ponta de uma peça do lado l (1 = direito, −1 = esquerdo): o meio do que há mais para fora */
function ponta(T: Float32Array, l: number, fundo: number): V3 {
  let z = -1;
  for (let i = 2; i < T.length; i += 3) z = Math.max(z, l * T[i]);
  const s = [0, 0];
  let n = 0;
  for (let i = 0; i < T.length; i += 3)
    if (l * T[i + 2] > z - fundo) {
      s[0] += T[i];
      s[1] += T[i + 1];
      n++;
    }
  return [s[0] / n, s[1] / n, l * z];
}
/** a bola do ferrolho ou a alavanca entre o polegar e os dois primeiros dedos, pela mão do lado dela */
function bola(H: HandModel, tris: Float32Array, o: V3, m: WeaponMeasure, l = 1): Grip {
  const T = shifted(tris, o);
  const [cx, cy, cz] = ponta(T, l, 0.016),
    c: V3 = [cx, cy, cz - l * 0.009],
    d = field(T, { min: M.sub(c, [0.05, 0.05, 0.03]), max: M.add(c, [0.05, 0.05, 0.03]), cell: 0.0015 }),
    k = H.long / 0.109,
    L: (() => [Grip, number])[] = [];
  for (const sobe of [0, 15, 30])
    for (const vira of [-35, -20])
      for (const rola of [-30, 0, 30])
        L.push(() => {
          const [a, b] = [sobe * M.DEG, l * vira * M.DEG],
            f: V3 = [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)],
            n0 = M.norm(M.sub([0, 0, -l], M.mul(f, -l * f[2]))),
            q = M.xf(M.rotationAxis(f, l * rola * M.DEG), n0),
            at = M.sub(c, M.add(M.mul(f, 0.118 * k), M.mul(q, 0.045 * k)));
          return [
            grasp(H, { at, fingers: f, palm: q }, m.field.whole, {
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
/** o carregador pelo lado, com os dedos dando a volta pela frente e o polegar na alavanca do retém, atrás dele: é assim que se tomba para fora o de uma AK ou o de um FAL */
function pelaFrente(H: HandModel, pente: Float32Array, arma: Dist, o: V3, retem: V3): Grip {
  const T = shifted(pente, o),
    lo: V3 = [9, 9, 9],
    hi: V3 = [-9, -9, -9];
  // a parte que fica à vista, logo abaixo do corpo da arma
  for (let i = 0; i < T.length; i += 3)
    if (T[i + 1] < retem[1] - 0.03 && T[i + 1] > retem[1] - 0.09)
      for (let j = 0; j < 3; j++) [lo[j], hi[j]] = [Math.min(lo[j], T[i + j]), Math.max(hi[j], T[i + j])];
  const k = H.long / 0.109,
    c: V3 = [(lo[0] + hi[0]) / 2, retem[1] - 0.052 * k, lo[2]],
    d = field(T, { min: M.sub(c, [0.09, 0.09, 0.06]), max: M.add(c, [0.09, 0.09, 0.09]), cell: 0.002 }),
    L: (() => [Grip, number])[] = [];
  for (const sobe of [-10, 5, 20])
    for (const abre of [-8, 8])
      for (const rola of [-15, 5])
        L.push(() => {
          const [a, b] = [sobe * M.DEG, abre * M.DEG],
            f: V3 = [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)],
            n = M.xf(M.rotationAxis(f, rola * M.DEG), M.norm(M.sub([0, 0, 1], M.mul(f, f[2])))),
            // a base dos dedos na quina da frente, do lado esquerdo
            at = M.sub([hi[0] - 0.004, c[1], c[2]], M.add(M.mul(f, 0.098 * k), M.mul(n, 0.03 * k)));
          return [
            grasp(H, { at, fingers: f, palm: n }, arma, {
              hold: d,
              slide: [0.02, 0.018, 0.015],
              turn: [12, 12, 12],
              wish: {
                thumb: { mode: 'touch', point: [retem[0], retem[1] - 0.012, retem[2] - 0.006], dir: [-0.6, 0.6, 0.3], slack: 0.012 },
              },
            }),
            0,
          ];
        });
  return melhor(L);
}
/** um cartucho deitado ao longo do cano, com o meio na origem, entre o polegar e os dois primeiros dedos; a palma olha para olha */
function cartuchoNaMao(H: HandModel, raio: number, meio: number, olha: V3): Grip {
  const d: Dist = (p) => {
      const x = Math.abs(p[0]) - meio,
        r = Math.hypot(p[1], p[2]) - raio;
      return Math.max(x, r) > 0 ? Math.hypot(Math.max(0, x), Math.max(0, r)) : Math.max(x, r);
    },
    k = H.long / 0.109,
    l = H.side === 'L' ? 1 : -1,
    L: (() => [Grip, number])[] = [];
  for (const abre of [15, 30, 45])
    for (const sobe of [0, 20])
      for (const rola of [-25, 0, 25])
        L.push(() => {
          // dedos para a frente, abertos para o outro lado da arma; por baixo quando a palma olha de lado
          const e = M.norm(M.cross(olha, [1, 0, 0])),
            s = Math.sign(Math.abs(e[2]) > 0.5 ? e[2] * l : e[1]) || 1,
            [a, b] = [abre * M.DEG, sobe * M.DEG],
            f0 = M.add([Math.cos(a), 0, 0], M.mul(e, s * Math.sin(a))),
            f = M.norm(M.add(M.mul(f0, Math.cos(b)), M.mul(olha, Math.sin(b)))),
            n = M.xf(M.rotationAxis(f, rola * M.DEG), M.norm(M.sub(olha, M.mul(f, M.dot(f, olha)))));
          return [
            grasp(H, { at: M.mul(M.add(M.mul(f, 0.116 * k), M.mul(n, (0.03 + raio * 0.6) * k)), -1), fingers: f, palm: n }, d, {
              hold: d,
              slide: [0.02, 0.02, 0.02],
              turn: [10, 10, 10],
              wish: { ring: { mode: 'rest' }, pinky: { mode: 'rest' } },
            }),
            0.02 * Math.abs(abre - 25),
          ];
        });
  return melhor(L);
}
/** as pegadas possíveis numa pistola, com o que se sabe da forma dela */
export async function gripsDaPistola(id: string, M_: Maos) {
  const g = await Glb.open(`${DADOS}${id}.glb`),
    dir = g.at('soquete_mao_direita')!,
    P = g.parts().filter((p) => !/capsula|cartucho|municao/.test(p.name)),
    malha = (ok: (n: string) => boolean) => {
      const L = P.filter((p) => ok(p.path.join('/'))),
        t = new Float32Array(L.reduce((a, p) => a + p.tris.length, 0));
      let k = 0;
      for (const p of L) for (let i = 0; i < p.tris.length; i++) t[k++] = p.tris[i] - dir[i % 3];
      const n = t.length / 9;
      return new Mesh(
        t,
        Uint32Array.from({ length: n + 1 }, (_, i) => 3 * i),
        Uint32Array.from({ length: 3 * n }, (_, i) => i),
      );
    },
    no = (n: string) => {
      const a = g.at(n);
      return a && M.sub(a, dir);
    },
    mira = no('soquete_mira'),
    boca = no('soquete_boca'),
    mag = malha((n) => /eixo_carregador/.test(n)),
    gatilho = malha((n) => /eixo_gatilho/.test(n)),
    // a face do gatilho, na altura em que o dedo cabe dentro do guarda-mato
    o = { ...HANDGUN, trigger: [0.074, 0.032] as [number, number], ...(mira && { sight: mira[1] }), ...(boca && { bore: boca[1] }) },
    shape = measurePistol(
      malha((n) => !/eixo_(carregador|gatilho)/.test(n)),
      o,
      { mag, trigger: gatilho },
    ),
    hold = fullHold({ ...o, shape });
  return { grip: new Grips((s) => M_.mao[s], hold), hold, pente: M.sub(g.at('eixo_carregador')!, dir) as V3 };
}
/** as pegadas de uma pistola: a direita no punho, a esquerda por cima dela e a esquerda no carregador */
export async function pegadaDePistola(
  id: string,
  M_: Maos,
  /** quanto os braços sofrem com uma pegada: soma-se à nota dela. Para a esquerda, D é a direita já escolhida */
  braco: (s: Side, p: Pose, D?: Pose) => number = () => 0,
): Promise<{ pegada: Pegada; hold: ReturnType<typeof fullHold> }> {
  const { grip: G, hold, pente } = await gripsDaPistola(id, M_),
    com = <T extends Grip>(l: Side, L: (() => T)[], D?: Grip) =>
      melhor(
        L.map((f) => () => {
          const r = f();
          return [r, braco(l, M_.pose(l, r), D && M_.pose('R', D))] as [T, number];
        }),
      ),
    D = com(
      'R',
      [4, 10, 16].flatMap((o) => [-12, -5].map((d) => () => G.right(o, d, [0.008, 0]))),
    ),
    r: Pegada = {
      D: { ...M_.pose('R', D), no: M_.dedo('R', 'index', D.on), puxa: M_.dedo('R', 'index', D.pulled) },
      E: M_.pose(
        'L',
        com(
          'L',
          [2, 12, 24].flatMap((d) => [8, 20].flatMap((i) => [-25, -8].map((r) => () => G.both(d, i, r, D)))),
          D,
        ),
      ),
      P: M_.pose('L', G.magazine(), pente),
    };
  return { pegada: r, hold };
}
/** jeito de cada arma do jogo, lido da própria lista dele */
export function jeitos(): Record<string, Jeito> {
  const t = readFileSync(RAIZ + 'jogo/operador.js', 'utf8'),
    r: Record<string, Jeito> = {};
  for (const l of t.split('\n')) {
    const id = /^\s*\{ id: '(\w+)'/.exec(l)?.[1];
    if (id)
      r[id] = {
        apoio: +(/apoio: \[([\d.]+)/.exec(l)?.[1] ?? 0) || undefined,
        pistola: /pistola: true/.test(l),
        ferrolho: /puxa: true/.test(l) ? /direita: '(\w+)'/.exec(l)?.[1] : undefined,
      };
  }
  return r;
}
if (process.argv[1]?.endsWith('pegada.ts')) {
  const [, , ...arg] = process.argv,
    J = jeitos();
  if (arg[0] === '--uma') {
    const t = Date.now(),
      M_ = await Maos.abre(),
      r = (await pegadaDe(arg[1], M_, J[arg[1]])).pegada;
    process.stdout.write(JSON.stringify({ id: arg[1], r, ms: Date.now() - t }));
  } else {
    const todas = readdirSync(DADOS)
        .filter((f) => f.endsWith('.glb') && !/^(operador|bracos)/.test(f))
        .map((f) => f.slice(0, -4))
        .filter((id) => id in J && !J[id].pistola),
      fila = arg.length ? [...arg] : todas,
      out: Record<string, Pegada> = existsSync(SAIDA) ? JSON.parse(readFileSync(SAIDA, 'utf8')) : {};
    // três de cada vez: uma por núcleo, com folga
    await Promise.all(
      [0, 1, 2].map(async () => {
        for (let id = fila.shift(); id; id = fila.shift()) {
          const txt = await new Promise<string>((ok, no) => {
              const p = spawn(process.execPath, [process.argv[1], '--uma', id!], { stdio: ['ignore', 'pipe', 'inherit'] });
              let s = '';
              p.stdout.on('data', (d) => (s += d));
              p.on('close', (c) => (c ? no(new Error(`${id} parou com ${c}`)) : ok(s)));
            }),
            { r, ms } = JSON.parse(txt) as { r: Pegada; ms: number };
          out[id] = r;
          const f = (n: string, p?: Pose) => (p ? `${n} ${p.nota} (folga ${p.folga}, aperto ${p.aperto})` : '');
          console.log(
            id.padEnd(11),
            [f('cabo', r.D), f('apoio', r.E), f('carregador', r.P), f('ferrolho', r.F)].filter(Boolean).join('  '),
            `${(ms / 1000).toFixed(0)} s`,
          );
        }
      }),
    );
    writeFileSync(SAIDA, JSON.stringify(Object.fromEntries(Object.entries(out).sort(([a], [b]) => (a < b ? -1 : 1)))));
  }
}
