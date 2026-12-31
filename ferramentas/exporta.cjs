// com o vite na porta 5199: node exporta.cjs <receita> <pasta> '{"q":16e6,"ms":400000,"tex":4096,"tris":60000}' : GLB completo e GLB de jogo
// <receita>: nome de uma arma (recipes/armas/<nome>.js), pasta/nome dentro de recipes, ou o caminho de um arquivo .js
// cenário: {"jogo":false,"nos":true} deixa cada cópia como um nó que divide a malha
// texturas em repetição na nitidez cheia: {"qual":{"max":2048,"ss":4},"ms":3e6}
// só uma parte: {"so":"^(Manga|Luva)"}
// personagem: {"refazer":true,"q":1e6} assa pouco para a tela e refaz cada peça na nitidez que a folha permite
// várias partes de uma vez, cada uma com a sua folha: {"grupos":{"cabeca":{"so":"^(Rosto|Cabelo)","tex":2048,"tris":90000}}}
const { chromium } = require('playwright'),
  fs = require('fs'),
  path = require('path');
(async () => {
  const [id, dir, oj = '{}'] = process.argv.slice(2),
    O = { q: 16e6, ms: 400000, tex: 4096, tris: 60000, completo: true, jogo: true, image: 'png', ...JSON.parse(oj) },
    R = `${__dirname}/../recipes/`,
    file = [id, `${R}${id}.js`, `${R}armas/${id}.js`].find((f) => f.endsWith('.js') && fs.existsSync(f)),
    base = path.basename(id, '.js');
  if (!file) throw new Error('Não achei a receita ' + id);
  const code = fs.readFileSync(file, 'utf8');
  fs.mkdirSync(dir, { recursive: true });
  const b = await chromium.launch({
      args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--js-flags=--max-old-space-size=8000'],
    }),
    p = await b.newPage({ viewport: { width: 500, height: 360 } });
  p.setDefaultTimeout(6000000);
  const t0 = Date.now(),
    T = (m) => console.log(((Date.now() - t0) / 1000).toFixed(0) + ' s', m);
  p.on('pageerror', (e) => T('ERRO ' + e.message.slice(0, 300)));
  p.on('crash', () => (T('A página caiu'), process.exit(1)));
  p.on('console', (m) => (/^\[t\]/.test(m.text()) || m.type() === 'error') && T(m.text().slice(0, 400)));
  await p.goto(`http://127.0.0.1:${O.porta ?? 5199}/?vazio`);
  await p.waitForFunction(() => window.forja?.view);
  T(
    await p.evaluate(
      async ([code, O, id]) => {
        const { studio: s, view: v } = window.forja;
        v.assets.patience = O.ms;
        v.assets.q = { ...v.assets.q, budget: O.q, ...O.qual };
        const r = await s.run(code, {}, { name: O.nome ?? id.toUpperCase(), fresh: true });
        await s.settle();
        return JSON.stringify([r.ok || r.error, [...v.assets.map.values()].map((a) => a.want).join(' ')]);
      },
      [code, O, base],
    ),
  );
  const get = async (o, nome) => {
      const down = p.waitForEvent('download'),
        info = p.evaluate(async (o) => {
          const { exportModel } = await import('/src/io/export.ts');
          let l = '';
          const f = await exportModel(window.forja.studio, {
              ...o,
              onStep: (s) => {
                if (s !== l) console.log('[t] ' + (l = s));
              },
            }),
            a = document.createElement('a');
          a.href = URL.createObjectURL(new Blob([f.data], { type: f.type }));
          a.download = f.name;
          a.click();
          return f.name;
        }, o),
        n = await info;
      const para = nome ? nome + path.extname(n) : n;
      await (await down).saveAs(`${dir}/${para}`);
      T(para + ' ' + (fs.statSync(`${dir}/${para}`).size / 1048576).toFixed(1) + ' MB');
    },
    { tris, tex, image, refazer, folhas, esconder } = O,
    // só as peças cujo nome casa com a expressão: braços de primeira pessoa, por exemplo
    escolhe = async (q) => {
      const L = await p.evaluate((q) => window.forja.studio.objs.value.filter((x) => new RegExp(q).test(x.id)).map((x) => x.id), q);
      if (!L.length) throw new Error('Nenhuma peça casa com ' + q);
      T(L.length + ' peças escolhidas');
      return L;
    },
    only = O.so && (await escolhe(O.so));
  if (O.grupos)
    for (const [nome, g] of Object.entries(O.grupos))
      await get({ format: 'glb', jogo: true, tris, tex, image, refazer, folhas, esconder, ...g, only: await escolhe(g.so) }, nome);
  else if (O.jogo) await get({ format: 'glb', jogo: true, tris, tex, image, refazer, folhas, esconder, only });
  if (O.completo && !O.grupos) await get({ format: O.formato ?? 'glb', tex: 2048, image: O.nos ? O.image : 'jpeg', nos: O.nos });
  await b.close();
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
