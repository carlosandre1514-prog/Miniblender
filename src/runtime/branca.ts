/**
 * Armas sem cano: facas, espadas, arcos e granadas. Milímetros, +X para a ponta (ou para a frente), +Y para cima.
 * A lâmina é feita por seções com costas, plano, canal, desbaste e fio de verdade; o fio fica para baixo.
 */
import type { V2, V3 } from '../kernel/math.ts';
import { smooth2 } from '../kernel/curve.ts';
import type { Mesh } from '../kernel/mesh.ts';
import { loft } from '../kernel/surface.ts';
import type { Mat } from '../material/spec.ts';
import type { Gun, Move, Rel } from './gun.ts';

/** estação da lâmina: x, costas (y), fio (y), espessura e altura do desbaste (0 = no fio, 1 = nas costas) */
export type Folha = [x: number, top: number, bottom: number, t: number, grind?: number];
export interface LaminaOpts {
  /** dois fios, como espada reta: o desbaste conta a partir de cada fio até o meio */
  dupla?: boolean;
  /** canal: de x0 a x1, centro (0 = fio, 1 = costas), meia altura e fundo em mm */
  canal?: { x0: number; x1: number; at: number; h: number; d: number };
  /** raio da curva: positivo dobra a ponta para baixo, negativo para cima */
  raio?: number;
  /** espessura do fio */
  fio?: number;
  steps?: number;
  /** contrafio nas costas, de x0 até a ponta */
  contrafio?: number;
}
/** dobra um ponto [x, y] no arco de raio R; antes de x = 0 fica reto */
export const noArco = (x: number, y: number, R?: number): V2 => (!R || x <= 0 ? [x, y] : [Math.sin(x / R) * (R + y), -R + Math.cos(x / R) * (R + y)]);

export function folha(st: Folha[], o: LaminaOpts = {}): Mesh {
  const steps = o.steps ?? 6,
    col = (k: number, d = 0) => smooth2(st.map((s) => [s[0], (s[k] as number) ?? d] as V2), steps),
    T = col(1),
    B = col(2),
    W = col(3),
    G = col(4, 0.6),
    e = (o.fio ?? 0.16) / 2,
    c = o.canal,
    secs: V3[][] = T.map(([x, top], i) => {
      const bot = B[i][1],
        h = Math.max(0.02, top - bot),
        w = Math.max(e, W[i][1] / 2),
        k = Math.min(0.96, Math.max(0.05, G[i][1])),
        // o canal nasce e morre em rampa
        f = c ? Math.max(0, Math.min(1, (x - c.x0) / 10, (c.x1 - x) / 14)) : 0,
        at = c ? bot + h * c.at : 0,
        ch = c ? Math.min(c.h, h * 0.3) : 0,
        lado: V2[] = [];
      const canal = (a: number, b: number) => {
        if (!c) return;
        const m = Math.min(b - 0.02, Math.max(a + 0.02, at)),
          q = Math.max(0.01, Math.min(ch, m - a - 0.01, b - m - 0.01)),
          d = Math.min(c.d * f, w * 0.7);
        for (const u of [1, 0.55, 0, -0.55, -1]) lado.push([m + q * u, w - d * (1 - u * u)]);
      };
      if (o.dupla) {
        const a = bot + (h / 2) * k,
          b = top - (h / 2) * k;
        lado.push([top, e], [b, w]);
        canal(a, b);
        lado.push([a, w], [bot, e]);
      } else {
        const a = bot + h * k,
          s = o.contrafio !== undefined ? Math.max(0, Math.min(1, (x - o.contrafio) / 12)) : 0;
        lado.push([top, w * (1 - s) + Math.max(e, w * 0.16) * s], [top - Math.min(h * 0.2, 0.5 + s * h * 0.22), w]);
        canal(a, top - h * 0.24);
        lado.push([a, w], [bot + Math.min(0.9, h * 0.08), e + 0.22 * Math.min(1, w)], [bot, e]);
      }
      const ring = [...lado.map(([y, z]) => [y, z] as V2), ...lado.map(([y, z]) => [y, -z] as V2).reverse()];
      return ring.map(([y, z]) => {
        const [X, Y] = noArco(x, y, o.raio);
        return [X, Y, z] as V3;
      });
    });
  return loft(secs, { linear: true, caps: 'flat' }).shade(18);
}

const Z: Rel = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 };
const p = (o: Rel): Rel => ({ ...Z, ...o });

export interface BrancaOpts {
  lamina: string[];
  punho: string[];
  /** bainha exposta ao lado: peças, e a posição em que ela veste a lâmina (relativa ao repouso) */
  bainha?: { n: string[]; veste: Rel; curso: number };
  mao: V2;
  mao2?: V2;
  ponta: V2;
  /** 'faca' golpes curtos, 'espada' golpes largos */
  jeito?: 'faca' | 'espada';
  /** peças que saem na desmontagem: [peça ou eixo, deslocamento] */
  desmonta?: [string, Rel][];
  eixos?: [string, number, number, number, string[]][];
}
/** eixos, soquetes e golpes de faca ou espada */
export function armaBranca(g: Gun, o: BrancaOpts): void {
  const A = g.group.name,
    k = o.jeito === 'espada' ? 1 : 0.62,
    pivo = (list: Move[]): Move[] => list;
  for (const [n, x, y, z, l] of o.eixos ?? []) g.joint(n, x, y, z, l);
  g.joint('eixo_lamina', 0, 0, 0, o.lamina);
  g.joint('eixo_punho', o.mao[0], o.mao[1], 0, o.punho);
  g.socket('soquete_mao_direita', o.mao[0], o.mao[1]);
  if (o.mao2) g.socket('soquete_mao_esquerda', o.mao2[0], o.mao2[1]);
  g.socket('soquete_ponta', o.ponta[0], o.ponta[1]);
  g.anim('Atacar', { seconds: 0.62 }, { [A]: pivo([[0, Z], [0.14, p({ x: -50 * k, y: 90 * k, rz: 62 * k, ry: -24 * k })], [0.3, p({ x: 70 * k, y: -60 * k, rz: -58 * k, ry: 34 * k, ease: 'entra' })], [0.62, Z]]) });
  g.anim('Corte de volta', { seconds: 0.62 }, { [A]: pivo([[0, Z], [0.14, p({ x: -30 * k, y: -50 * k, rx: 70 * k, rz: -46 * k, ry: 40 * k })], [0.3, p({ x: 70 * k, y: 70 * k, rx: 90 * k, rz: 44 * k, ry: -34 * k, ease: 'entra' })], [0.62, Z]]) });
  g.anim('Estocada', { seconds: 0.6 }, { [A]: pivo([[0, Z], [0.15, p({ x: -110 * k, y: 14 })], [0.27, p({ x: 210 * k, y: 6, ease: 'entra' })], [0.6, Z]]) });
  g.anim('Inspecionar', { seconds: 3 }, { [A]: pivo([[0, Z], [0.6, p({ y: 40, ry: 20, rz: 24 })], [1.3, p({ y: 40, ry: 20, rz: 24, rx: 180 })], [2, p({ y: 40, ry: 20, rz: 24, rx: 360 })], [2.7, p({ rx: 360 })], [2.71, { ...Z, ease: 'passo' } as Rel]]) });
  if (o.bainha) {
    const b = o.bainha,
      v = b.veste,
      longe = p({ ...v, x: (v.x ?? 0) + b.curso });
    g.joint('eixo_bainha', 0, 0, 0, b.n);
    g.anim('Embainhar e sacar', { seconds: 3, cues: [[1.1, 'clique'], [1.75, 'clique']] }, { eixo_bainha: [[0, Z], [0.5, longe], [1.1, p(v)], [1.7, p(v)], [2.2, longe], [2.8, Z]] });
  }
  if (o.desmonta) g.fieldStrip(o.desmonta);
}

export interface ArcoOpts {
  /** ponta de cima da lâmina do arco em repouso (onde a corda prende) e a base, onde ela sai do punho; a de baixo é o espelho em volta de `meio` */
  ponta: V2;
  base: V2;
  /** x da corda em repouso e altura do ponto de encaixe */
  corda: V2;
  puxa: number;
  cima: string[];
  baixo: string[];
  /** polias (arco composto): peças de cada uma e quantos graus giram */
  polias?: { cima: string[]; baixo: string[]; gira: number; dobra: number; eixo?: V2 };
  flecha: string[];
  /** ponto do dedo que sobra na corda */
  mao: V2;
  mira: V3;
  raio?: number;
  look: Mat;
}
/** arco que puxa: as lâminas dobram, a corda abre em V sem esticar, a flecha recua e voa */
export function arcoVivo(g: Gun, o: ArcoOpts): void {
  const [cx, cy] = o.corda,
    N = 8,
    r = o.raio ?? 1.6,
    lados = [
      { s: 'cima', T: o.ponta, B: o.base, n: o.cima },
      { s: 'baixo', T: [o.ponta[0], -o.ponta[1]] as V2, B: [o.base[0], -o.base[1]] as V2, n: o.baixo },
    ],
    keys: Record<string, V3[]> = {};
  const gira = (P: V2, C: V2, a: number): V2 => {
    const c = Math.cos(a),
      s = Math.sin(a),
      x = P[0] - C[0],
      y = P[1] - C[1];
    return [C[0] + x * c - y * s, C[1] + x * s + y * c];
  };
  for (const L of lados) {
    const sg = Math.sign(L.T[1]),
      R0 = Math.hypot(L.T[0] - cx, L.T[1] - cy),
      a0 = Math.atan2(cy - L.T[1], cx - L.T[0]),
      // corda em dois lances que escorregam um no outro quando a polia solta fio
      lanco = o.polias ? R0 * 0.985 : R0;
    const fio = (len: number, ang: number, P: V2) => g.turn([[0, r * 0.7], [1, r], [len - 1, r], [len, r * 0.7]], { seg: 12 }).rotate(0, 0, (ang * 180) / Math.PI).move(P[0], P[1], 0);
    const nome = `Corda de ${L.s}`;
    // com polia, a corda começa um pouco antes, encostada na volta dela
    const antes = o.polias ? 24 : 0;
    g.part(nome, fio(lanco + antes, a0, [L.T[0] - Math.cos(a0) * antes, L.T[1] - Math.sin(a0) * antes]), o.look);
    const kl: V3[] = [],
      kc: V3[] = [],
      kd: V3[] = [];
    if (o.polias) g.part(`Emenda da corda de ${L.s}`, fio(R0 * 0.94, a0 + Math.PI, [cx, cy]), o.look);
    for (let i = 0; i <= N; i++) {
      const d = (o.puxa * i) / N,
        P: V2 = [cx - d, cy];
      let a = 0;
      if (o.polias) a = ((o.polias.dobra * Math.PI) / 180) * (i / N) * sg;
      else {
        // acha quanto a lâmina dobra para o meio lance da corda caber sem esticar
        let lo = 0,
          hi = 1.2;
        for (let j = 0; j < 40; j++) {
          const m = (lo + hi) / 2,
            q = gira(L.T, L.B, m * sg);
          if (Math.hypot(q[0] - P[0], q[1] - P[1]) > R0) lo = m;
          else hi = m;
        }
        a = lo * sg;
      }
      const q = gira(L.T, L.B, a),
        ang = Math.atan2(P[1] - q[1], P[0] - q[0]);
      let da = ang - a0;
      da = Math.atan2(Math.sin(da), Math.cos(da));
      kl.push([0, 0, (a * 180) / Math.PI]);
      kc.push([q[0] - L.T[0], q[1] - L.T[1], (da * 180) / Math.PI]);
      kd.push([-d, 0, (da * 180) / Math.PI]);
    }
    if (o.polias) {
      const n = `eixo_polia_${L.s}`;
      const [ex, ey] = o.polias.eixo ?? o.ponta;
      g.joint(n, ex, ey * sg, 0, o.polias[L.s as 'cima' | 'baixo']);
      L.n = [...L.n, n];
      keys[n] = kl.map((_, i) => [0, 0, (o.polias!.gira * i * sg) / N]);
      g.joint(`eixo_emenda_${L.s}`, cx, cy, 0, [`Emenda da corda de ${L.s}`]);
      keys[`eixo_emenda_${L.s}`] = kd;
    }
    g.joint(`eixo_lamina_${L.s}`, L.B[0], L.B[1], 0, L.n);
    g.joint(`eixo_corda_${L.s}`, L.T[0], L.T[1], 0, [nome]);
    keys[`eixo_lamina_${L.s}`] = kl;
    keys[`eixo_corda_${L.s}`] = kc;
  }
  g.joint('eixo_flecha', cx, cy, 0, o.flecha);
  keys.eixo_flecha = Array.from({ length: N + 1 }, (_, i) => [(-o.puxa * i) / N, 0, 0]);
  g.socket('soquete_boca', 30, cy);
  g.socket('soquete_mira', ...o.mira);
  g.socket('soquete_mao_esquerda', ...o.mao);
  g.socket('soquete_mao_direita', cx, cy);
  const A = g.group.name,
    em = (v: V3): Rel => p({ x: v[0], y: v[1], rz: v[2] });
  /** puxa de t0 a t1, segura até t2 e solta */
  const puxada = (t0: number, t1: number, t2: number, solta = 0.045): Record<string, Move[]> =>
    Object.fromEntries(
      Object.entries(keys)
        .filter(([k]) => k !== 'eixo_flecha')
        .map(([k, v]) => [
          k,
          [
            ...v.map((q, i) => [+(t0 + ((t1 - t0) * i) / N).toFixed(4), { ...em(q), ease: 'linear' }] as Move),
            [t2, em(v[N])] as Move,
            ...[6, 4, 2, 0].map((i, j) => [+(t2 + (solta * (j + 1)) / 4).toFixed(4), { ...em(v[i]), ease: 'linear' }] as Move),
          ],
        ]),
    );
  const fl = keys.eixo_flecha.map((q) => em(q)),
    some = (q: Rel): Rel => ({ ...p(q), show: false, ease: 'passo' }) as Rel,
    ve = (q: Rel): Rel => ({ ...p(q), show: true }) as Rel;
  g.anim('Puxar', { seconds: 1.9 }, { ...puxada(0.1, 0.8, 1.2, 0.6), eixo_flecha: [...fl.map((q, i) => [+(0.1 + (0.7 * i) / N).toFixed(4), { ...q, ease: 'linear' }] as Move), [1.2, fl[N]], [1.8, Z]] });
  g.anim('Atirar', { seconds: 1.5, cues: [[0.62, 'tiro']] }, {
    ...puxada(0, 0.5, 0.6),
    eixo_flecha: [...fl.map((q, i) => [+((0.5 * i) / N).toFixed(4), { ...q, show: true, ease: 'linear' } as Rel] as Move), [0.6, ve(fl[N])], [0.645, ve({ ease: 'linear' } as Rel)], [0.78, ve({ x: 2600, ease: 'linear' } as Rel)], [0.79, some({ x: 2600 })], [1.48, some({})], [1.5, { ...Z, show: true, ease: 'passo' } as Rel]],
    [A]: [[0.6, Z], [0.66, p({ x: 14, rz: -1.6 })], [0.9, p({ x: -4, rz: 0.6 })], [1.2, Z]],
  });
  g.anim('Recarga', { seconds: 1.5, cues: [[1.1, 'clique']] }, {
    eixo_flecha: [[0, some({})], [0.05, some({ x: -200, y: -300, z: 160, ry: 30, rz: 50 })], [0.06, { ...p({ x: -200, y: -300, z: 160, ry: 30, rz: 50 }), show: true, ease: 'passo' } as Rel], [0.7, ve({ x: 90, y: 6, z: 20, ry: 2 })], [1.1, ve({})]],
    [A]: [[0, Z], [0.4, p({ rx: -18, rz: 6 })], [1.1, p({ rx: -18, rz: 6 })], [1.45, Z]],
  });
}

export interface GranadaOpts {
  /** topo do corpo, onde a espoleta atarraxa */
  y: number;
  /** raio do corpo por onde a alavanca desce, e até que altura ela vai */
  raio: number;
  ate: number;
  corpo: string[];
  /** cor da alavanca */
  alca?: Mat;
  look?: Mat;
  /** raio da cabeça da espoleta */
  r?: number;
  /** grampo de segurança extra em volta da alavanca (M67) */
  grampo?: boolean;
}
/** espoleta com alavanca, pino e argola; cria as peças, os eixos e os clipes de arremesso */
export function espoleta(g: Gun, o: GranadaOpts): void {
  const aco = g.steel('#9a9da0', 0.32),
    M = o.look ?? g.metal('Areia'),
    r = o.r ?? 9,
    y = o.y,
    up = (st: V2[], seg = 56) => g.turn(st, { seg }).rotate(0, 0, 90);
  g.part('Espoleta', [up([[y - 4, r + 2], [y, r + 3.4], [y + 3, r + 3.4], [y + 4, r], [y + 15, r], [y + 16, r - 1]]), g.box(-r - 3, r * 0.5, y + 9, y + 25, r * 1.24, { r: 1.6 }), g.box(-r - 5.4, -r + 2, y + 14, y + 25, r * 1.24, { r: 2 })], M);
  g.part('Pino da alavanca', g.pin(-r - 1, y + 21, 1.8, r * 1.24 + 3, { b: 0.4 }), aco);
  const R = o.raio + 3.2,
    curva: V2[] = smooth2([[-r - 2, y + 26.6], [r * 0.6, y + 27.6], [r + 7, y + 24], [Math.min(R, r + 13), y + 12], [R, y - 6], [R + 0.6, (y + o.ate) / 2], [R - 1, o.ate + 4], [R + 1.4, o.ate]], 7);
  g.part('Alavanca', [g.strip(curva, 1.3, 15, { smooth: 0, b: 0.4 }), ...[1, -1].map((s) => g.plate([[-r - 4, y + 18], [-r - 4, y + 26], [r * 0.7, y + 27.4], [r * 0.7, y + 19], [0, y + 17]], 1.2, { r: 1, b: 0, z: s * (r * 0.62 + 0.58) }))], o.alca ?? g.metal('Verde'));
  const px = r * 0.28,
    py = y + 20;
  g.part('Pino de segurança', [g.pin(px, py, 1.1, 21, { b: 0.3 }), g.wire([[px, py, 9.6], [px + 0.8, py, 12.4], [px - 0.8, py - 0.6, 13.6]], 1)], aco);
  g.part('Argola do pino', g.wire(Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return [px + Math.sin(a) * 13, py - 13 + Math.cos(a) * 13, 13.6 + Math.sin(a * 0.5) * 1.2] as V3; }), 1.05, { closed: true, seg: 12 }), aco);
  const extra: string[] = [];
  if (o.grampo) {
    g.part('Grampo de segurança', g.wire([[px + 4, y + 6, 10], [r + 14, y + 7, 10.4], [r + 17, y + 7, 0], [r + 14, y + 7, -10.4], [px, y + 6, -10], [px - 6, y + 4, -9]], 0.9, { seg: 12 }), aco);
    extra.push('eixo_grampo');
    g.joint('eixo_grampo', 0, y + 6, 0, ['Grampo de segurança']);
  }
  g.joint('eixo_argola', px, py, 13.6, ['Argola do pino']);
  g.joint('eixo_pino', px, py, 0, ['Pino de segurança', 'eixo_argola']);
  g.joint('eixo_alavanca', -r - 1, y + 21, 0, ['Alavanca']);
  lancada(g, { pino: { z: 60 }, alavanca: true, mao: [0, y * 0.45], extra });
}
/** clipes de granada: tirar o pino, armar e arremessar. Vale para as que têm eixo_pino e, se for o caso, eixo_alavanca */
export function lancada(g: Gun, o: { pino: Rel; alavanca?: boolean; mao: V2; extra?: string[] }): void {
  const A = g.group.name;
  g.socket('soquete_mao_direita', o.mao[0], o.mao[1]);
  g.socket('soquete_centro', o.mao[0], o.mao[1]);
  const fora = p({ ...o.pino, y: (o.pino.y ?? 0) - 40 }),
    longe = p({ ...o.pino, y: (o.pino.y ?? 0) - 380, rz: 160 }),
    some = (q: Rel): Rel => ({ ...q, show: false, ease: 'passo' }) as Rel,
    ve = (q: Rel): Rel => ({ ...q, show: true }) as Rel,
    pino = (t: number, fim: number): Move[] => [[t, ve(Z)], [t + 0.18, ve(p(o.pino))], [t + 0.3, ve(fora)], [t + 0.75, ve(longe)], [t + 0.76, some(longe)], [fim - 0.02, some(Z)], [fim, { ...Z, show: true, ease: 'passo' } as Rel]],
    alav = (t: number, fim: number): Move[] => [[t, ve(Z)], [t + 0.07, ve(p({ rz: 96 }))], [t + 0.16, ve(p({ rz: 150, x: -30, y: 26 }))], [t + 0.6, ve(p({ rz: 420, x: -170, y: -260, z: 40 }))], [t + 0.61, some(p({ rz: 420, x: -170, y: -260, z: 40 }))], [fim - 0.02, some(Z)], [fim, { ...Z, show: true, ease: 'passo' } as Rel]],
    ex = (t: number, fim: number) => Object.fromEntries((o.extra ?? []).map((k) => [k, [[t, ve(Z)], [t + 0.16, ve(p({ x: 26, y: 4 }))], [t + 0.5, ve(p({ x: 60, y: -300, rz: 90 }))], [t + 0.51, some(p({ x: 60, y: -300 }))], [fim - 0.02, some(Z)], [fim, { ...Z, show: true, ease: 'passo' } as Rel]] as Move[]]));
  g.anim('Puxar o pino', { seconds: 1.6, cues: [[0.2, 'clique']] }, { eixo_pino: pino(0.1, 1.6) });
  g.anim('Arremessar', { seconds: 2.2, cues: [[0.3, 'clique'], [0.95, 'clique']] }, {
    eixo_pino: pino(0.2, 2.2),
    ...ex(0, 2.2),
    ...(o.alavanca ? { eixo_alavanca: alav(0.92, 2.2) } : {}),
    [A]: [[0.3, ve(Z)], [0.7, ve(p({ x: -160, y: 120, rz: 40 }))], [0.9, ve(p({ x: 60, y: 170, rz: -30 }))], [1.3, ve(p({ x: 900, y: 260, rz: -420, ease: 'linear' } as Rel))], [1.31, some(p({ x: 900, y: 260 }))], [2.18, some(Z)], [2.2, { ...Z, show: true, ease: 'passo' } as Rel]],
  });
  if (o.alavanca) g.anim('Soltar a alavanca', { seconds: 1.4, cues: [[0.1, 'clique']] }, { eixo_alavanca: alav(0.1, 1.4) });
}
