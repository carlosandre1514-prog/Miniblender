/**
 * Toca cada ação de cada arma fora do jogo e mede os braços a cada quadro: junta que pediu mais do que uma pessoa gira, mão que não
 * alcançou e cotovelo que pulou de um lado para o outro.
 *   node ferramentas/manejo.ts [armas] [ação, ou mira]
 */
import { existsSync, readFileSync } from 'node:fs';
import * as Maos from '../jogo/acoes.js';
import { gira, LIMITES, vezes } from '../jogo/braco.js';
import { contra, euler, OLHAR } from '../jogo/corpo.js';
import { Glb } from './pegada/glb.ts';
import { em, iMao } from './postura.ts';

type V = number[];
interface No {
  p: V;
  q: V;
}
/** o que se achou numa ação; pior = junta que mais passou do limite, em graus */
export interface Laudo {
  arma: string;
  acao: string;
  pior: { graus: number; onde: string };
  falta: { cm: number; onde: string };
  cotovelo: { ms: number; onde: string };
  /** a mão que atira ficou no cabo o tempo todo */
  cabo: boolean;
}
export const PEGADAS = JSON.parse(readFileSync(new URL('../jogo/dados/pegadas.json', import.meta.url), 'utf8'));
/** clipe da arma no tiro, das que se engatilham com a mão */
const TIRO: Record<string, string> = { rem870: 'Atirar e bombear', puma: 'Atirar e recarregar', awm: 'Atirar e ciclar' },
  /** quadril que o clipe das pernas deixa: lugar, para a esquerda e inclinado */
  QUADRIL: Record<string, V> = {
    pronta: [0.004, 0.963, 0.02, -10, 4],
    mira: [0, 0.938, 0.02, -10, 4],
    corre: [0.007, 0.898, 0, -6, 6],
    pistola: [0, 0.933, 0.015, -3, 4],
  },
  /** a pistola no coldre, no corpo */
  COLDRE = { p: [-0.2154, 0.9109, -0.0869], q: [-0.551, 0.633, 0.3579, -0.4095] },
  EIXOS: Record<string, V> = { eixo_dobra_alavanca: [0, 1, 0], eixo_manopla: [1, 0, 0] },
  DT = 1 / 60;

/** a malha de jogo da arma; as skins, que o jogo da web não leva, vêm da pasta do modelo */
const malha = (id: string) => {
  const de = (p: string) => new URL(`../${p}`, import.meta.url).pathname,
    f = de(`jogo/dados/${id}.glb`);
  return existsSync(f) ? f : de(`modelos/${id}/${id.replace('m4a1', 'm4a1_').toUpperCase()}_jogo.glb`);
};

/** os clipes de uma arma: lugar e giro de cada peça, na arma, em cada instante */
class Clipes {
  private g: any;
  private rep = new Map<string, No>();
  static async abre(id: string) {
    const c = new Clipes();
    c.g = await Glb.open(malha(id));
    for (const n of c.g.nodes) c.rep.set(n.name, { p: n.translation ?? [0, 0, 0], q: n.rotation ?? [0, 0, 0, 1] });
    return c;
  }
  dura(nome: string) {
    const a = this.g.j.animations.find((x: any) => x.name === nome);
    return Math.max(...a.samplers.map((s: any) => this.g.read(s.input).at(-1)));
  }
  /** peças fora do repouso no instante t do clipe */
  private no(nome: string, t: number) {
    const fora = new Map<string, No>(),
      a = this.g.j.animations.find((x: any) => x.name === nome);
    for (const c of a?.channels ?? []) {
      const n = this.g.nodes[c.target.node].name,
        s = a.samplers[c.sampler],
        T = this.g.read(s.input),
        X = this.g.read(s.output),
        k = c.target.path === 'rotation' ? 4 : 3;
      if (!/^eixo_/.test(n) || c.target.path === 'scale') continue;
      let i = 0;
      while (i < T.length - 2 && T[i + 1] < t) i++;
      const u = Math.min(1, Math.max(0, (t - T[i]) / (T[i + 1] - T[i] || 1))),
        v = Array.from({ length: k }, (_, e) => X[k * i + e]),
        w = Array.from({ length: k }, (_, e) => X[k * (i + 1) + e]),
        sinal = k === 4 && v.reduce((z, x, e) => z + x * w[e], 0) < 0 ? -1 : 1,
        r = v.map((x, e) => x + (sinal * w[e] - x) * u),
        m = k === 4 ? Math.hypot(...r) : 1,
        o = fora.get(n) ?? { ...this.rep.get(n)! };
      o[k === 4 ? 'q' : 'p'] = r.map((x) => x / m);
      fora.set(n, o);
    }
    return fora;
  }
  /** quanto a peça andou e girou, nos eixos da arma: o que o jogo mede em manejo.js */
  andou(peca: string, clipe: string, t: number, pecas: Record<string, { x: number; y: number; r: number }>): No {
    const fora = clipe ? this.no(clipe, t) : new Map<string, No>();
    for (const k in pecas) {
      const r = this.rep.get(k);
      if (!r) continue;
      const e = EIXOS[k] ?? [0, 0, 1],
        a = (pecas[k].r * Math.PI) / 360;
      fora.set(k, {
        p: [r.p[0] + pecas[k].x, r.p[1] + pecas[k].y, r.p[2]],
        q: vezes([], [...e.map((x) => x * Math.sin(a)), Math.cos(a)], r.q),
      });
    }
    const la = (com: Map<string, No>) => {
        let i = this.g.id(peca),
          p = [0, 0, 0],
          q = [0, 0, 0, 1];
        const cima = (n: number) => this.g.nodes.findIndex((x: any) => x.children?.includes(n));
        for (; i >= 0 && /^eixo_/.test(this.g.nodes[i].name); i = cima(i)) {
          const n = com.get(this.g.nodes[i].name) ?? this.rep.get(this.g.nodes[i].name)!,
            v = gira([], n.q, p);
          p = [0, 1, 2].map((e) => v[e] + n.p[e]);
          q = vezes([], n.q, q);
        }
        return { p, q };
      },
      a = la(new Map()),
      b = la(fora);
    return { p: b.p.map((x, e) => x - a.p[e]), q: vezes([], b.q, contra([], a.q)) };
  }
}
const abertos = new Map<string, Promise<Clipes>>();

/** as ações que cada arma tem */
export const ACOES = (id: string) => [
  'recarga',
  'vazia',
  'tiro',
  'visor',
  'tira visor',
  ...(id === 'glock17' ? ['saca', 'guarda'] : ['abaixa', 'levanta']),
];
/** quanto uma junta do pulso passou do limite, em graus */
const passou = (b: any, k: 'vira' | 'dobra' | 'desvia') => Math.max(LIMITES[k][0] - b.pediu[k], b.pediu[k] - LIMITES[k][1]);
/** parado, mirando para onde olha manda (graus, no corpo): a junta que mais passou do limite e o que faltou de alcance */
export function mira(id: string, olha: { yaw: number; pitch: number }): Laudo {
  const man: any = new Maos.Manejador(em, iMao, PEGADAS.soltas),
    M = man.corpo,
    h = QUADRIL[id === 'glock17' ? 'pistola' : 'mira'],
    laudo: Laudo = {
      arma: id,
      acao: 'mira',
      pior: { graus: 0, onde: '' },
      falta: { cm: 0, onde: '' },
      cotovelo: { ms: 0, onde: '' },
      cabo: true,
    };
  man.usa(id, PEGADAS.armas[id], false);
  man.poe('mira', true);
  man.anda(DT, { estado: 'mira', ...olha, fase: 0, passo: 0 });
  M.quadrilP = h.slice(0, 3);
  euler(M.quadrilQ, h[3], h[4], 0);
  man.monta();
  for (const l of ['L', 'R']) {
    const b = M.braco[l];
    for (const k of ['vira', 'dobra', 'desvia'] as const) {
      const g = passou(b, k);
      if (g > laudo.pior.graus) laudo.pior = { graus: g, onde: `${l} ${k} ${b.pediu[k].toFixed(0)}` };
    }
    if (b.falta * 100 > laudo.falta.cm) laudo.falta = { cm: b.falta * 100, onde: l };
  }
  return laudo;
}
/** uma ação do começo ao fim; olha = para onde ele olha, em graus */
export async function toca(id: string, acao: string, olha = { yaw: 0, pitch: 0 }): Promise<Laudo> {
  if (!abertos.has(id)) abertos.set(id, Clipes.abre(id));
  const clipes = await abertos.get(id)!,
    d = PEGADAS.armas[id],
    man: any = new Maos.Manejador(em, iMao, PEGADAS.soltas),
    M = man.corpo,
    estado = /tiro|saca|guarda|levanta/.test(acao) ? 'mira' : 'pronta',
    h = QUADRIL[id === 'glock17' ? 'pistola' : estado],
    segue = (man.usa(id, d, acao === 'vazia'), [man.M.telha, man.M.laco, man.M.giro, man.M.ferrolho, man.M.alavanca].filter(Boolean)),
    laudo: Laudo = {
      arma: id,
      acao,
      pior: { graus: 0, onde: '' },
      falta: { cm: 0, onde: '' },
      cotovelo: { ms: 0, onde: '' },
      cabo: true,
    };
  let clipe = '',
    desde = 0,
    t = 0;
  const antes: Record<string, V> = {},
    quadro = () => {
      man.anda(DT, { estado, ...olha, fase: 0, passo: 0 });
      for (const a of man.avisos) if (a[0] === 'clipe') [clipe, desde] = [a[1], t];
      man.avisos.length = 0;
      if (clipe && t - desde > clipes.dura(clipe)) clipe = '';
      for (const k of segue) man.nos[k] = clipes.andou(k, clipe, t - desde, man.pecas);
      M.quadrilP = h.slice(0, 3);
      euler(M.quadrilQ, h[3], h[4], 0);
      Object.assign(man.coldre, COLDRE);
      if (/visor/.test(acao)) {
        const u = Maos.macio((t - 0.51) / 0.51);
        man.nvg = 120 * (acao === 'visor' ? u : 1 - u);
      }
      man.monta();
    },
    nome = (e: unknown) => Object.keys(man.E).find((k) => man.E[k] === e) ?? 'parada';
  man.poe(acao === 'levanta' ? 'baixa' : estado, true);
  quadro();
  if (acao === 'recarga' || acao === 'vazia') man.faz('r', Maos.recarga(id, { vazia: acao === 'vazia', faltam: 2 }));
  else if (acao === 'tiro') {
    man.dispara();
    if (TIRO[id]) [clipe, desde] = [TIRO[id], 0];
  } else if (/visor/.test(acao)) man.faz('v', Maos.visor(acao === 'visor'));
  else man.faz('a', (Maos as any)[acao]());
  // no saque a mão direita já parte do coldre
  if (acao === 'saca') {
    man.coldre.k = 1;
    man.salta = true;
  }
  const fim = Math.max(man.acao?.dur ?? 0, TIRO[id] && acao === 'tiro' ? clipes.dura(TIRO[id]) : 0) + 0.4;
  for (t = 0; t < fim; t += DT) {
    quadro();
    if (man.mao.R.para !== man.E.cabo) laudo.cabo = false;
    for (const l of ['L', 'R']) {
      const b = M.braco[l],
        m = man.mao[l],
        onde = (o: string) => `${l} ${o} em ${t.toFixed(2)} s, ${nome(m.de)}→${nome(m.para)} ${m.k.toFixed(2)}`;
      for (const k of ['vira', 'dobra', 'desvia'] as const) {
        const g = passou(b, k);
        if (g > laudo.pior.graus) laudo.pior = { graus: g, onde: onde(`${k} ${b.pediu[k].toFixed(0)}`) };
      }
      if (b.falta * 100 > laudo.falta.cm) laudo.falta = { cm: b.falta * 100, onde: onde('alcance') };
      const v = antes[l] ? Math.hypot(...b.B.map((x: number, e: number) => x - antes[l][e])) / DT : 0;
      if (v > laudo.cotovelo.ms) laudo.cotovelo = { ms: v, onde: onde('cotovelo') };
      antes[l] = [...b.B];
    }
  }
  return laudo;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [, , armas, so] = process.argv;
  if (!so || so === 'mira')
    for (const id of armas ? armas.split(',') : Object.keys(PEGADAS.armas)) {
      const l = [-OLHAR, -40, -30, -15, 0, 15, 30, 40, OLHAR].map((pitch) => {
        const { pior, falta } = mira(id, { yaw: 0, pitch });
        return `${pitch}: ${pior.graus > 0.05 ? `${pior.graus.toFixed(1)}° ${pior.onde}` : 'ok'}${falta.cm > 0.5 ? ` falta ${falta.cm.toFixed(1)} cm` : ''}`;
      });
      console.log(`${id.padEnd(11)}mira       ${l.join(' | ')}`);
    }
  if (so === 'mira') process.exit(0);
  for (const id of armas ? armas.split(',') : Object.keys(PEGADAS.armas))
    for (const a of so ? [so] : ACOES(id)) {
      const { pior, falta, cotovelo } = await toca(id, a);
      console.log(
        `${id.padEnd(11)}${a.padEnd(11)}` +
          `passou ${pior.graus.toFixed(1).padStart(5)}° ${pior.onde.padEnd(48)}` +
          `falta ${falta.cm.toFixed(1).padStart(4)} cm ${falta.cm > 1 ? falta.onde : ''} cotovelo ${cotovelo.ms.toFixed(1)} m/s ${cotovelo.ms > 5 ? cotovelo.onde : ''}`,
      );
    }
}
