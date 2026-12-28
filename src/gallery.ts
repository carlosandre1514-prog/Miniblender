import modelos from '../recipes/index.json';
import armas from '../recipes/armas/index.json';
import criaturas from '../recipes/criaturas/index.json';

/** Modelos prontos: cada um é uma receita que o próprio Claude escreveu e refinou no estúdio. */
export interface Sample {
  id: string;
  name: string;
  /** categoria do catálogo */ tipo: string;
  note: string;
  thumb: string;
  load: () => Promise<string>;
}
type Row = { id: string; name: string; note: string; tipo?: string };
const code = import.meta.glob(['../recipes/*.js', '../recipes/armas/*.js', '../recipes/criaturas/*.js'], {
  query: '?raw',
  import: 'default',
}) as Record<string, () => Promise<string>>;
const pics = import.meta.glob(['../recipes/*.webp', '../recipes/armas/*.webp', '../recipes/criaturas/*.webp'], {
  query: '?url',
  import: 'default',
  eager: true,
}) as Record<string, string>;
const pick = (L: Row[], dir: string, tipo: string): Sample[] =>
  L.filter((g) => code[`${dir}/${g.id}.js`]).map((g) => ({
    ...g,
    tipo: g.tipo ?? tipo,
    thumb: pics[`${dir}/${g.id}.webp`] ?? '',
    load: code[`${dir}/${g.id}.js`],
  }));
/** só entram os terminados: o índice de cada pasta lista os que já foram conferidos */
export const GALLERY: Sample[] = [
  ...pick(armas as Row[], '../recipes/armas', 'Armas'),
  ...pick(criaturas as Row[], '../recipes/criaturas', 'Criaturas'),
  ...pick(modelos as Row[], '../recipes', 'Modelos'),
];
export const TIPOS = [...new Set(GALLERY.map((g) => g.tipo))];
