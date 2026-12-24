import index from '../recipes/index.json';

/** Modelos prontos: cada um é uma receita que o próprio Claude escreveu e refinou no estúdio. */
export interface Sample {
  id: string;
  name: string;
  note: string;
  thumb: string;
  load: () => Promise<string>;
}
const code = import.meta.glob('../recipes/*.js', { query: '?raw', import: 'default' }) as Record<string, () => Promise<string>>;
const pics = import.meta.glob('../recipes/*.webp', { query: '?url', import: 'default', eager: true }) as Record<string, string>;
export const GALLERY: Sample[] = (index as { id: string; name: string; note: string }[])
  .filter((g) => code[`../recipes/${g.id}.js`])
  .map((g) => ({ ...g, thumb: pics[`../recipes/${g.id}.webp`] ?? '', load: code[`../recipes/${g.id}.js`] }));
