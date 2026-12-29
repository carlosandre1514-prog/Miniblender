import modelos from '../recipes/index.json';
import armas from '../recipes/armas/index.json';
import criaturas from '../recipes/criaturas/index.json';
import personagens from '../recipes/personagens/index.json';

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
/** personagem: receita grande, em várias partes numeradas numa pasta só dele; juntas, na ordem dos nomes, viram uma receita */
const partes = import.meta.glob('../recipes/personagens/*/*.js', { query: '?raw', import: 'default' }) as Record<
  string,
  () => Promise<string>
>;
const inteiro = (dir: string) => {
  const L = Object.keys(partes)
    .filter((k) => k.startsWith(dir + '/'))
    .sort();
  return L.length ? async () => (await Promise.all(L.map((k) => partes[k]()))).join('\n') : undefined;
};
const pics = import.meta.glob(
  ['../recipes/*.webp', '../recipes/armas/*.webp', '../recipes/criaturas/*.webp', '../recipes/personagens/*/*.webp'],
  {
    query: '?url',
    import: 'default',
    eager: true,
  },
) as Record<string, string>;
const pick = (L: Row[], dir: string, tipo: string): Sample[] =>
  L.flatMap((g) => {
    const load: Sample['load'] | undefined = `${dir}/${g.id}.js` in code ? code[`${dir}/${g.id}.js`] : inteiro(`${dir}/${g.id}`),
      thumb = pics[`${dir}/${g.id}.webp`] ?? pics[`${dir}/${g.id}/${g.id}.webp`] ?? '';
    return load ? [{ ...g, tipo: g.tipo ?? tipo, thumb, load }] : [];
  });
/** só entram os terminados: o índice de cada pasta lista os que já foram conferidos */
export const GALLERY: Sample[] = [
  ...pick(armas as Row[], '../recipes/armas', 'Armas'),
  ...pick(criaturas as Row[], '../recipes/criaturas', 'Criaturas'),
  ...pick(personagens as Row[], '../recipes/personagens', 'Personagens'),
  ...pick(modelos as Row[], '../recipes', 'Modelos'),
];
export const TIPOS = [...new Set(GALLERY.map((g) => g.tipo))];
