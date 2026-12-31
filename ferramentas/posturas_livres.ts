/**
 * Posturas do que não vai ao ombro como fuzil nem à frente do rosto como pistola: lâmina, granada, arco, lança-foguete e metralhadora de
 * canos giratórios. Cada uma diz mais ou menos onde o cabo fica e para onde a arma aponta; a procura de ferramentas/postura.ts acerta
 * o tronco, os ombros e os cotovelos em volta disso. Corpo: x para a esquerda, y para cima, z para a frente; cano = esquerda, cima, tomba.
 */
import type { Alvo, Medida } from './postura.ts';
type V = number[];
const POLOS = { poloR: [-0.5, -1, -0.15], poloL: [0.3, -1, 0] },
  ANDA = [2.2, 1.6, 0.8, 0.009],
  CORRE = [7, 3, 1.6, 0.016],
  ALTURAS = [
    [0, 30, 0.15],
    [0, -30, 0.15],
    [0, 0, 0.7],
  ];
/** quanto a mira fica para o lado do cano */
export const lateral = (m: Medida) => -(m.nos.soquete_mira?.[2] ?? 0);
interface O {
  /** o cano aponta exatamente para onde se olha */ reto?: boolean;
  peito?: V;
  cabeca?: V;
  segue?: number;
  mira?: number;
  passo?: V;
  dedo?: number;
  L?: Alvo['L'];
  R?: Alvo['R'];
  ombroR?: V;
  ombroL?: V;
  /** folga do lugar (m) e do ângulo (graus) */ solto?: [number, number];
}
/** uma postura em volta de um lugar e de uma direção */
function em(lugar: V, cano: V, o: O = {}): Alvo {
  const [a, b] = o.solto ?? [0.025, 8],
    p = o.peito ?? [6, 0, 0],
    faixa: Alvo['faixa'] = {
      'peito.0': [p[0] - 3, p[0] + 3, 3],
      'peito.1': [p[1] - 6, p[1] + 6, 4],
      'peito.2': [p[2] - 2, p[2] + 2, 2],
    };
  for (let i = 0; i < 3; i++) {
    faixa['soleira.' + i] = [lugar[i] - a, lugar[i] + a, 0.012];
    faixa['cano.' + i] = [cano[i] - b, cano[i] + b, 4];
  }
  return {
    base: {
      peito: p,
      soleira: lugar,
      cano,
      cabeca: o.cabeca ?? [3, 0, 0],
      ombroR: o.ombroR ?? [4, 2],
      ombroL: o.ombroL ?? [5, 1],
      passo: o.passo ?? ANDA,
      segue: o.segue ?? 0,
      dedo: o.dedo ?? 0,
      ...POLOS,
    },
    livre: `peito.12 soleira cano${o.reto ? '.2' : ''} ombroR ombroL`,
    ...(o.segue && { olhar: ALTURAS }),
    aba: [2, 80],
    faixa,
    L: o.L,
    R: o.R,
  };
}
const FIM = [0.5, 0.35, 0.3, 0.004];
export function conjunto(m: Medida, x: any): Record<string, Alvo> | null {
  if (x.tipo === 'branca') {
    if (x.duas)
      return {
        mira: em([-0.05, 1.2, 0.37], [6, 62, 0], { segue: 1, passo: FIM }),
        pronta: em([-0.07, 1.14, 0.35], [8, 58, 0]),
        corre: em([-0.16, 1.16, 0.26], [-18, 78, -10], { peito: [14, 0, 0], passo: CORRE }),
        baixa: em([-0.12, 0.96, 0.3], [10, 30, 0]),
        doca: em([-0.05, 1.08, 0.34], [6, 66, 0], { peito: [1, 0, 0], cabeca: [0, 0, 0] }),
        corte_a: em([-0.1, 1.58, 0.2], [-14, 118, 12], { peito: [2, -14, 0], segue: 1, passo: FIM }),
        corte_b: em([0.06, 1.12, 0.42], [34, -14, 40], { peito: [14, 16, 0], segue: 1, passo: FIM }),
        volta_a: em([0.1, 1.5, 0.24], [32, 104, -30], { peito: [3, 18, 0], segue: 1, passo: FIM }),
        volta_b: em([-0.16, 1.14, 0.4], [-34, -10, -40], { peito: [13, -16, 0], segue: 1, passo: FIM }),
        estoca_a: em([-0.12, 1.24, 0.2], [2, 4, 0], { peito: [3, -14, 0], segue: 1, passo: FIM }),
        estoca_b: em([-0.03, 1.33, 0.58], [2, 3, 0], { peito: [15, 8, 0], segue: 1, passo: FIM }),
      };
    const garra = x.jeito === 'garra',
      // a garra vai de cabeça para baixo na mão, com a lâmina saindo por baixo do punho
      c = (y: number, p: number, r: number): V => (garra ? [y, p - 150, r] : [y, p, r]),
      alto = x.jeito === 'facao' ? 66 : 48;
    return {
      mira: em([-0.13, 1.28, 0.38], garra ? [20, -62, 0] : [22, alto, 10], { segue: 1, passo: FIM }),
      pronta: em([-0.15, 1.2, 0.36], garra ? [18, -66, 0] : [18, alto - 6, 8]),
      corre: em([-0.24, 1.14, 0.26], garra ? [8, -70, 0] : [6, 40, 0], { peito: [14, 0, 0], passo: CORRE }),
      baixa: em([-0.24, 0.96, 0.22], garra ? [14, -70, 0] : [14, -30, 0]),
      doca: em([-0.2, 1.08, 0.3], garra ? [14, -70, 0] : [14, alto, 4], { peito: [1, 0, 0], cabeca: [0, 0, 0] }),
      corte_a: em([-0.3, 1.5, 0.26], garra ? [-10, -50, 30] : [-30, 82, 30], { peito: [3, -18, 0], segue: 1, passo: FIM, solto: [0.03, 14] }),
      corte_b: em([0.1, 1.2, 0.46], garra ? [70, -50, 50] : [62, 6, 62], { peito: [13, 18, 0], segue: 1, passo: FIM, solto: [0.03, 14] }),
      volta_a: em([0.1, 1.38, 0.34], garra ? [76, -46, -20] : [78, 34, -34], { peito: [4, 18, 0], segue: 1, passo: FIM, solto: [0.03, 14] }),
      volta_b: em([-0.28, 1.26, 0.46], garra ? [-26, -46, -40] : [-26, 6, -56], { peito: [12, -14, 0], segue: 1, passo: FIM, solto: [0.03, 14] }),
      estoca_a: em([-0.24, 1.28, 0.2], c(8, 10, 0), { peito: [3, -16, 0], segue: 1, passo: FIM, solto: [0.03, 14] }),
      estoca_b: em([-0.08, 1.38, 0.62], c(6, 4, 0), { peito: [15, 14, 0], segue: 1, passo: FIM, solto: [0.03, 14] }),
    };
  }
  if (x.tipo === 'granada')
    return {
      mira: em([-0.16, 1.32, 0.38], [10, 4, 0], { segue: 1, passo: FIM }),
      pronta: em([-0.16, 1.24, 0.36], [10, 0, 0]),
      corre: em([-0.24, 1.14, 0.26], [10, 6, 0], { peito: [14, 0, 0], passo: CORRE }),
      doca: em([-0.2, 1.12, 0.3], [10, 0, 0], { peito: [1, 0, 0], cabeca: [0, 0, 0] }),
      pino: em([-0.04, 1.32, 0.34], [24, 6, 8], { L: [['p:pino:L', 1]], segue: 1 }),
      arma_a: em([-0.36, 1.62, -0.04], [4, 52, 0], { peito: [-2, -26, 0], segue: 1, passo: FIM, solto: [0.04, 16] }),
      lanca: em([-0.1, 1.56, 0.56], [6, -24, 0], { peito: [16, 18, 0], segue: 1, passo: FIM, solto: [0.04, 16] }),
      baixa: em([-0.22, 0.98, 0.24], [6, -20, 0]),
    };
  if (x.tipo === 'arco') {
    const mira = em([0.33, 1.58, 0.27], [0, 0, 0], {
      peito: [2, -58, 0],
      segue: 1,
      dedo: 1,
      reto: true,
      passo: FIM,
      L: [['guarda', 1]],
      R: [['puxado', 1]],
      ombroR: [-6, 4],
      ombroL: [10, 2],
      solto: [0.06, 3],
    });
    mira.aba = [30, 115];
    mira.base.mira = 1;
    mira.base.poloR = [-0.6, -0.1, -0.8];
    mira.base.rosto = [4, 3, 0, 0.04];
    mira.livre += ' rosto peito.0';
    mira.faixa['rosto.2'] = [lateral(m) - 0.004, lateral(m) + 0.01, 0.005];
    mira.faixa['rosto.3'] = [0, 0.055, 0.006];
    mira.faixa['rosto.0'] = [0, 10, 4];
    mira.faixa['rosto.1'] = [0, 9, 4];
    mira.faixa['peito.1'] = [-82, -40, 5];
    return {
      mira,
      pronta: em([-0.03, 1.2, 0.34], [18, -26, 34], { peito: [5, -14, 0], solto: [0.04, 12] }),
      baixa: em([-0.06, 1.0, 0.26], [30, -44, 30], { solto: [0.04, 14] }),
      corre: em([0.0, 1.16, 0.26], [34, -30, 40], { peito: [14, 0, 0], passo: CORRE, solto: [0.04, 14] }),
      doca: em([-0.04, 1.14, 0.3], [24, -30, 30], { peito: [1, -8, 0], cabeca: [0, 0, 0], solto: [0.04, 14] }),
    };
  }
  if (x.jeito === 'quadril')
    return {
      mira: em([-0.24, 1.06, 0.16], [0, 0, 0], { reto: true, peito: [6, -12, 0], segue: 1, dedo: 1, passo: [1.2, 0.8, 0.5, 0.006], solto: [0.035, 4] }),
      pronta: em([-0.24, 1.02, 0.16], [8, -12, 0], { peito: [5, -12, 0], solto: [0.035, 8] }),
      corre: em([-0.24, 1.02, 0.14], [14, 8, 0], { peito: [12, -8, 0], passo: CORRE, solto: [0.035, 10] }),
      baixa: em([-0.24, 0.98, 0.18], [14, -34, 0], { peito: [8, -8, 0], solto: [0.04, 10] }),
      doca: em([-0.24, 1.0, 0.16], [12, -10, 0], { peito: [2, -10, 0], solto: [0.035, 8] }),
      recarga: em([-0.22, 1.05, 0.2], [14, 8, 0], { peito: [8, -6, 0], cabeca: [14, 8, 0], solto: [0.04, 10] }),
    };
  if (x.jeito === 'lança') {
    // o tubo deitado em cima do ombro direito
    const alto = (m.geo.y0 + m.geo.y1) / 2,
      ombro = (o: O, c: V, s: V = [-0.17, 1.52, 0.01], solto: [number, number] = [0.04, 6]) => {
        const a = em(s, c, { ...o, solto });
        a.base.chapa = alto;
        // o tubo tomba para o lado da cabeça: é o que traz a mira para a frente do olho
        a.faixa['cano.2'] = [-26, 8, 4];
        a.livre += ' chapa';
        // no foguete a mão vai no punho, embaixo, e o cotovelo desce; no tubo liso ela vai no lado, com o cotovelo aberto
        a.aba = x.tubo ? [30, 96] : [6, 62];
        a.faixa.chapa = [alto - 0.012, alto + 0.012, 0.006];
        return a;
      },
      mira = ombro({ reto: true, peito: [6, -8, 0], segue: 1, dedo: 1, passo: FIM, ombroR: [6, 10] }, [0, 0, 0]);
    mira.base.mira = 1;
    mira.base.rosto = [6, 3, lateral(m), 0.004];
    mira.livre += ' rosto';
    mira.faixa['rosto.0'] = [0, 14, 4];
    mira.faixa['rosto.1'] = [-4, 12, 4];
    mira.faixa['rosto.2'] = [lateral(m) - 0.006, lateral(m) + 0.01, 0.005];
    mira.faixa['rosto.3'] = [0, 0.016, 0.006];
    mira.faixa['peito.1'] = [-24, 4, 5];
    return {
      mira,
      pronta: ombro({ peito: [5, -8, 0] }, [8, -14, 0]),
      corre: ombro({ peito: [12, -4, 0], passo: CORRE }, [10, 14, 0]),
      doca: ombro({ peito: [2, -8, 0], cabeca: [0, 0, 0] }, [8, 8, 0]),
      baixa: ombro({ peito: [6, -6, 0] }, [18, -38, 0], [-0.17, 1.36, 0.04], [0.04, 10]),
      recarga: ombro({ peito: [6, -4, 0], cabeca: [8, 6, 0] }, [18, 16, 0], [-0.16, 1.4, 0.06], [0.04, 10]),
    };
  }
  return null;
}
