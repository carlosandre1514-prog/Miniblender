/** Efeitos e sons do projeto: o que vem da receita, o que foi feito ou mudado à mão e o que foi apagado. */
export interface Named {
  nome: string;
}
export interface Shelf<T extends Named> {
  /** vindos da receita; trocados a cada execução */ base: T[];
  /** feitos à mão, ou mudados por cima de um da receita com o mesmo nome */ own: T[];
  /** da receita, apagados à mão */ off: string[];
}
type Maybe<T extends Named> = Shelf<T> | undefined;
const EMPTY: Shelf<any> = { base: [], own: [], off: [] };
/** prateleira vazia não ocupa lugar no arquivo */
const tidy = <T extends Named>(s: Shelf<T>): Maybe<T> => (s.base.length || s.own.length ? s : undefined);

/** o que vale: os da receita, com as mudanças por cima, e depois os feitos à mão */
export function shelved<T extends Named>(s: Maybe<T>): T[] {
  if (!s) return [];
  const own = new Map(s.own.map((x) => [x.nome, x])),
    out: T[] = [];
  for (const b of s.base) {
    if (s.off.includes(b.nome)) continue;
    out.push(own.get(b.nome) ?? b);
    own.delete(b.nome);
  }
  return [...out, ...own.values()];
}
/** guarda um item; was = nome que ele tinha, quando mudou de nome */
export function putOn<T extends Named>(s: Maybe<T>, item: T, was = item.nome): Shelf<T> {
  const q = s ?? (EMPTY as Shelf<T>),
    i = q.own.findIndex((x) => x.nome === was),
    own = i < 0 ? [...q.own, item] : q.own.map((x, j) => (j === i ? item : x)),
    off = q.off.filter((x) => x !== item.nome);
  // o da receita que mudou de nome não pode voltar com o nome antigo
  if (was !== item.nome && q.base.some((b) => b.nome === was)) off.push(was);
  return { ...q, own, off };
}
export function takeOff<T extends Named>(s: Maybe<T>, nome: string): Maybe<T> {
  if (!s) return undefined;
  const own = s.own.filter((x) => x.nome !== nome),
    off = s.base.some((b) => b.nome === nome) && !s.off.includes(nome) ? [...s.off, nome] : s.off;
  return tidy({ ...s, own, off });
}
/** desfaz as mudanças manuais de um item da receita */
export const restored = <T extends Named>(s: Maybe<T>, nome: string): Maybe<T> =>
  s && tidy({ ...s, own: s.own.filter((x) => x.nome !== nome), off: s.off.filter((x) => x !== nome) });
/** a receita rodou de novo: troca o que veio dela e mantém o que foi feito à mão */
export function recast<T extends Named>(s: Maybe<T>, base: T[], fresh = false): Maybe<T> {
  const own = fresh ? [] : (s?.own ?? []),
    off = fresh ? [] : (s?.off ?? []).filter((n) => base.some((b) => b.nome === n));
  return tidy({ base, own, off });
}
/** de onde veio: da receita, da receita com mudanças, ou feito à mão */
export const origin = <T extends Named>(s: Maybe<T>, nome: string): 'receita' | 'mudado' | 'mao' => {
  const b = !!s?.base.some((x) => x.nome === nome),
    o = !!s?.own.some((x) => x.nome === nome);
  return b ? (o ? 'mudado' : 'receita') : 'mao';
};
/** nome livre: acrescenta um número quando já existe */
export function freeName(L: Named[], want: string): string {
  const s = new Set(L.map((x) => x.nome)),
    root = want.replace(/ \d+$/, '');
  let n = want,
    i = 2;
  while (s.has(n)) n = `${root} ${i++}`;
  return n;
}
