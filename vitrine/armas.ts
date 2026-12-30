/** O que muda de uma arma para outra no estande: nome, luz da caverna, peças que se mexem e o jeito do carregador. As cores da página ficam em estilo.css. */
import type { EnvDef } from '../src/render/env.ts';

type V3 = [number, number, number];
export interface Estande {
  id: string;
  nome: string;
  /** letreiro com a segunda palavra em outra cor; sem ele, é o nome */ letreiro?: string;
  /** descrição da página */ sobre: string;
  /** nome do disparo próprio, no botão */ tiro: string;
  /** botão da entrada */ acender: string;
  dica: string;
  /** as trinta balas em volta do gatilho: lascas soltas, degraus de pedra lapidada ou garras */ balas: 'lascas' | 'degraus' | 'garras';
  /** cor do fundo antes de a caverna aparecer */ pedra: string;
  /** tiros por minuto */ ritmo: number;
  /** leva as cores da caverna, feita para o cristal roxo, para a pedra desta arma */ tom: (c: V3) => V3;
  /** luz das lascas do carregador que se forma no ar */ beira: V3;
  /** céu por baixo e por cima da arma */ ceu: [V3, V3];
  /** quanto da luz de cima e do céu esta arma recebe: prata pede menos que pedra escura */ claro: [number, number];
  /** luzes de estúdio que os metais espelham, com a força do conjunto; sem elas, as da caverna */ estudio?: {
    forca: number;
    luzes: EnvDef['lamps'];
  };
  /** centro da arma, no meio da tela; sem ele, sai da medida dela */ meio?: V3;
  /** folga na frente do cano para o clarão, parada e na rajada */ folga: [number, number];
  /** som que não para */ fundo: string;
  /** ferrolho que fica aberto quando a munição acaba */ trava: boolean;
  /** botões que nem toda arma tem */ aura: boolean;
  mira: boolean;
  seletor: boolean;
  pente: {
    /** ao cair: 'quebra' em lascas na hora, ou 'fica' no chão e some depois */ fim: 'quebra' | 'fica';
    /** segundos em que ele está fora da arma em cada animação */ recarga: number;
    tira: number;
    poe: number;
    /** onde está nessa hora e onde fica pairando; giro em radianos */ saiu: { p: V3; a: number };
    paira: { p: V3; a: number };
  };
}
/** gira a cor em graus, segura a claridade do que é muito vivo (verde parece bem mais claro que roxo) e escurece tudo por igual */
const gira =
  (graus: number, segura: number, ganho = 1) =>
  ([r, g, b]: V3): V3 => {
    const M = Math.max(r, g, b),
      d = M - Math.min(r, g, b);
    if (d < 1e-9) return [r * ganho, g * ganho, b * ganho];
    const h = ((M === r ? ((g - b) / d) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4) + graus / 60 + 12) % 6,
      v = M * ganho * (1 - segura * (d / M)),
      s = d / M,
      f = (n: number) => {
        const k = (n + h) % 6;
        return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
      };
    return [f(5), f(3), f(1)];
  };
export const ARMAS: Record<string, Estande> = {
  akcristal: {
    id: 'akcristal',
    nome: 'Dragão de Cristal',
    sobre:
      'Página para ver e testar em 3D um fuzil com skin de cristal roxo, osso e pedra negra. Dá para girar a arma, aproximar, atirar com um toque ou segurar para a rajada, ouvir o disparo com o clarão, tirar e pôr o pente, recarregar e ver em câmera lenta. Visual de inspeção de arma de jogo de tiro, dentro de uma caverna de cristal escura.',
    tiro: 'Tiro de cristal',
    acender: 'Acender os cristais',
    dica: 'Arraste para girar. Segure Atirar para a rajada.',
    balas: 'lascas',
    pedra: '#15111a',
    ritmo: 600,
    tom: (c) => c,
    beira: [1.5, 0.5, 3.6],
    ceu: [
      [0.052, 0.03, 0.085],
      [0.045, 0.043, 0.052],
    ],
    claro: [1, 1],
    meio: [0.055, 0.012, 0],
    folga: [0.47, 0.57],
    fundo: 'Zumbido dos cristais',
    trava: false,
    aura: false,
    mira: false,
    seletor: false,
    pente: {
      fim: 'quebra',
      recarga: 0.74,
      tira: 0.426,
      poe: 0.3,
      saiu: { p: [-0.0413, -0.083, 0], a: 0.559 },
      paira: { p: [-0.022, -0.2, 0], a: 0.36 },
    },
  },
  m4a1esmeralda: {
    id: 'm4a1esmeralda',
    nome: 'M4A1 Esmeralda',
    sobre:
      'Página para ver e testar em 3D uma carabina M4A1 preta e prata com esmeraldas lapidadas, mira holográfica e uma aura de vapor frio verde. Dá para regular a densidade da aura, mirar pelo vidro, atirar com um toque ou na rajada, trocar o seletor, tirar e pôr o pente, puxar a alavanca de armar e ver em câmera lenta. Visual de inspeção de arma de jogo de tiro, dentro de uma caverna de esmeralda escura.',
    tiro: 'Tiro de esmeralda',
    acender: 'Acender as esmeraldas',
    dica: 'Arraste para girar. A barra de baixo muda a aura.',
    balas: 'degraus',
    pedra: '#0a1210',
    ritmo: 800,
    tom: gira(-122, 0.45, 0.55),
    beira: [0.25, 3.2, 0.6],
    ceu: [
      [0.03, 0.062, 0.042],
      [0.044, 0.047, 0.046],
    ],
    claro: [0.48, 0.84],
    folga: [0.34, 0.6],
    fundo: 'Vapor frio',
    trava: true,
    aura: true,
    mira: true,
    seletor: true,
    pente: {
      fim: 'fica',
      recarga: 0.725,
      tira: 0.426,
      poe: 0.304,
      saiu: { p: [-0.023, -0.0873, 0], a: 0.349 },
      paira: { p: [-0.034, -0.185, 0], a: 0.08 },
    },
  },
  m4a1dragao: {
    id: 'm4a1dragao',
    nome: 'M4A1 Dragão',
    letreiro: 'M4A1 <b>Dragão</b>',
    sobre:
      'Página para ver e testar em 3D uma carabina M4A1 preta com um dragão de prata, ouro e cristal que vai do roxo ao azul, e mira holográfica de retículo dourado. Dá para girar e aproximar, mirar pelo vidro, atirar com um toque ou na rajada, trocar o seletor, tirar e pôr o carregador, recarregar e ver em câmera lenta.',
    tiro: 'Sopro do dragão',
    acender: 'Acordar o dragão',
    dica: 'Arraste para girar. Toque em Mirar para olhar pelo vidro.',
    balas: 'garras',
    pedra: '#0a0a12',
    ritmo: 800,
    tom: gira(-30, 0.2, 0.62),
    beira: [0.95, 0.8, 3.6],
    ceu: [
      [0.075, 0.05, 0.04],
      [0.06, 0.06, 0.075],
    ],
    claro: [0.48, 0.84],
    // prata e ouro polidos só mostram o que está em volta: um teto largo desenha as escamas e os lados dão o corte
    estudio: {
      forca: 1,
      luzes: [
        { az: -26, el: 56, w: 0.46, h: 0.42, i: 6.5, c: [1, 0.96, 0.9] },
        { az: 0, el: 86, w: 0.8, h: 0.8, i: 3.2, c: [1, 0.99, 1.02] },
        { az: 34, el: 30, w: 0.3, h: 0.5, i: 2, c: [1, 0.98, 0.96] },
        { az: 114, el: 20, w: 0.17, h: 1.05, i: 13, c: [0.95, 0.96, 1.05] },
        { az: -114, el: 20, w: 0.17, h: 1.05, i: 13, c: [0.95, 0.96, 1.05] },
        { az: 180, el: 40, w: 0.8, h: 0.3, i: 6, c: [0.94, 0.92, 1.05] },
      ],
    },
    folga: [0.34, 0.6],
    fundo: 'Respiração do dragão',
    trava: true,
    aura: false,
    mira: true,
    seletor: true,
    pente: {
      fim: 'fica',
      recarga: 0.725,
      tira: 0.426,
      poe: 0.304,
      saiu: { p: [-0.023, -0.0873, 0], a: 0.349 },
      paira: { p: [-0.034, -0.185, 0], a: 0.08 },
    },
  },
};
