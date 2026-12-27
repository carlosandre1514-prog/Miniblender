/** O que cada acontecimento dispara, e o que está no ar em cada instante de uma animação. */
import type { Clip } from '../doc/anim.ts';
import { hears, plain } from '../doc/ctl.ts';
import type { Sound } from '../sound/engine.ts';
import { type Effect, duration, peakTime } from './engine.ts';
import type { Live } from './render.ts';

/** efeitos que um acontecimento acende; um efeito também acende os que esperam pelo nome dele */
export function sparks(ev: string, fx: Effect[]): Effect[] {
  const out: Effect[] = [],
    seen = new Set<string>(),
    todo = [ev];
  while (todo.length) {
    const k = todo.shift()!;
    for (const e of fx)
      if (!e.oculto && !e.continuo && !seen.has(e.nome) && hears(e.quando, k)) {
        seen.add(e.nome);
        out.push(e);
        todo.push(e.nome);
      }
  }
  return out;
}
/** sons que o acontecimento toca, contando os que esperam por um efeito aceso por ele */
export function rings(ev: string, fx: Effect[], sounds: Sound[]): Sound[] {
  const all = [ev, ...sparks(ev, fx).map((e) => e.nome)];
  return sounds.filter((s) => all.some((k) => hears(s.quando, k)));
}
const twins = new WeakMap<Effect, Map<number, Effect>>();
/** o mesmo efeito com outro acaso: dois tiros seguidos nunca saem iguais */
export function twin(e: Effect, n: number): Effect {
  if (!n) return e;
  let m = twins.get(e);
  if (!m) twins.set(e, (m = new Map()));
  let t = m.get(n);
  if (!t) {
    if (m.size > 32) m.clear();
    m.set(n, (t = { ...e, semente: (e.semente + n * 37) % 9973 }));
  }
  return t;
}
/** efeitos disparados por uma animação que ainda estão no ar no instante t; turns = voltas já completas, quando ela repete */
export function airborne(c: Clip, t: number, fx: Effect[], turns = 0): Live[] {
  const out: Live[] = [],
    Q = c.cues ?? [];
  Q.forEach(([at, ev], i) => {
    for (const e of sparks(ev, fx)) {
      const d = duration(e);
      for (let n = 0; n <= (c.loop ? turns : 0); n++) {
        const age = t - at + n * c.seconds;
        if (age > d) break;
        if (age >= 0) out.push({ e: twin(e, ((turns - n) * Q.length + i) % 24), t: age });
      }
    }
  });
  return out;
}
/** efeitos que nunca param. now = relógio correndo; sem ele, cada um parado no instante que melhor o mostra */
export const steady = (fx: Effect[], now?: number): Live[] =>
  fx.filter((e) => e.continuo && !e.oculto).map((e) => ({ e, t: now === undefined ? peakTime(e) : now % duration(e) }));
/** sinais marcados entre dois instantes de uma animação, na ordem; back = ela deu a volta no meio */
export function crossed(c: Clip, from: number, to: number, back = false): string[] {
  const Q = [...(c.cues ?? [])].sort((a, b) => a[0] - b[0]),
    pick = (a: number, b: number) => Q.filter(([t]) => t > a && t <= b).map((q) => q[1]);
  return back ? [...pick(from, c.seconds + 1e-6), ...pick(-1e-6, to)] : pick(from, to);
}
/** nomes de acontecimentos que o projeto conhece, sem repetir os escritos de outro jeito */
export function happenings(clips: Clip[], fx: Effect[], sounds: Sound[]): string[] {
  const seen = new Set<string>(),
    out: string[] = [],
    add = (n: string) => {
      const k = plain(n);
      if (k && !seen.has(k)) {
        seen.add(k);
        out.push(n);
      }
    };
  for (const c of clips) for (const [, n] of c.cues ?? []) add(n);
  for (const e of fx) e.quando?.forEach(add);
  for (const s of sounds) s.quando?.forEach(add);
  return out;
}
