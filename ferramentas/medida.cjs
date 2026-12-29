// Relatório de peso do jogo: abre num nível, passa por pontos fixos do mapa e mostra triângulos, desenhos, tempo, lixo por quadro e memória.
// node ferramentas/medida.cjs http://127.0.0.1:5301/ baixo [saida.json]     (servir a pasta jogo/ antes)
// O tempo aqui é de um computador sem placa de vídeo: serve para comparar uma versão com a outra, não para dizer os quadros por segundo de um celular.
const { chromium } = require('playwright');
const { writeFileSync } = require('node:fs');
const [, , U = 'http://127.0.0.1:5301/', nivel = 'baixo', saida] = process.argv;
/** [nome, x, z, para onde olha, primeira pessoa] */
const PONTOS = [
  ['base de ataque', -1, 27.4, 3.14, false],
  ['base de ataque, 1ª pessoa', -1, 27.4, 3.14, true],
  ['meio', 1.5, 0, 3.14, false],
  ['meio, para o lado', 1.5, 0, 1.57, false],
  ['área A', 'BOMBA_A', 0, 0.6, false],
  ['área B', 'BOMBA_B', 0, -2.2, false],
  ['base de defesa', 'NASCE_DEFESA_3', 0, 0, false],
];
(async () => {
  const b = await chromium.launch({
      args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-precise-memory-info', '--js-flags=--expose-gc'],
    }),
    p = await (await b.newContext({ viewport: { width: 860, height: 412 }, deviceScaleFactor: 1 })).newPage();
  p.on('pageerror', (e) => console.log('ERRO', e.message));
  const t0 = Date.now();
  await p.goto(`${U}index.html?dedo&nivel=${nivel}`);
  await p.waitForFunction(() => window.doca?.pronto, null, { timeout: 80000 });
  const abre = Date.now() - t0;
  const r = await p.evaluate(async (PONTOS) => {
    const d = window.doca,
      gl = d.render.getContext(),
      px = new Uint8Array(4),
      fim = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px),
      L = [];
    d.resol.anda = () => false;
    window.requestAnimationFrame = (f) => setTimeout(() => f(performance.now()), 5000);
    d.lobby.P.hora = 'dia';
    window.requestAnimationFrame = (f) => setTimeout(() => f(performance.now()), 30);
    await d.entra();
    window.requestAnimationFrame = () => 0;
    await new Promise((f) => setTimeout(f, 600));
    for (const [nome, x, z, yaw, fp] of PONTOS) {
      const at = typeof x === 'string' ? d.mundo.J.nos[x].at : [x, 0, z],
        y = d.fis.piso(at[0], at[2], 1.2);
      d.J.p.set(at[0], isFinite(y) ? y : 0, at[2]);
      d.J.v.set(0, 0, 0);
      Object.assign(d.J, { yaw, corpo: yaw, pitch: 0, primeira: fp });
      for (let i = 0; i < 6; i++) d.passo(0.05);
      fim();
      const I = d.render.info.render,
        t = performance.now();
      let js = 0;
      for (let i = 0; i < 4; i++) {
        const a = performance.now();
        d.passo(0.033);
        js += performance.now() - a;
        fim();
      }
      L.push({ nome, triangulos: I.triangles, desenhos: I.calls, ms: (performance.now() - t) / 4, js: js / 4 });
    }
    // lixo: o que sobra na memória depois de muitos quadros, sem recolher
    const r3 = d.render.render;
    d.render.render = () => {};
    for (let i = 0; i < 30; i++) d.passo(0.016);
    window.gc?.();
    const m0 = performance.memory.usedJSHeapSize;
    let n = 0;
    for (; n < 240; n++) d.passo(0.016);
    const lixo = (performance.memory.usedJSHeapSize - m0) / n;
    d.render.render = r3;
    window.gc?.();
    return {
      pontos: L,
      lixoPorQuadro: lixo,
      codigo: performance.memory.usedJSHeapSize,
      placa: { texturas: d.render.info.memory.textures, malhas: d.render.info.memory.geometries, programas: d.render.info.programs.length },
      memoria: d.memoria.tabela?.(),
      retrato: d.memoria.retrato?.(),
    };
  }, PONTOS);
  r.nivel = nivel;
  r.abre = abre;
  const M = (v) => (v / 1048576).toFixed(1);
  console.log(`nível ${nivel}: tudo carregado em ${(abre / 1000).toFixed(1)} s`);
  for (const q of r.pontos)
    console.log(`${q.nome.padEnd(28)} ${String(Math.round(q.triangulos / 1000)).padStart(5)} mil triângulos ${String(q.desenhos).padStart(5)} desenhos ${q.ms.toFixed(0).padStart(5)} ms (código ${q.js.toFixed(1)} ms)`);
  console.log(`lixo por quadro ${(r.lixoPorQuadro / 1024).toFixed(1)} KB; código e dados ${M(r.codigo)} MB; ${JSON.stringify(r.placa)}`);
  if (r.retrato) console.log(Object.entries(r.retrato).map(([k, v]) => `${k} ${M(v)} MB`).join(', '));
  if (saida) writeFileSync(saida, JSON.stringify(r, null, 1));
  await b.close();
})().catch((e) => {
  console.log(e.message);
  process.exit(1);
});
