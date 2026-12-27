/** O que cada ferramenta faz. O painel, o conector MCP e os testes chamam as mesmas funções. */
import { type M4, type V3, mmul, rotationEuler, scaling, translation, xf } from '../kernel/math.ts';
import { type RunInfo, Studio } from '../doc/studio.ts';
import { copies } from '../doc/copies.ts';
import type { Obj, ParamValue } from '../doc/types.ts';
import { labelOf } from '../material/shader.ts';
import type { MatSpec } from '../material/spec.ts';
import type { Mode } from '../render/stage.ts';
import { type ShotView, View } from '../render/view.ts';
import type { Report } from '../runtime/api.ts';
import type { Packed } from '../runtime/pack.ts';
import type { Format } from '../io/export.ts';
import raw from './tools.json';
import { poseAt } from '../doc/anim.ts';
import { type ToolSpec, check, toolDefs } from './defs.mjs';
import { guide } from './guide.ts';
import { sheet, toBlob } from './sheet.ts';

export interface ToolImage {
  blob: Blob;
  label: string;
}
export interface ToolFile {
  name: string;
  data: Uint8Array;
  type: string;
}
export interface ToolResult {
  text: string;
  images?: ToolImage[];
  files?: ToolFile[];
  isError?: boolean;
}
export interface ToolOpts {
  signal?: AbortSignal;
  /** acompanhamento em poucas palavras */
  onStep?: (s: string) => void;
  /** sem imagens, para quem não consegue recebê-las */
  blind?: boolean;
}
type Args = Record<string, any>;
type Run = (s: Studio, a: Args, o: ToolOpts) => Promise<ToolResult>;

export const TOOLS: ToolSpec[] = toolDefs(raw as any[], 'mcp');
export const toolTitle = (name: string) => TOOLS.find((t) => t.name === name)?.title ?? name;

/* ---------- vistas ---------- */
const VIEWS: Record<string, { az: number; el: number; fov: number }> = {
  frente: { az: 0, el: 3, fov: 14 },
  tras: { az: 180, el: 3, fov: 14 },
  direita: { az: 90, el: 3, fov: 14 },
  esquerda: { az: -90, el: 3, fov: 14 },
  topo: { az: 0, el: 89, fov: 14 },
  baixo: { az: 0, el: -60, fov: 20 },
  '3/4': { az: 35, el: 18, fov: 26 },
  '3/4 tras': { az: 215, el: 18, fov: 26 },
};
export const FOUR = ['camera', 'frente', 'direita', '3/4 tras'];
export interface Look {
  vistas?: (string | { az: number; el: number; fov?: number; dist?: number; alvo?: V3; recorte?: [number, number, number, number] })[];
  foco?: string[];
  so?: string[];
  zoom?: number;
  modo?: Mode;
  tamanho?: 'pequeno' | 'medio' | 'grande';
  /** animação a mostrar, e em que segundos */ animacao?: string;
  tempos?: number[];
  /** só a forma, com cores chapadas, sem esperar as texturas */ rapido?: boolean;
}
const known = (s: Studio, L: string[] | undefined, what: string) => {
  const ids = s.objs.value.map((o) => o.id);
  for (const n of L ?? [])
    if (!ids.includes(n)) throw new Error(`${what}: a peça "${n}" não existe. Peças: ${ids.join(', ') || '(nenhuma)'}.`);
};
/** quadro de cada vista e colunas da prancha, conforme o formato do objeto */
function tiles(v: View, views: ShotView[], ids: string[] | undefined, size: string) {
  const P = v.points(ids);
  let w = 0,
    h = 0;
  const lo = [Infinity, Infinity, Infinity],
    hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i++) {
    lo[i % 3] = Math.min(lo[i % 3], P[i]);
    hi[i % 3] = Math.max(hi[i % 3], P[i]);
  }
  if (P.length) {
    w = Math.max(hi[0] - lo[0], hi[2] - lo[2]);
    h = hi[1] - lo[1];
  }
  const n = views.length,
    tall = h > w * 1.7,
    long = w > h * 2.4,
    c = views[0]?.crop,
    asp = c ? (c[2] - c[0]) / (c[3] - c[1]) : tall ? 0.6 : long ? 1.7 : 4 / 3,
    cols = n === 1 ? 1 : tall ? Math.min(n, 4) : n <= 4 ? 2 : 3,
    rows = Math.ceil(n / cols),
    max = size === 'pequeno' ? 900 : size === 'grande' ? 1560 : n === 1 ? 1100 : 1440;
  let tw = max / cols,
    th = tw / asp;
  if (th * rows > max) {
    th = max / rows;
    tw = th * asp;
  }
  return { w: Math.round(tw), h: Math.round(th), cols };
}
/** renderiza e monta uma prancha com legenda */
export async function look(s: Studio, o: Look = {}, onStep?: (t: string) => void): Promise<ToolImage> {
  const v = s.view;
  if (!v) throw new Error('A janela 3D ainda não abriu.');
  if (!s.objs.value.some((q) => q.mesh && !q.hidden)) throw new Error('A cena está vazia: escreva uma receita primeiro.');
  known(s, o.foco, 'foco');
  known(s, o.so, 'so');
  const clip = o.animacao ? s.anims.value.find((c) => c.name.toLowerCase() === o.animacao!.toLowerCase()) : undefined;
  if (o.animacao && !clip)
    throw new Error(`A animação "${o.animacao}" não existe. Há: ${s.anims.value.map((c) => c.name).join(', ') || '(nenhuma)'}.`);
  const cam = (s.doc.value.cam ?? {}) as any,
    margin = 1.1 / (o.zoom ?? 1),
    close = !!(o.foco || o.so),
    labels: string[] = [],
    views = (o.vistas?.length ? o.vistas : clip ? ['camera'] : FOUR).map((q): ShotView => {
      const base = { only: o.so, focus: o.foco, margin };
      if (typeof q !== 'string') {
        labels.push(`az ${Math.round(q.az)}, el ${Math.round(q.el)}`);
        return { ...base, az: q.az, el: q.el, fov: q.fov ?? 26, dist: q.dist, target: q.alvo, crop: q.recorte };
      }
      labels.push(q);
      if (q === 'atual') {
        const c = v.cam.state;
        return { ...base, az: c.az, el: c.el, fov: c.fov, ...(close ? {} : { dist: c.dist / (o.zoom ?? 1), target: c.target }) };
      }
      if (q === 'camera') {
        const own = close || o.zoom ? {} : { dist: cam.dist, target: cam.target };
        return { ...base, ...s.angle(), ...own, margin: margin * (close ? 1 : (cam.fit ?? 1)) };
      }
      return { ...base, ...VIEWS[q] };
    });
  if (clip) {
    // uma vista por instante, para ler o movimento em sequência
    const T = o.tempos?.length ? o.tempos : [0, 0.2, 0.4, 0.6, 0.8, 1].map((k) => +(k * clip.seconds).toFixed(2)),
      w0 = views[0];
    views.length = labels.length = 0;
    for (const t of T.slice(0, 12)) {
      views.push({ ...w0, margin: (w0.margin ?? 1.1) * (o.foco || o.zoom ? 1 : 1.12), pose: poseAt(clip, t) });
      labels.push(`${clip.name} ${t} s`);
    }
  }
  const t = tiles(v, views, o.foco ?? o.so, o.tamanho ?? 'medio');
  if (o.rapido) await v.shape();
  else {
    onStep?.('Terminando as texturas');
    await s.settle();
  }
  const shots = await v.shots(
    views,
    { w: t.w, h: t.h, samples: o.tamanho === 'grande' ? 96 : 64, ms: o.tamanho === 'grande' ? 7000 : 2600, mode: o.modo, env: s.env.value },
    (i, n) => onStep?.(`Vista ${i} de ${n}`),
  );
  const c = sheet(shots, labels, { cols: t.cols });
  return { blob: await toBlob(c, 'image/jpeg', 0.9), label: labels.join(', ') };
}

/* ---------- relatórios ---------- */
const n3 = (x: number) => String(+x.toFixed(Math.abs(x) < 0.1 ? 4 : 3));
const dims = (v: readonly number[]) => v.map(n3).join('×');
const vec = (v: readonly number[]) => `[${v.map(n3).join(', ')}]`;
const count = (n: number) => (n >= 1e6 ? `${+(n / 1e6).toFixed(2)} mi` : n >= 1e4 ? `${Math.round(n / 1000)} mil` : String(n));
const matName = (m: MatSpec) => m.name ?? m.layers.map(labelOf).join(' + ');
const root = (id: string) => id.replace(/[\s_-]*\d+$/, '');
function params(s: Studio) {
  const d = s.doc.value;
  return d.defs.map((p) => {
    const v = d.params[p.name] ?? p.value,
      r = p.kind === 'number' ? ` (${p.min}..${p.max})` : p.options ? ` (${p.options.join('|')})` : '';
    return `${p.name}=${v}${r}`;
  });
}
/** peças do mesmo tipo (Perna 1, Perna 2…) numa linha só */
function pieces(R: Report[]) {
  const by = new Map<string, Report[]>(),
    out: string[] = [];
  for (const r of R) {
    const k = `${root(r.id)}|${r.tris}`;
    by.get(k)?.push(r) ?? by.set(k, [r]);
  }
  for (const L of by.values()) {
    const r = L[0],
      many = L.length > 1 ? `${root(r.id)} (${L.length} peças)` : r.id,
      g = r.groups.filter(Boolean),
      extra = [
        r.copies > 1 && `${r.copies} cópias`,
        r.parts > 1 && `${r.parts} partes`,
        !r.closed && 'aberta',
        g.length > 1 && `grupos ${g.join(', ')}`,
      ];
    out.push(
      `- ${many} · ${dims(r.size)} m · y ${n3(r.min[1])}..${n3(r.max[1])} · ${count(r.tris * r.copies)} tri${extra
        .filter(Boolean)
        .map((e) => ' · ' + e)
        .join('')}`,
    );
  }
  return out;
}
function tell(s: Studio, r: RunInfo, head: string): string {
  if (!r.ok) return `Erro${r.line ? ` na linha ${r.line}` : ''}: ${r.error}\n${r.line ? near(s.tried, r.line) : ''}A cena não mudou.`;
  const R = r.report,
    L = [head],
    tris = R.reduce((a, q) => a + q.tris * q.copies, 0);
  if (R.length) {
    const lo = [0, 1, 2].map((k) => Math.min(...R.map((q) => q.min[k]))),
      hi = [0, 1, 2].map((k) => Math.max(...R.map((q) => q.max[k])));
    L[0] += ` ${R.length} peça${R.length > 1 ? 's' : ''}, ${count(tris)} triângulos, ${dims(hi.map((h, k) => h - lo[k]))} m, ${(r.ms / 1000).toFixed(1)} s.`;
    const P = pieces(R);
    L.push(...P.slice(0, 60));
    if (P.length > 60) L.push(`… e mais ${P.length - 60} linhas de peças`);
  } else L[0] += ' Nenhuma peça visível.';
  const warn = R.flatMap((q) => q.warn.map((w) => `- ${q.id}: ${w}`));
  if (warn.length) L.push(`Avisos:\n${warn.slice(0, 24).join('\n')}${warn.length > 24 ? `\n… e mais ${warn.length - 24}` : ''}`);
  const hard = [...new Set(R.filter((q) => q.hard > 0.25).map((q) => root(q.id)))];
  if (hard.length)
    L.push(
      `Quinas vivas, sem chanfro: ${hard.slice(0, 12).join(', ')}${hard.length > 12 ? '…' : ''}. Se não for de propósito, use .bevel().`,
    );
  if (tris > 3e6) L.push('Muito pesado para celular: reduza segmentos ou use instances.');
  if (s.doc.value.defs.length) L.push(`Controles: ${params(s).join(' · ')}`);
  if (s.anims.value.length) L.push(`Animações: ${s.anims.value.map((c) => c.name).join(', ')}`);
  if (r.logs.length) L.push(`log():\n${r.logs.slice(0, 60).join('\n')}`);
  return L.join('\n');
}
/** trecho do código em volta de uma linha */
function near(code: string, line: number) {
  const L = code.split('\n'),
    a = Math.max(1, line - 2),
    b = Math.min(L.length, line + 2);
  return (
    Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => `${a + i === line ? '>' : ' '} ${a + i} ${L[a + i - 1]}`).join('\n') + '\n'
  );
}
const matrix = (o: Obj): M4 => mmul(translation(o.at), mmul(rotationEuler(o.rot), scaling(o.scale)));
/** tamanho e lugar de cada peça nas coordenadas da cena */
function box(s: Studio, o: Obj, by: Map<string, Obj>) {
  const p = o.mesh ? (s.data.get(o.mesh) as Packed | undefined) : undefined;
  if (!p) return null;
  let M = matrix(o),
    q = o.parent,
    g = 0;
  while (q && by.has(q) && g++ < 40) {
    M = mmul(matrix(by.get(q)!), M);
    q = by.get(q)!.parent;
  }
  const lo: V3 = [Infinity, Infinity, Infinity],
    hi: V3 = [-Infinity, -Infinity, -Infinity],
    A = copies(
      (id) => by.get(id),
      (id) => s.data.get(id) as unknown as Float32Array | undefined,
      o,
    ),
    many = A ? A.length / 16 : 1;
  for (let c = 0; c < many; c += many > 400 ? 7 : 1) {
    const m = A ? mmul(M, Array.from(A.subarray(16 * c, 16 * c + 16)) as M4) : M;
    for (let i = 0; i < p.P.length; i += 3 * (A ? 7 : 1)) {
      const v = xf(m, [p.P[i], p.P[i + 1], p.P[i + 2]]);
      for (let k = 0; k < 3; k++) {
        lo[k] = Math.min(lo[k], v[k]);
        hi[k] = Math.max(hi[k], v[k]);
      }
    }
  }
  let tri = 0;
  for (let f = 0; f + 1 < p.S.length; f++) tri += p.S[f + 1] - p.S[f] - 2;
  return { lo, hi, tris: tri * many, copies: many };
}
/** uma linha com o que importa saber antes de responder */
export function brief(s: Studio): string {
  const d = s.doc.value,
    O = s.objs.value,
    hand = O.filter((o) => o.hand || d.over[o.id]).map((o) => o.id);
  return [
    `projeto ${d.name}`,
    d.code ? `receita com ${d.code.split('\n').length} linhas` : 'sem receita',
    `${O.length} peças`,
    s.sel.value.length && `selecionado na tela: ${s.sel.value.join(', ')}`,
    hand.length && `editado à mão: ${hand.slice(0, 12).join(', ')}`,
    s.refs.value.length && `${s.refs.value.length} imagem(ns) de referência`,
  ]
    .filter(Boolean)
    .join('; ');
}
export function describe(s: Studio): string {
  const d = s.doc.value,
    O = s.objs.value,
    by = new Map(O.map((o) => [o.id, o])),
    e = s.env.value,
    a = s.angle(),
    L: string[] = [`Projeto: ${d.name}${s.id.value ? '' : ' (ainda não salvo)'}`];
  L.push(d.code ? `Receita: ${d.code.split('\n').length} linhas` : 'Receita: nenhuma');
  if (d.defs.length) L.push(`Controles: ${params(s).join(' · ')}`);
  if (s.anims.value.length)
    L.push(
      `Animações: ${s.anims.value.map((c) => `${c.name} (${+c.seconds.toFixed(2)} s${c.loop ? ', em ciclo' : ''}: ${Object.keys(c.tracks).join(', ')})`).join(' · ')}`,
    );
  L.push(`Luz ${e.id}, força ${e.power}, exposição ${e.exposure} · câmera az ${Math.round(a.az)}, el ${Math.round(a.el)}`);
  if (s.sel.value.length) L.push(`Selecionado pela pessoa na tela: ${s.sel.value.join(', ')}`);
  if (s.refs.value.length) L.push(`Imagens de referência guardadas: ${s.refs.value.length}`);
  L.push(`Peças: ${O.length}`);
  for (const o of O.slice(0, 80)) {
    const b = box(s, o, by),
      mats = Object.entries(o.mats).map(([g, m]) => (g === '*' ? matName(m) : `${g}: ${matName(m)}`));
    const T = [
      b ? `${dims(b.hi.map((h, k) => h - b.lo[k]))} m, de ${vec(b.lo)} a ${vec(b.hi)}` : 'grupo',
      b && `${count(b.tris)} tri`,
      b && b.copies > 1 && `${b.copies} cópias`,
    ];
    L.push(
      `- ${o.id} · ${[...T, mats.join(' / '), o.parent && `dentro de ${o.parent}`, o.hidden && 'escondida', (o.hand || d.over[o.id]) && 'editada à mão'].filter(Boolean).join(' · ')}`,
    );
  }
  if (O.length > 80) L.push(`… e mais ${O.length - 80}`);
  const gone = Object.keys(d.over).filter((k) => d.over[k].gone);
  if (gone.length) L.push(`Apagadas à mão (a receita ainda as cria): ${gone.join(', ')}`);
  return L.join('\n');
}

/* ---------- bancada para testes ---------- */
let bench: { s: Studio; v: View } | null = null,
  benchT = 0;
/** estúdio à parte, sem tela e sem gravar nada, que divide só o motor de cálculo */
function aside(s: Studio): Studio {
  clearTimeout(benchT);
  if (!bench) {
    const b = new Studio({ human: s.rt.human, rt: s.rt, keep: false }),
      v = new View(document.createElement('canvas'), s.rt, { loop: false, quality: s.view?.assets.q });
    b.connect(v);
    // é um teste rápido: em placa fraca, menos resolução e resposta antes
    v.assets.patience = 6000;
    bench = { s: b, v };
  }
  return bench.s;
}
function rest() {
  clearTimeout(benchT);
  benchT = setTimeout(() => {
    bench?.v.dispose();
    bench = null;
  }, 120000) as any;
}

/* ---------- referências ---------- */
/** guarda uma imagem de referência, reduzida ao tamanho que o Claude enxerga bem */
export async function addRef(s: Studio, f: File, max = 1400) {
  const b = await createImageBitmap(f),
    k = Math.min(1, max / Math.max(b.width, b.height)),
    c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(b.width * k));
  c.height = Math.max(1, Math.round(b.height * k));
  const x = c.getContext('2d')!;
  x.fillStyle = '#ffffff';
  x.fillRect(0, 0, c.width, c.height);
  x.imageSmoothingQuality = 'high';
  x.drawImage(b, 0, 0, c.width, c.height);
  b.close();
  const r = { name: f.name || 'referência', blob: await toBlob(c, 'image/jpeg', 0.9) };
  s.refs.value = [...s.refs.value, r].slice(-6);
  return r;
}

/* ---------- ferramentas ---------- */
/** roda e, se pedido, junta a prancha */
async function shown(s: Studio, r: RunInfo, head: string, see: boolean, o: ToolOpts, l: Look = {}): Promise<ToolResult> {
  const text = tell(s, r, head);
  if (!r.ok) return { text, isError: true };
  if (!see || o.blind || !s.objs.value.some((q) => q.mesh && !q.hidden)) return { text };
  o.onStep?.('Renderizando');
  const im = await look(s, l, o.onStep),
    er = s.status.value.errors;
  return { text: er.length ? `${text}\nProblemas nas texturas:\n${er.slice(0, 6).join('\n')}` : text, images: [im] };
}
const lines = (c: string, a = 1, b = Infinity) => {
  const L = c.split('\n'),
    w = String(Math.min(b, L.length)).length;
  return L.slice(a - 1, b === Infinity ? undefined : b)
    .map((t, i) => `${String(a + i).padStart(w)} ${t}`)
    .join('\n');
};
const RUN: Record<string, Run> = {
  async guia(_s, a) {
    return { text: await guide(a.tema) };
  },
  async cena(s) {
    return { text: describe(s) };
  },
  async receita_ler(s, a) {
    const c = s.doc.value.code;
    return { text: c ? lines(c, a.de, a.ate) : 'O projeto ainda não tem receita.' };
  },
  async receita_escrever(s, a, o) {
    if (a.novo && (s.doc.value.code || s.objs.value.length)) {
      if (s.id.value) await s.save();
      await s.create(a.nome ?? 'Sem título');
    }
    const r = await s.run(a.codigo, a.novo ? {} : s.doc.value.params, { name: a.nome, fresh: true, signal: o.signal });
    return shown(s, r, 'Receita pronta.', a.ver !== false, o);
  },
  async receita_trocar(s, a, o) {
    let c = s.doc.value.code;
    if (!c) throw new Error('O projeto ainda não tem receita. Use receita_escrever.');
    a.trocas.forEach((t: { de: string; para: string }, i: number) => {
      const n = t.de ? c.split(t.de).length - 1 : 0;
      if (n !== 1) {
        const k = t.de.trim().split('\n')[0].trim(),
          at = k ? c.split('\n').findIndex((l) => l.includes(k)) + 1 : 0;
        throw new Error(
          `Troca ${i + 1}: o trecho ${n ? `aparece ${n} vezes; inclua mais texto em volta` : 'não está na receita'}. Nada mudou.${!n && at ? ` A linha ${at} é parecida:\n${near(c, at)}` : ''}`,
        );
      }
      c = c.replace(t.de, () => t.para);
    });
    const r = await s.run(c, s.doc.value.params, { signal: o.signal, keepCam: true });
    return shown(s, r, 'Receita atualizada.', a.ver !== false, o);
  },
  async executar(s, a, o) {
    const r = await s.edit(a.codigo, { check: true, signal: o.signal, label: a.rotulo });
    return shown(s, r, 'Feito.', !!a.ver, o);
  },
  async provar(s, a, o) {
    const b = aside(s);
    try {
      b.reset({ ...b.doc.value, over: {}, extra: [], base: [], env: {}, cam: null });
      const r = await b.run(a.codigo, {}, { fresh: true, signal: o.signal });
      return await shown(b, r, 'Teste à parte.', true, o, {
        vistas: a.vistas ?? (a.animacao ? undefined : ['camera', '3/4 tras']),
        modo: a.modo,
        tamanho: a.tamanho,
        animacao: a.animacao,
        tempos: a.tempos,
        rapido: a.rapido,
      });
    } finally {
      rest();
    }
  },
  async ver(s, a, o) {
    if (o.blind) return { text: 'Este cliente não recebe imagens.' };
    const im = await look(s, a as Look, o.onStep),
      images = [im];
    let note = '';
    if (a.comparar) {
      if (!s.refs.value.length) note = ' Não há imagem de referência guardada.';
      s.refs.value.slice(0, 3).forEach((r) => images.push({ blob: r.blob, label: `Referência: ${r.name}` }));
    }
    const er = s.status.value.errors;
    return { text: `Vistas: ${im.label}.${note}${er.length ? `\nProblemas nas texturas:\n${er.slice(0, 6).join('\n')}` : ''}`, images };
  },
  async parametros(s, a, o) {
    const d = s.doc.value,
      v: Record<string, ParamValue> = a.valores ?? {};
    if (!a.valores && !a.padrao) return { text: d.defs.length ? params(s).join('\n') : 'Esta receita não tem controles.' };
    for (const k in v)
      if (!d.defs.some((p) => p.name === k))
        throw new Error(`O controle "${k}" não existe. Há: ${d.defs.map((p) => p.name).join(', ') || '(nenhum)'}.`);
    const r = await s.run(d.code, { ...(a.padrao ? {} : d.params), ...v }, { keepCam: true, signal: o.signal });
    return shown(s, r, 'Controles aplicados.', a.ver !== false, o);
  },
  async texturas(s, a) {
    known(s, [a.peca], 'texturas');
    await s.settle();
    const t = s.view?.nodes.get(a.peca)?.a;
    if (!t?.tex) throw new Error(`"${a.peca}" ainda não tem texturas prontas.`);
    const { readTextures } = await import('../io/export.ts'),
      p = readTextures(s.view!, t, 640),
      L: [HTMLCanvasElement, string][] = [
        [p.map, 'cor'],
        [p.orm, 'oclusão, rugosidade, metal'],
        [p.normal, 'relevo'],
      ];
    if (p.emissive) L.push([p.emissive, 'luz']);
    const c = sheet(
      L.map(([q]) => q.getContext('2d')!.getImageData(0, 0, q.width, q.height)),
      L.map((q) => q[1]),
      { cols: 2 },
    );
    return {
      text: `Texturas de ${a.peca}: ${t.tex.res}×${t.tex.res} px. O verde de fundo é área sem uso do atlas.`,
      images: [{ blob: await toBlob(c, 'image/jpeg', 0.9), label: 'Texturas' }],
    };
  },
  async referencia(s, a) {
    if (a.limpar) {
      s.refs.value = [];
      return { text: 'Referências esquecidas.' };
    }
    if (a.arquivo) await addRef(s, a.arquivo as File);
    const R = s.refs.value;
    return {
      text: R.length ? `Referências: ${R.map((r) => r.name).join(', ')}` : 'Nenhuma referência guardada.',
      images: R.map((r) => ({ blob: r.blob, label: r.name })),
    };
  },
  async importar(s, a) {
    const f = a.arquivo as File | undefined;
    if (!f) throw new Error('O arquivo não chegou.');
    if (/\.(forja|argila|zip)$/i.test(f.name)) {
      if (s.id.value) await s.save();
      await s.openFile(new Uint8Array(await f.arrayBuffer()));
      return { text: `Projeto aberto.\n${describe(s)}` };
    }
    if (a.novo) await s.create(f.name.replace(/\.\w+$/, ''));
    const { importModel } = await import('../io/import.ts'),
      ids = await importModel(s, f);
    return { text: `${ids.length} peça(s) de ${f.name}: ${ids.slice(0, 60).join(', ')}` };
  },
  async exportar(s, a, o) {
    known(s, a.pecas, 'pecas');
    const name = s.doc.value.name || 'modelo';
    if (a.formato === 'projeto')
      return { text: 'Projeto pronto.', files: [{ name: `${name}.forja`, data: s.file(), type: 'application/zip' }] };
    if (a.formato === 'png') {
      const v = s.view!,
        [im] = await v.shots([{ ...s.angle(), margin: 1.1 * ((s.doc.value.cam as any)?.fit ?? 1), only: a.pecas }], {
          w: 1920,
          h: 1440,
          samples: 96,
          ms: 20000,
          env: s.env.value,
        }),
        c = document.createElement('canvas');
      c.width = im.width;
      c.height = im.height;
      c.getContext('2d')!.putImageData(im, 0, 0);
      return {
        text: 'Foto pronta.',
        files: [{ name: `${name}.png`, data: new Uint8Array(await (await toBlob(c, 'image/png')).arrayBuffer()), type: 'image/png' }],
      };
    }
    const { exportModel } = await import('../io/export.ts'),
      f = await exportModel(s, {
        format: a.formato as Format,
        tex: a.textura,
        tris: a.triangulos,
        jogo: a.jogo,
        only: a.pecas,
        onStep: o.onStep,
      });
    return { text: `${f.name}, ${(f.data.length / 1048576).toFixed(1)} MB.`, files: [f] };
  },
  async desfazer(s, a) {
    let n = 0;
    while (n < (a.passos ?? 1) && (a.refazer ? s.redo() : s.undo())) n++;
    return { text: `${n} passo(s) ${a.refazer ? 'refeito(s)' : 'desfeito(s)'}.\n${describe(s)}` };
  },
  async projeto(s, a) {
    if (a.acao === 'lista') {
      const L = await s.list();
      return {
        text: L.length
          ? L.map((c) => `- ${c.name} · id ${c.id}${c.id === s.id.value ? ' · aberto' : ''}`).join('\n')
          : 'Nenhum projeto guardado.',
      };
    }
    if (a.acao === 'novo') {
      if (s.id.value) await s.save();
      await s.create(a.nome ?? 'Sem título');
      return { text: 'Projeto novo aberto.' };
    }
    if (a.acao === 'abrir') {
      const c = (await s.list()).find((q) => q.id === a.id || q.name.toLowerCase() === String(a.nome ?? '').toLowerCase());
      if (!c) throw new Error('Projeto não encontrado. Use a ação "lista".');
      if (s.id.value) await s.save();
      await s.openLocal(c.id);
      return { text: describe(s) };
    }
    if (a.acao === 'renomear') {
      if (!a.nome) throw new Error('Informe o nome.');
      s.commit({ ...s.doc.value, name: a.nome });
      return { text: `O projeto agora se chama ${a.nome}.` };
    }
    await s.save();
    return { text: s.saved.value === 'sim' ? 'Salvo neste navegador.' : 'O navegador não deixou salvar.' };
  },
};

/** Chama uma ferramenta pelo nome. Nunca lança: erros viram resposta com isError. */
export async function callTool(s: Studio, name: string, args: Args = {}, o: ToolOpts = {}): Promise<ToolResult> {
  const t = TOOLS.find((q) => q.name === name);
  if (!t) return { text: `A ferramenta "${name}" não existe. Há: ${TOOLS.map((q) => q.name).join(', ')}.`, isError: true };
  // arquivo chega pelo conector, fora do esquema público
  const { arquivo, ...open } = args ?? {},
    bad = check(t.inputSchema, open);
  if (bad.length) return { text: `Argumentos de ${name} com problema: ${bad.slice(0, 5).join('; ')}.`, isError: true };
  try {
    return await RUN[name](s, args, o);
  } catch (e: any) {
    if (o.signal?.aborted) return { text: 'Interrompido pela pessoa.', isError: true };
    return { text: String(e?.message ?? e), isError: true };
  }
}
