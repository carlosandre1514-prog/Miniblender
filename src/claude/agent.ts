/** Conversa com o Claude dentro do estúdio: pela página publicada no claude.ai ou com a chave de API da própria pessoa. */
import { signal } from '@preact/signals';
import type Anthropic from '@anthropic-ai/sdk';
import type { Studio } from '../doc/studio.ts';
import { INSTRUCTIONS, toolDefs } from './defs.mjs';
import { guide, overview } from './guide.ts';
import { type Entry, add, addStep, change, clear, drop, pics } from './log.ts';
import raw from './tools.json';
import { type ToolImage, addRef, brief, callTool, describe, look, toolTitle } from './tools.ts';

/** por onde o Claude chega: conta do claude.ai, chave de API, ou ainda nada */
export type Way = 'procurando' | 'claude.ai' | 'chave' | 'nenhum';
export interface Model {
  id: string;
  name: string;
  efforts: string[];
  adaptive: boolean;
}
type Beta = Anthropic.Beta.Messages.BetaMessageParam;
interface Sample {
  (input: string | { role: string; content: string }[], o?: Record<string, unknown>): Promise<{ text: string; truncated?: boolean }>;
  limits?: () => Promise<{ images?: boolean }>;
}
const KEY = 'argila.chave',
  PREF = 'argila.claude';
const stored = (k: string) => {
  try {
    return localStorage.getItem(k) ?? '';
  } catch {
    return '';
  }
};
const store = (k: string, v: string) => {
  try {
    v ? localStorage.setItem(k, v) : localStorage.removeItem(k);
  } catch {
    /* navegação privada */
  }
};
const base64 = async (b: Blob) => {
  const a = new Uint8Array(await b.arrayBuffer());
  let s = '';
  for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode(...a.subarray(i, i + 32768));
  return btoa(s);
};
/** página publicada como artefato */
export const inClaude = () => typeof (window as any).claude?.use === 'function';
const APP = toolDefs(raw as any[], 'app');
/** nome curto do que a ferramenta está fazendo agora */
const noteOf = (a: any) =>
  String(
    a?.rotulo ??
      a?.nome ??
      a?.tema ??
      a?.peca ??
      (Array.isArray(a?.vistas) ? a.vistas.map((v: any) => (typeof v === 'string' ? v : `az ${v.az}`)).join(', ') : '') ??
      '',
  ).slice(0, 80);

const CHECK = `Estas são as vistas do modelo como está agora. Compare com o pedido e, se houver, com as imagens de referência. Procure o que um especialista apontaria: proporção errada, peça solta ou atravessada, quina viva, superfície lisa demais, repetição, material sem história, cor chapada, enquadramento ruim. Corrija os problemas mais visíveis com receita_trocar. Se não houver nada que valha corrigir, responda só PRONTO.`;

export class Chat {
  s: Studio;
  way = signal<Way>('procurando');
  busy = signal('');
  models = signal<Model[]>([]);
  model = signal('');
  effort = signal('high');
  /** rodadas de conferência depois da primeira versão */
  passes = signal(2);
  files = signal<File[]>([]);
  /** tokens usados nesta conversa, só com chave própria */
  usage = signal({ read: 0, wrote: 0 });
  private stopper: AbortController | null = null;
  private client: Anthropic | null = null;
  /** histórico da API: só cresce, para o cache valer e os blocos de raciocínio continuarem válidos */
  private past: Beta[] = [];
  /** resumo da conversa quando não há histórico do outro lado */
  private turns: { role: 'user' | 'assistant'; content: string }[] = [];
  private sample: Sample | null = null;

  constructor(s: Studio) {
    this.s = s;
    const p = JSON.parse(stored(PREF) || '{}');
    if (p.effort) this.effort.value = p.effort;
    if (p.model) this.model.value = p.model;
    if (p.passes !== undefined) this.passes.value = p.passes;
    void this.connect();
  }
  prefer(o: { model?: string; effort?: string; passes?: number }) {
    if (o.model) this.model.value = o.model;
    if (o.effort) this.effort.value = o.effort;
    if (o.passes !== undefined) this.passes.value = o.passes;
    store(PREF, JSON.stringify({ model: this.model.value, effort: this.effort.value, passes: this.passes.value }));
  }
  private async connect() {
    if (inClaude()) {
      this.sample = await (window as any).claude.use('sample').catch(() => null);
      this.way.value = this.sample ? 'claude.ai' : 'nenhum';
      return;
    }
    const k = stored(KEY);
    if (!k) return void (this.way.value = 'nenhum');
    this.way.value = 'chave';
    await this.open(k).catch((e) => (e?.status === 401 ? (this.way.value = 'nenhum') : null));
  }
  /** confere a chave listando os modelos que ela alcança */
  private async open(key: string) {
    const { default: SDK } = await import('@anthropic-ai/sdk'),
      c = new SDK({ apiKey: key, dangerouslyAllowBrowser: true, maxRetries: 2 }),
      L: Model[] = [];
    for await (const m of c.models.list({ limit: 100 })) {
      const q = m.capabilities as any,
        E = ['low', 'medium', 'high', 'xhigh', 'max'].filter((e) => q?.effort?.[e]?.supported);
      if (q && !q.image_input?.supported) continue;
      L.push({ id: m.id, name: m.display_name, efforts: E, adaptive: !!q?.thinking?.types?.adaptive?.supported });
    }
    this.client = c;
    this.models.value = L;
    if (!L.some((m) => m.id === this.model.value)) this.model.value = (L.find((m) => /opus/.test(m.id)) ?? L[0])?.id ?? '';
  }
  /** guarda a chave só neste aparelho */
  async setKey(key: string) {
    await this.open(key.trim());
    store(KEY, key.trim());
    this.way.value = 'chave';
  }
  forgetKey() {
    store(KEY, '');
    this.client = null;
    this.models.value = [];
    this.way.value = 'nenhum';
    this.past = [];
  }
  stop() {
    this.stopper?.abort();
    this.s.stop?.();
  }
  /** começa uma conversa nova, sem mexer no modelo */
  reset() {
    this.stop();
    this.past = [];
    this.turns = [];
    this.s.refs.value = [];
    this.usage.value = { read: 0, wrote: 0 };
    clear();
  }
  async send(text: string) {
    if (this.busy.value) return;
    const files = this.files.value,
      refs: ToolImage[] = [];
    this.files.value = [];
    this.busy.value = 'Começando';
    const stop = (this.stopper = new AbortController());
    try {
      await this.s.ready;
      for (const f of files) {
        const r = await addRef(this.s, f);
        refs.push({ blob: r.blob, label: r.name });
      }
      add({ kind: 'pessoa', text, pics: pics(refs) });
      if (this.way.value === 'chave') await this.byApi(text, refs, stop.signal);
      else await this.bySample(text, refs, stop.signal);
    } catch (e: any) {
      add({ kind: 'aviso', text: stop.signal.aborted ? 'Interrompido. O que já foi feito continua no projeto.' : explain(e) });
    } finally {
      this.busy.value = '';
      this.stopper = null;
    }
  }

  /* ---------- chave própria: conversa longa, com imagens nas respostas das ferramentas ---------- */
  private async byApi(text: string, refs: ToolImage[], signal: AbortSignal) {
    if (!this.client) await this.open(stored(KEY));
    const c = this.client!,
      m = this.models.value.find((q) => q.id === this.model.value),
      tools = APP.map((t) => ({
        name: t.name,
        description: t.description,
        input_schema: t.inputSchema as any,
        eager_input_streaming: true,
      })),
      system = `${INSTRUCTIONS}\n\n${overview()}`,
      img = async (i: ToolImage) =>
        ({ type: 'image', source: { type: 'base64', media_type: i.blob.type as 'image/jpeg', data: await base64(i.blob) } }) as const;
    const first: Beta = {
      role: 'user',
      content: [...(await Promise.all(refs.map(img))), { type: 'text', text: `${text}\n\n<estado>${brief(this.s)}</estado>` }],
    };
    const base = this.past.length;
    this.past.push(first);
    let safe = true,
      tries = 0;
    for (let turn = 0; turn < 90; turn++) {
      signal.throwIfAborted();
      this.busy.value = 'Pensando';
      const steps = new Map<number, ReturnType<typeof addStep>>(),
        size = new Map<number, number>();
      let say = 0,
        words = '';
      const stream = c.beta.messages.stream(
        {
          model: this.model.value,
          max_tokens: 64000,
          system,
          tools,
          messages: this.past,
          cache_control: { type: 'ephemeral' },
          ...(m?.adaptive ? { thinking: { type: 'adaptive', display: 'summarized' } as const } : {}),
          ...(m?.efforts.includes(this.effort.value) ? { output_config: { effort: this.effort.value as 'high' } } : {}),
          ...(safe ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const } : {}),
        },
        { signal },
      );
      stream.on('streamEvent', (e) => {
        if (e.type === 'content_block_start') {
          if (e.content_block.type === 'tool_use') steps.set(e.index, addStep(toolTitle(e.content_block.name)));
          if (e.content_block.type === 'text') this.busy.value = 'Respondendo';
        } else if (e.type === 'content_block_delta') {
          if (e.delta.type === 'text_delta') {
            words += e.delta.text;
            if (say) change(say, { text: words });
            else if (words.trim()) say = add({ kind: 'claude', text: words, live: true });
          } else if (e.delta.type === 'input_json_delta') {
            const n = (size.get(e.index) ?? 0) + (e.delta.partial_json.match(/\\n/g)?.length ?? 0);
            size.set(e.index, n);
            if (n) steps.get(e.index)?.say(`${n} linhas`);
          } else if (e.delta.type === 'thinking_delta') {
            const t = /[^.!?\n]{12,}[.!?]?/.exec(e.delta.thinking.replace(/[*#]/g, ''))?.[0].trim();
            if (t) this.busy.value = t.length > 90 ? t.slice(0, 88) + '…' : t;
          }
        }
      });
      const cut = () => {
        for (const k of steps.values()) drop(k.k);
        if (say) drop(say);
      };
      let msg: Anthropic.Beta.Messages.BetaMessage;
      try {
        msg = await stream.finalMessage();
        tries = 0;
      } catch (e: any) {
        cut();
        if (signal.aborted) {
          this.close();
          throw e;
        }
        if (e?.status === 400 && safe) {
          // conta ou modelo sem o recurso de alternativa automática
          safe = false;
          continue;
        }
        if (e?.status || tries++ >= 2) {
          if (this.past.length === base + 1) this.past.length = base;
          throw e;
        }
        continue;
      }
      if (say) change(say, { live: false });
      const u = msg.usage;
      this.usage.value = {
        read: this.usage.value.read + u.input_tokens + (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0),
        wrote: this.usage.value.wrote + u.output_tokens,
      };
      const uses = msg.content.filter((b) => b.type === 'tool_use');
      if (msg.stop_reason === 'pause_turn') {
        this.past.push({ role: 'assistant', content: msg.content as any });
        continue;
      }
      if (msg.stop_reason !== 'tool_use') {
        for (const k of steps.values()) drop(k.k);
        if (msg.stop_reason === 'refusal') {
          this.past.length = base;
          add({ kind: 'aviso', text: 'O Claude não pôde atender a esse pedido. Tente descrever de outro jeito.' });
        } else if (uses.length) {
          this.past.length = base;
          add({ kind: 'aviso', text: 'A resposta ficou longa demais e foi cortada. Peça o modelo em partes.' });
        } else if (msg.content.length) this.past.push({ role: 'assistant', content: msg.content as any });
        return;
      }
      this.past.push({ role: 'assistant', content: msg.content as any });
      const out: Anthropic.Beta.Messages.BetaToolResultBlockParam[] = [];
      let i = 0;
      const order = [...steps.keys()].sort((a, b) => a - b);
      for (const b of uses) {
        const step = steps.get(order[i++]) ?? addStep(toolTitle(b.name));
        if (signal.aborted) {
          step.done({ text: 'Interrompido', isError: true });
          out.push({ type: 'tool_result', tool_use_id: b.id, content: 'Interrompido pela pessoa.', is_error: true });
          continue;
        }
        const note = noteOf(b.input);
        step.say(note);
        this.busy.value = toolTitle(b.name);
        const r = await callTool(this.s, b.name, b.input as any, { signal, onStep: (t) => (this.busy.value = t) });
        step.done(r);
        out.push({
          type: 'tool_result',
          tool_use_id: b.id,
          is_error: r.isError,
          content: [{ type: 'text', text: r.text || 'Pronto.' }, ...(await Promise.all((r.images ?? []).map(img)))],
        });
      }
      this.past.push({ role: 'user', content: out });
    }
    add({ kind: 'aviso', text: 'Parei depois de muitas rodadas. Peça para continuar se quiser.' });
  }
  /** depois de interromper, o histórico precisa terminar numa resposta */
  private close() {
    if (this.past.at(-1)?.role === 'user')
      this.past.push({ role: 'assistant', content: [{ type: 'text', text: '(interrompido pela pessoa)' }] });
  }

  /* ---------- claude.ai: chamadas curtas e sem memória, com as imagens numa chamada seguinte ---------- */
  private async bySample(text: string, refs: ToolImage[], signal: AbortSignal) {
    const f = this.sample;
    if (!f) throw new Error('O Claude não está disponível nesta página.');
    const see = !!(await f.limits?.().catch(() => null))?.images;
    const tools = APP.filter((t) => !['ver', 'provar', 'texturas', 'exportar', 'projeto', 'referencia'].includes(t.name)).map((t) => ({
      name: t.name,
      description: t.description,
      inputSchema: t.inputSchema,
      execute: async (a: any) => {
        const step = addStep(toolTitle(t.name), noteOf(a));
        this.busy.value = toolTitle(t.name);
        const r = await callTool(this.s, t.name, a ?? {}, { signal, blind: true });
        step.done(r);
        return r.text.slice(0, 30000);
      },
    }));
    const ask = async (say: string, images: Blob[]): Promise<string> => {
      let id = 0;
      const code = this.s.doc.value.code,
        known = `${INSTRUCTIONS}\nNesta conversa as imagens chegam prontas em cada rodada; não há ferramenta para pedir vistas.\n\n${overview()}`,
        now = `${say}\n\nEstado do estúdio:\n${describe(this.s)}${code ? `\n\nReceita atual:\n\`\`\`js\n${code}\n\`\`\`` : ''}`;
      this.busy.value = 'Pensando';
      const r = await f(
        [
          { role: 'user', content: known },
          { role: 'assistant', content: 'Entendido.' },
          ...this.turns.slice(-12),
          { role: 'user', content: now },
        ],
        {
          tools,
          cache: false,
          modelTier: 'complex',
          signal,
          ...(images.length ? { images } : {}),
          onText: ({ text: t }: { text: string }) => {
            if (!t?.trim() || /^Thinking/.test(t)) return;
            if (id) change(id, { text: t });
            else id = add({ kind: 'claude', text: t, live: true });
          },
        },
      );
      const t = r.text.trim(),
        quiet = /^\W*PRONTO\W*$/i.test(t);
      if (id) quiet || !t ? drop(id) : change(id, { text: t, live: false });
      else if (t && !quiet) add({ kind: 'claude', text: t, live: false });
      return t;
    };
    const before = this.s.doc.value.code;
    let last = await ask(text, see ? refs.map((r) => r.blob) : []);
    this.turns.push({ role: 'user', content: text }, { role: 'assistant', content: last || 'Feito.' });
    if (!see || this.s.doc.value.code === before) return;
    for (let i = 0; i < this.passes.value; i++) {
      signal.throwIfAborted();
      const was = this.s.doc.value.code,
        step = addStep('Conferir o render', `rodada ${i + 1} de ${this.passes.value}`);
      const im = await look(this.s, {}, (t) => (this.busy.value = t));
      step.done({ text: `Vistas: ${im.label}`, images: [im] });
      last = await ask(`Pedido da pessoa: ${text}\n\n${CHECK}\n\n${await guide('critica')}`, [
        im.blob,
        ...this.s.refs.value.slice(0, 2).map((r) => r.blob),
      ]);
      if (last) this.turns[this.turns.length - 1] = { role: 'assistant', content: last };
      if (this.s.doc.value.code === was) break;
    }
  }
}
/** erro em português, dizendo o que fazer */
function explain(e: any): string {
  const st = e?.status,
    code = e?.code,
    msg = String(e?.error?.error?.message ?? e?.message ?? e);
  if (st === 401) return 'A Anthropic recusou a chave. Confira se ela foi copiada inteira e se ainda está ativa.';
  if (st === 403) return 'Esta chave não tem acesso ao modelo escolhido.';
  if (st === 429 || code === 'rate_limited') return 'Limite de uso atingido. Espere um pouco e envie de novo.';
  if (st === 529 || st === 503) return 'A Anthropic está sobrecarregada agora. Tente de novo em instantes.';
  if (/credit balance/i.test(msg)) return 'A conta da API está sem créditos. Adicione créditos no Console da Anthropic.';
  if (code === 'not_granted') return 'O uso do Claude não foi autorizado nesta página.';
  if (/fetch|network|connection/i.test(msg) && !st) return 'Sem conexão com a Anthropic. Verifique a internet e tente de novo.';
  return `Algo deu errado: ${msg.slice(0, 300)}`;
}
export type { Entry };
