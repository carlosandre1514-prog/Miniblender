/** Palco: decide a cada instante que efeitos aparecem na janela e toca os sons nos sinais das animações. */
import { effect, signal } from '@preact/signals';
import { airborne, crossed, rings, sparks, steady, twin } from '../fx/cues.ts';
import { type Effect, duration, peakTime } from '../fx/engine.ts';
import type { Live } from '../fx/render.ts';
import type { Sound } from '../sound/engine.ts';
import { type Clip, poseAt } from './anim.ts';
import { hears } from './ctl.ts';
import type { Studio } from './studio.ts';

export interface Clock {
  t: number;
  on: boolean;
  speed: number;
}
/** respiro entre uma repetição e outra, quando o efeito aberto acontece uma vez só */
const GAP = 0.45;
/** quantos sons diferentes cada disparo reveza */
const turnsOf = (s: Sound) => Math.min(6, Math.max(1, Math.round(s.variacoes)));
const calm = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export class Show {
  /** relógio do efeito aberto na área de Efeitos */ clock = signal<Clock>({ t: 0, on: !calm(), speed: 1 });
  /** mostra só o efeito aberto */ solo = signal(false);
  /** toca os sons junto com as animações */ loud = signal(true);
  /** calculando os sons antes de começar */ waiting = signal(false);
  private s: Studio;
  private now = 0;
  private raf = 0;
  private last = 0;
  private count = 0;
  private turns = 0;
  /** a animação acabou, mas a fumaça ainda não */ private tail = 0;
  private spent = false;
  private fired: { ev: string; t0: number; n: number }[] = [];
  private seq = 0;
  constructor(s: Studio) {
    this.s = s;
  }
  /** acompanha o que muda no projeto, na área aberta e no relógio */
  watch() {
    effect(() => {
      const s = this.s;
      void [s.effects.value, s.area.value, s.fxOpen.value, this.solo.value, this.clock.value.on, s.playing.value === null];
      this.kick();
    });
  }
  private clip(): Clip | undefined {
    const p = this.s.playing.value;
    return p ? this.s.anims.value.find((c) => c.name === p.name) : undefined;
  }
  open(): Effect | undefined {
    return this.s.effects.value.find((e) => e.nome === this.s.fxOpen.value);
  }
  /** duração de uma volta do efeito aberto, com o respiro */
  length(e = this.open()): number {
    return e ? duration(e) + (e.continuo ? 0 : GAP) : 0;
  }
  /** precisa continuar desenhando? */
  private wants(): boolean {
    if (this.s.playing.value?.on || this.tail || this.fired.length) return true;
    if (this.s.area.value !== 'efeitos' || !this.clock.value.on || this.s.playing.value) return false;
    const e = this.open();
    return (!!e && !e.oculto) || (!this.solo.value && this.s.effects.value.some((q) => q.continuo && !q.oculto));
  }
  /** desenha o que vale agora e, se algo corre, continua */
  kick() {
    if (this.raf) return;
    if (this.wants() && typeof requestAnimationFrame !== 'undefined') {
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.step);
    } else this.draw(false);
  }
  private step = (t: number) => {
    const dt = Math.max(0, Math.min(100, t - this.last)) / 1000;
    this.last = t;
    // raf fica ocupado até o fim: o relógio que anda aqui dentro não pode abrir um segundo laço
    this.advance(dt);
    const more = this.wants();
    this.draw(more);
    this.raf = more ? requestAnimationFrame(this.step) : 0;
  };
  private advance(dt: number) {
    const s = this.s,
      p = s.playing.value,
      c = this.clip();
    if (p && c && p.on) {
      const d = dt * p.speed;
      this.now += d;
      let t = p.t + d;
      const wrap = !!c.loop && t >= c.seconds,
        end = !c.loop && t >= c.seconds;
      if (wrap) {
        this.turns += Math.floor(t / c.seconds);
        t %= c.seconds;
      }
      for (const ev of crossed(c, p.t, end ? c.seconds : t, wrap)) this.ring(ev);
      if (end) this.tail = c.seconds;
      s.playing.value = { ...p, t: end ? c.seconds : t, on: !end };
      s.view?.setPose(poseAt(c, end ? c.seconds : t));
      return;
    }
    const k = this.clock.value;
    this.now += dt * (p ? p.speed : k.speed);
    if (this.tail) {
      this.tail += dt * (p?.speed ?? 1);
      if (!c || !airborne(c, this.tail, s.effects.value).length) {
        this.tail = 0;
        this.spent = true;
      }
    }
    this.fired = this.fired.filter((f) => sparks(f.ev, s.effects.value).some((e) => this.now - f.t0 < duration(e)));
    if (!p && k.on && s.area.value === 'efeitos') {
      const L = this.length();
      this.clock.value = { ...k, t: L ? (k.t + dt * k.speed) % L : 0 };
    }
  }
  /** efeitos que valem agora, cada um no seu instante */
  list(): Live[] {
    const s = this.s,
      fx = s.effects.value,
      p = s.playing.value,
      c = this.clip(),
      shot = this.fired.flatMap((f) =>
        sparks(f.ev, fx)
          .map((e) => ({ e: twin(e, f.n % 24), t: this.now - f.t0 }))
          .filter((l) => l.t <= duration(l.e)),
      );
    if (s.area.value === 'efeitos' && !p) {
      const e = this.open(),
        on = e && !e.oculto && this.clock.value.t <= duration(e) + 1e-6 ? [{ e, t: this.clock.value.t }] : [];
      return [...(this.solo.value ? [] : steady(fx, this.now).filter((l) => l.e !== e)), ...on, ...shot];
    }
    const run = !!p || shot.length > 0;
    return [
      ...steady(fx, run ? this.now : undefined),
      ...(c && p && !this.spent ? airborne(c, this.tail || p.t, fx, this.turns) : []),
      ...shot,
    ];
  }
  private draw(running: boolean) {
    this.s.view?.setFx(this.list(), running);
  }
  /** instantes do efeito que mostram até onde ele vai */
  static span(e: Effect, n = 8): Live[] {
    const d = duration(e),
      k = peakTime(e);
    return [{ e, t: k }, ...Array.from({ length: n }, (_, i) => ({ e, t: (d * (i + 0.5)) / n }))];
  }
  /** aproxima ou afasta a câmera para caber o modelo e o efeito aberto */
  fit() {
    const e = this.open();
    this.s.view?.focus(undefined, { hug: e ? Show.span(e) : undefined });
  }

  /* ---------- animação ---------- */
  /** toca uma animação com os efeitos e os sons dela */
  async play(name: string, o: { from?: number; speed?: number } = {}) {
    const s = this.s,
      c = s.anims.value.find((q) => q.name === name);
    if (!c) return;
    const me = ++this.seq,
      p = s.playing.value,
      keep = p?.name === name && p.t < c.seconds - 1e-3 ? p.t : 0,
      t = o.from ?? keep,
      go = (on: boolean) => (s.playing.value = { name, t, on, speed: o.speed ?? p?.speed ?? 1 }),
      need = this.loud.value ? [...new Set((c.cues ?? []).flatMap(([, ev]) => rings(ev, s.effects.value, s.sounds.value)))] : [];
    this.tail = 0;
    this.spent = false;
    if (p?.name !== name || !t) this.turns = 0;
    if (need.length) {
      s.booth.unlock();
      const miss = need.filter((q) => !s.booth.ready(q));
      if (miss.length) {
        // o primeiro tiro mudo pareceria defeito: espera os sons, mas não para sempre
        go(false);
        this.waiting.value = true;
        await Promise.race([Promise.allSettled(miss.map((q) => s.booth.take(q))), new Promise((ok) => setTimeout(ok, 6000))]);
        if (me === this.seq) this.waiting.value = false;
        if (me !== this.seq) return;
      }
      void this.warm(need);
    }
    go(true);
    // um sinal no instante zero também conta
    if (!t && typeof requestAnimationFrame !== 'undefined') for (const [at, ev] of c.cues ?? []) if (at <= 0) this.ring(ev);
    this.kick();
  }
  /** calcula as outras variações sem pressa, uma por vez */
  private async warm(L: Sound[]) {
    for (let v = 1; v < 6; v++) for (const q of L) if (v < turnsOf(q)) await this.s.booth.take(q, v).catch(() => {});
  }
  seek(t: number, on = false) {
    const s = this.s,
      p = s.playing.value,
      c = this.clip();
    if (!p || !c) return;
    this.seq++;
    this.waiting.value = false;
    this.tail = 0;
    this.spent = false;
    s.playing.value = { ...p, t: Math.min(Math.max(0, t), c.seconds), on };
    s.view?.setPose(poseAt(c, s.playing.value.t));
    if (!this.raf) this.kick();
  }
  rest() {
    this.seq++;
    this.waiting.value = false;
    this.tail = 0;
    this.fired = [];
    this.s.playing.value = null;
    this.s.view?.setPose(null);
    this.kick();
  }

  /* ---------- acontecimentos ---------- */
  /** toca os sons que esperam por este acontecimento */
  private ring(ev: string) {
    if (!this.loud.value) return;
    const s = this.s,
      n = this.count++,
      at = performance.now();
    for (const q of rings(ev, s.effects.value, s.sounds.value)) {
      const v = n % turnsOf(q),
        t = s.booth.ready(q, v) ?? s.booth.ready(q);
      if (t) s.booth.sing(t);
      else
        void s.booth.take(q).then(
          (x) => performance.now() - at < 400 && s.booth.sing(x),
          () => {},
        );
    }
  }
  /** faz um acontecimento valer agora, fora de qualquer animação */
  fire(ev: string) {
    if (this.loud.value) this.s.booth.unlock();
    this.fired.push({ ev, t0: this.now, n: this.count });
    if (this.fired.length > 40) this.fired.shift();
    this.ring(ev);
    this.kick();
  }
  /** testa um acontecimento na animação mais curta que o tem; sem animação, só ele */
  async test(ev: string) {
    const s = this.s,
      c = s.anims.value
        .filter((q) => q.cues?.some(([, n]) => hears([n], ev)))
        .sort((a, b) => +!!a.loop - +!!b.loop || a.seconds - b.seconds)[0];
    if (c) return this.play(c.name, { from: 0, speed: 1 });
    const L = this.loud.value ? rings(ev, s.effects.value, s.sounds.value) : [];
    if (L.length) {
      s.booth.unlock();
      this.waiting.value = true;
      await Promise.race([Promise.allSettled(L.map((q) => s.booth.take(q))), new Promise((ok) => setTimeout(ok, 6000))]);
      this.waiting.value = false;
      void this.warm(L);
    }
    this.fire(ev);
  }
}
