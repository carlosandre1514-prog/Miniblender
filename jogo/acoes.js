/**
 * O que as mãos fazem com cada arma: segurar, atirar, recarregar, sacar e baixar a visão noturna. Conta pura, sem desenho: o jogo usa a
 * cada quadro (manejo.js) e a conferência das juntas roda a mesma coisa fora dele (ferramentas/postura.ts, tests/manejo.test.ts).
 *
 * Uma estação é onde uma mão pega: um lugar e um giro num quadro (arma, peito, cabeça, quadril, uma peça ou um carregador) e os dedos.
 * Uma ação é uma fila de ordens com hora marcada.
 */
import { contra, Corpo, entre, LUGAR, TAMANHO } from './corpo.js';
import { Braco, gira, vezes } from './braco.js';
import { MANEJO_NOVO, TRANCO_NOVO } from './arsenal.js';

/** o que cada arma tem de seu na mão de quem usa; as medidas saem do modelo (ferramentas/postura.ts) */
export const MANEJO = {
  m4a1mk2: { tipo: 'pente', retem: 'eixo_retem_ferrolho', solta: 'eixo_retem', apoio: [0.2, 0.3], abre: -0.07 },
  m4a1dragao: { tipo: 'pente', retem: 'eixo_retem_ferrolho', solta: 'eixo_retem', apoio: [0.2, 0.3], abre: -0.07 },
  m4a1esmeralda: { tipo: 'pente', retem: 'eixo_retem_ferrolho', solta: 'eixo_retem', apoio: [0.2, 0.3], abre: -0.07 },
  scarl: { tipo: 'pente', retem: 'eixo_retem_ferrolho', solta: 'eixo_retem', apoio: [0.2, 0.3], abre: -0.07 },
  ump45: { tipo: 'pente', retem: 'eixo_retem_ferrolho', apoio: [0.215, 0.26], abre: -0.07 },
  ak47dragao: { tipo: 'pente', tomba: true, ferrolho: 'eixo_ferrolho', apoio: [0.235, 0.3] },
  akcristal: { tipo: 'pente', tomba: true, desfaz: true, ferrolho: 'eixo_ferrolho', apoio: [0.235, 0.3] },
  akm: { tipo: 'pente', tomba: true, ferrolho: 'eixo_ferrolho', apoio: [0.235, 0.3] },
  parafal: { tipo: 'pente', tomba: true, alavanca: 'eixo_alavanca', apoio: [0.25, 0.33], abre: -0.096 },
  mp5a3: { tipo: 'pente', alavanca: 'eixo_manopla', pino: [-0.002, 0.004, -0.03], tapa: true, apoio: [0.215, 0.26] },
  awm: { tipo: 'pente', giro: 'eixo_giro', ciclo: 'Ciclar o ferrolho', apoio: [0.23, 0.33] },
  rem870: { tipo: 'cartucho', mao: 'L', telha: 'eixo_telha', punho: [-16, 6], ciclo: 'Bombear', apoio: [0.29, 0.345], cotovelo: [40, 85] },
  puma: {
    tipo: 'cartucho',
    mao: 'R',
    laco: 'eixo_alavanca',
    bola: [0.03, -0.035, 0],
    ciclo: 'Acionar a alavanca',
    apoio: [0.22, 0.32],
    cotovelo: [40, 85],
  },
  glock17: { tipo: 'pistola', abre: -0.036 },
  ...MANEJO_NOVO,
};
/** eixo da visão noturna no capacete, com o corpo em repouso */
export const NVG = [0, 1.755, 0.172];
const FERROLHO = 'eixo_ferrolho',
  Q = () => [0, 0, 0, 1],
  V = () => [0, 0, 0],
  A = V(),
  B = Q(),
  C = V(),
  D = Q(),
  FP = V(),
  FQ = Q(),
  NADA = V(),
  RETO = Q(),
  lim = (x, a, b) => (x < a ? a : x > b ? b : x),
  /** saque: até quando a pistola só sobe, e em que altura do resto a mão passa pelas costelas (a partir do ombro) */
  SAQUE = [0.3, 0.45],
  COSTELA = [0.02, -0.24, 0.04],
  POLO_COLDRE = [-0.4, -0.3, -0.87],
  CANO = [1, 0, 0],
  E4 = Q();
/** ida e volta sem tranco: parte e chega parado */
export const macio = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * t * (t * (6 * t - 15) + 10));
/** mão que vai a um lugar: sai depressa e freia em cima do alvo */
const alcance = (t) => macio(1 - (1 - t) ** 1.35);

/** pose de um objeto dentro de um quadro: o = F ∘ X */
function dentro(oP, oQ, fP, fQ, p, q) {
  gira(oP, fQ, p);
  oP[0] += fP[0];
  oP[1] += fP[1];
  oP[2] += fP[2];
  vezes(oQ, fQ, q);
}
/** a pegada g de um objeto que está em (p, q): estação da mão nesse quadro */
export function comPegada(em, p, q, g) {
  const e = { em, p: V(), q: Q(), d: g.d };
  dentro(e.p, e.q, p, q, g.p, g.q);
  return e;
}

/** monta uma fila de ordens com um relógio que anda */
function roteiro() {
  const fila = [];
  let t = 0;
  const r = {
    /** uma ordem agora, ou daqui a d segundos */
    em: (d, ...o) => (fila.push([t + d, ...o]), r),
    anda: (d) => ((t += d), r),
    fim: (d = 0) => ({ fila: fila.sort((a, b) => a[0] - b[0]), dur: t + d }),
  };
  return r;
}
/** a mão que vem do colete com o carregador sobe por fora, para não raspar na arma */
const PORFORA = { arco: [0.03, -0.02, 0.05], abre: 0 },
  CHEIA = { abre: 0 };
/**
 * Recarga no padrão militar de cada arma. A arma continua com a mão do gatilho e a soleira perto do ombro, sobe para a frente do rosto e
 * quem municia é a outra mão. Com bala na câmara, o carregador meio cheio é guardado; sem bala, ele cai, e a arma é engatilhada no fim.
 * faltam = cartuchos que cabem, nas armas que se municiam um por um
 */
export function recarga(id, { vazia = false, faltam = 1 } = {}) {
  const M = MANEJO[id],
    r = roteiro().em(0, 'postura', 'recarga');
  if (M.tipo === 'clipe') return peloClipe(M, r, vazia);
  if (M.tipo === 'branca' || M.tipo === 'granada' || M.tipo === 'arco') return outra(M, r);
  if (M.tipo === 'cartucho') return porCartucho(M, r, vazia, faltam);
  if (M.tipo === 'pistola') return daPistola(r, vazia);
  const larga = vazia || M.desfaz,
    [sai, entra] = M.tomba ? [0.22, 0.25] : [0.16, 0.15];
  if (vazia && M.tapa) {
    // alavanca atrás e travada em cima, antes de mexer no carregador
    r.em(0, 'L', 'alavanca', 0.28).anda(0.3).em(0, 'peca', M.alavanca, [-0.104, 0, 0], 0.15).em(0, 'peca', FERROLHO, [-0.088, 0, 0], 0.15);
    r.anda(0.15).em(0, 'som', 'abre', 0.5).em(0.01, 'peca', M.alavanca, [-0.104, 0, 40], 0.08).anda(0.1);
  }
  if (larga && M.solta) {
    // o indicador aperta o retém e o vazio cai sozinho; a outra mão já foi buscar o novo
    r.em(0.05, 'dedo', 1).em(0, 'L', 'bolsa', 0.34).em(0.16, 'som', 'sai', 0.5).em(0.16, 'pente', 'velho', 'arma', 0, [1, 0.12]);
    r.em(0.28, 'pente', 'velho', 'cai', 40).em(0.34, 'dedo', 0).anda(0.36);
  } else {
    r.em(0, 'L', 'velho', 0.28);
    if (M.solta) r.em(0.12, 'dedo', 1);
    r.anda(0.3)
      .em(0, 'som', 'sai', 0.5)
      .em(0, 'pente', 'velho', 'arma', 0, [1, sai])
      .anda(sai + 0.01)
      .em(0, 'dedo', 0);
    if (larga) r.em(0, 'L', 'bolsa', 0.28).em(0.015, 'pente', 'velho', 'cai', -70).anda(0.3);
    else
      r.em(0, 'pente', 'velho', 'mao')
        .em(0, 'L', 'fundo', 0.3, CHEIA)
        .anda(0.32)
        .em(0, 'pente', 'velho', 'fora')
        .em(0, 'som', 'pano')
        .em(0.02, 'L', 'bolsa', 0.25)
        .anda(0.29);
  }
  r.em(0, 'pente', 'novo', 'mao').em(0, 'bolso', 0).em(0, 'L', 'boca', 0.35, PORFORA).anda(0.36);
  r.em(0, 'pente', 'novo', 'arma', 1, [0, entra]).em(0, 'L', 'novo', 0.01).anda(entra);
  // bate, encaixa e puxa para baixo para conferir
  r.em(0, 'som', 'encaixa', 0.6)
    .em(0, 'soco', 0.12, 26, 0)
    .em(0, 'conta', Infinity)
    .em(0.01, 'troca')
    .em(0.07, 'soco', 0, -22, 0)
    .anda(0.13);
  if (!vazia) return r.em(0, 'L', 'guarda', 0.28).em(0.06, 'postura', null).em(0.3, 'bolso', 1).fim(0.3);
  if (M.retem) {
    r.em(0, 'L', 'retem', 0.2).anda(0.21);
    solta(r).anda(0.05).em(0, 'L', 'guarda', 0.27).em(0.05, 'postura', null);
    return r.em(0.3, 'bolso', 1).fim(0.3);
  }
  if (M.tapa) {
    r.em(0, 'L', 'tapa', 0.26).anda(0.27).em(0, 'L', 'bate', 0.07, CHEIA).anda(0.05).em(0, 'peca', M.alavanca, [0, 0, 0], 0.05);
    solta(r).anda(0.08).em(0, 'L', 'guarda', 0.27).em(0.05, 'postura', null);
    return r.em(0.3, 'bolso', 1).fim(0.3);
  }
  if (M.alavanca) {
    // a esquerda abre a alavanca, puxa e solta de uma vez
    r.em(0, 'L', 'alavanca', 0.26).em(0.2, 'peca', 'eixo_dobra_alavanca', [0, 0, -80], 0.1).anda(0.3);
    if (M.curso && !M.abre && M.alavanca !== FERROLHO) r.em(0, 'peca', FERROLHO, [M.curso, 0, 0], 0.13);
    r.em(0, 'peca', M.alavanca, [M.curso ?? -0.086, 0, 0], 0.13).anda(0.15).em(0, 'L', 'guarda', 0.28);
    if (M.alavanca !== FERROLHO) r.em(0.01, 'peca', M.alavanca, [0, 0, 0], 0.05);
    r.em(0.02, 'peca', 'eixo_dobra_alavanca', [0, 0, 0], 0.1);
    return solta(r).em(0.08, 'postura', null).em(0.3, 'bolso', 1).fim(0.3);
  }
  // a esquerda volta a sustentar a arma e a direita engatilha
  r.em(0, 'L', 'guarda', 0.28).anda(0.2).em(0, 'R', 'ferrolho', 0.26).anda(0.27);
  if (M.giro) return r.em(0, 'clipe', M.ciclo).anda(M.pesada ? 1 : 0.89).em(0, 'R', 'cabo', 0.24).em(0.04, 'postura', null).em(0, 'bolso', 1).fim(0.25);
  if (M.puxa) r.em(0, 'peca', M.ferrolho, [M.curso, 0, 0], 0.14).em(0.17, 'peca', M.ferrolho, [0, 0, 0], 0.05);
  r.em(0, 'peca', FERROLHO, [M.curso ?? -0.096, 0, 0], 0.14).em(0.04, 'som', 'abre', 0.5).anda(0.16).em(0.012, 'R', 'cabo', 0.24);
  return solta(r).em(0.06, 'postura', null).em(0, 'bolso', 1).fim(0.27);
}
/** o ferrolho vai à frente com a mola */
const solta = (r) =>
  r.em(0, 'peca', FERROLHO, [0, 0, 0], 0.045).em(0, 'som', 'fecha', 0.6).em(0.03, 'vazia', false).em(0.03, 'soco', 0.1, -14, 0);
/** 'R ferrolho .04 .38|L cartuchos 1.5 2.1' → que mão acompanha que peça, e de quando a quando, no tempo do clipe */
const segue = (s) =>
  s.split('|').map((x) => {
    const [l, n, a, b] = x.trim().split(' ');
    return [l, n, +a, +b];
  });
/** as peças que alguma mão acompanha em algum clipe: [mão, peça sem o eixo_] */
export function pegasDoClipe(M) {
  const v = new Map();
  for (const s of [M.segue, ...Object.values(M.clipes ?? {})]) if (s) for (const [l, n] of segue(s)) if (!(M.giro && n === 'ferrolho')) v.set(l + ' ' + n, [l, n]);
  return [...v.values()];
}
/**
 * Recarga em que as peças seguem o clipe da própria arma, e as mãos vão com elas: revólver, fita, cano que dobra, foguete, pente de
 * lâmina. Entre uma peça e outra, a mão volta ao corpo buscar munição, ou à arma.
 */
function peloClipe(M, r, vazia) {
  const k = vazia ? 'recarga_vazia' : 'recarga',
    R = M.rot?.[k] ?? { clipe: 'Recarga', dur: 3, sons: [] },
    ini = vazia && M.desde ? M.desde : 0,
    L = segue(M.clipes?.[k] ?? M.segue).map(([l, n, a, b]) => [l, n, Math.max(0, a - ini), Math.max(0.02, b - ini)]),
    // o clipe espera a primeira mão chegar
    antes = Math.max(0, 0.27 - Math.min(...L.map((x) => x[2]))),
    casa = { L: 'guarda', R: 'cabo' },
    livre = { L: 0, R: 0 },
    onde = { L: null, R: null };
  r.em(antes, 'clipe', R.clipe, ini);
  for (const [l, n, a, b] of L) {
    const chega = antes + a,
      vao = chega - livre[l],
      st = M.giro && n === 'ferrolho' ? n : 'p:' + n + ':' + l;
    if (onde[l] && vao > 0.62) {
      // tempo de sobra: a esquerda busca munição no cinto; a direita descansa no cabo
      const volta = l === 'L' ? 'cintura' : 'cabo';
      r.em(livre[l], l, volta, Math.min(0.3, vao / 2));
      livre[l] += Math.min(0.32, vao / 2);
    }
    if (onde[l] !== st) r.em(Math.max(livre[l], chega - 0.3), l, st, Math.min(0.3, Math.max(0.08, chega - livre[l])));
    onde[l] = st;
    livre[l] = antes + b;
  }
  for (const l of ['L', 'R']) if (onde[l]) r.em(livre[l], l, casa[l], 0.28);
  for (const [t, s, v] of R.sons) if (t >= ini) r.em(antes + t - ini, 'som', s, v);
  const conta = (vazia && M.contaVazia) || M.conta;
  r.em(antes + conta - ini, 'conta', Infinity).em(antes + conta - ini, 'vazia', false);
  const dur = Math.max(antes + R.dur - ini, livre.L + 0.28, livre.R + 0.28);
  return r.em(dur - 0.3, 'postura', null).fim(dur);
}
/** arco: a direita busca uma flecha nas costas; granada: a mão desce e volta com outra */
function outra(M, r) {
  if (M.tipo === 'branca') return r.fim(0.1);
  if (M.tipo === 'granada') return r.em(0, 'postura', 'baixa').em(0.3, 'conta', Infinity).em(0.32, 'postura', null).fim(0.62);
  return r.em(0, 'postura', 'pronta').em(0, 'R', 'aljava', 0.3).em(0.36, 'som', 'pano').em(0.4, 'R', 'cabo', 0.34).em(0.7, 'conta', Infinity).em(0.7, 'postura', null).fim(0.86);
}
/** golpes de lâmina: cada um é uma postura de armar e uma de chegar; o corpo inteiro vai junto */
export const GOLPES = {
  golpe1: ['corte_a', 'corte_b', 0.17, 0.2, 0.3],
  golpe2: ['volta_a', 'volta_b', 0.17, 0.2, 0.3],
  golpe3: ['estoca_a', 'estoca_b', 0.16, 0.19, 0.3],
};
export function golpe(id, nome) {
  const [a, b, arma, vai, volta] = GOLPES[nome],
    k = MANEJO[id].jeito === 'espada' ? 1.35 : MANEJO[id].jeito === 'facao' ? 1.12 : 1;
  return { ...roteiro().em(0, 'postura', a).em(arma * k, 'postura', b).em((arma + 0.06) * k, 'som', 'golpe', 0.8).em((arma + 0.1) * k, 'acerta')
    .em((arma + vai) * k, 'postura', null).fim((arma + vai + volta) * k), pressa: 27 / k };
}
/** granada: o pino sai com a esquerda, o braço arma atrás da cabeça e lança */
export function pino(id) {
  return roteiro().em(0, 'postura', 'pino').em(0, 'L', 'p:pino:L', 0.2).em(0.1, 'clipe', 'Puxar o pino').em(0.34, 'som', 'pino', 0.8)
    .em(0.62, 'L', 'guarda', 0.3).fim(0.66);
}
export function lanca() {
  return { ...roteiro().em(0, 'postura', 'arma_a').em(0.24, 'postura', 'lanca').em(0.33, 'som', 'golpe', 0.5).em(0.36, 'solta')
    .em(0.52, 'postura', 'baixa').fim(0.8), pressa: 22 };
}
/** arco: com a corda já puxada, a mão abre e fica ao lado do rosto enquanto a flecha sai */
export function dispara() {
  return roteiro().em(0, 'clipe', 'Atirar', 0.56).em(0.03, 'R', 'solto', 0.1).em(0.04, 'solta').fim(0.42);
}
/** arco: a mão vai com a corda até o rosto */
export function estica(id) {
  return roteiro().em(0, 'clipe', 'Atirar', 0, MANEJO[id].tensa).em(0, 'R', 'p:flecha:R', 0.01).em(0.1, 'som', 'corda', 0.5).fim(MANEJO[id].tensa + 0.02);
}
function porCartucho(M, r, vazia, faltam) {
  const l = M.mao;
  r.anda(0.04);
  for (let i = 0; i < Math.max(1, faltam); i++) {
    r.em(0, l, 'cinto', i ? 0.2 : 0.28)
      .anda(i ? 0.21 : 0.29)
      .em(0, 'bala', 'mao')
      .em(0, l, 'porta', 0.25, CHEIA)
      .anda(0.25);
    r.em(0, l, 'dentro', 0.11, CHEIA)
      .em(0.07, 'bala', 'entra', 0.09)
      .em(0.1, 'som', 'cartucho', 0.5)
      .em(0.12, 'soco', 0, 9, 0)
      .em(0.13, 'conta', 1)
      .anda(0.14);
  }
  return fechaCartucho(M, r, vazia);
}
/** a mão volta para a arma e, sem bala na câmara, uma bombada ou uma volta da alavanca põe a primeira lá */
function fechaCartucho(M, r, vazia) {
  r.em(0, M.mao, M.mao === 'L' ? 'guarda' : 'cabo', 0.27).anda(0.28);
  if (vazia && M.ferrolho) r.em(-0.12, 'R', 'ferrolho', 0.24).anda(0.1).em(0.56, 'R', 'cabo', 0.22);
  if (vazia) r.em(0, 'clipe', M.ciclo).em(0.1, 'som', 'abre', 0.55).em(0.34, 'som', 'fecha', 0.6).em(0.4, 'vazia', false).anda(0.55);
  return r.em(-0.1, 'postura', null).fim(0.05);
}
/** quem municia um por um pode parar no meio e atirar com o que já entrou */
export const fecha = (id, vazia) => fechaCartucho(MANEJO[id], roteiro(), vazia);
function daPistola(r, vazia) {
  if (vazia) {
    // o polegar solta o vazio enquanto a esquerda pega o novo no cinto
    r.em(0.04, 'dedo', 1).em(0, 'L', 'bolsa', 0.32).em(0.14, 'som', 'sai', 0.5).em(0.14, 'pente', 'velho', 'arma', 0, [1, 0.1]);
    r.em(0.24, 'pente', 'velho', 'cai', 20).em(0.3, 'dedo', 0).anda(0.34);
  } else {
    r.em(0, 'L', 'velho', 0.26)
      .em(0.12, 'dedo', 1)
      .anda(0.27)
      .em(0, 'som', 'sai', 0.5)
      .em(0, 'pente', 'velho', 'arma', 0, [1, 0.12])
      .anda(0.13);
    r.em(0, 'dedo', 0)
      .em(0, 'pente', 'velho', 'mao')
      .em(0, 'L', 'fundo', 0.28, CHEIA)
      .anda(0.3)
      .em(0, 'pente', 'velho', 'fora')
      .em(0.01, 'L', 'bolsa', 0.2)
      .anda(0.22);
  }
  r.em(0, 'pente', 'novo', 'mao')
    .em(0, 'L', 'boca', 0.32, CHEIA)
    .anda(0.33)
    .em(0, 'pente', 'novo', 'arma', 1, [0, 0.11])
    .em(0, 'L', 'novo', 0.01);
  r.anda(0.11).em(0, 'som', 'encaixa', 0.6).em(0, 'soco', 0.06, 40, 0).em(0, 'conta', Infinity).em(0.01, 'troca').anda(0.09);
  // o polegar direito solta o ferrolho enquanto a esquerda volta
  if (vazia) solta(r);
  return r.em(0.02, 'L', 'guarda', 0.24).em(0.06, 'postura', null).fim(0.27);
}
/** depois do tiro: só o ferrolho de giro pede que a mão largue o cabo. A bomba e a alavanca levam a mão que está nelas */
export function ciclo(id) {
  const M = MANEJO[id];
  if (!M.giro) return null;
  return M.tipo === 'clipe' || id === 'm200'
    ? roteiro().em(0.32, 'R', 'ferrolho', 0.27).em(1.48, 'R', 'cabo', 0.2).fim(1.7)
    : roteiro().em(0.4, 'R', 'ferrolho', 0.28).em(1.58, 'R', 'cabo', 0.2).fim(1.8);
}
/** visão noturna: a mão de apoio pega no visor, gira junto com ele e volta */
export const visor = (liga) =>
  roteiro()
    .em(0, 'L', 'nvg', 0.44)
    .em(liga ? 1.05 : 1, 'L', 'guarda', 0.36)
    .fim(1.44);
/** trocar de arma: a longa desce do ombro e a outra sobe do mesmo lugar */
export const abaixa = () => roteiro().em(0, 'postura', 'baixa').fim(0.3);
export const levanta = () => roteiro().em(0.02, 'postura', null).fim(0.3);
/** saque: a mão que atira já está no cabo, no coldre, e a outra espera no peito; a pistola sobe, vai à frente e as duas se encontram */
export const saca = () =>
  roteiro().em(0, 'coldre', 1, 0).em(0, 'L', 'lado', 0.24).em(0.25, 'coldre', 0, 0.55).em(0.52, 'L', 'guarda', 0.25).fim(0.81);
export const guarda = () => roteiro().em(0, 'L', 'lado', 0.22).em(0.06, 'coldre', 1, 0.52).fim(0.6);
/** quanto cada arma empurra: soleira para trás (m/s), cano para cima (graus/s) e tronco para trás (graus/s) */
export const TRANCO = {
  m4a1mk2: [0.42, 42, 13],
  m4a1dragao: [0.42, 42, 13],
  m4a1esmeralda: [0.42, 42, 13],
  scarl: [0.46, 46, 15],
  ump45: [0.4, 38, 12],
  mp5a3: [0.28, 26, 8],
  ak47dragao: [0.58, 62, 20],
  akcristal: [0.58, 62, 20],
  akm: [0.58, 62, 20],
  parafal: [0.78, 82, 27],
  awm: [1.5, 150, 62],
  rem870: [1.4, 165, 60],
  puma: [0.75, 95, 28],
  glock17: [0.4, 150, 7],
  ...TRANCO_NOVO,
};

export class Manejador {
  /** em(osso) = lugar no repouso, já com o braço no tamanho certo; iMao = giro da mão no repouso, ao contrário; solta = dedos em descanso */
  constructor(em, iMao, solta) {
    this.corpo = new Corpo(em);
    /** braços de rascunho: de onde a mão sai e aonde ela chega, enquanto está no caminho */
    this.rascunho = { L: [new Braco(em, 'L'), new Braco(em, 'L')], R: [new Braco(em, 'R'), new Braco(em, 'R')] };
    this.iMao = iMao;
    this.descanso = solta;
    /** postura agora, para onde ela vai e a que velocidade */
    this.v = new Float64Array(TAMANHO);
    this.vv = new Float64Array(TAMANHO);
    this.alvo = new Float64Array(TAMANHO);
    this.pressa = 14;
    this.olha = { yaw: 0, pitch: 0 };
    this.s = { vira: 0, tomba: 0, inclina: 0, sobe: 0, recuo: 0, sobeCano: 0 };
    /** tranco: recuo (m), cano para cima e tronco para trás (graus), com as velocidades */
    this.tranco = new Float64Array(6);
    this.t = 0;
    this.P = { L: V(), R: V() };
    this.G = { L: Q(), R: Q() };
    this.dedos = { L: Array.from({ length: 15 }, Q), R: Array.from({ length: 15 }, Q) };
    const mao = () => ({
      de: null,
      para: null,
      k: 1,
      dur: 1,
      t: 0,
      abre: 0,
      arco: NADA,
      gelo: { em: 'arma', p: V(), q: Q(), d: Array.from({ length: 15 }, Q) },
    });
    this.mao = { L: mao(), R: mao() };
    /** carregadores: o que está na arma e o que entra. modo: arma (no trilho, em u), mao, cai, fora */
    const pente = () => ({
      modo: 'fora',
      u: 0,
      de: 0,
      para: 0,
      t: 0,
      dur: 0,
      p: V(),
      q: Q(),
      cp: V(),
      cq: Q(),
      vy: 0,
      vx: 0,
      w: 0,
      solda: 0,
    });
    this.velho = pente();
    this.novo = pente();
    /** cartucho entre os dedos: 0 = sem, 1 = na mão, ou entrando na arma */
    this.bala = { modo: 'fora', p: V(), q: Q(), cp: V(), cq: Q(), t: 0, dur: 0 };
    /** peças que a ação mexe: nome → { x, y, gira, alvo… } */
    this.pecas = {};
    this.aperto = 0;
    /** indicador no retém do carregador, e para onde ele vai */
    this.soltaDedo = this.querDedo = 0;
    this.acao = null;
    this.avisos = [];
    /** neste quadro tudo vai direto para o lugar, sem passar pelo caminho */
    this.salta = true;
    this.segue = 1;
    /** quanto o braço da visão noturna girou desde guardado, em graus: 120 = na frente dos olhos */
    this.nvg = 0;
    /** pistola no coldre: 0 = na mão, 1 = guardada; e o lugar dela ali, no corpo */
    this.coldre = { k: 0, de: 0, para: 0, t: 0, dur: 0, p: V(), q: Q() };
    /** carregador à mostra no colete */
    this.bolso = 1;
    /** onde estão as peças que a mão acompanha, a partir do repouso delas: nome → { p, q }. Quem desenha preenche */
    this.nos = {};
  }
  /** troca a arma: d = dados dela em pegadas.json; vazia = sem munição, com o ferrolho preso atrás. As mãos vão de onde estão para ela */
  usa(id, d, vazia = false) {
    const antes = this.id;
    if (antes) for (const l of ['L', 'R']) this.congela(l, 'quadril');
    this.id = id;
    this.M = MANEJO[id];
    this.d = d;
    this.g = d.geo;
    this.acao = null;
    this.nos = {};
    this.vazia = vazia;
    this.pecas = {};
    this.bolso = 1;
    this.soltaDedo = this.querDedo = this.aperto = 0;
    Object.assign(this.coldre, { k: 0, dur: 0 });
    const E = (this.E = {}),
      no = (n) => d.nos[n] ?? NADA,
      M = this.M,
      rel = (g, n) =>
        n
          ? { em: n, p: [g.p[0] - no(n)[0], g.p[1] - no(n)[1], g.p[2] - no(n)[2]], q: g.q, d: g.d }
          : { em: 'arma', p: g.p, q: g.q, d: g.d };
    E.cabo = rel(d.D, M.laco);
    if (M.laco) Object.assign(E.cabo, { bola: M.bola.map((x, i) => x - no(M.laco)[i]), k: 0.45 });
    E.guarda = d.E.em ? d.E : rel(d.E, M.telha);
    for (const k in d.pegas ?? {}) E['p:' + k] = d.pegas[k];
    for (const k of ['cintura', 'aljava', 'solto']) if (d[k]) E[k] = d[k];
    if (d.rot) M.rot = d.rot;
    if (d.F)
      E.ferrolho = { em: M.ferrolho ?? M.giro, p: d.F.p, q: d.F.q, d: d.F.d, ...(M.giro && d.F.bola && { bola: d.F.bola, k: 0.35 }) };
    if (d.G) E.alavanca = { em: M.alavanca, p: d.G.p, q: d.G.q, d: d.G.d, ...(M.pino && { bola: M.pino, k: 0.3 }) };
    if (d.R) E.retem = { em: 'arma', p: d.R.p, q: d.R.q, d: d.R.d };
    if (d.tapa) {
      E.tapa = d.tapa;
      // o tapa desce um palmo de mão por cima da alavanca
      E.bate = { ...d.tapa, p: [d.tapa.p[0], d.tapa.p[1] - 0.055, d.tapa.p[2]] };
    }
    if (d.P) {
      const c = no('eixo_carregador'),
        [x, y, a] = d.trilho.at(-1);
      const N = d.N ?? d.P;
      E.velho = { em: 'velho', p: d.P.p, q: d.P.q, d: d.P.d };
      // o novo vem seguro pela base; depois de encaixado, a mão ainda está nele
      E.novo = { em: 'novo', p: N.p, q: N.q, d: N.d };
      E.posto = { em: 'velho', p: N.p, q: N.q, d: N.d };
      E.boca = comPegada('arma', [c[0] + x, c[1] + y, 0], [0, 0, Math.sin((a * Math.PI) / 360), Math.cos((a * Math.PI) / 360)], N);
      if (d.bolsa) E.bolsa = comPegada(d.bolsa.em, d.bolsa.p, d.bolsa.q, N);
      if (d.fundo) E.fundo = comPegada(d.fundo.em, d.fundo.p, d.fundo.q, d.P);
    }
    if (d.C) for (const k of ['cinto', 'porta', 'dentro']) if (d[k]) E[k] = comPegada(d[k].em, d[k].p, d[k].q, d.C);
    for (const k of ['nvg', 'lado']) if (d[k]) E[k] = d[k];
    Object.assign(this.velho, { modo: d.P ? 'arma' : 'fora', u: 0, dur: 0 });
    this.novo.modo = this.bala.modo = 'fora';
    for (const l of ['L', 'R']) {
      const m = this.mao[l];
      m.para = l === 'L' ? E.guarda : E.cabo;
      m.de = antes ? m.gelo : m.para;
      m.k = antes ? 0 : 1;
      m.t = 0;
      this.parte(l);
      m.dur = 0.24;
      m.abre = 0.4;
      m.arco = NADA;
    }
  }
  /** põe a postura de uma vez, sem caminho até ela; maos = as mãos também já estão na arma */
  poe(nome, maos = false) {
    this.v.set(this.d.posturas[nome] ?? this.d.posturas.pronta);
    this.alvo.set(this.v);
    this.vv.fill(0);
    this.tranco.fill(0);
    this.salta = maos;
    if (maos) for (const l of ['L', 'R']) this.mao[l].k = 1;
  }
  /** pose de um quadro nos eixos do corpo, em FP e FQ */
  moldura(em) {
    const { corpo } = this,
      { p, q } = corpo;
    if (em === 'arma') return this.copia(corpo.armaP, corpo.armaQ);
    if (em === 'peito' || em === 'cabeca' || em === 'quadril') {
      const b = em === 'peito' ? 'chest' : em === 'cabeca' ? 'head' : 'hips',
        q0 = em === 'quadril' ? corpo.quadrilQ : q[b],
        p0 = em === 'quadril' ? corpo.quadrilP : p[b];
      this.copia(p0, q0);
      gira(A, q0, corpo.em[b]);
      for (let i = 0; i < 3; i++) FP[i] -= A[i];
      return;
    }
    if (em === 'velho' || em === 'novo') return dentro(FP, FQ, corpo.armaP, corpo.armaQ, this[em].p, this[em].q);
    if (em === 'nvg') {
      // o braço da visão noturna gira em volta do eixo dele, na frente do capacete
      const g = (this.nvg * Math.PI) / 360,
        s = Math.sin(g),
        c = Math.cos(g),
        h = q.head;
      for (let i = 0; i < 3; i++) C[i] = NVG[i] - corpo.em.head[i];
      gira(FP, h, C);
      for (let i = 0; i < 3; i++) FP[i] += p.head[i];
      FQ[0] = h[0] * c + h[3] * s;
      FQ[1] = h[1] * c + h[2] * s;
      FQ[2] = h[2] * c - h[1] * s;
      FQ[3] = h[3] * c - h[0] * s;
      return;
    }
    // peça da arma: o lugar dela no repouso mais o que ela andou
    const n = this.nos[em],
      r = this.d.nos[em] ?? NADA;
    if (!n) {
      this.copia(corpo.armaP, corpo.armaQ);
      gira(A, corpo.armaQ, r);
      for (let i = 0; i < 3; i++) FP[i] += A[i];
    } else {
      for (let i = 0; i < 3; i++) C[i] = r[i] + n.p[i];
      dentro(FP, FQ, corpo.armaP, corpo.armaQ, C, n.q);
    }
  }
  copia(p, q) {
    for (let i = 0; i < 3; i++) FP[i] = p[i];
    for (let i = 0; i < 4; i++) FQ[i] = q[i];
  }
  /** pose da mão numa estação: pulso e giro do osso, nos eixos do corpo */
  estacao(e, oP, oQ) {
    this.moldura(e.em);
    if (!e.bola) return dentro(oP, oQ, FP, FQ, e.p, e.q);
    // a mão vai junto com o ponto que ela segura, mas gira só uma parte do que a peça gira: o resto rola entre os dedos
    const { corpo } = this,
      q0 = e.em === 'nvg' ? corpo.q.head : corpo.armaQ;
    gira(A, FQ, e.bola);
    for (let i = 0; i < 3; i++) oP[i] = FP[i] + A[i];
    entre(oQ, q0, FQ, e.k);
    for (let i = 0; i < 3; i++) C[i] = e.p[i] - e.bola[i];
    gira(A, oQ, C);
    for (let i = 0; i < 3; i++) oP[i] += A[i];
    vezes(B, oQ, e.q);
    for (let i = 0; i < 4; i++) oQ[i] = B[i];
  }
  /** guarda a mão parada onde ela está agora, num quadro */
  congela(l, em) {
    const { gelo } = this.mao[l];
    this.moldura(em);
    contra(B, FQ);
    for (let i = 0; i < 3; i++) C[i] = this.P[l][i] - FP[i];
    gira(gelo.p, B, C);
    contra(D, this.iMao[l]);
    vezes(FQ, this.G[l], D);
    vezes(gelo.q, B, FQ);
    for (let i = 0; i < 15; i++) for (let k = 0; k < 4; k++) gelo.d[i][k] = this.dedos[l][i][k];
    gelo.em = em;
    return gelo;
  }
  /** a mão vai sair: o cotovelo parte do giro em que está, e o da chegada ainda não foi escolhido */
  parte(l) {
    const [x, y] = this.rascunho[l];
    x.phi = this.corpo.braco[l].phi;
    x.segue = 0.3;
    y.segue = 1;
  }
  /** manda uma mão para uma estação, saindo de onde ela estiver */
  vai(l, nome, dur = 0.3, o = {}) {
    const m = this.mao[l],
      para = typeof nome === 'string' ? this.E[nome] : nome;
    if (!para) return;
    // no meio do caminho, ou largando o que ela mesma carrega: parte de onde está, parada em relação à arma
    m.de = m.k < 1 || m.para.em === 'velho' || m.para.em === 'novo' ? this.congela(l, 'arma') : m.para;
    m.para = para;
    m.k = m.t = 0;
    this.parte(l);
    m.dur = Math.max(0.01, dur);
    m.abre = o.abre ?? 0.55;
    m.arco = o.arco ?? NADA;
  }
  /** começa uma ação: { fila: [[hora, ordem, …], …], dur }. fim() quando acaba */
  faz(nome, { fila, dur, pressa }, fim) {
    // quem estava no meio de um ciclo (ferrolho, bomba) volta a mão antes
    if (this.acao && this.mao.R.para !== this.E.cabo) this.vai('R', 'cabo', 0.16);
    this.pecas = {};
    this.bala.modo = 'fora';
    this.acao = { nome, fila, dur, fim, pressa, t: 0, i: 0, postura: null };
  }
  /** interrompe: as mãos voltam para a arma */
  para() {
    if (!this.acao) return;
    this.acao = null;
    if (this.mao.L.para !== this.E.guarda) this.vai('L', 'guarda', 0.22);
    if (this.mao.R.para !== this.E.cabo) this.vai('R', 'cabo', 0.18);
    this.bala.modo = 'fora';
    this.novo.modo = 'fora';
    Object.assign(this.velho, { modo: this.d.P ? 'arma' : 'fora', u: 0, dur: 0 });
    Object.assign(this.coldre, { k: 0, dur: 0 });
    this.querDedo = 0;
    this.bolso = 1;
    this.pecas = {};
  }
  ordem([, o, a, b, c, d]) {
    if (o === 'L' || o === 'R') this.vai(o, a, b, c);
    else if (o === 'postura') this.acao.postura = a;
    else if (o === 'pente') this.ordemPente(this[a], b, c, d);
    else if (o === 'troca') {
      // o que entrou passa a ser o que está na arma
      Object.assign(this.velho, { modo: 'arma', u: 0, dur: 0 });
      this.novo.modo = 'fora';
      const m = this.mao.L;
      if (m.para === this.E.novo) m.para = this.E.posto;
      if (m.de === this.E.novo) m.de = this.E.posto;
    } else if (o === 'peca') {
      const p = (this.pecas[a] ??= { x: 0, y: 0, r: 0, de: [0, 0, 0], para: [0, 0, 0], t: 0, dur: 0 });
      // o que estava preso atrás sai de lá
      if (this.vazia && a === FERROLHO && !p.dur) p.x = this.M.abre ?? 0;
      p.de = [p.x, p.y, p.r];
      p.para = b;
      p.dur = c;
      p.t = 0;
    } else if (o === 'bala') {
      const p = this.bala;
      p.modo = a;
      p.t = 0;
      p.dur = b ?? 0;
      for (let i = 0; i < 3; i++) p.cp[i] = p.p[i];
      for (let i = 0; i < 4; i++) p.cq[i] = p.q[i];
    } else if (o === 'soco') this.soco(a, b, c);
    else if (o === 'dedo') this.querDedo = a;
    else if (o === 'vazia') this.vazia = a;
    else if (o === 'bolso') this.bolso = a;
    else if (o === 'coldre') Object.assign(this.coldre, b ? { de: this.coldre.k, para: a, t: 0, dur: b } : { k: a, dur: 0 });
    else this.avisos.push([o, a, b, c]);
  }
  ordemPente(p, modo, de, [para, dur] = []) {
    // ao entrar no trilho, a diferença entre a mão e o trilho some aos poucos
    p.solda = p.modo === 'mao' && modo === 'arma' ? 1 : 0;
    p.modo = modo;
    for (let i = 0; i < 3; i++) p.cp[i] = p.p[i];
    for (let i = 0; i < 4; i++) p.cq[i] = p.q[i];
    if (modo === 'arma') {
      p.u = p.de = de ?? p.u;
      p.para = para ?? p.de;
      p.dur = dur ?? 0;
      p.t = 0;
    } else if (modo === 'cai') {
      // solto: cai em pé no mundo, qualquer que seja o jeito da arma
      const { armaP, armaQ } = this.corpo;
      dentro(p.cp, p.cq, armaP, armaQ, p.p, p.q);
      p.vy = -0.35;
      p.w = de ?? 60;
    }
  }
  /** um tiro: o dedo aperta, a arma empurra o ombro e o cano sobe */
  dispara(forca = 1) {
    const t = TRANCO[this.id];
    this.aperto = 1;
    this.soco(t[0] * forca, t[1] * forca, t[2] * forca);
    const c = !this.acao && ciclo(this.id);
    if (c) this.faz('ciclo', c);
  }
  /** empurrão na arma: para trás (m/s), cano para cima (graus/s) e tronco para trás (graus/s) */
  soco(recuo = 0, sobe = 0, tronco = 0) {
    this.tranco[3] += recuo;
    this.tranco[4] += sobe;
    this.tranco[5] += tronco;
  }
  /** a postura que vale agora: a da ação, se ela pede uma, ou a do estado */
  escolhe(estado) {
    const P = this.d.posturas,
      n = this.acao?.postura ?? estado;
    return P[n] ?? P.pronta;
  }
  /** anda o tempo: postura, tranco, ação e mãos. e = { estado, yaw, pitch, fase, passo } */
  anda(dt, e) {
    this.t += dt;
    // cotovelo: chega ao giro mais cômodo em coisa de um décimo de segundo
    this.segue = 1 - Math.exp(-15 * dt);
    const { v, vv, alvo, s, tranco: K } = this,
      a = this.acao;
    if (a) {
      a.t += dt;
      while (this.acao === a && a.i < a.fila.length && a.fila[a.i][0] <= a.t) this.ordem(a.fila[a.i++]);
      if (this.acao === a && a.t >= a.dur) {
        this.acao = null;
        this.pecas = {};
        a.fim?.();
      }
    }
    // mola sem sobra: chega depressa e não balança
    alvo.set(this.escolhe(e.estado));
    const w = this.acao?.pressa ?? (e.estado === 'mira' ? 17 : 11),
      n = Math.max(1, Math.ceil(dt * w * 2)),
      h = dt / n;
    for (let k = 0; k < n; k++)
      for (let i = 0; i < TAMANHO; i++) {
        vv[i] += (w * w * (alvo[i] - v[i]) - 2 * w * vv[i]) * h;
        v[i] += vv[i] * h;
      }
    const wk = [30, 24, 16];
    for (let k = 0; k < n + 1; k++)
      for (let i = 0; i < 3; i++) {
        const r = wk[i];
        K[i + 3] += (-r * r * K[i] - 1.5 * r * K[i + 3]) * (dt / (n + 1));
        K[i] += K[i + 3] * (dt / (n + 1));
      }
    // balanço do passo e respiração
    const f = (e.fase ?? 0) * 2 * Math.PI,
      z = e.passo ?? 0,
      L = LUGAR.passo;
    s.vira = Math.sin(f) * v[L] * z;
    s.tomba = Math.sin(f) * v[L + 1] * z;
    s.inclina = Math.sin(2 * f) * v[L + 2] * z - K[2];
    s.sobe = Math.sin(2 * f + 0.6) * v[L + 3] * z + 0.0014 * Math.sin(this.t * 1.6);
    s.recuo = K[0];
    s.sobeCano = K[1] + 0.12 * Math.sin(this.t * 1.6 + 0.5);
    this.olha.yaw = e.yaw ?? 0;
    this.olha.pitch = e.pitch ?? 0;
    this.aperto = Math.max(0, this.aperto - dt * 11);
    this.soltaDedo += lim(this.querDedo - this.soltaDedo, -dt / 0.09, dt / 0.09);
    for (const k in this.pecas) {
      const p = this.pecas[k];
      p.t += dt;
      const u = p.dur > 0 ? macio(lim(p.t / p.dur, 0, 1)) : 1;
      p.x = p.de[0] + (p.para[0] - p.de[0]) * u;
      p.y = p.de[1] + (p.para[1] - p.de[1]) * u;
      p.r = p.de[2] + ((p.para[2] ?? 0) - p.de[2]) * u;
    }
    for (const l of ['L', 'R']) {
      const m = this.mao[l];
      if (m.k < 1) {
        m.t += dt;
        m.k = Math.min(1, m.t / m.dur);
      }
    }
    const o = this.coldre;
    if (o.dur > 0) {
      o.t += dt;
      o.k = o.de + (o.para - o.de) * macio(o.t / o.dur);
      if (o.t >= o.dur) o.dur = 0;
    }
    if (this.bala.modo === 'entra') this.andaBala(dt);
    this.andaPente(this.velho, dt);
    this.andaPente(this.novo, dt);
  }
  /** carregador no trilho da arma, em u de 0 (no lugar) a 1 (solto) */
  trilho(p) {
    const T = this.d.trilho,
      c = this.d.nos.eixo_carregador,
      x = lim(p.u, 0, 1) * (T.length - 1),
      i = Math.min(T.length - 2, Math.floor(x)),
      k = x - i,
      a = T[i],
      b = T[i + 1],
      g = ((a[2] + (b[2] - a[2]) * k) * Math.PI) / 360;
    p.p[0] = c[0] + a[0] + (b[0] - a[0]) * k;
    p.p[1] = c[1] + a[1] + (b[1] - a[1]) * k;
    p.p[2] = 0;
    p.q[0] = p.q[1] = 0;
    p.q[2] = Math.sin(g);
    p.q[3] = Math.cos(g);
  }
  /** o cartucho escorrega da mão para dentro da arma, até o lugar dele nela */
  andaBala(dt) {
    const p = this.bala,
      c = this.d.cartucho;
    p.t += dt;
    const k = macio(p.t / p.dur);
    for (let i = 0; i < 3; i++) p.p[i] = p.cp[i] + (c[i] - p.cp[i]) * k;
    entre(p.q, p.cq, RETO, k);
    if (p.t >= p.dur) p.modo = 'fora';
  }
  andaPente(p, dt) {
    if (p.modo === 'arma') {
      if (p.dur > 0) {
        p.t += dt;
        const u = lim(p.t / p.dur, 0, 1);
        p.u = p.de + (p.para - p.de) * macio(u);
        if (u >= 1) p.dur = 0;
      }
      this.trilho(p);
      if (p.solda > 0) {
        p.solda = Math.max(0, p.solda - dt / 0.1);
        const k = macio(p.solda);
        for (let i = 0; i < 3; i++) p.p[i] += (p.cp[i] - p.p[i]) * k;
        for (let i = 0; i < 4; i++) B[i] = p.q[i];
        entre(p.q, B, p.cq, k);
      }
    } else if (p.modo === 'cai') {
      const { armaP, armaQ } = this.corpo,
        g = (p.w * dt * Math.PI) / 360;
      p.vy -= 9.8 * dt;
      p.cp[1] += p.vy * dt;
      B[0] = B[1] = 0;
      B[2] = Math.sin(g);
      B[3] = Math.cos(g);
      vezes(D, p.cq, B);
      for (let i = 0; i < 4; i++) p.cq[i] = D[i];
      // de volta para os eixos da arma, onde a peça mora
      contra(B, armaQ);
      for (let i = 0; i < 3; i++) C[i] = p.cp[i] - armaP[i];
      gira(p.p, B, C);
      vezes(p.q, B, p.cq);
      if (p.cp[1] < 0.02) p.modo = 'fora';
    }
  }
  /** monta o corpo inteiro; chame depois de anda() e de ler o quadril e as peças */
  monta() {
    const { corpo, v, olha, g, s } = this;
    corpo.tronco(v, olha, g, s);
    corpo.cabeca(v, olha, g);
    this.deOnde();
    this.bracos();
  }
  /**
   * Sacando ou guardando a pistola: ela vai na mão, e a mão vai pelas juntas. Sai do coldre reta para cima, passa rente às costelas já
   * virando para a frente e só então vai ao encontro da outra mão.
   */
  noColdre() {
    const { corpo, coldre: c, mao } = this,
      { armaP, armaQ } = corpo,
      [x, y] = this.rascunho.R,
      e = mao.R.para,
      t = 1 - c.k,
      p = this.pa,
      q = this.qa;
    x.segue = y.segue = this.salta ? 1 : this.segue;
    this.estacao(e, p, q);
    this.giroDoOsso('R', q);
    this.alcanca('R', p, q, y);
    // a mão nela dentro do coldre, ou saindo dele
    gira(A, c.q, CANO);
    for (let i = 0; i < 3; i++) C[i] = c.p[i] - 0.15 * A[i] * macio(Math.min(1, t / SAQUE[0]));
    dentro(p, q, C, c.q, e.p, e.q);
    this.giroDoOsso('R', q);
    this.alcanca('R', p, q, x, POLO_COLDRE);
    const u = lim((t - SAQUE[0]) / (1 - SAQUE[0]), 0, 1),
      k = macio(u / 0.8),
      o = corpo.p.ombro_R;
    // dois trechos com a mesma direção na emenda, que fica nas costelas
    for (let i = 0; i < 3; i++) {
      const a = x.C[i],
        b = o[i] + COSTELA[i],
        z = y.C[i],
        r = (z - a) * 0.5,
        w = u < SAQUE[1] ? u / SAQUE[1] : (u - SAQUE[1]) / (1 - SAQUE[1]),
        v = 1 - w;
      p[i] =
        u < SAQUE[1]
          ? (1 + 2 * w) * v * v * a + w * w * (3 - 2 * w) * b - w * w * v * r
          : (1 + 2 * w) * v * v * b + w * v * v * r + w * w * (3 - 2 * w) * z;
    }
    // o cotovelo sai de trás do corpo e vai para o lugar dele na postura
    const polo = corpo.polo('R', this.v),
      n = Math.hypot(polo[0], polo[1], polo[2]) || 1;
    for (let i = 0; i < 3; i++) polo[i] = POLO_COLDRE[i] + (polo[i] / n - POLO_COLDRE[i]) * k;
    this.conduz('R', p, x, y, k, polo);
    this.naMao(corpo.braco.R, e, armaP, armaQ);
  }
  /**
   * De onde a primeira pessoa vê: a câmera é que vai para o lugar que deixa a arma onde vista manda (lugar = [direita, cima, frente] do
   * cabo e giro da arma, os dois a partir do olho). O corpo e os braços são os mesmos que os outros veem, com os mesmos limites.
   */
  deOnde() {
    const { armaP, armaQ } = this.corpo,
      { lugar, giro } = this.vista;
    contra(B, giro);
    vezes(this.olhar, armaQ, B);
    C[0] = -lugar[0];
    C[1] = lugar[1];
    C[2] = lugar[2];
    gira(A, this.olhar, C);
    for (let i = 0; i < 3; i++) this.olho[i] = armaP[i] - A[i];
  }
  bracos() {
    const { corpo } = this;
    // o carregador na mão segue a mão; ela vai primeiro
    for (const l of this.mao.R.para?.em === 'novo' ? ['L', 'R'] : ['R', 'L']) {
      const m = this.mao[l],
        P = this.P[l],
        G = this.G[l],
        F = this.dedos[l],
        b = corpo.braco[l];
      b.segue = this.salta ? 1 : this.segue;
      let k = 1;
      if (l === 'R' && this.coldre.k > 0) this.noColdre();
      else if (m.k < 1) {
        // vai de uma pega à outra pelas juntas: no caminho nenhuma passa de onde já estava ou de onde vai chegar
        const [x, y] = this.rascunho[l],
          p = this.pa,
          q = this.qa;
        k = alcance(m.k);
        this.estacao(m.de, p, q);
        this.giroDoOsso(l, q);
        this.alcanca(l, p, q, x);
        this.estacao(m.para, p, q);
        this.giroDoOsso(l, q);
        this.alcanca(l, p, q, y);
        x.segue = y.segue = b.segue;
        const s = Math.sin(Math.PI * k);
        for (let i = 0; i < 3; i++) p[i] = x.C[i] + (y.C[i] - x.C[i]) * k + m.arco[i] * s;
        this.conduz(l, p, x, y, k);
      } else {
        this.estacao(m.para, P, G);
        this.giroDoOsso(l, G);
        this.alcanca(l, P, G, b);
      }
      for (let i = 0; i < 3; i++) P[i] = b.C[i];
      for (let i = 0; i < 4; i++) G[i] = b.q3[i];
      // dedos: soltam na saída, abrem no caminho e fecham na chegada
      const a = m.k < 1 ? m.abre * Math.sin(Math.PI * Math.min(1, m.k * 1.02)) : 0;
      for (let i = 0; i < 15; i++) {
        entre(F[i], m.de?.d[i] ?? m.para.d[i], m.para.d[i], k);
        if (a > 0) {
          for (let c = 0; c < 4; c++) B[c] = F[i][c];
          entre(F[i], B, this.descanso[l][i], a);
        }
      }
      if (l === 'R') this.indicador(m, k);
      this.levaPente(l);
    }
    this.salta = false;
  }
  pa = V();
  qa = Q();
  ang = { vira: 0, dobra: 0, desvia: 0 };
  /** o giro que uma pega pede, em G, vira giro do osso da mão a partir do repouso */
  giroDoOsso(l, G) {
    for (let i = 0; i < 4; i++) B[i] = G[i];
    vezes(G, B, this.iMao[l]);
  }
  /** leva um braço, ou o rascunho dele, a uma pose da mão */
  alcanca(l, P, G, b, polo) {
    return this.corpo.leva(l, this.v, P, G, b, polo);
  }
  /** põe o pulso em P com o cotovelo e a mão entre os de x e os de y */
  conduz(l, P, x, y, k, polo) {
    const { ang } = this;
    for (const n in ang) ang[n] = x.ang[n] + (y.ang[n] - x.ang[n]) * k;
    return this.corpo.conduz(l, this.v, P, x.phi + (y.phi - x.phi) * k, ang, polo);
  }
  /** indicador direito: ao longo da arma, no gatilho, apertando ou no retém do carregador */
  indicador(m, k) {
    const { D: d } = this.d,
      no = this.v[LUGAR.dedo] * (m.para === this.E.cabo ? k : m.de === this.E.cabo ? 1 - k : 0),
      F = this.dedos.R;
    if (!d.no || no + this.soltaDedo < 0.01) return;
    for (let i = 0; i < 3; i++) {
      const f = F[i + 3];
      if (this.soltaDedo > 0 && d.solta) {
        for (let c = 0; c < 4; c++) B[c] = f[c];
        entre(f, B, d.solta[i], macio(this.soltaDedo));
      } else {
        for (let c = 0; c < 4; c++) B[c] = f[c];
        entre(f, B, d.no[i], Math.min(1, no));
        if (this.aperto > 0) {
          for (let c = 0; c < 4; c++) B[c] = f[c];
          entre(f, B, d.puxa[i], Math.min(1, this.aperto * 1.6) * Math.min(1, no));
        }
      }
    }
  }
  /** pose, no corpo, do que está na mão do braço b com a pega g: a mão já ficou como os limites dela deixam */
  naMao(b, g, oP, oQ) {
    contra(D, this.iMao[b.lado]);
    vezes(FQ, b.q3, D);
    contra(B, g.q);
    vezes(oQ, FQ, B);
    gira(A, oQ, g.p);
    for (let i = 0; i < 3; i++) oP[i] = b.C[i] - A[i];
  }
  /** o que está na mão anda com ela */
  levaPente(l) {
    const { corpo, d } = this,
      objeto = (o, g) => {
        this.naMao(corpo.braco[l], g, FP, E4);
        for (let i = 0; i < 3; i++) C[i] = FP[i] - corpo.armaP[i];
        contra(B, corpo.armaQ);
        gira(o.p, B, C);
        vezes(o.q, B, E4);
      };
    if (l === 'L' && d.P) {
      if (this.velho.modo === 'mao') objeto(this.velho, d.P);
      if (this.novo.modo === 'mao') objeto(this.novo, d.N ?? d.P);
    }
    if (d.C && l === this.M.mao && this.bala.modo === 'mao') objeto(this.bala, d.C);
  }
  olho = V();
  olhar = Q();
  vista = { lugar: V(), giro: Q() };
}
