/** Como se olha por uma arma: o tipo de mira, por onde o olho passa e o que o vidro mostra. Nasce na receita (g.optic), viaja no pacote da arma e serve às páginas e ao jogo. */
import type { V3 } from '../kernel/math.ts';
import { nearest } from './ctl.ts';

export const SIGHTS = {
  holo: 'Holográfica: desenho de luz que fica no alvo e vidro com película que muda de cor',
  ponto: 'Ponto vermelho: um ponto só e lente espelhada',
  luneta: 'Luneta: a lente de trás mostra o alvo de perto',
  ferro: 'Mira de ferro: alça perto do olho, desfocada, e massa nítida na ponta',
} as const;
export type SightKind = keyof typeof SIGHTS;
/** desenhos do retículo; o número é o que chega no sombreador */
export const RETICLES = { ponto: 0, anel: 1, garras: 2, cruz: 3, mil: 4 } as const;
export type ReticleKind = keyof typeof RETICLES;
/** relevo que a película mostra quando a luz corre por ela */
export const SKINS = ['lisa', 'escamas', 'facetas'] as const;
export type SkinKind = (typeof SKINS)[number];
export interface Pane {
  /** onde fica ao longo do cano */ x: number;
  /** contorno [lado, altura], medido a partir do eixo da mira */ borda: [number, number][];
}
export interface Reticle {
  desenho: ReticleKind;
  /** metade da abertura do desenho vista pelo olho, em graus */ abre: number;
  /** raio do desenho no vidro, para quem olha a arma por fora */ fora: number;
  cor: string;
  /** cor da borda e do halo */ beira: string;
  /** força da luz */ forca: number;
}
/** tudo em metros, no espaço da arma: x segue o cano, y sobe e z vai para a direita */
export interface Sight {
  tipo: SightKind;
  /** altura e lado do eixo por onde se olha */ y: number;
  z: number;
  /** distância do olho até o vidro de trás, ou até a alça */ olho: number;
  /** vidro virado para o olho */ vidro?: Pane;
  /** vidro virado para o alvo */ frente?: Pane;
  reticulo?: Reticle;
  /** as duas cores entre as quais a película passa */ pelicula?: [string, string];
  pele?: SkinKind;
  /** quantas vezes a luneta aproxima */ aumento?: number;
  /** mira de ferro: onde fica a alça e onde fica a massa, ao longo do cano */ alca?: number;
  massa?: number;
  /** pontos que brilham na alça e na massa */ pontos?: { em: V3; raio: number; cor: string }[];
  /** peças da receita que a mira viva substitui: ficam no GLB, mas não no pacote */ some?: string[];
}
/** o que a receita diz, em milímetros */
export interface SightOpts {
  y: number;
  z?: number;
  eye?: number;
  glass?: { x: number; edge: [number, number][] };
  front?: { x: number; edge: [number, number][] };
  reticle?: { draw?: ReticleKind; open?: number; size?: number; color?: string; rim?: string; power?: number };
  film?: [string, string];
  skin?: SkinKind;
  zoom?: number;
  rear?: number;
  post?: number;
  dots?: [number, number, number, number, string][];
  hide?: string[];
}
const KEYS = ['y', 'z', 'eye', 'glass', 'front', 'reticle', 'film', 'skin', 'zoom', 'rear', 'post', 'dots', 'hide'],
  INNER = ['draw', 'open', 'size', 'color', 'rim', 'power'];
/** o ponto está dentro do contorno? */
export function inside(L: [number, number][], [x, y]: [number, number]): boolean {
  let s = false;
  for (let i = 0, j = L.length - 1; i < L.length; j = i++) {
    const [a, b] = L[i],
      [c, d] = L[j];
    if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) s = !s;
  }
  return s;
}
/** confere e passa para metros */
export function makeSight(tipo: SightKind, o: SightOpts, mm = 0.001): Sight {
  const who = `optic("${tipo}")`,
    num = (v: unknown, w: string, d?: number): number => {
      if (v === undefined && d !== undefined) return d;
      if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error(`${who}: "${w}" é um número; veio ${JSON.stringify(v)}.`);
      return v;
    },
    cor = (v: unknown, w: string, d: string): string => {
      if (v === undefined) return d;
      if (typeof v !== 'string' || !/^#[0-9a-f]{6}$/i.test(v))
        throw new Error(`${who}: "${w}" é uma cor como "#ffb000"; veio ${JSON.stringify(v)}.`);
      return v;
    };
  if (!(tipo in SIGHTS)) throw new Error(`optic(): o tipo "${tipo}" não existe.${nearest(String(tipo), Object.keys(SIGHTS))}`);
  if (!o || typeof o !== 'object') throw new Error(`${who}: descreva a mira num objeto.`);
  for (const k of Object.keys(o)) if (!KEYS.includes(k)) throw new Error(`${who}: não existe a opção "${k}".${nearest(k, KEYS)}`);
  const y = num(o.y, 'y'),
    z = num(o.z, 'z', 0),
    pane = (p: { x: number; edge: [number, number][] } | undefined, w: string): Pane | undefined => {
      if (!p) return undefined;
      const x = num(p.x, w + '.x');
      if (!Array.isArray(p.edge) || p.edge.length < 3 || p.edge.length > 24)
        throw new Error(`${who}: "${w}.edge" é o contorno do vidro, de 3 a 24 pontos [lado, altura].`);
      const L = p.edge.map((q) => [num(q?.[0], w + '.edge'), num(q?.[1], w + '.edge')] as [number, number]);
      if (!inside(L, [z, y]))
        throw new Error(`${who}: o eixo da mira (lado ${z}, altura ${y}) passa fora do vidro "${w}": o olho veria a armação.`);
      const giros = L.map(([a, b], i) => {
        const [c, d] = L[(i + 1) % L.length],
          [e, f] = L[(i + 2) % L.length];
        return Math.sign((c - a) * (f - d) - (d - b) * (e - c));
      });
      if (giros.includes(1) && giros.includes(-1)) throw new Error(`${who}: o contorno de "${w}" não pode ter reentrância.`);
      return { x: x * mm, borda: L.map(([a, b]) => [(a - z) * mm, (b - y) * mm]) };
    },
    vidro = pane(o.glass, 'glass'),
    frente = pane(o.front, 'front');
  if (tipo !== 'ferro' && !vidro) throw new Error(`${who}: diga onde fica o vidro de trás em "glass": { x, edge }.`);
  if (vidro && frente && frente.x <= vidro.x) throw new Error(`${who}: o vidro da frente fica mais perto da boca do cano que o de trás.`);
  const out: Sight = { tipo, y: y * mm, z: z * mm, olho: num(o.eye, 'eye', 110) * mm, vidro, frente };
  if (tipo === 'ferro') {
    out.alca = num(o.rear, 'rear') * mm;
    out.massa = num(o.post, 'post') * mm;
    if (out.massa <= out.alca) throw new Error(`${who}: a massa fica mais perto da boca do cano que a alça.`);
  } else {
    const r = o.reticle ?? {};
    for (const k of Object.keys(r)) if (!INNER.includes(k)) throw new Error(`${who}: não existe "reticle.${k}".${nearest(k, INNER)}`);
    const desenho = r.draw ?? ({ holo: 'anel', ponto: 'ponto', luneta: 'mil' } as const)[tipo];
    if (!(desenho in RETICLES))
      throw new Error(`${who}: o desenho "${desenho}" não existe.${nearest(String(desenho), Object.keys(RETICLES))}`);
    const c = cor(r.color, 'reticle.color', '#ff2a18');
    out.reticulo = {
      desenho,
      abre: num(r.open, 'reticle.open', tipo === 'ponto' ? 0.14 : 1.5),
      fora: num(r.size, 'reticle.size', tipo === 'ponto' ? 1 : 5) * mm,
      cor: c,
      beira: cor(r.rim, 'reticle.rim', c),
      forca: num(r.power, 'reticle.power', 3),
    };
    if (out.reticulo.abre <= 0 || out.reticulo.abre > 12) throw new Error(`${who}: "reticle.open" vai de 0 a 12 graus.`);
    out.pelicula = [cor(o.film?.[0], 'film', '#ff9a3a'), cor(o.film?.[1], 'film', '#5a7bff')];
    if (o.skin && !SKINS.includes(o.skin)) throw new Error(`${who}: a pele "${o.skin}" não existe.${nearest(String(o.skin), [...SKINS])}`);
    if (o.skin) out.pele = o.skin;
  }
  if (tipo === 'luneta') out.aumento = num(o.zoom, 'zoom', 4);
  if (o.dots)
    out.pontos = o.dots.map(([a, b, c, r, k]) => ({
      em: [num(a, 'dots') * mm, num(b, 'dots') * mm, num(c, 'dots') * mm],
      raio: num(r, 'dots') * mm,
      cor: cor(k, 'dots', '#6dff6a'),
    }));
  if (o.hide?.length) out.some = o.hide.map(String);
  // centésimo de milímetro já é mais fino que a malha; o que não foi dito some
  return JSON.parse(JSON.stringify(out, (_, v) => (typeof v === 'number' ? +v.toFixed(6) : v)));
}
