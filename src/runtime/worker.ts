/// <reference lib="webworker" />
/** Roda receitas e prepara malhas fora da página. A comunicação usa uma porta guardada aqui, invisível para a receita. */
import wasmUrl from 'manifold-3d/manifold.wasm?url';
import { gunzipSync } from 'fflate';
import { initManifold } from '../kernel/wasm.ts';
import { setFonts } from '../kernel/text.ts';
import { setReliefs } from '../kernel/relief.ts';
import { humanReady, setHumanData } from '../kernel/human.ts';
import { initSimplifier } from '../kernel/detail.ts';
import { type RunIn, ScriptError, execute } from './api.ts';
import { cook, transfers, unpack } from './pack.ts';
import type { Match } from '../game/match.ts';
import type { Sound, Take } from '../sound/engine.ts';

const net = self.fetch.bind(self),
  send = self.postMessage.bind(self),
  host = self as any;
let humanUrl = '',
  fonts: Promise<void> | null = null,
  reliefs: Promise<void> | null = null;
async function loadHuman(say: (s: string) => void) {
  if (humanReady()) return;
  say('Carregando o corpo humano');
  const r = await net(humanUrl);
  if (!r.ok) throw new Error(`O arquivo do corpo humano não abriu (${r.status}).`);
  const b = atob((await r.text()).trim()),
    u = new Uint8Array(b.length);
  for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i);
  setHumanData(gunzipSync(u));
}
const loadFonts = () => (fonts ??= import('../assets/fonts.json').then((f) => setFonts((f as any).default ?? f)));
const loadReliefs = () => (reliefs ??= import('../assets/relevos.json').then((f) => setReliefs((f as any).default ?? f)));
async function run(inp: RunIn, say: (s: string) => void) {
  await Promise.all([
    initManifold({ locateFile: () => wasmUrl }),
    initSimplifier(),
    /\b(text|textShape|decal|mark|brand)\b/.test(inp.code) || Object.values(inp.edit?.meshes ?? {}).length ? loadFonts() : 0,
    /\breliefMaps\b/.test(inp.code) ? loadReliefs() : 0,
  ]);
  if (/\b(human|person|creature|humanShapes|humanExpressions)\b/.test(inp.code)) await loadHuman(say);
  return execute(inp, say);
}
/** toca um som inteiro na memória; o motor só é carregado quando alguém pede som */
async function soundOp(d: { sound: Sound; variation?: number; samples?: Record<string, Float32Array> }): Promise<Take> {
  const { render } = await import('../sound/engine.ts');
  return render(d.sound, d.variation ?? 0, (k) => d.samples?.[k]);
}
/** etapas do modelo de jogo; o casamento da textura fica guardado aqui entre uma faixa e outra */
let match: { id: string; m: Match } | null = null;
async function gameOp(op: string, d: any, say: (s: string) => void): Promise<any> {
  if (op === 'low') {
    const L = await import('../game/low.ts');
    await L.ready();
    return L.lowPoly(d.parts, d.opts, say);
  }
  if (op === 'match') {
    const { Match: M } = await import('../game/match.ts');
    match = { id: d.id, m: new M(d.low, d.high) };
    return true;
  }
  if (op === 'band') {
    if (match?.id !== d.id) throw new Error('A etapa anterior se perdeu.');
    return match!.m.band(d.res, d.x, d.y, d.w, d.h);
  }
  if (op === 'free') {
    match = null;
    return true;
  }
  return null;
}
self.onmessage = async (e: MessageEvent) => {
  const { id, op, data } = e.data;
  let last = 0;
  const say = (s: string) => {
    const t = Date.now();
    if (t - last > 60) {
      last = t;
      send({ id, say: s });
    }
  };
  try {
    if (op === 'init') {
      humanUrl = data.human;
      send({ id, ok: 1 });
      return;
    }
    const r: any =
      op === 'run'
        ? await run(data, say)
        : op === 'cook'
          ? cook(unpack(data))
          : op === 'som'
            ? await soundOp(data)
            : await gameOp(op, data, say);
    send({ id, ok: r }, op === 'run' ? [] : transfers(r));
  } catch (x: any) {
    send({
      id,
      err: {
        message: String(x?.message ?? x),
        line: x instanceof ScriptError ? x.line : 0,
        kind: x instanceof ScriptError ? x.kind : 'run',
      },
    });
  }
};
// nada de rede nem armazenamento ao alcance das receitas
for (const k of ['XMLHttpRequest', 'WebSocket', 'EventSource', 'WebTransport', 'indexedDB', 'caches', 'BroadcastChannel', 'importScripts'])
  for (let p = host; p; p = Object.getPrototypeOf(p))
    if (Object.prototype.hasOwnProperty.call(p, k))
      try {
        delete p[k];
      } catch {
        /* fixo */
      }
