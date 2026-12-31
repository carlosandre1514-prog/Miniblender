/** O que a receita de uma arma conta sobre os movimentos dela: quanto dura cada recarga, a que horas soa cada barulho e onde estão as lentes. */
import { readFileSync } from 'node:fs';
import { initManifold } from '../src/kernel/wasm.ts';
import { initSimplifier } from '../src/kernel/detail.ts';
import { setFonts } from '../src/kernel/text.ts';
import * as A from '../src/runtime/api.ts';

const R = new URL('..', import.meta.url).pathname,
  /** nome do barulho na receita → som do jogo e volume */
  SOM: Record<string, [string, number] | null> = {
    ferrolho_abre: ['abre', 0.55],
    ferrolho_fecha: ['fecha', 0.6],
    alavanca_abre: ['abre', 0.5],
    alavanca_fecha: ['fecha', 0.6],
    tampa_abre: ['abre', 0.45],
    tampa_fecha: ['fecha', 0.7],
    tambor_abre: ['abre', 0.4],
    tambor_fecha: ['fecha', 0.55],
    portinhola_abre: ['abre', 0.25],
    portinhola_fecha: ['fecha', 0.3],
    carregador_solta: ['sai', 0.5],
    carregador_sai: ['sai', 0.5],
    carregador_trava: ['encaixa', 0.6],
    carregador_entra: ['encaixa', 0.5],
    lamina_encaixa: ['encaixa', 0.4],
    cartuchos_entram: ['encaixa', 0.55],
    cartucho_entra: ['cartucho', 0.5],
    estojos_caem: ['sai', 0.4],
    estojo_sai: ['cartucho', 0.25],
    cao: ['fecha', 0.35],
    clique: ['abre', 0.3],
  };
export interface Roteiro {
  rot: Record<string, { clipe: string; dur: number; sons: [number, string, number][] }>;
  /** vidro de trás da luneta: x, altura e raio; e a ocular: x, raio de dentro e de fora */ lente?: number[];
  ocular?: number[];
  /** peças que não aparecem na mão */
}
export async function roteiroDe(id: string): Promise<Roteiro> {
  await initManifold();
  await initSimplifier();
  setFonts(JSON.parse(readFileSync(R + 'src/assets/fonts.json', 'utf8')));
  const run = new A.Run({}, () => {}),
    S = A.scope(run) as Record<string, unknown>;
  new Function(...Object.keys(S), readFileSync(`${R}recipes/armas/${id}.js`, 'utf8'))(...Object.values(S));
  const o: Roteiro = { rot: {} },
    clipe = (n: string) => (run.anims as any[]).find((a) => a.name === n);
  for (const [k, n] of [
    ['recarga', 'Recarga'],
    ['recarga_vazia', 'Recarga vazia'],
  ]) {
    const a = clipe(n) ?? clipe('Recarga');
    if (a)
      o.rot[k] = {
        clipe: a.name,
        dur: +a.seconds.toFixed(3),
        sons: (a.cues ?? []).flatMap(([t, s]: [number, string]) => (SOM[s] ? [[+t.toFixed(3), ...SOM[s]!]] : [])),
      };
  }
  // vértices de uma peça nos eixos da arma
  const pontos = (nome: RegExp) => {
    const v: number[][] = [];
    for (const p of run.map.values() as Iterable<any>)
      if (!p.isGroup && nome.test(p.name) && p.mesh?.nF) {
        const m = p.world(),
          P = (m.P ?? m.pos ?? m.v) as ArrayLike<number>;
        for (let i = 0; i < P.length; i += 3) v.push([P[i], P[i + 1], P[i + 2]]);
      }
    return v;
  };
  const L = pontos(/^Lentes$/),
    T = pontos(/^(Luneta|Ocular de borracha)$/);
  if (L.length && T.length) {
    const x = Math.min(...L.map((p) => p[0])),
      V = L.filter((p) => p[0] < x + 0.02),
      ys = V.map((p) => p[1]),
      zs = V.map((p) => p[2]),
      y = (Math.min(...ys) + Math.max(...ys)) / 2,
      z = (Math.min(...zs) + Math.max(...zs)) / 2,
      r = (Math.max(...ys) - Math.min(...ys)) / 2,
      x0 = Math.min(...T.map((p) => p[0])),
      B = T.filter((p) => p[0] < x0 + 0.004),
      fora = Math.max(...B.map((p) => Math.hypot(p[1] - y, p[2] - z))),
      dentro = Math.min(...B.map((p) => Math.hypot(p[1] - y, p[2] - z)));
    o.lente = [x, y, r, z].map((v) => +v.toFixed(4));
    o.ocular = [x0, Math.max(dentro, r), Math.max(fora, r + 0.003)].map((v) => +v.toFixed(4));
  }
  return o;
}
if (process.argv[1]?.endsWith('roteiro.ts')) for (const id of process.argv.slice(2)) console.log(id, JSON.stringify(await roteiroDe(id)));
