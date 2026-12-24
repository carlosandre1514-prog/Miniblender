/** Conversa e atividade do Claude, na ordem em que aconteceram. */
import { signal } from '@preact/signals';
import type { ToolImage, ToolResult } from './tools.ts';

export interface Pic {
  url: string;
  label: string;
}
export type Entry =
  | { k: number; kind: 'pessoa'; text: string; pics: Pic[] }
  | { k: number; kind: 'claude'; text: string; live: boolean }
  | { k: number; kind: 'passo'; title: string; note: string; state: 'indo' | 'feito' | 'erro'; detail: string; pics: Pic[] }
  | { k: number; kind: 'aviso'; text: string };

export const log = signal<Entry[]>([]);
let n = 0;
type Bare<T> = T extends unknown ? Omit<T, 'k'> : never;

export function add(e: Bare<Entry>): number {
  const k = ++n;
  log.value = [...log.value, { ...e, k } as Entry].slice(-400);
  return k;
}
export function change(k: number, p: Partial<Entry>) {
  log.value = log.value.map((e) => (e.k === k ? ({ ...e, ...p } as Entry) : e));
}
export const drop = (k: number) => (log.value = log.value.filter((e) => e.k !== k));
export function clear() {
  for (const e of log.value) if ('pics' in e) e.pics.forEach((p) => URL.revokeObjectURL(p.url));
  log.value = [];
}
export const pics = (L: ToolImage[] = []): Pic[] => L.map((i) => ({ url: URL.createObjectURL(i.blob), label: i.label }));

/** registra uma ferramenta em andamento; done() fecha com o resultado */
export function addStep(title: string, note = '') {
  const k = add({ kind: 'passo', title, note, state: 'indo', detail: '', pics: [] });
  return {
    k,
    say: (t: string) => change(k, { note: t }),
    done: (r: ToolResult) => change(k, { state: r.isError ? 'erro' : 'feito', detail: r.text, pics: pics(r.images) }),
  };
}
