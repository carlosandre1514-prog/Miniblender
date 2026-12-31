/**
 * Como uma pessoa segura cada arma: mede a arma, procura o tronco, os ombros, a cabeça e os dois braços que a seguram dentro do limite de
 * cada junta (jogo/braco.js), fecha os dedos nela (ferramentas/pegada.ts) e guarda tudo em jogo/dados/pegadas.json, que o jogo usa.
 *
 *   node ferramentas/postura.ts [armas]            do zero: pegadas e posturas (uns 30 s por arma, três por vez)
 *   node ferramentas/postura.ts --posturas [armas] só as posturas, com as pegadas que já estão guardadas
 *
 * Depois rode node ferramentas/versao.mjs. Toda arma nova passa por aqui. Eixos da arma: x = cano, y = para cima, z = lado direito.
 */
import { spawn } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { Glb, quatOf } from './pegada/glb.ts';
import { DADOS, type Jeito, Maos, type Pegada, pegadaDe, pegadaDePistola, type Pose, SAIDA } from './pegada.ts';
import { pegadaLivre, pegasDe } from './pegada_livre.ts';
import { roteiroDe } from './roteiro.ts';
import { conjunto, lateral } from './posturas_livres.ts';
import type { WeaponMeasure } from '../src/runtime/measure.ts';
import { crescido, cruz, gira, LIMITES, vezes } from '../jogo/braco.js';
import { abre, contra, euler, lista, LUGAR, OLHO } from '../jogo/corpo.js';
import { comPegada, Manejador, MANEJO, NVG } from '../jogo/acoes.js';

type Q = number[];
type V = number[];
type Nos = Record<string, V>;
interface Estacao {
  em: string;
  p: V;
  q: Q;
  d?: Q[];
}
export interface Dados extends Partial<Pegada> {
  /** ponta da coronha, chapa da soleira de baixo a cima e altura da mira, a partir do centro do cabo */
  geo: {
    soleira: number;
    y0: number;
    y1: number;
    mira: number;
    /** pistola: sem coronha, quem a leva para cima e para baixo são os braços */ solta?: number;
  };
  nos: Nos;
  /** cada postura, na ordem de CAMPOS (jogo/corpo.js) */ posturas: Record<string, number[]>;
  [k: string]: unknown;
}
const G = Math.PI / 180,
  L = LUGAR as Record<string, number>,
  POR_FORA = /capsula|cartucho|municao|bainha/,
  LADO = { L: 'Left', R: 'Right' } as const,
  OSSO: Record<string, string> = {
    hips: 'Hips',
    spine: 'Spine',
    chest: 'Chest',
    neck: 'Neck',
    head: 'Head',
    clavicle: 'Shoulder',
    upperarm: 'UpperArm',
    forearm: 'LowerArm',
    hand: 'Hand',
    thumb: 'ThumbProximal',
    index: 'IndexProximal',
    middle: 'MiddleProximal',
    ring: 'RingProximal',
    pinky: 'LittleProximal',
  };
const red = (v: ArrayLike<number>, n = 4) => Array.from(v, (x) => +x.toFixed(n)),
  q2 = (x: number) => x * x,
  fora = (x: number, a: number, b: number) => Math.max(0, a - x, x - b);

/* ---------- o corpo ---------- */
const op = await Glb.open(DADOS + 'operador.glb'),
  pele = op.skin(),
  chao = op.at('Hips')!,
  nomeDe = (b: string) => {
    const [n, s] = b.split('_');
    return (s ? LADO[s as 'L' | 'R'] : '') + OSSO[n];
  };
/** lugar de cada osso no repouso, já com o braço no tamanho certo */
export const em = crescido((b: string) => pele.bone[nomeDe(b)].slice(12, 15).map((v, i) => v + chao[i]));
export const iMao = { L: contra([], quatOf(pele.bone.LeftHand)) as Q, R: contra([], quatOf(pele.bone.RightHand)) as Q };
/** a frente do tronco vestido: para cada ponto visto de frente, até onde o colete chega */
const CEL = 0.01,
  X0 = -0.3,
  YB = 0.9,
  NX = 61,
  NY = 70,
  FRENTE = new Float64Array(NX * NY).fill(-1);
{
  const t = pele.tris(/^(Chest|Spine|Neck|LeftShoulder|RightShoulder|LeftUpperArm|RightUpperArm|Hips)/);
  for (let i = 0; i < t.length; i += 9) {
    const p = [0, 3, 6].map((k) => [t[i + k] + chao[0], t[i + k + 1] + chao[1], t[i + k + 2] + chao[2]]),
      xs = p.map((q) => q[0]),
      ys = p.map((q) => q[1]),
      d = (p[1][1] - p[2][1]) * (p[0][0] - p[2][0]) + (p[2][0] - p[1][0]) * (p[0][1] - p[2][1]);
    if (Math.abs(d) < 1e-12) continue;
    for (let a = Math.max(0, Math.floor((Math.min(...xs) - X0) / CEL)); a <= Math.min(NX - 1, Math.ceil((Math.max(...xs) - X0) / CEL)); a++)
      for (
        let b = Math.max(0, Math.floor((Math.min(...ys) - YB) / CEL));
        b <= Math.min(NY - 1, Math.ceil((Math.max(...ys) - YB) / CEL));
        b++
      ) {
        const x = X0 + a * CEL,
          y = YB + b * CEL,
          u = ((p[1][1] - p[2][1]) * (x - p[2][0]) + (p[2][0] - p[1][0]) * (y - p[2][1])) / d,
          v = ((p[2][1] - p[0][1]) * (x - p[2][0]) + (p[0][0] - p[2][0]) * (y - p[2][1])) / d;
        if (u < 0 || v < 0 || u + v > 1) continue;
        const z = u * p[0][2] + v * p[1][2] + (1 - u - v) * p[2][2];
        if (z > FRENTE[b * NX + a]) FRENTE[b * NX + a] = z;
      }
  }
}
/** até onde o tronco chega para a frente num retângulo em volta de (x, y) */
export function frenteDoPeito(x: number, y: number, meiaL = 0.018, meiaA = 0.045) {
  let m = -1;
  for (let a = Math.round((x - meiaL - X0) / CEL); a <= Math.round((x + meiaL - X0) / CEL); a++)
    for (let b = Math.round((y - meiaA - YB) / CEL); b <= Math.round((y + meiaA - YB) / CEL); b++)
      if (a >= 0 && b >= 0 && a < NX && b < NY) m = Math.max(m, FRENTE[b * NX + a]);
  return m;
}
/** onde a soleira encosta: 12 mm para dentro do pano */
const encosta = (x: number, y: number) => frenteDoPeito(x, y) - 0.012;

/* ---------- a arma ---------- */
const M3 = (a: V, b: V) => a.map((v, i) => v - b[i]),
  /** sem coronha: quem segura a arma no ar são os braços */
  solta = (x: any) => x.tipo === 'pistola' || !!x.curta || x.jeito === 'quadril' || ['branca', 'arco', 'granada'].includes(x.tipo);
/** o que a ferramenta mede de uma arma e o jogo não precisa saber */
interface Medida {
  id: string;
  geo: Dados['geo'];
  nos: Nos;
  /** pontos espalhados pela arma, para ela não entrar no colete */ pontos: Float32Array;
  /** centro e tamanho do carregador, a partir do eixo dele */ pente?: { c: V; meio: V };
  /** meio do cartucho dentro da arma, a partir do cabo */ cartucho?: V;
}
export async function mede(id: string): Promise<Medida> {
  const g = await Glb.open(`${DADOS}${id}.glb`),
    dir = g.at('soquete_mao_direita')!,
    P = g.parts().filter((p) => !POR_FORA.test(p.name)),
    nos: Nos = {},
    x = MANEJO[id],
    pistola = solta(x),
    ombro = x.jeito === 'lança' ? M3(g.at('soquete_ombro')!, dir) : null;
  for (const k of g.nodes)
    if (/^(eixo|soquete)_/.test(k.name) && !/_malha$/.test(k.name))
      nos[k.name] = red(
        g.at(k.name)!.map((v, i) => v - dir[i]),
        5,
      );
  let x0 = 9,
    y0 = 9,
    y1 = -9;
  for (const p of P) for (let i = 0; i < p.tris.length; i += 3) x0 = Math.min(x0, p.tris[i] - dir[0]);
  const cel = new Map<string, V>(),
    pente: V[] = [
      [9, 9, 9],
      [-9, -9, -9],
    ];
  for (const p of P) {
    const doPente = p.path.includes('eixo_carregador');
    for (let i = 0; i < p.tris.length; i += 3) {
      const v = [p.tris[i] - dir[0], p.tris[i + 1] - dir[1], p.tris[i + 2] - dir[2]];
      if (v[0] < x0 + 0.012) [y0, y1] = [Math.min(y0, v[1]), Math.max(y1, v[1])];
      if (doPente) for (let j = 0; j < 3; j++) [pente[0][j], pente[1][j]] = [Math.min(pente[0][j], v[j]), Math.max(pente[1][j], v[j])];
      const k = v.map((x) => Math.round(x / 0.028)).join();
      if (!cel.has(k)) cel.set(k, v);
    }
  }
  const e = nos.eixo_carregador,
    bala = g.parts().find((p) => p.path.includes('eixo_cartucho')),
    lim = [
      [9, 9, 9],
      [-9, -9, -9],
    ];
  if (bala)
    for (let i = 0; i < bala.tris.length; i++) {
      const v = bala.tris[i] - dir[i % 3];
      [lim[0][i % 3], lim[1][i % 3]] = [Math.min(lim[0][i % 3], v), Math.max(lim[1][i % 3], v)];
    }
  if (ombro) [x0, y0, y1] = [ombro[0], ombro[1] - 0.03, ombro[1] + 0.03];
  return {
    id,
    geo: {
      soleira: pistola ? 0 : +x0.toFixed(4),
      y0: pistola ? 0 : +y0.toFixed(4),
      y1: pistola ? 0 : +y1.toFixed(4),
      mira: nos.soquete_mira?.[1] ?? 0.03,
      ...(pistola && { solta: 1 }),
    },
    nos,
    pontos: Float32Array.from([...cel.values()].flat()),
    ...(e && {
      pente: {
        c: [0, 1, 2].map((i) => (pente[0][i] + pente[1][i]) / 2 - e[i]),
        meio: [0, 1, 2].map((i) => (pente[1][i] - pente[0][i]) / 2),
      },
    }),
    ...(bala && { cartucho: red([0, 1, 2].map((i) => (lim[0][i] + lim[1][i]) / 2)) }),
  };
}
/** caminho do carregador para fora da arma, do clipe dela: [frente, cima, giro em graus], do lugar até solto, sem a queda */
async function trilhoDe(id: string): Promise<number[][]> {
  const g = await Glb.open(`${DADOS}${id}.glb`),
    J = (g as any).j,
    a = J.animations.find((x: any) => x.name === 'Tirar o carregador'),
    i = g.id('eixo_carregador'),
    curva = (path: string) => {
      const c = a.channels.find((x: any) => x.target.node === i && x.target.path === path),
        s = c && a.samplers[c.sampler];
      return s && { t: g.read(s.input), v: g.read(s.output) };
    },
    T = curva('translation')!,
    R = curva('rotation'),
    b = g.nodes[i].translation ?? [0, 0, 0],
    em = (C: { t: Float64Array; v: Float64Array }, n: number, t: number) => {
      let k = 0;
      while (k < C.t.length - 2 && C.t[k + 1] < t) k++;
      const u = Math.min(1, Math.max(0, (t - C.t[k]) / (C.t[k + 1] - C.t[k])));
      return Array.from({ length: n }, (_, j) => C.v[k * n + j] + (C.v[(k + 1) * n + j] - C.v[k * n + j]) * u);
    },
    P: number[][] = [];
  for (let t = 0; t <= 0.75; t += 0.01) {
    const v = em(T, 3, t),
      q = R ? em(R, 4, t) : [0, 0, 0, 1];
    P.push([v[0] - b[0], v[1] - b[1], (2 * Math.atan2(q[2], q[3])) / G]);
  }
  // até o carregador sair inteiro da boca; daí em diante quem manda é a mão
  const fim = P.findIndex((p) => p[1] < -0.105),
    U = P.slice(0, fim + 1),
    s = [0];
  for (let k = 1; k < U.length; k++)
    s.push(s[k - 1] + Math.hypot(U[k][0] - U[k - 1][0], U[k][1] - U[k - 1][1]) + 0.05 * Math.abs(U[k][2] - U[k - 1][2]) * G);
  return Array.from({ length: 13 }, (_, k) => {
    const x = (s.at(-1)! * k) / 12;
    let j = 0;
    while (j < s.length - 2 && s[j + 1] < x) j++;
    const u = s[j + 1] > s[j] ? (x - s[j]) / (s[j + 1] - s[j]) : 0;
    return U[j].map((v, m) => +(v + (U[j + 1][m] - v) * u).toFixed(m < 2 ? 5 : 2));
  });
}

/* ---------- a procura ---------- */
/** sorteio que se repete igual a cada vez */
const sorteio = (n = 7) => {
  let s = n;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  return { r, g: () => Math.sqrt(-2 * Math.log(r())) * Math.cos(6.283 * r()) };
};
/** desce a nota sorteando passos em volta do melhor; o passo cresce quando acerta e encolhe quando erra */
export function procura(f: (v: Float64Array) => number, base: ArrayLike<number>, passos: ArrayLike<number>, voltas = 3, n = 2400, semente = 7) {
  const { r, g } = sorteio(semente),
    livres = Array.from(passos, (p, i) => (p ? i : -1)).filter((i) => i >= 0);
  let melhor = Float64Array.from(base),
    nota = f(melhor);
  // metade das voltas parte do começo, por caminhos diferentes; as outras apuram a melhor
  for (let k = 0; k < voltas; k++) {
    const nova = k < Math.ceil(voltas / 2);
    let v = Float64Array.from(nova ? base : melhor),
      c = f(v),
      passo = nova ? 1.6 : 0.8;
    for (let i = 0; i < n; i++) {
      const w = Float64Array.from(v);
      for (const j of livres) if (r() < 0.3) w[j] += g() * passos[j] * passo;
      const x = f(w);
      if (x < c) [v, c, passo] = [w, x, Math.min(2, passo * 1.15)];
      else passo = Math.max(0.04, passo * 0.993);
    }
    if (c < nota) [melhor, nota] = [v, c];
  }
  return { v: melhor, nota };
}
const PASSOS: Record<string, number[]> = {
  peito: [3, 5, 2],
  soleira: [0.012, 0.012, 0.012],
  chapa: [0.012],
  cano: [3, 3, 3],
  ombroR: [4, 4],
  ombroL: [5, 3],
  cabeca: [3, 4, 2],
  rosto: [3, 3, 0.004, 0.004],
};
const livre = (nomes: string) =>
  lista(
    Object.fromEntries(
      nomes.split(' ').map((n) => {
        const [k, i] = n.split('.');
        return [k, i ? PASSOS[k].map((p, j) => (i.includes(String(j)) ? p : 0)) : PASSOS[k]];
      }),
    ),
    undefined,
  );

type Faixa = [number, number, number?];
interface Alvo {
  base: Record<string, number | number[]>;
  livre: string;
  /** para onde ele olha enquanto a postura é avaliada: [esquerda, cima, peso] */ olhar?: V[];
  /** campo.i → [de, até, tolerância] */ faixa: Record<string, Faixa>;
  /** estações de cada mão e o peso delas */ L?: [string, number][];
  R?: [string, number][];
  /** cotovelo direito: quanto abre do corpo, de e até */ aba?: [number, number];
  /** encosta a soleira no peito */ ombro?: boolean;
}
export class Procura {
  man: any;
  m: Medida;
  d: Dados;
  private p = [0, 0, 0];
  private q = [0, 0, 0, 1];
  private b = [0, 0, 0, 1];
  /** notas de cada parte na última conta */ det: Record<string, number> = {};
  constructor(m: Medida, d: Dados, solta: unknown) {
    this.m = m;
    this.d = d;
    this.man = new Manejador(em, iMao, solta);
    this.man.usa(m.id, d);
  }
  quadril(yaw = -10, inclina = 4, y = 0.938, z = 0.02) {
    const c = this.man.corpo;
    c.quadrilP = [0, y, z];
    euler(c.quadrilQ, yaw, inclina, 0);
  }
  /** leva uma mão a uma estação e devolve o braço */
  braco(l: 'L' | 'R', e: Estacao, v: ArrayLike<number>) {
    this.man.estacao(e, this.p, this.q);
    vezes(this.b, this.q, this.man.iMao[l]);
    // o cotovelo parte sempre do mesmo lado: uma tentativa torta não puxa a seguinte
    this.man.corpo.braco[l].phi = 0;
    return this.man.corpo.leva(l, v, this.p, this.b);
  }
  /** nota de um braço: conforto das juntas, cotovelo nem esticado nem fechado, e o que passou do limite */
  notaBraco(b: any, l: 'L' | 'R') {
    const passa =
      fora(b.pediu.vira, LIMITES.vira[0] + 10, LIMITES.vira[1] - 8) / 6 +
      fora(b.pediu.dobra, LIMITES.dobra[0] + 14, LIMITES.dobra[1] - 14) / 6 +
      fora(b.pediu.desvia, LIMITES.desvia[0] + 6, LIMITES.desvia[1] - 4) / 4;
    // a pistola vai longe do rosto com os braços quase esticados; a arma longa pede o cotovelo dobrado
    const reto = this.d.geo.solta ? 11 : 26;
    return 1.2 * b.esforco + 4e4 * q2(b.falta) + 1.4 * q2(passa) + 0.8 * q2(fora(b.ang.cotovelo, reto, l === 'R' ? 128 : 124) / 12);
  }
  /** quanto a arma entra no colete, em metros, somado pelos pontos */
  entra(folga = 0.004) {
    const { corpo } = this.man,
      T = this.m.pontos,
      P = [0, 0, 0],
      V3 = [0, 0, 0],
      iq = contra([], corpo.q.chest);
    let s = 0;
    for (let i = 0; i < T.length; i += 3) {
      gira(P, corpo.armaQ, [T[i], T[i + 1], T[i + 2]]);
      for (let j = 0; j < 3; j++) V3[j] = P[j] + corpo.armaP[j] - corpo.p.chest[j];
      gira(P, iq, V3);
      const x = P[0] + corpo.em.chest[0],
        y = P[1] + corpo.em.chest[1],
        z = P[2] + corpo.em.chest[2],
        a = Math.round((x - X0) / CEL),
        b = Math.round((y - YB) / CEL);
      if (a < 0 || b < 0 || a >= NX || b >= NY || z < -0.12) continue;
      const f = FRENTE[b * NX + a] + folga - z;
      if (f > 0) s += q2(f / 0.02);
    }
    return s;
  }
  nota(v: Float64Array, a: Alvo, det?: Record<string, number>) {
    const { corpo } = this.man,
      g = this.d.geo,
      S: Record<string, number> = {},
      soma = (k: string, x: number) => (S[k] = (S[k] ?? 0) + x);
    if (a.ombro) v[L.soleira + 2] = encosta(v[L.soleira], v[L.soleira + 1] - v[L.chapa] + (g.y0 + g.y1) / 2);
    for (const k in a.faixa) {
      const [n, i] = k.split('.'),
        [x0, x1, t = 4] = a.faixa[k];
      soma('faixa', q2(fora(v[L[n] + +(i ?? 0)], x0, x1) / t));
    }
    for (const [yaw, pitch, peso] of a.olhar ?? [[0, 0, 1]]) {
      corpo.tronco(v, { yaw, pitch }, g, PARADO);
      corpo.cabeca(v, { yaw, pitch }, g);
      for (const [n, w] of a.R ?? [['cabo', 1]]) {
        const b = this.braco('R', this.man.E[n], v);
        soma('R ' + n, w * peso * this.notaBraco(b, 'R'));
        if ((n === 'cabo' || n === 'puxado') && !pitch) {
          const A = corpo.p.ombro_R,
            aba = Math.atan2(A[0] - b.B[0], A[1] - b.B[1]) / G;
          this.det.aba = aba;
          soma('aba', w * peso * q2(fora(aba, ...(a.aba ?? [6, 42])) / 8));
        }
      }
      for (const [n, w] of a.L ?? [['guarda', 1]]) soma('L ' + n, w * peso * this.notaBraco(this.braco('L', this.man.E[n], v), 'L'));
      const c = [0, 1, 2].map((i) => (corpo.p.head[i] - corpo.p.neck[i]) / corpo.pescoco),
        lateral = Math.asin(-c[0]) / G,
        frente = Math.atan2(c[2], c[1]) / G;
      this.det.lateral = lateral;
      this.det.frente = frente;
      if (v[L.mira]) {
        soma('pescoço', peso * (q2(fora(lateral, -3, 13) / 5) + q2(fora(frente, 6, 44) / 8)));
        soma('olho', peso * 10 * q2(corpo.foraDaMira / 0.01));
      }
    }
    corpo.tronco(v, NADA, g, PARADO);
    soma('colete', 1.2 * this.entra(a.ombro ? -0.013 : 0.004));
    soma('ombros', 0.5 * (q2(fora(v[L.ombroR], -12, 16) / 6) + q2(fora(v[L.ombroR + 1], -2, 20) / 4)));
    soma('ombros', 0.5 * (q2(fora(v[L.ombroL], -2, 22) / 6) + q2(fora(v[L.ombroL + 1], -3, 14) / 4)));
    if (det) Object.assign(det, S);
    let s = 0;
    for (const k in S) s += S[k];
    return s;
  }
  acha(a: Alvo, voltas = 3, n = 2400, semente = 7): { v: Float64Array; nota: number } {
    const base = lista(a.base, undefined),
      r = procura((v) => this.nota(v, a), base, livre(a.livre), voltas, n, semente);
    this.nota(r.v, a);
    return r;
  }
}
const PARADO = { vira: 0, tomba: 0, inclina: 0, sobe: 0, recuo: 0, sobeCano: 0 },
  NADA = { yaw: 0, pitch: 0 },
  POLOS = { poloR: [-0.5, -1, -0.15], poloL: [0.3, -1, 0] },
  FRENTE_E_ALTURAS = [
    [0, 30, 0.15],
    [0, -30, 0.15],
    [0, 0, 0.7],
  ];

/* ---------- posturas das armas longas ---------- */
/** mirando: soleira no ombro, rosto na coronha, olho na linha de mira, cotovelos para baixo */
const mirar = (m: Medida, x: any): Alvo => ({
  base: {
    peito: [9, -16, 0],
    soleira: [-0.125, 1.44, 0.1],
    chapa: 0.01,
    segue: 1,
    mira: 1,
    dedo: 1,
    ombroR: [4, 8],
    ombroL: [12, 3],
    rosto: [8, 6, 0, 0.01],
    passo: [0.5, 0.35, 0.3, 0.004],
    ...POLOS,
  },
  livre: 'peito soleira.01 chapa cano.2 ombroR ombroL rosto',
  olhar: FRENTE_E_ALTURAS,
  ombro: true,
  aba: x.cotovelo ?? [6, 40],
  faixa: {
    'peito.0': [6, 13, 3],
    'peito.1': [x.cotovelo ? -40 : -27, -6, 5],
    'peito.2': [-2, 2, 2],
    'soleira.0': [-0.16, -0.094, 0.008],
    'soleira.1': [1.38, 1.468, 0.008],
    chapa: [m.geo.y0 + 0.012, m.geo.y1 - 0.02, 0.008],
    'cano.2': [-2, 3, 3],
    'rosto.0': [2, 12, 4],
    'rosto.1': [0, 8, 4],
    'rosto.2': [lateral(m) - 0.006, lateral(m) + 0.014, 0.008],
    'rosto.3': [0, x.cotovelo ? 0.045 : 0.016, 0.008],
  },
});
/** prontidão baixa: a soleira continua no ombro, o cano desce para a frente e a cabeça fica livre para procurar */
const pronta = (m: Medida, x: any): Alvo => ({
  base: {
    peito: [6, -10, 0],
    soleira: [-0.13, 1.41, 0.1],
    chapa: 0.01,
    cano: [14, -30, 3],
    cabeca: [3, 0, 0],
    ombroR: [2, 3],
    ombroL: [8, 0],
    passo: [2.2, 1.6, 0.8, 0.009],
    ...POLOS,
  },
  livre: 'peito soleira.01 chapa cano ombroR ombroL',
  ombro: true,
  aba: x.cotovelo ? [25, 60] : [4, 30],
  faixa: {
    'peito.0': [4, 9, 3],
    'peito.1': [-18, -2, 5],
    'peito.2': [-2, 2, 2],
    'soleira.0': [-0.165, -0.1, 0.008],
    'soleira.1': [1.36, 1.435, 0.01],
    chapa: [m.geo.y0 + 0.012, m.geo.y1 - 0.02, 0.008],
    'cano.0': [9, 20, 4],
    'cano.1': [-34, -26, 3],
    'cano.2': [-4, 9, 3],
  },
});
/** correndo: arma atravessada na frente do peito, cano para cima e para a esquerda, junto do corpo */
const correr = (): Alvo => ({
  base: {
    peito: [14, 0, 0],
    soleira: [-0.24, 1.2, 0.12],
    chapa: 0.03,
    cano: [52, 38, 4],
    cabeca: [4, 0, 0],
    ombroR: [0, 2],
    ombroL: [6, 2],
    passo: [7, 3, 1.6, 0.016],
    ...POLOS,
  },
  livre: 'peito.12 soleira cano ombroR ombroL',
  aba: [8, 55],
  faixa: {
    'peito.0': [12, 18, 3],
    'peito.1': [-8, 8, 4],
    'peito.2': [-2, 2, 2],
    'soleira.1': [1.12, 1.36, 0.02],
    'cano.0': [42, 64, 4],
    'cano.1': [28, 48, 4],
    'cano.2': [-14, 16, 4],
  },
});
/** na tela inicial: arma atravessada, cano para baixo e para a esquerda, ombros soltos */
const naDoca = (): Alvo => ({
  base: {
    peito: [2, -6, 0],
    soleira: [-0.17, 1.38, 0.1],
    chapa: 0.02,
    cano: [44, -38, 6],
    cabeca: [0, 0, 0],
    ombroR: [0, 0],
    ombroL: [4, -1],
    passo: [2.2, 1.6, 0.8, 0.009],
    ...POLOS,
  },
  livre: 'peito.12 soleira cano ombroR ombroL',
  aba: [6, 36],
  faixa: {
    'peito.0': [1, 4, 2],
    'peito.1': [-14, 0, 4],
    'peito.2': [-2, 2, 2],
    'soleira.0': [-0.24, -0.1, 0.01],
    'soleira.1': [1.28, 1.42, 0.02],
    'cano.0': [32, 56, 4],
    'cano.1': [-46, -30, 4],
    'cano.2': [-6, 16, 4],
  },
});
/** recarregando: a arma sobe para a frente do rosto, com o cano para cima e a boca do carregador virada para a mão que trabalha */
const recarregar = (m: Medida, x: any): Alvo => {
  const pesada = m.id === 'awm' || x.pesada,
    direita = x.mao === 'R',
    fixo: Alvo = {
      base: {
        peito: [6, -10, 0],
        soleira: [-0.16, 1.36, 0.12],
        chapa: 0.02,
        cano: [14, pesada ? 8 : 20, direita ? -16 : 14],
        cabeca: [12, 6, 2],
        ombroR: [2, 3],
        ombroL: [8, 0],
        passo: [2.6, 1.8, 0.9, 0.01],
        ...POLOS,
      },
      livre: 'peito.12 soleira cano ombroR ombroL',
      aba: x.cotovelo ? [10, 60] : [4, 38],
      faixa: {
        'peito.0': [3, 9, 3],
        'peito.1': [-18, 2, 5],
        'peito.2': [-2, 2, 2],
        'soleira.0': [-0.24, -0.1, 0.01],
        'soleira.1': [1.28, 1.44, 0.015],
        'cano.0': [6, 26, 4],
        'cano.1': pesada ? [2, 14, 4] : [14, 32, 4],
        'cano.2': direita ? [-28, -8, 4] : [8, 28, 4],
      },
    };
  return fixo;
};
/** arma para baixo, ao lado do corpo, para trocar por outra */
const baixar = (): Alvo => ({
  base: {
    peito: [6, -6, 0],
    soleira: [-0.2, 1.24, 0.1],
    chapa: 0.02,
    cano: [26, -62, 4],
    cabeca: [4, 0, 0],
    ombroR: [0, -2],
    ombroL: [6, -2],
    passo: [2, 1.5, 0.8, 0.009],
    ...POLOS,
  },
  livre: 'peito.12 soleira cano ombroR ombroL',
  aba: [4, 40],
  faixa: {
    'peito.0': [4, 9, 3],
    'peito.1': [-14, 4, 5],
    'peito.2': [-2, 2, 2],
    'soleira.1': [1.14, 1.32, 0.02],
    'cano.0': [14, 40, 5],
    'cano.1': [-72, -52, 4],
    'cano.2': [-10, 16, 4],
  },
});

/* ---------- posturas da pistola: a soleira é o próprio cabo ---------- */
const PISTOLA: Record<string, () => Alvo> = {
  /** isósceles: peito de frente, os dois braços para a frente com folga no cotovelo */
  mira: () => ({
    base: {
      peito: [9, 0, 0],
      soleira: [-0.03, 1.6, 0.6],
      segue: 1,
      mira: 1,
      dedo: 1,
      ombroR: [12, 6],
      ombroL: [14, 6],
      rosto: [3, 0, 0, 0],
      passo: [0.5, 0.35, 0.3, 0.004],
      ...POLOS,
      // o cotovelo direito abre um pouco para fora: por dentro ele cruzaria o peito
      poloR: [-1, -0.8, -0.1],
    },
    livre: 'peito soleira ombroR ombroL rosto',
    olhar: FRENTE_E_ALTURAS,
    aba: [8, 46],
    faixa: {
      'peito.0': [5, 13, 3],
      'peito.1': [-6, 6, 3],
      'peito.2': [-1, 1, 1],
      'soleira.0': [-0.06, 0, 0.01],
      'soleira.2': [0.54, 0.7, 0.01],
      'rosto.0': [0, 8, 4],
      'rosto.1': [0, 3, 2],
      'rosto.2': [-0.004, 0.004, 0.004],
      'rosto.3': [0, 0.006, 0.004],
    },
  }),
  /** prontidão: braços recolhidos, pistola na frente do peito, cano baixo */
  pronta: () => ({
    base: {
      peito: [6, 0, 0],
      soleira: [-0.03, 1.33, 0.42],
      cano: [4, -26, 0],
      cabeca: [3, 0, 0],
      ombroR: [4, 1],
      ombroL: [6, 1],
      passo: [2.2, 1.6, 0.8, 0.009],
      ...POLOS,
    },
    livre: 'peito.12 soleira cano ombroR ombroL',
    aba: [6, 38],
    faixa: {
      'peito.0': [4, 9, 3],
      'peito.1': [-6, 6, 3],
      'peito.2': [-1, 1, 1],
      'soleira.0': [-0.06, 0.02, 0.01],
      'soleira.1': [1.26, 1.4, 0.015],
      'soleira.2': [0.36, 0.48, 0.015],
      'cano.0': [-2, 12, 4],
      'cano.1': [-34, -18, 4],
      'cano.2': [-8, 8, 4],
    },
  }),
  corre: () => ({
    base: {
      peito: [14, 0, 0],
      soleira: [-0.05, 1.27, 0.3],
      cano: [18, -36, 0],
      cabeca: [4, 0, 0],
      ombroR: [0, 1],
      ombroL: [4, 1],
      passo: [7, 3, 1.6, 0.016],
      ...POLOS,
    },
    livre: 'peito.12 soleira cano ombroR ombroL',
    aba: [6, 45],
    faixa: {
      'peito.0': [12, 18, 3],
      'peito.1': [-6, 6, 3],
      'peito.2': [-2, 2, 2],
      'soleira.0': [-0.1, 0.02, 0.01],
      'soleira.1': [1.2, 1.34, 0.015],
      'soleira.2': [0.27, 0.36, 0.015],
      'cano.0': [4, 34, 4],
      'cano.1': [-50, -22, 4],
      'cano.2': [-14, 14, 4],
    },
  }),
  /** recarga: a pistola sobe para perto do rosto, tombada, com o cotovelo junto das costelas */
  recarga: () => ({
    base: {
      peito: [6, -4, 0],
      soleira: [-0.08, 1.45, 0.34],
      cano: [16, 24, 22],
      cabeca: [8, 3, 0],
      ombroR: [4, 3],
      ombroL: [6, 1],
      passo: [2.6, 1.8, 0.9, 0.01],
      ...POLOS,
    },
    livre: 'peito.12 soleira cano ombroR ombroL',
    aba: [4, 34],
    faixa: {
      'peito.0': [4, 9, 3],
      'peito.1': [-10, 6, 4],
      'peito.2': [-1, 1, 1],
      'soleira.0': [-0.13, -0.03, 0.01],
      'soleira.1': [1.38, 1.5, 0.015],
      'soleira.2': [0.29, 0.4, 0.015],
      'cano.0': [6, 28, 4],
      'cano.1': [12, 34, 4],
      'cano.2': [12, 36, 4],
    },
  }),
};

/* ---------- as mãos que a postura pede ---------- */
/** base de três eixos → giro */
const daBase = (f: V, n: V, t: V): Q => quatOf([...f, 0, ...n, 0, ...t, 0, 0, 0, 0, 1]) as Q;
/** mão de apoio por baixo do guarda-mão: por = por onde abraça, través, x = a que distância do cabo */
function maoDeApoio(w: WeaponMeasure, k: number, por: number, traves: number, x: number) {
  const [cw, sw, cs, ss] = [Math.cos(por * G), Math.sin(por * G), Math.cos(traves * G), Math.sin(traves * G)],
    n = [0, cw, sw],
    f = [cs, -sw * ss, cw * ss],
    r = w.hold.girth + 0.024 * k,
    y = w.hold.support[1];
  return { p: [x - 0.075 * k * f[0], y - r * n[1] - 0.075 * k * f[1], -r * n[2] - 0.075 * k * f[2]], f, n };
}
/** mão do gatilho: quanto os dedos descem e quanto abrem para fora */
function maoDoGatilho(w: WeaponMeasure, k: number, desce: number, abreFora: number) {
  const d = desce * G,
    o = abreFora * G,
    a = (90 - w.hold.rake) * G,
    c = [w.centre[0] - 0.01 + Math.cos(a) * 0.015, w.centre[1] + 0.003 + Math.sin(a) * 0.015],
    t = (desce - 4) * G;
  return {
    p: [c[0] - 0.088 * k * Math.cos(t), c[1] + 0.088 * k * Math.sin(t), 0.024 * k],
    f: [Math.cos(d) * Math.cos(o), -Math.sin(d) * Math.cos(o), Math.sin(o)],
    n: [Math.sin(o), 0, -Math.cos(o)],
  };
}
/** procura a postura de mira com as mãos ainda livres e diz onde cada uma quer pegar */
function pedeMaos(m: Medida, w: WeaponMeasure, long: number, solta: unknown) {
  const x = MANEJO[m.id],
    vazia = { p: [0, 0, 0], q: [0, 0, 0, 1], d: [] },
    P = new Procura(m, { geo: m.geo, nos: m.nos, posturas: {}, D: vazia, E: vazia } as unknown as Dados, solta),
    alvo = mirar(m, x),
    k = long / 0.109,
    [xa, xb] = x.apoio,
    d0 = Math.min(46, w.hold.rake - 18),
    base = lista(alvo.base, undefined),
    n = base.length,
    // giro do osso da mão na arma, a partir dos dedos e da palma
    osso = (l: 'L' | 'R', g: { p: V; f: V; n: V }): Estacao => {
      const b = P.man.corpo.braco[l],
        q = vezes([], daBase(g.f, g.n, cruz(g.f, g.n)), b.i3);
      return { em: 'arma', p: g.p, q: vezes([], q, contra([], iMao[l])), d: [] };
    };
  P.quadril();
  const passos = [...livre(alvo.livre), 6, 5, 0.012, 4, 3],
    f = (z: Float64Array) => {
      const v = z.subarray(0, n),
        [por, tr, ax, desce, ab] = z.subarray(n);
      P.man.E.guarda = osso('L', maoDeApoio(w, k, por, tr, ax));
      P.man.E.cabo = osso('R', maoDoGatilho(w, k, desce, ab));
      return (
        P.nota(v as Float64Array, alvo) +
        0.35 * q2(fora(por, -14, 28) / 6) +
        0.35 * q2(fora(tr, 40, 64) / 6) +
        4 * q2(fora(ax, xa, xb) / 0.01) +
        0.5 * q2(fora(desce, d0 - 8, d0 + 6) / 5) +
        0.5 * q2(fora(ab, ...((x.punho ?? [-12, 6]) as [number, number])) / 3)
      );
    },
    r = procura(f, [...base, 5, 52, (xa + xb) / 2, d0, 0], passos, 4, 2600),
    u = r.v.subarray(n);
  return { E: [u[0], u[1], u[2]] as [number, number, number], D: [u[3], u[4]] as [number, number] };
}

/* ---------- estações fora da arma ---------- */
/** acha um lugar cômodo para o que a mão leva: u = giros e deslocamentos em volta do jeito de partida */
function acomoda(
  P: Procura,
  l: 'L' | 'R',
  v: ArrayLike<number>,
  faz: (u: ArrayLike<number>) => Estacao,
  passos: number[],
  solto: number[],
) {
  const { corpo } = P.man;
  corpo.tronco(v, NADA, P.d.geo, PARADO);
  corpo.cabeca(v, NADA, P.d.geo);
  const r = procura(
    (u) => P.notaBraco(P.braco(l, faz(u), v), l) + Array.from(u).reduce((s, x, i) => s + (solto[i] ? q2(x / solto[i]) : 0), 0),
    passos.map(() => 0),
    passos,
    4,
    700,
  );
  return { e: faz(r.v), u: r.v, nota: r.nota, b: P.braco(l, faz(r.v), v) };
}
/** giro de um objeto: para onde vão a frente (x) e o alto (y) dele, no corpo, e depois três giros em graus em volta desses eixos */
const posto = (x: V, y: V, u: ArrayLike<number>): Q => vezes([], daBase(x, y, cruz(x, y)), euler([], u[1], u[0], u[2]));
/** põe o meio c de um objeto no ponto a, com o giro q */
const poeMeio = (a: V, q: Q, c: V): V => gira([], q, c).map((v: number, i: number) => a[i] - v);

/** relatório de uma postura: os ângulos de cada braço */
const conta = (b: any) =>
  `vira ${b.ang.vira.toFixed(0)} dobra ${b.ang.dobra.toFixed(0)} desvia ${b.ang.desvia.toFixed(0)} cotovelo ${b.ang.cotovelo.toFixed(0)}` +
  (b.falta > 0.002 ? ` FALTA ${(b.falta * 100).toFixed(1)} cm` : '') +
  (Math.abs(b.pediu.vira - b.ang.vira) + Math.abs(b.pediu.dobra - b.ang.dobra) + Math.abs(b.pediu.desvia - b.ang.desvia) > 4
    ? ` CEDEU ${(b.pediu.vira - b.ang.vira).toFixed(0)}/${(b.pediu.dobra - b.ang.dobra).toFixed(0)}/${(b.pediu.desvia - b.ang.desvia).toFixed(0)}`
    : '');

/** carregador do peito e cartuchos do cinto, no corpo em repouso */
const PEITO = [0.087, 1.279, 0.185],
  QUADRIL_E = [0.215, 0.94, 0.06],
  CINTO = [0.13, 1.09, 0.215];
/** todas as posturas e estações de uma arma, com as pegadas já prontas */
function posturas(m: Medida, d: Dados, solta: any, diz: (s: string) => void) {
  const x = MANEJO[m.id],
    P = new Procura(m, d, solta),
    pist = x.tipo === 'pistola' || !!x.curta,
    livres = conjunto(m, x),
    guarda: Record<string, Float64Array> = {},
    mostra = (nome: string, r: { v: Float64Array; nota: number }, a: Alvo) => {
      const S: Record<string, number> = {};
      P.nota(r.v, a, S);
      const c = P.man.corpo,
        { aba, lateral, frente } = P.det;
      diz(
        `  ${nome.padEnd(8)} ${r.nota.toFixed(1).padStart(5)}  D ${conta(P.braco('R', P.man.E.cabo, r.v))} aba ${(aba ?? 0).toFixed(0)} | E ${conta(P.braco('L', P.man.E.guarda, r.v))} | cabeça ${lateral.toFixed(0)} ${frente.toFixed(0)}${c.foraDaMira > 0.003 ? ' OLHO FORA' : ''}  ${Object.entries(
          S,
        )
          .filter(([, v]) => v > 0.6)
          .map(([k, v]) => `${k} ${v.toFixed(1)}`)
          .join(', ')}`,
      );
      guarda[nome] = r.v;
      d.posturas[nome] = red(r.v);
    },
    acha = (nome: string, a: Alvo, voltas = 3, n = 2200) => {
      let r = P.acha(a, voltas, n);
      // ficou presa num jeito torto: procura de novo por outros caminhos
      for (const s of [31, 97]) if (r.nota > 9) r = [r, P.acha(a, voltas, n, s)].reduce((x, y) => (y.nota < x.nota ? y : x));
      mostra(nome, r, a);
    };
  /** mão aberta ou quase, com os dedos para f e a palma para n, girada u graus, segurando o ponto c; longe = da palma ao ponto */
  const palma = (em: string, c: V, f0: V, n0: V, u: ArrayLike<number>, longe: number, dedos: Q[]): Estacao => {
    const k = P.man.corpo.braco.L,
      l = Math.hypot(...f0),
      f = f0.map((z) => z / l),
      a = n0[0] * f[0] + n0[1] * f[1] + n0[2] * f[2],
      n1 = n0.map((z, i) => z - f[i] * a),
      ln = Math.hypot(...n1),
      n = n1.map((z) => z / ln),
      g = vezes([], euler([], u[1], u[0], u[2]), daBase(f, n, cruz(f, n))),
      [ff, nn] = [gira([], g, [1, 0, 0]), gira([], g, [0, 1, 0])];
    return { em, p: c.map((z, i) => z - ff[i] * 0.082 - nn[i] * longe), q: vezes([], vezes([], g, k.i3), contra([], iMao.L)), d: dedos };
  };
  P.quadril();
  if (livres) {
    // a mão da corda vai até o rosto, a do pino até ele
    const E = P.man.E,
      livre = d.E as unknown as Estacao;
    if (livre.em === 'peito') {
      // a esquerda não segura nada: fica de guarda na frente do peito, no jeito mais cômodo para o pulso
      const c = livre.p,
        r = acomoda(
          P,
          'L',
          lista(livres.pronta.base, undefined),
          (u) => palma('peito', [c[0] + u[3], c[1] + u[4], c[2] + u[5]], [-0.25, 0.7, 0.65], [-0.85, 0, -0.5], u, 0.035, solta.L),
          [12, 12, 12, 0.012, 0.012, 0.012],
          [45, 45, 45, 0.03, 0.03, 0.03],
        );
      d.E = E.guarda = { em: 'peito', p: red(r.e.p), q: red(r.e.q), d: solta.L } as any;
      diz(`  livre    ${r.nota.toFixed(1).padStart(5)}  E ${conta(r.b)}`);
    }
    if (x.tipo === 'arco') E.puxado = { ...E.cabo, em: 'arma', p: [E.cabo.p[0] + m.nos.eixo_flecha[0] - (x.puxa_corda ?? 0.33), E.cabo.p[1] + m.nos.eixo_flecha[1], E.cabo.p[2]] };
    for (const k in livres) acha(k, livres[k], k === 'mira' ? 4 : 3);
  } else if (pist) for (const k in PISTOLA) acha(k, PISTOLA[k]());
  else {
    acha('mira', mirar(m, x), 4);
    acha('pronta', pronta(m, x));
    P.quadril(0, 10, 0.95, 0.03);
    acha('corre', correr());
    P.quadril();
    acha('doca', naDoca());
    acha('baixa', baixar());
  }
  // o que a mão que municia faz, primeiro com uma recarga provisória e depois com a de verdade
  const E = P.man.E,
    rec = () => (livres?.recarga ? livres.recarga : pist ? PISTOLA.recarga() : recarregar(m, x)),
    lado: 'L' | 'R' = x.mao ?? 'L';
  let v = guarda.recarga ?? guarda.pronta;
  if (!pist && !livres) v = P.acha(rec(), 2, 1600).v;
  const estacoes = () => {
    if (d.P && m.pente) {
      const { c } = m.pente,
        pega = (em: string, a: V, q: Q) => comPegada(em, poeMeio(a, q, c), q, d.N ?? d.P),
        pegaVelho = (em: string, a: V, q: Q) => comPegada(em, poeMeio(a, q, c), q, d.P),
        guardaPente = (k: string, em: string, a: V, q: Q) => {
          d[k] = { em, p: red(poeMeio(a, q, c)), q: red(q) };
          E[k] = (k === 'fundo' ? pegaVelho : pega)(em, a, q);
        };
      // no peito, de cabeça para baixo: a palma vem por cima e o indicador desce pela frente. As balas viradas para onde a mão pegar melhor
      const onde = pist ? [0.15, 1.02, 0.16] : PEITO,
        em = pist ? 'quadril' : 'peito',
        jeitos = pist
          ? [[0, 0, 1]]
          : [
              [-1, 0, 0],
              [0, 0, 1],
              [0, 0, -1],
              [1, 0, 0],
            ],
        b = jeitos
          .map((bx) => {
            const lugar = (u: ArrayLike<number>) => [onde[0] + u[3], onde[1] + u[4], onde[2] + 0.02 + Math.max(0, u[5])],
              giro = (u: ArrayLike<number>) => posto(bx, [0, -1, 0], u);
            return {
              ...acomoda(P, 'L', v, (u) => pega(em, lugar(u), giro(u)), [8, 8, 8, 0.012, 0.015, 0.01], [16, 14, 24, 0.02, 0.03, 0.02]),
              lugar,
              giro,
            };
          })
          .reduce((x, y) => (y.nota < x.nota - 1 ? y : x));
      guardaPente('bolsa', em, b.lugar(b.u), b.giro(b.u));
      diz(`  bolsa    ${b.nota.toFixed(1).padStart(5)}  E ${conta(P.braco('L', E.bolsa, v))}`);
      // no quadril esquerdo, para guardar o que ainda tem munição
      const h = acomoda(
        P,
        'L',
        v,
        (u) =>
          pegaVelho(
            'quadril',
            [QUADRIL_E[0] + u[3], QUADRIL_E[1] + u[4], QUADRIL_E[2] + u[5]],
            posto([0, -0.5, 0.866], [-0.7, 0.62, 0.357], u),
          ),
        [14, 14, 14, 0.015, 0.02, 0.02],
        [60, 60, 60, 0.03, 0.04, 0.04],
      );
      guardaPente(
        'fundo',
        'quadril',
        [QUADRIL_E[0] + h.u[3], QUADRIL_E[1] + h.u[4], QUADRIL_E[2] + h.u[5]],
        posto([0, -0.5, 0.866], [-0.7, 0.62, 0.357], h.u),
      );
      diz(`  fundo    ${h.nota.toFixed(1).padStart(5)}  E ${conta(h.b)}`);
    }
    if (d.C) {
      const s = lado === 'L' ? 1 : -1,
        c = acomoda(
          P,
          lado,
          v,
          (u) =>
            comPegada(
              'peito',
              [s * (CINTO[0] + u[3]), CINTO[1] + u[4], CINTO[2] + u[5]],
              posto([-s * 0.8, 0.6, 0], [0.6 * s, 0.8, 0], u),
              d.C,
            ),
          [14, 14, 14, 0.012, 0.012, 0.01],
          [70, 70, 70, 0.02, 0.03, 0.02],
        ),
        q = posto([-s * 0.8, 0.6, 0], [0.6 * s, 0.8, 0], c.u);
      d.cinto = { em: 'peito', p: red([s * (CINTO[0] + c.u[3]), CINTO[1] + c.u[4], CINTO[2] + c.u[5]]), q: red(q) };
      E.cinto = comPegada('peito', (d.cinto as Estacao).p, (d.cinto as Estacao).q, d.C);
      diz(`  cinto    ${c.nota.toFixed(1).padStart(5)}  ${lado === 'L' ? 'E' : 'D'} ${conta(c.b)}`);
    }
    if (d.T) {
      // mão aberta por cima da alavanca travada em cima: desce num tapa
      const t = d.T as unknown as { alto: V; d: Q[] },
        r = acomoda(P, 'L', v, (u) => palma('arma', t.alto, [0.42, -0.12, 0.9], [0, -1, 0], u, 0.026, t.d), [8, 8, 8], [22, 26, 26]);
      d.tapa = { em: 'arma', p: red(r.e.p), q: red(r.e.q), d: t.d };
      E.tapa = d.tapa;
      diz(`  tapa     ${r.nota.toFixed(1).padStart(5)}  E ${conta(r.b)}`);
    }
  };
  if (d.C) {
    // por onde o cartucho entra, a partir do cabo
    const [porta, dentro] =
      lado === 'L'
        ? [
            { p: x.porta?.[0] ?? [0.192, -0.014, 0], q: euler([], 0, 0, 8) },
            { p: x.porta?.[1] ?? [0.236, -0.006, 0], q: euler([], 0, 0, 3) },
          ]
        : [
            { p: [0.07, 0.04, 0.026], q: euler([], 14, 0, 0) },
            { p: [0.106, 0.0415, 0.0165], q: euler([], 7, 0, 0) },
          ];
    d.porta = { em: 'arma', p: red(porta.p), q: red(porta.q) };
    d.dentro = { em: 'arma', p: red(dentro.p), q: red(dentro.q) };
    E.porta = comPegada('arma', porta.p, porta.q, d.C);
    E.dentro = comPegada('arma', dentro.p, dentro.q, d.C);
  }
  // de onde a esquerda tira munição quando ela não é um carregador do peito: a bolsa do cinto
  if (d.pegas) {
    const c = [0.16, 1.03, 0.15],
      r = acomoda(P, 'L', v, (u) => palma('quadril', [c[0] + u[3], c[1] + u[4], c[2] + u[5]], [-0.3, -0.75, 0.55], [-0.75, 0, -0.65], u, 0.03, solta.pinca), [10, 10, 10, 0.012, 0.015, 0.01], [40, 40, 40, 0.02, 0.03, 0.02]);
    d.cintura = { em: 'quadril', p: red(r.e.p), q: red(r.e.q), d: solta.pinca };
    E.cintura = d.cintura;
    diz(`  cintura  ${r.nota.toFixed(1).padStart(5)}  E ${conta(r.b)}`);
  }
  estacoes();
  const a = rec();
  a.L = lado === 'L' ? [['guarda', 0.4]] : [['guarda', 1]];
  a.R = lado === 'R' ? [['cabo', 0.4]] : [['cabo', 1]];
  const M_ = lado === 'L' ? a.L : a.R;
  for (const k of ['velho', 'boca', 'retem', 'alavanca', 'tapa', 'porta', 'dentro'])
    if (E[k] && !(k === 'velho' && lado === 'R')) M_.push([k, 0.8]);
  if (E.ferrolho) a.R.push(['ferrolho', 0.6]);
  for (const k in (d.pegas ?? {}) as Record<string, unknown>) if (!k.startsWith('pino')) (k.endsWith('R') ? a.R : a.L)!.push(['p:' + k, 0.5]);
  if (d.P) P.man.trilho(P.man.velho);
  if (!livres || livres.recarga) {
    acha('recarga', a, 4, 2600);
    v = guarda.recarga;
    estacoes();
  }
  // na prontidão: a mão no visor da visão noturna, dele guardado em cima até na frente dos olhos, e a mão espalmada no peito
  {
    const pr = guarda.pronta,
      tubo = [0.04, 1.79 - NVG[1], 0.18 - NVG[2]],
      visor = (u: ArrayLike<number>) => ({
        ...palma('nvg', tubo, [-0.2, 0.9, 0.3], [-1, 0, -0.2], u, 0.045, solta.pinca),
        bola: tubo,
        k: 0.3,
      }),
      r = procura(
        (u) => {
          let s = 0;
          for (const g of [0, 120]) {
            P.man.nvg = g;
            s += P.notaBraco(P.braco('L', visor(u), pr), 'L');
          }
          return s + q2(u[0] / 40) + q2(u[1] / 40) + q2(u[2] / 40);
        },
        [0, 0, 0],
        [12, 12, 12],
        (P.man.corpo.tronco(pr, NADA, d.geo, PARADO), P.man.corpo.cabeca(pr, NADA, d.geo), 4),
        700,
      ),
      e = visor(r.v);
    d.nvg = { em: 'nvg', p: red(e.p), q: red(e.q), d: e.d, bola: red(e.bola), k: e.k };
    for (const g of [0, 120]) {
      P.man.nvg = g;
      diz(`  visor ${String(g).padEnd(3)} ${r.nota.toFixed(1).padStart(4)}  E ${conta(P.braco('L', d.nvg as Estacao, pr))}`);
    }
    if (pist || livres) {
      const c = [0.05, 1.25, frenteDoPeito(0.05, 1.25, 0.03, 0.05) + 0.004],
        l = acomoda(P, 'L', pr, (u) => palma('peito', c, [-0.85, 0.5, 0.1], [0, 0, -1], u, 0.026, solta.chata), [8, 8, 8], [14, 14, 30]);
      d.lado = { em: 'peito', p: red(l.e.p), q: red(l.e.q), d: solta.chata };
      diz(`  peito    ${l.nota.toFixed(1).padStart(5)}  E ${conta(l.b)}`);
    }
  }
  for (const [l, L_] of [
    ['L', a.L],
    ['R', a.R],
  ] as const) {
    P.nota(v as Float64Array, a);
    for (const [k] of L_)
      if (k !== 'guarda' && k !== 'cabo') diz(`  · ${k.padEnd(9)}   ${l === 'L' ? 'E' : 'D'} ${conta(P.braco(l, E[k], v))}`);
  }
  return P;
}

/* ---------- por arma ---------- */
/** dedos em descanso, mão chata e o que a ferramenta de pegadas precisa saber de cada arma */
function maosSoltas(M_: Maos) {
  const f = (s: 'L' | 'R', b: Record<string, [number, number, number, number]>) =>
      (['thumb', 'index', 'middle', 'ring', 'pinky'] as const).flatMap((k) => M_.dedo(s, k, b[k])),
    solta = {
      thumb: [6, 12, 10, 0],
      index: [14, 20, 12, 0],
      middle: [18, 24, 14, 0],
      ring: [22, 27, 15, 0],
      pinky: [25, 28, 16, 0],
    } as any,
    chata = { thumb: [2, 4, 4, 0], index: [6, 7, 5, 0], middle: [6, 7, 5, 0], ring: [7, 8, 5, 0], pinky: [8, 9, 6, 0] } as any;
  const pinca = {
    thumb: [10, 14, 8, 0],
    index: [22, 28, 16, 0],
    middle: [24, 30, 18, 0],
    ring: [26, 34, 20, 0],
    pinky: [28, 36, 20, 0],
  } as any;
  return { L: f('L', solta), R: f('R', solta), chata: f('L', chata), pinca: f('L', pinca) };
}
async function faz(id: string, guardada: Dados | null) {
  const t0 = Date.now(),
    x = MANEJO[id],
    m = await mede(id),
    M_ = await Maos.abre(),
    solta_ = maosSoltas(M_),
    linhas: string[] = [];
  let pg: Partial<Pegada>;
  if (guardada)
    pg = Object.fromEntries(['D', 'E', 'P', 'N', 'F', 'G', 'R', 'C', 'medidas', 'pegas'].filter((k) => guardada[k]).map((k) => [k, guardada[k]]));
  else if (x.tipo === 'pistola' || x.curta) {
    // cada jeito das mãos vale o que a melhor mira com ele vale: os braços têm de aguentar a pistola na frente do olho
    const vazia = { p: [0, 0, 0], q: [0, 0, 0, 1], d: [] },
      a = PISTOLA.mira();
    pg = (
      await pegadaDePistola(id, M_, (l, p, D) => {
        const P = new Procura(m, { geo: m.geo, nos: m.nos, posturas: {}, D: D ?? p, E: D ? p : vazia } as unknown as Dados, solta_);
        P.quadril();
        return P.acha(D ? a : { ...a, L: [] }, 1, 500).nota;
      })
    ).pegada;
  } else if (solta(x) && !x.curta) pg = await pegadaLivre(id, M_, x);
  else if (x.jeito === 'lança') pg = await pegadaLivre(id, M_, x);
  else {
    const j: Jeito = {
      semPente: x.tipo === 'clipe',
      apoio: (x.apoio[0] + x.apoio[1]) / 2,
      solta: x.solta,
      retem: x.retem,
      tomba: x.tomba,
      ferrolho: x.ferrolho ?? x.giro,
      alavanca: x.alavanca,
      cartucho: x.tipo === 'cartucho' ? x.mao : undefined,
      pede: (w) => pedeMaos(m, w, M_.mao.L.long, solta_),
    };
    const r = await pegadaDe(id, M_, j);
    pg = r.pegada;
    if (x.tipo === 'clipe') (pg as any).pegas = await pegasDe(id, M_, x, r.medida.mag ? r.grips.magazine() : undefined);
  }
  if (!guardada && !(pg as any).pegas && (x.tipo === 'clipe' || x.pino)) (pg as any).pegas = await pegasDe(id, M_, x);
  if (x.curta) delete pg.P;
  // uma mão só: a esquerda fica livre na frente do peito, e posturas() acerta o jeito dela
  if ((x.tipo === 'branca' && !x.duas) || x.tipo === 'granada')
    pg.E = { em: 'peito', p: [0.12, x.tipo === 'granada' ? 1.2 : 1.27, 0.32], q: [0, 0, 0, 1], d: solta_.L } as any;
  const d = { ...pg, geo: m.geo, nos: m.nos, posturas: {} } as Dados;
  // o tempo e os barulhos da recarga e o vidro da luneta vêm da receita
  if (x.nova) Object.assign(d, await roteiroDe(id));
  if (d.C && m.cartucho) {
    d.cartucho = m.cartucho;
    d.meio = red(m.cartucho.map((v, i) => v - m.nos.eixo_cartucho[i]));
  }
  if (d.P) d.trilho = await trilhoDe(id);
  if (x.tapa) {
    // a alavanca puxada para trás e travada em cima
    const [a, b] = [m.nos[x.alavanca], 40 * G];
    d.T = { alto: [a[0] - 0.1, a[1] + 0.012 * Math.cos(b) + 0.036 * Math.sin(b), -0.036 * Math.cos(b)], d: solta_.chata } as any;
  }
  const n = (k: string) => {
    const g = d[k] as Pose | undefined;
    return g ? `${k} ${g.nota} (folga ${g.folga}, aperto ${g.aperto})` : '';
  };
  linhas.push(`${id}  ${['D', 'E', 'P', 'N', 'F', 'G', 'R', 'C'].map(n).filter(Boolean).join('  ')}`);
  posturas(m, d, solta_, (s) => linhas.push(s));
  delete d.T;
  linhas.push(`  ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  return { d, linhas, solta: solta_ };
}
if (process.argv[1]?.endsWith('postura.ts')) {
  const arg = process.argv.slice(2),
    so = arg.includes('--posturas'),
    nomes = arg.filter((a) => !a.startsWith('--')),
    J = existsSync(SAIDA) ? JSON.parse(readFileSync(SAIDA, 'utf8')) : {},
    velho = J.armas ?? {};
  if (arg[0] === '--uma') {
    const g = process.env.GUARDADA;
    process.stdout.write(JSON.stringify(await faz(nomes[0], so ? (g ? JSON.parse(readFileSync(g, 'utf8')).d : velho[nomes[0]]) : null)));
  } else {
    const fila = nomes.length ? nomes : Object.keys(MANEJO),
      out: { soltas?: unknown; armas: Record<string, Dados> } = { armas: { ...velho } };
    // três de cada vez: uma por núcleo, com folga
    await Promise.all(
      [0, 1, 2].map(async () => {
        for (let id = fila.shift(); id; id = fila.shift()) {
          const txt = await new Promise<string>((ok, no) => {
              const p = spawn(process.execPath, [process.argv[1], '--uma', id!, ...(so && velho[id!] ? ['--posturas'] : [])], {
                stdio: ['ignore', 'pipe', 'inherit'],
              });
              let s = '';
              p.stdout.on('data', (d) => (s += d));
              p.on('close', (c) => (c ? no(new Error(`${id} parou com ${c}`)) : ok(s)));
            }),
            r = JSON.parse(txt);
          out.armas[id] = r.d;
          out.soltas = { L: r.solta.L, R: r.solta.R };
          console.log(r.linhas.join('\n'));
        }
      }),
    );
    out.armas = Object.fromEntries(
      Object.keys(MANEJO)
        .filter((k) => out.armas[k])
        .map((k) => [k, out.armas[k]]),
    );
    writeFileSync(SAIDA, JSON.stringify(out));
  }
}
export { maosSoltas, FRENTE_E_ALTURAS, OLHO, PISTOLA, abre, mirar, posturas, trilhoDe };
export type { Alvo, Estacao, Medida };
