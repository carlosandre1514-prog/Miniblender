/** Controles com nome, faixa e rótulo: a mesma lista desenha a tela, explica ao Claude e confere o que foi pedido. */
export type Value = number | string;
export type Values = Record<string, Value>;
export interface Ctl {
  k: string;
  label: string;
  def: Value;
  min?: number;
  max?: number;
  step?: number;
  /** escolha entre nomes: [valor, rótulo] */ options?: [string, string][];
  /** cor em hexadecimal */ color?: boolean;
  unit?: string;
  hint?: string;
  /** seção em que aparece na tela */ group?: string;
}
/** lê os controles já com o padrão de cada um */
export class Reader {
  private v: Values;
  private c: Ctl[];
  constructor(ctl: Ctl[], v: Values) {
    this.c = ctl;
    this.v = v;
  }
  private find(k: string): Ctl {
    const c = this.c.find((q) => q.k === k);
    if (!c) throw new Error(`Controle "${k}" não existe.`);
    return c;
  }
  n(k: string): number {
    const c = this.find(k),
      v = Number(this.v[k] ?? c.def);
    return Number.isFinite(v) ? Math.min(c.max ?? Infinity, Math.max(c.min ?? -Infinity, v)) : Number(c.def);
  }
  s(k: string): string {
    const c = this.find(k),
      v = String(this.v[k] ?? c.def);
    return c.options && !c.options.some((o) => o[0] === v) ? String(c.def) : v;
  }
}
export const num = (k: string, label: string, def: number, min: number, max: number, step = 0.01, unit?: string, hint?: string): Ctl => ({
  k,
  label,
  def,
  min,
  max,
  step,
  unit,
  hint,
});
export const pick = (k: string, label: string, options: Record<string, string>, def = Object.keys(options)[0], hint?: string): Ctl => ({
  k,
  label,
  def,
  options: Object.entries(options),
  hint,
});
export const hue = (k: string, label: string, def: string, hint?: string): Ctl => ({ k, label, def, color: true, hint });

/** sem acento, sem maiúscula, sem pontuação: para comparar nomes escritos por gente */
export const plain = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[^a-z0-9]/gi, '')
    .toLowerCase();
/** final de uma mensagem de erro: o nome parecido, ou todos os que existem */
export const nearest = (k: string, all: string[]): string => {
  const q = plain(k),
    hit = all.find((a) => plain(a) === q) ?? (q.length > 3 ? all.find((a) => plain(a).startsWith(q.slice(0, 4))) : undefined);
  return hit ? ` Você quis dizer "${hit}"?` : ` Opções: ${all.join(', ')}.`;
};
/** valor pronto para guardar: nome vira opção, número entra na faixa, cor vira #rrggbb; o que não serve explica por quê */
export function value(c: Ctl, v: any, who: string): Value {
  if (c.options) {
    const s = String(v),
      o = c.options.find((q) => q[0] === s) ?? c.options.find((q) => plain(q[1]) === plain(s) || plain(q[0]) === plain(s));
    if (!o)
      throw new Error(
        `${who}: "${s}" não serve para "${c.k}".${nearest(
          s,
          c.options.map((q) => q[0]),
        )}`,
      );
    return o[0];
  }
  if (c.color) {
    const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(v).trim());
    if (!m) throw new Error(`${who}: "${c.k}" é uma cor como "#ff8a2a"; veio ${JSON.stringify(v)}.`);
    const h = m[1].toLowerCase();
    return '#' + (h.length === 3 ? [...h].map((x) => x + x).join('') : h);
  }
  const n = Number(v);
  if (v === '' || v === null || typeof v === 'boolean' || !Number.isFinite(n))
    throw new Error(`${who}: "${c.k}" precisa ser um número; veio ${JSON.stringify(v)}.`);
  return Math.min(c.max ?? Infinity, Math.max(c.min ?? -Infinity, n));
}
/** lista de nomes: aceita texto com vírgulas, nomes ou as próprias peças da receita; vazia vira nada */
export const names = (v: any, who: string): string[] | undefined => {
  if (v === undefined || v === null || v === '') return undefined;
  const L = (Array.isArray(v) ? v : String(v?.name ?? v).split(',')).map((x) => String(x?.name ?? x).trim()).filter(Boolean);
  if (L.length > 400) throw new Error(`${who}: lista longa demais.`);
  return L.length ? [...new Set(L)] : undefined;
};
/** o mesmo acontecimento, escrito com ou sem acento, maiúscula ou traço */
export const hears = (L: string[] | undefined, ev: string): boolean => !!L && L.some((q) => plain(q) === plain(ev));
