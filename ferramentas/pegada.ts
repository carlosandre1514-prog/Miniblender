/**
 * Pegada medida: para cada arma, mede a espessura onde cada mão vai ficar e calcula quanto cada dedo do operador fecha até encostar.
 *   node ferramentas/pegada.ts [id …]        (sem nomes: todas as armas de jogo/dados)
 * Lê jogo/dados/<id>.glb e jogo/dados/bracos.glb; grava jogo/dados/pegadas.json, que o jogo usa. Toda arma nova passa por aqui.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import * as M from '../src/kernel/math.ts';
import { field } from '../src/runtime/field.ts';
import { type Bend, DIGITS, type Digit, type Grip, grasp, type HandModel, handModel, matrixOf, measureHand } from '../src/runtime/grasp.ts';
import { Mesh } from '../src/kernel/mesh.ts';
import { Grips } from '../src/runtime/hold.ts';
import { measureWeapon, shifted, type WeaponMeasure } from '../src/runtime/measure.ts';
import { Glb, quatOf } from './pegada/glb.ts';

type V3 = M.V3;
type M4 = M.M4;
type Side = 'L' | 'R';
type Q4 = number[];
const RAIZ = new URL('..', import.meta.url).pathname,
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
  D: Pose & { no: Q4[]; puxa: Q4[] };
  /** mão esquerda no guarda-mão */ E?: Pose;
  /** mão esquerda no carregador, a partir do eixo dele */ P?: Pose;
  /** mão direita na bola do ferrolho, a partir do eixo dela */ F?: Pose;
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
  /** a mão de apoio que a postura pediu: por onde abraça, través e distância do cabo (ferramentas/postura.ts) */ E?: [
    number,
    number,
    number,
  ];
  /** a mão do gatilho: quanto os dedos descem e quanto abrem para fora */ D?: [number, number];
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
  const m = measureWeapon(
      {
        all: junta(() => true),
        fixed: junta((n) => !/eixo_(alavanca|gatilho|carregador|giro|bipe|monope|argola)/.test(n)),
        mag: junta((n) => /eixo_carregador/.test(n)),
        trigger: junta((n) => /eixo_gatilho/.test(n)),
      },
      dir,
      esq,
      o.E ? { reach: o.E[2], support: undefined } : o.apoio ? { reach: o.apoio, support: undefined } : {},
    ),
    G = new Grips((s) => M_.mao[s], m.hold, m.field),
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
  if (eixo && m.mag) r.P = M_.pose('L', G.magazine(), M.sub(eixo, dir));
  if (o.ferrolho) {
    const F = bola(
      M_.mao.R,
      junta((n) => n.includes(o.ferrolho!)),
      dir,
      m,
    );
    r.F = M_.pose('R', F, M.sub(g.at(o.ferrolho)!, dir));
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
/** a bola do ferrolho entre o polegar e os dois primeiros dedos: a ponta dela é o que há mais à direita */
function bola(H: HandModel, tris: Float32Array, o: V3, m: WeaponMeasure): Grip {
  const T = shifted(tris, o);
  let z = -1;
  for (let i = 2; i < T.length; i += 3) z = Math.max(z, T[i]);
  const s: V3 = [0, 0, 0];
  let n = 0;
  for (let i = 0; i < T.length; i += 3)
    if (T[i + 2] > z - 0.016) {
      s[0] += T[i];
      s[1] += T[i + 1];
      n++;
    }
  const c: V3 = [s[0] / n, s[1] / n, z - 0.009],
    d = field(T, { min: M.sub(c, [0.05, 0.05, 0.03]), max: M.add(c, [0.05, 0.05, 0.03]), cell: 0.0015 }),
    k = H.long / 0.109,
    L: (() => [Grip, number])[] = [];
  for (const sobe of [0, 15, 30])
    for (const vira of [-35, -20])
      for (const rola of [-30, 0, 30])
        L.push(() => {
          const [a, b] = [sobe * M.DEG, vira * M.DEG],
            f: V3 = [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)],
            n0 = M.norm(M.sub([0, 0, -1], M.mul(f, -f[2]))),
            q = M.xf(M.rotationAxis(f, rola * M.DEG), n0),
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
