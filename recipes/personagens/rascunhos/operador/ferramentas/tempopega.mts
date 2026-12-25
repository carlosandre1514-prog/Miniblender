// tempopega.mts [altura] : tempo de cada pegada (fuzil e pistola) num corpo comum e o custo
const R = '/home/user/Miniblender/';
const { initManifold } = await import(R + 'src/kernel/wasm.ts'), api = await import(R + 'src/runtime/api.ts'), mv = await import(R + 'src/runtime/body.ts'), { MOVES } = await import(R + 'src/runtime/moves.ts');
const { loadHuman } = await import(R + 'tests/ajuda.ts'); await initManifold(); loadHuman(); const alt = process.argv[2] ?? '1.8';
let t = Date.now(); const m = (s: string) => { console.log(s.padEnd(34), Date.now() - t, 'ms'); t = Date.now(); };
await api.execute({ code: `const h = human({ height: ${alt}, subdiv: 0, suit: true }); const r = rig('Boneco', h); r.gunSocket(); (0, eval)('globalThis').__rig = r;`, params: {} } as any, () => {}); m('corpo e esqueleto');
const x = mv.context((globalThis as any).__rig, {}); m('contexto'); const c = (g: any) => ` custo ${g.cost.toFixed(1)} folga ${Object.values(g.gap ?? {}).map((v: any) => (v * 1e3).toFixed(1)).join(' ')}`;
let g: any = x.grips.right(); m('fuzil direita' + c(g)); g = x.grips.support(); m('fuzil esquerda' + c(g)); for (const k of ['magazine', 'pull', 'stock', 'pouch', 'pack'] as const) if ((x.grips as any)[k]) { g = (x.grips as any)[k](); m('fuzil ' + k + c(g)); }
g = x.pistol.grips.right(); m('pistola direita' + c(g)); g = x.pistol.grips.support(); m('pistola esquerda' + c(g));
for (const n in MOVES) { const r = (globalThis as any).__rig; r.motion(n, {}); m('clipe ' + n); }
