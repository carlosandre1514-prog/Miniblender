/**
 * Armas longas e submetralhadoras: carregador curvo com cartuchos à vista e a montagem dos eixos,
 * soquetes, clipes e desmontagem numa chamada só. Medidas em milímetros, como no resto do kit.
 */
import type { V2, V3 } from '../kernel/math.ts';
import { type Mesh, join } from '../kernel/mesh.ts';
import type { Mat } from '../material/spec.ts';
import type { Gun, Move, Rel } from './gun.ts';
import { CALIBRES, type Calibre } from './municao.ts';

type Eixo = { n: string[]; x: number; y: number; z?: number };

export interface CargaOpts {
  /** centro da boca do carregador */ x: number;
  y: number;
  len: number;
  d: number;
  w: number;
  lean?: number;
  radius?: number;
  straight?: number;
  r?: number;
  ribs?: number[];
  bands?: number[];
  rib?: number;
  ribw?: number;
  span?: [number, number];
  rows?: [number, number];
  foot?: [number, number];
  taper?: number;
  steps?: number;
  sec?: V2[];
  lines?: { p: V2[]; w?: number; h?: number; flat?: number }[];
  cal: Calibre;
  /** cartuchos à vista na boca */ n?: number;
  /** uma coluna só */ simples?: boolean;
  /** distância do culote ao fundo da caixa */ folga?: number;
  look?: Mat;
  baseLook?: Mat;
  /** malhas a mais no corpo: engates, ressaltos */ soma?: Mesh[];
  /** malhas a mais na base */ somaBase?: Mesh[];
  /** peças já criadas que andam com o carregador */ junto?: string[];
  /** sai girando para a frente, como no AK: graus */ gira?: number;
}

/** carregador de caixa, reto ou curvo, com lábios, cartuchos e eixo_carregador */
export function carga(g: Gun, o: CargaOpts) {
  const c = CALIBRES[o.cal],
    m = g.mag(o),
    h = o.w / 2,
    zz = o.simples ? 0 : Math.max(0, h - 1.2 - c.b),
    passo = o.simples ? c.b * 2.04 : Math.sqrt(Math.max(c.b * c.b, 4 * c.b * c.b - 4 * zz * zz)) * 1.03,
    ang = (s: number) => {
      const p = m.at(s, 0),
        q = m.at(s, 1);
      return (Math.atan2(q[1] - p[1], q[0] - p[0]) * 180) / Math.PI;
    },
    S: Mesh[] = [],
    B: Mesh[] = [],
    u0 = -o.d / 2 + (o.folga ?? 2);
  for (let i = 0; i < (o.n ?? 2); i++) {
    const s = -c.b * 0.45 + i * passo,
      p = m.at(s, u0, i % 2 ? -zz : zz),
      { shell, bullet } = g.cartridge(o.cal, p[0], p[1], p[2], ang(s), 22);
    S.push(shell);
    B.push(bullet);
  }
  // lábios de chapa que seguram o primeiro cartucho
  const a = ang(0),
    top = c.b * 0.9,
    labio = (s: number) =>
      join([
        g.plate(
          [
            [-o.d / 2 + 1, -5],
            [-o.d / 2 + 1, top],
            [-o.d / 2 + c.l * 0.62, top],
            [-o.d / 2 + c.l * 0.8, -1],
            [-o.d / 2 + c.l * 0.8, -5],
          ],
          1.1,
          { r: 0.6, b: 0.3, z: s * (h - 0.9) },
        ),
        g.box(-o.d / 2 + 1.4, -o.d / 2 + c.l * 0.6, top - 1, top + 0.2, 2.2, { z: s * (h - 1.7), r: 0.4 }),
      ])
        .rotate(0, 0, a)
        .move(o.x, o.y, 0);
  g.part('Carregador', [m.body, g.both(labio), ...(o.soma ?? [])], o.look ?? g.metal());
  g.part('Base do carregador', [m.foot, ...(o.somaBase ?? [])], o.baseLook ?? o.look ?? g.metal());
  g.part('Estojos no carregador', S, g.brass());
  g.part('Balas no carregador', B, g.copper());
  g.joint('eixo_carregador', o.x, o.y, 0, [
    'Carregador',
    'Base do carregador',
    'Estojos no carregador',
    'Balas no carregador',
    ...(o.junto ?? []),
  ]);
  const t = ((o.lean ?? 0) * Math.PI) / 180,
    k = o.gira ?? 0,
    sai = (v: number, e: Rel = {}): Rel => ({ x: Math.sin(t) * v, y: -Math.cos(t) * v, ...e });
  return {
    at: m.at,
    sai,
    out: (k
      ? [sai(6, { rz: k * 0.6 }), sai(40, { rz: k }), sai(150, { rz: k }), sai(430, { rz: k * 1.6 })]
      : [sai(o.len * 0.14), sai(o.len * 0.6), sai(o.len * 1.3, { rz: 5 }), sai(430, { rz: 14 })]) as Rel[],
    seat: sai(5),
  };
}

export interface LongaOpts {
  /** ferrolho: peças, curso e o que o acompanha */ ferrolho: {
    n: string[];
    x?: number;
    curso: number;
    over?: number;
    lock?: boolean;
    com?: Record<string, Rel | Rel[]>;
    preso?: Record<string, Rel>;
    label?: string;
  };
  /** alavanca de armar separada, que só anda com a mão */ alavanca?: Eixo & { curso?: number; pose?: Rel };
  gatilho: Eixo & { rz?: number };
  mag?: { out: Rel[]; seat?: Rel };
  retem?: Eixo & { press: Rel };
  seletor?: Eixo & { stops: Rel[]; fire?: Rel; auto?: Rel };
  /** cápsula na câmara: calibre e x do culote */ capsula?: { cal: Calibre; x: number; at?: Rel; sai?: V3 };
  /** outros eixos: nome, posição, peças */ eixos?: [string, number, number, number, string[]][];
  /** coronha que dobra ou corre */ coronha?: Eixo & { fecha: Rel; nome?: string };
  boca: V2;
  mira: V2;
  ejecao: V3;
  trilho?: V2;
  mao: V2;
  mao2: V2;
  rate?: number;
  auto?: boolean;
  kick?: number;
  tilt?: Rel;
  /** desmontagem: passos [eixo, pose fora] na ordem em que as peças saem */ desmonta?: [string, Rel][];
}

const zero = (p: Rel): Rel => Object.fromEntries(Object.keys(p).map((k) => [k, 0])) as Rel;

/** desmontagem de campo genérica: cada eixo sai na ordem dada e volta na ordem inversa */
export function porPassos(g: Gun, passos: [string, Rel][]) {
  const T: Record<string, Move[]> = {},
    n = passos.length,
    d = 0.42,
    fim = 0.3 + n * d + 1.4,
    cues: [number, string][] = [];
  passos.forEach(([e, p], i) => {
    const a = 0.2 + i * d,
      b = fim + (n - 1 - i) * d,
      L = (T[e] ??= []),
      antes = L.length ? passos.slice(0, i).findLast(([x]) => x === e)![1] : undefined,
      z = antes ? { ...zero(p), ...antes } : zero(p);
    L.push([a, z], [a + 0.5, p], [b, p], [b + 0.5, z]);
    cues.push([a, i ? 'clique' : 'carregador_solta'], [b + 0.45, i ? 'clique' : 'carregador_trava']);
  });
  for (const k in T) T[k].sort((a, b) => a[0] - b[0]);
  g.anim('Desmontar', { seconds: fim + n * d + 0.5, cues: cues.sort((a, b) => a[0] - b[0]) as any }, T);
}

/** eixos, soquetes, clipes e desmontagem de uma arma longa */
export function longa(g: Gun, o: LongaOpts): void {
  const J = (n: string, e: Eixo) => g.joint(n, e.x, e.y, e.z ?? 0, e.n);
  for (const [n, x, y, z, l] of o.eixos ?? []) g.joint(n, x, y, z, l);
  g.joint('eixo_ferrolho', o.ferrolho.x ?? 0, 0, 0, o.ferrolho.n);
  if (o.alavanca) J('eixo_alavanca', o.alavanca);
  J('eixo_gatilho', o.gatilho);
  if (o.retem) J('eixo_retem', o.retem);
  if (o.seletor) J('eixo_seletor', o.seletor);
  if (o.coronha) J('eixo_coronha', o.coronha);
  if (o.capsula) {
    const c = CALIBRES[o.capsula.cal];
    g.part('Cápsula', g.cartridge(o.capsula.cal, o.capsula.x, 0).shell, g.brass());
    g.joint('eixo_capsula', o.capsula.x + c.l / 2, 0, 0, ['Cápsula']);
  }
  g.socket('soquete_boca', ...o.boca);
  g.socket('soquete_ejecao', ...o.ejecao);
  g.socket('soquete_mira', ...o.mira);
  if (o.trilho) g.socket('soquete_trilho', ...o.trilho);
  g.socket('soquete_mao_direita', ...o.mao);
  g.socket('soquete_mao_esquerda', ...o.mao2);
  const f = o.ferrolho;
  g.clips({
    mag: o.mag ? { joint: 'eixo_carregador', out: o.mag.out, seat: o.mag.seat } : undefined,
    bolt: {
      joint: 'eixo_ferrolho',
      travel: f.curso,
      over: f.over ?? 2,
      lock: f.lock,
      with: f.com,
      held: f.preso,
      hand: o.alavanca ? { eixo_alavanca: o.alavanca.pose ?? { x: -(o.alavanca.curso ?? f.curso) } } : undefined,
      label: f.label ?? 'Puxar o ferrolho',
    },
    trigger: { joint: 'eixo_gatilho', pull: { rz: o.gatilho.rz ?? -14 } },
    latch: o.retem ? { joint: 'eixo_retem', press: o.retem.press } : undefined,
    select: o.seletor ? { joint: 'eixo_seletor', fire: o.seletor.fire, auto: o.seletor.auto, stops: o.seletor.stops } : undefined,
    shell: o.capsula
      ? { joint: 'eixo_capsula', at: o.capsula.at ?? { x: -f.curso * 0.4, y: 3, z: 14 }, speed: o.capsula.sai ?? [-0.4, 1.5, 2.8] }
      : undefined,
    rate: o.rate ?? 700,
    auto: o.auto,
    kick: o.kick ?? 0.8,
    tilt: o.tilt ?? { rx: 28, rz: 9 },
  });
  if (o.coronha) {
    const p = o.coronha.fecha,
      z = zero(p);
    g.anim(
      o.coronha.nome ?? 'Dobrar a coronha',
      {
        seconds: 2.3,
        cues: [
          [0.08, 'clique'],
          [0.72, 'clique'],
          [2.1, 'clique'],
        ],
      },
      {
        eixo_coronha: [
          [0.05, z],
          [0.72, p],
          [1.45, p],
          [2.1, z],
        ],
      },
    );
  }
  if (o.desmonta) porPassos(g, o.desmonta);
}
