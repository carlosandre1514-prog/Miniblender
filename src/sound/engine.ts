/**
 * Motor de som: junta as camadas de um som, põe cada uma no lugar pedido e devolve estéreo a 48 mil amostras por segundo.
 * A mesma receita com a mesma semente dá sempre o mesmo som; outra variação muda só o acaso (dois tiros nunca são iguais).
 */
import { type Buf, RATE, clamp, compress, convolve, edges, filter, limit, loopable, peak, rng, samples, saturate, trim } from './dsp.ts';
import { HIT, STEP } from './floor.ts';
import { CASING, FLYBY, HANDLE, SHOT } from './guns.ts';
import { type Ctl, type Finish, type Kind, Reader, type Value } from './kind.ts';
import { PLACES, air, response } from './places.ts';
import { Track } from './sources.ts';
import { AMBIENT, BEAST, BODY, BOOM, ENERGY, ENGINE, FIRE, GRAIN, NOISE, SAMPLE, SCREEN, TONE } from './world.ts';

export { RATE } from './dsp.ts';
export const GROUPS: [string, Kind[]][] = [
  ['Armas', [SHOT, HANDLE, CASING, FLYBY]],
  ['Corpo e contato', [STEP, HIT]],
  ['Fogo e explosão', [BOOM, FIRE]],
  ['Energia e criaturas', [ENERGY, BEAST]],
  ['Mundo', [AMBIENT, ENGINE]],
  ['Tela do jogo', [SCREEN]],
  ['Blocos livres', [NOISE, TONE, BODY, GRAIN, SAMPLE]],
];
export const KINDS: Record<string, Kind> = Object.fromEntries(GROUPS.flatMap(([, l]) => l.map((k) => [k.id, k])));

/** uma camada: a fonte, os controles dela e como entra na mistura */
export interface Layer {
  /** qual fonte de som: disparo, passo, energia… */ fonte: string;
  /** 1 = volume natural */ volume?: number;
  /** segundos até começar */ atraso?: number;
  /** velocidade e altura: 2 = uma oitava acima */ tom?: number;
  /** −1 esquerda, 1 direita */ lado?: number;
  mudo?: boolean;
  /** chave da gravação importada */ dados?: string;
  [k: string]: Value | boolean | undefined;
}
export interface Sound {
  nome: string;
  camadas: Layer[];
  lugar: string;
  /** metros até quem ouve */ distancia: number;
  /** quanto o lugar responde */ eco: number;
  volume: number;
  tom: number;
  /** tonalidade, em dB */ graves: number;
  medios: number;
  agudos: number;
  semente: number;
  /** quantos arquivos diferentes exportar */ variacoes: number;
  /** repete sem emenda; vazio segue a fonte */ repete?: boolean;
  /** veio da receita e ninguém mexeu à mão */ receita?: boolean;
  nota?: string;
}
export interface Take {
  rate: number;
  ch: [Float32Array, Float32Array];
  loop: boolean;
}

/* ---------- controles comuns ---------- */
const C = (k: string, label: string, def: number, min: number, max: number, step: number, unit?: string, hint?: string): Ctl => ({
  k,
  label,
  def,
  min,
  max,
  step,
  unit,
  hint,
});
/** controles do som inteiro */
export const MASTER: Ctl[] = [
  { k: 'lugar', label: 'Lugar', def: 'seco', options: Object.entries(PLACES).map(([k, p]) => [k, p.name]) },
  C('distancia', 'Distância de quem ouve', 1.5, 0.3, 1500, 0.1, 'm', 'De longe os agudos somem e o eco cresce'),
  C('eco', 'Eco', 1, 0, 3, 0.01),
  C('volume', 'Volume', 1, 0, 2, 0.01),
  C('tom', 'Velocidade e altura', 1, 0.25, 4, 0.01),
  C('graves', 'Graves', 0, -18, 18, 0.5, 'dB'),
  C('medios', 'Médios', 0, -18, 18, 0.5, 'dB'),
  C('agudos', 'Agudos', 0, -18, 18, 0.5, 'dB'),
  C('semente', 'Semente', 1, 0, 9999, 1, undefined, 'Outro número, outro acaso'),
  C('variacoes', 'Variações para exportar', 1, 1, 16, 1),
];
/** controles que toda camada tem */
export const PART: Ctl[] = [
  C('volume', 'Volume', 1, 0, 3, 0.01),
  C('atraso', 'Atraso', 0, 0, 30, 0.001, 's'),
  C('tom', 'Velocidade e altura', 1, 0.25, 4, 0.01),
  C('lado', 'Lado', 0, -1, 1, 0.01, undefined, '−1 esquerda, 1 direita'),
];
const plain = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[^a-z0-9]/gi, '')
    .toLowerCase();
export const nearest = (k: string, all: string[]): string => {
  const q = plain(k),
    hit = all.find((a) => plain(a) === q) ?? (q.length > 3 ? all.find((a) => plain(a).startsWith(q.slice(0, 4))) : undefined);
  return hit ? ` Você quis dizer "${hit}"?` : ` Opções: ${all.join(', ')}.`;
};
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
  const n = Number(v);
  if (v === '' || v === null || typeof v === 'boolean' || !Number.isFinite(n))
    throw new Error(`${who}: "${c.k}" precisa ser um número; veio ${JSON.stringify(v)}.`);
  return clamp(n, c.min ?? -Infinity, c.max ?? Infinity);
}
/** confere uma camada: controle desconhecido vira erro com sugestão, número fora da faixa entra na faixa */
export function fixLayer(o: any, who: string): Layer {
  const id = String(o?.fonte ?? ''),
    K = KINDS[id] ?? Object.values(KINDS).find((k) => plain(k.id) === plain(id) || plain(k.name) === plain(id));
  if (!K) throw new Error(`${who}: a fonte de som "${id}" não existe.${nearest(id, Object.keys(KINDS))}`);
  const out: Layer = { fonte: K.id };
  for (const [k, v] of Object.entries(o)) {
    if (k === 'fonte' || v === undefined) continue;
    if (k === 'mudo') {
      if (v) out.mudo = true;
    } else if (k === 'dados') out.dados = String(v);
    else {
      const c = PART.find((q) => q.k === k) ?? K.ctl.find((q) => q.k === k);
      if (!c)
        throw new Error(
          `${who} (${K.id}): não existe o controle "${k}".${nearest(
            k,
            [...K.ctl, ...PART].map((q) => q.k),
          )}`,
        );
      out[k] = value(c, v, `${who} (${K.id})`);
    }
  }
  return out;
}
const FREE = new Set(['nome', 'repete', 'receita', 'nota', 'camadas', 'modelo']);
/** monta um som completo a partir do que foi pedido, por cima de uma base (um modelo pronto ou a versão anterior) */
export function makeSound(nome: string, o: any, base?: Sound): Sound {
  const who = `som "${nome}"`;
  if (!o || typeof o !== 'object') throw new Error(`${who}: descreva o som num objeto.`);
  const out: Sound = base
    ? { ...base, nome, camadas: base.camadas.map((c) => ({ ...c })) }
    : ({ nome, camadas: [], ...Object.fromEntries(MASTER.map((c) => [c.k, c.def])) } as any);
  const loose: Record<string, any> = {};
  for (const [k, v] of Object.entries(o)) {
    if (v === undefined || k === 'nome' || k === 'modelo') continue;
    const c = MASTER.find((q) => q.k === k);
    if (c) (out as any)[k] = value(c, v, who);
    else if (k === 'repete') out.repete = v === null ? undefined : !!v;
    else if (k === 'nota') out.nota = String(v).slice(0, 400);
    else if (k === 'receita') out.receita = !!v || undefined;
    else if (k === 'camadas') {
      if (!Array.isArray(v) || !v.length) throw new Error(`${who}: "camadas" é uma lista com pelo menos uma fonte.`);
      if (v.length > 24) throw new Error(`${who}: no máximo 24 camadas.`);
      out.camadas = v.map((l, i) => fixLayer(l, `${who}, camada ${i + 1}`));
    } else if (!FREE.has(k)) loose[k] = v;
  }
  // o que sobrou é da fonte: vale para o som de uma camada só, ou para a primeira camada de um modelo
  if (loose.fonte !== undefined) out.camadas = [fixLayer(loose, who)];
  else if (Object.keys(loose).length) {
    if (!out.camadas.length) throw new Error(`${who}: diga a "fonte" (${Object.keys(KINDS).join(', ')}) ou um "modelo" pronto.`);
    out.camadas[0] = fixLayer({ ...out.camadas[0], ...loose }, who);
  }
  if (!out.camadas.length) throw new Error(`${who}: diga a "fonte" (${Object.keys(KINDS).join(', ')}) ou um "modelo" pronto.`);
  return out;
}
export const reader = (l: Layer) => new Reader(KINDS[l.fonte].ctl, l as Record<string, Value>);
/** este som repete sem emenda? */
export const loops = (s: Sound): boolean => s.repete ?? s.camadas.some((l) => !l.mudo && !!KINDS[l.fonte]?.loop?.(reader(l)));

/* ---------- montagem ---------- */
/** encaixa m voltas de um ciclo exatamente em n amostras */
function tile(x: Buf, n: number): Buf {
  const p = x.length,
    m = Math.max(1, Math.round(n / p)),
    k = (m * p) / n,
    y = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const q = i * k,
      j = Math.floor(q),
      f = q - j,
      a = x[(j - 1 + p) % p],
      b = x[j % p],
      c = x[(j + 1) % p],
      d = x[(j + 2) % p];
    y[i] = b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
  }
  return y;
}
/** o que passa do fim do ciclo volta para o começo, como se ele já estivesse tocando antes */
function wrap(x: Buf, n: number): Buf {
  const y = new Float64Array(n);
  for (let i = 0; i < x.length; i++) y[i % n] += x[i];
  return y;
}
const speed = (x: Buf, k: number): Buf => {
  if (Math.abs(k - 1) < 1e-6) return x;
  // acelerar empurra agudos além do que o arquivo aguenta: corta antes
  if (k > 1) filter(filter(x, 'grave', (RATE * 0.46) / k, 0.6), 'grave', (RATE * 0.46) / k, 0.9);
  const n = Math.max(1, Math.floor(x.length / k)),
    y = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const p = i * k,
      j = Math.floor(p),
      f = p - j,
      a = x[Math.max(0, j - 1)],
      b = x[j] ?? 0,
      c = x[j + 1] ?? 0,
      d = x[j + 2] ?? 0;
    y[i] = b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
  }
  return y;
};
/** põe a camada no lugar: som direto pelo ar, mais a resposta do ambiente */
function placed(x: Buf, place: string, d: number, wet: number, n: number): [Buf, Buf] {
  const dry = air(x.slice(), d),
    h = wet > 0.001 ? response(place) : null;
  if (!h) return [dry, dry.slice()];
  // o som direto cai com a distância e o eco quase não: de perto quase só o direto, de longe quase só o eco
  const k = wet * clamp((d / 1.5) ** 0.7, 0.35, 45),
    [l, r] = convolve(dry, h[0], h[1]);
  const L = n ? wrap(l, n) : l,
    R = n ? wrap(r, n) : r;
  for (let i = 0; i < L.length; i++) {
    const v = dry[i] ?? 0;
    L[i] = L[i] * k + v;
    R[i] = R[i] * k + v;
  }
  return [L, R];
}
/** microfone e aparelho de gravação: satura o pico e traz a cauda para a frente */
function record(c: [Buf, Buf], f: Finish, loop: boolean): void {
  const p = peak(...c) || 1,
    d = f.drive ?? 0,
    k = (1 + d * 7) / p;
  for (const x of c) for (let i = 0; i < x.length; i++) x[i] *= k;
  if (d > 0) for (const x of c) saturate(x, 1, f.hard ?? 3);
  if (f.squash) {
    const o = { floor: 0.34, ratio: 1 + 2.4 * f.squash, attack: 0.007, release: 0.12 };
    if (loop) {
      // o compressor tem memória: roda uma volta antes para o ciclo fechar
      const two = c.map((x) => {
        const y = new Float64Array(x.length * 2);
        y.set(x);
        y.set(x, x.length);
        return y;
      });
      compress(two, o);
      two.forEach((y, i) => c[i].set(y.subarray(c[i].length)));
    } else compress(c, o);
  }
  const g = (f.level ?? 1) / (peak(...c) || 1);
  for (const x of c) for (let i = 0; i < x.length; i++) x[i] *= g;
}
const SEAM = 0.35;
/** toca o som inteiro na memória. samplesOf entrega as gravações importadas, em mono e a 48 mil por segundo */
export function render(s: Sound, variation = 0, samplesOf: (key: string) => ArrayLike<number> | undefined = () => undefined): Take {
  const on = s.camadas.filter((l) => !l.mudo),
    loop = loops(s) && on.length > 0;
  let turn = 0;
  if (loop) {
    // o ciclo que já fecha sozinho manda; sem ele, vale a camada contínua mais longa
    for (const l of on) {
      const K = KINDS[l.fonte],
        p = reader(l),
        c = K.cycle?.(p, Number(l.segundos ?? 0) || 3) ?? 0;
      if (c && !turn) turn = c / ((l.tom ?? 1) * s.tom);
    }
    if (!turn)
      for (const l of on) {
        const K = KINDS[l.fonte];
        if (K.loop?.(reader(l))) turn = Math.max(turn, reader(l).n('segundos'));
      }
  }
  const N = loop && turn ? samples(turn) : 0,
    out: [Buf, Buf] = [new Float64Array(N || 64), new Float64Array(N || 64)],
    solo = on.length === 1;
  on.forEach((l) => {
    const i = s.camadas.indexOf(l),
      K = KINDS[l.fonte],
      p = reader(l),
      r = rng(s.semente * 7919 + i * 104729 + variation * 1299709),
      T = new Track(1, r),
      k = (l.tom ?? 1) * s.tom,
      own = N && K.loop?.(p) ? (K.cycle?.(p, turn * k) ?? 0) : 0,
      free = N && !own && K.loop?.(p) ? turn * k + SEAM : 0,
      steps = N && !own && !free ? (K.cycle?.(p, turn * k) ?? 0) : 0,
      f: Finish =
        K.make(T, p, r, { distance: s.distancia, seconds: own || free || undefined, sample: l.dados ? samplesOf(l.dados) : undefined }) ??
        {};
    let x: Buf = T.done();
    if (f.low !== 0) filter(x, 'agudo', f.low ?? 28);
    let mine = 0;
    if (own || steps) {
      x = tile(wrap(x, samples(own || steps)), N);
      mine = N;
    } else if (free) {
      const z = new Float64Array(samples(free));
      z.set(x.subarray(0, z.length));
      x = tile(loopable(z, SEAM), N);
      mine = N;
    } else x = speed(x, k);
    const c = placed(x, s.lugar, s.distancia, s.eco * (f.wet ?? 1), mine);
    record(c, f, mine > 0);
    const at = samples(l.atraso ?? 0),
      vol = (l.volume ?? 1) * (solo ? 1 : 1),
      pan = l.lado ?? 0,
      g = [vol * Math.min(1, 1 - pan), vol * Math.min(1, 1 + pan)],
      need = at + c[0].length;
    if (!N && out[0].length < need)
      for (const j of [0, 1]) {
        const y = new Float64Array(Math.ceil(need * 1.1));
        y.set(out[j]);
        out[j] = y;
      }
    for (const j of [0, 1]) {
      const y = out[j],
        z = c[j],
        w = g[j];
      if (N) for (let q = 0; q < z.length; q++) y[(at + q) % N] += z[q] * w;
      else for (let q = 0; q < z.length; q++) y[at + q] += z[q] * w;
    }
  });
  const eq = (x: Buf) => {
    if (s.graves) filter(x, 'base', 160, 0.7, s.graves);
    if (s.medios) filter(x, 'sino', 1250, 0.6, s.medios);
    if (s.agudos) filter(x, 'topo', 5200, 0.7, s.agudos);
    return x;
  };
  let y: Buf[] = out;
  if (s.graves || s.medios || s.agudos)
    y = out.map((x) => {
      if (!N) return eq(x);
      const z = new Float64Array(N * 2);
      z.set(x);
      z.set(x, N);
      return eq(z).slice(N);
    });
  const top = peak(...y) || 1,
    // volume até 1 abaixa; acima de 1 aperta contra o teto
    g = (0.89 / top) * s.volume;
  for (const x of y) for (let i = 0; i < x.length; i++) x[i] *= g;
  if (s.volume > 1) limit(y, 0.89);
  if (!N) {
    y = trim(y, 0.0004 * Math.max(0.05, s.volume));
    edges(y);
  }
  return { rate: RATE, ch: [Float32Array.from(y[0]), Float32Array.from(y[1])], loop: N > 0 };
}
/** quanto o som deve durar, sem tocá-lo: para réguas e listas */
export const label = (s: Sound): string => s.camadas.map((l) => KINDS[l.fonte]?.name ?? l.fonte).join(' + ');
