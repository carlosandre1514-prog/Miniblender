/**
 * A marca gravada nas armas da biblioteca: emblema, nome, modelo, calibre e número de série.
 * Emblema e nome são criação própria do projeto; nenhuma arma leva marca de outra empresa.
 */
import type { V2 } from '../kernel/math.ts';
import { Shape } from '../kernel/shape2d.ts';
import { textShape } from '../kernel/text.ts';

export const MARCA = 'FERRABRÁS';
export const AVISO = `© 2026 ${MARCA}. Todos os direitos reservados. Uso, cópia ou venda só com autorização por escrito do titular.`;

const star = (cx: number, cy: number, R: number, r: number): V2[] =>
    Array.from({ length: 10 }, (_, i) => {
      const a = (Math.PI * i) / 5,
        q = i % 2 ? r : R;
      return [cx + q * Math.sin(a), cy + q * Math.cos(a)] as V2;
    }),
  slit = (x: number, y0: number, y1: number, k: number): V2[] => [
    [x, y0],
    [x + 3.4, y0 + k],
    [x + 3.4, y1 + k * 1.6],
    [x, y1],
  ];

/** contornos do emblema: máscara de ferro com chapéu de meia-lua. 100 de altura, centro em (0, 0), preenchimento par e ímpar */
export function emblem(): V2[][] {
  const hat: V2[] = Array.from({ length: 29 }, (_, i) => {
      const a = ((4 + (172 * i) / 28) * Math.PI) / 180;
      return [50 * Math.cos(a), 12 + 38 * Math.sin(a)] as V2;
    }),
    brim: V2[] = [
      [-46, 9],
      [-30, 7.5],
      [-14, 11.5],
      [0, 13],
      [14, 11.5],
      [30, 7.5],
      [46, 9],
    ],
    half: V2[][] = [
      [
        [1.3, 9],
        [14, 7.4],
        [28, 3.4],
        [29, -8],
        [26.5, -22],
        [19.5, -36],
        [9, -46.5],
        [1.3, -50],
      ],
      [
        [5, -7.5],
        [23, 0.5],
        [22, -6.6],
        [9, -13.2],
      ],
      slit(3.6, -22, -41, 1.2),
      slit(10, -19.6, -37.6, 1.6),
      slit(16.4, -16.6, -31.4, 2),
    ];
  return [
    [...hat, ...brim],
    star(0, 31, 10.5, 4.3),
    star(-25, 25.5, 5.2, 2.1),
    star(25, 25.5, 5.2, 2.1),
    ...half,
    ...half.map((l) => l.map(([x, y]) => [-x, y] as V2).reverse()),
  ];
}

export interface BrandText {
  model?: string;
  cal?: string;
  serial?: string;
  /** placa: emblema com três linhas; linha: tudo numa linha só; emblema: só o emblema; nome: emblema e nome */
  look?: 'placa' | 'linha' | 'emblema' | 'nome';
}
/** desenho inteiro da gravação numa forma só, para gastar um decalque */
export function brandShape(o: BrandText = {}): Shape {
  const look = o.look ?? 'placa',
    put = (l: V2[][], k: number, x: number, y: number) => l.map((p) => p.map((q) => [q[0] * k + x, q[1] * k + y] as V2)),
    txt = (s: string, size: number, x: number, y: number, font: 'sans' | 'display' | 'mono' = 'sans', spacing = 0): [V2[][], number] => {
      // sem centrar: o y de cada linha é a linha de base, e o acento de uma não empurra a outra
      const t = textShape(s, { font, size, spacing, align: 'left', center: false }),
        b = t.bounds() as any;
      return [put(t.loops, 1, x - b.min[0], y), b.max[0] - b.min[0]];
    };
  if (look === 'emblema') return new Shape(emblem());
  if (look === 'linha') {
    const out = put(emblem(), 0.017, 0.85, 0.42),
      [n, w] = txt(MARCA, 0.84, 1.95, 0, 'display'),
      [t] = txt([o.model, o.cal && `CAL. ${o.cal}`, o.serial].filter(Boolean).join('   '), 0.58, 1.95 + w + 0.55, 0);
    return new Shape([...out, ...n, ...t]);
  }
  const out = put(emblem(), 0.025, 1.25, 1.25);
  if (look === 'nome') return new Shape([...out, ...txt(MARCA, 1.5, 2.95, 0.5, 'display')[0]]);
  return new Shape([
    ...out,
    ...txt(MARCA, 1.06, 2.85, 1.44, 'display')[0],
    ...txt([o.model, o.cal && `CAL. ${o.cal}`].filter(Boolean).join('  '), 0.5, 2.85, 0.68)[0],
    ...txt([o.serial, 'BRASIL'].filter(Boolean).join('   '), 0.5, 2.85, 0)[0],
  ]);
}
/** largura dividida pela altura da gravação */
export function brandAspect(o: BrandText = {}): number {
  const b = brandShape(o).bounds() as any;
  return (b.max[0] - b.min[0]) / (b.max[1] - b.min[1]);
}
