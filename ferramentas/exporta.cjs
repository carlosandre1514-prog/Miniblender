// com o vite na porta 5199: node exporta.cjs <id> <pasta> '{"q":16e6,"ms":400000,"tex":4096,"tris":20000}' : GLB completo e GLB de jogo
const { chromium } = require('playwright'),
  fs = require('fs');
(async () => {
  const [id, dir, oj = '{}'] = process.argv.slice(2),
    O = { q: 16e6, ms: 400000, tex: 4096, tris: 20000, completo: true, ...JSON.parse(oj) },
    code = fs.readFileSync(`${__dirname}/../recipes/armas/${id}.js`, 'utf8');
  fs.mkdirSync(dir, { recursive: true });
  const b = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }),
    p = await b.newPage({ viewport: { width: 500, height: 360 } });
  p.setDefaultTimeout(1700000);
  const t0 = Date.now(),
    T = (m) => console.log(((Date.now() - t0) / 1000).toFixed(0) + ' s', m);
  p.on('pageerror', (e) => T('ERRO ' + e.message.slice(0, 300)));
  p.on('console', (m) => /^\[t\]/.test(m.text()) && T(m.text()));
  await p.goto('http://127.0.0.1:5199/?vazio');
  await p.waitForFunction(() => window.argila?.view);
  T(
    await p.evaluate(
      async ([code, O, id]) => {
        const { studio: s, view: v } = window.argila;
        v.assets.patience = O.ms;
        v.assets.q = { ...v.assets.q, budget: O.q };
        const r = await s.run(code, {}, { name: O.nome ?? id.toUpperCase(), fresh: true });
        await s.settle();
        return JSON.stringify([r.ok || r.error, [...v.assets.map.values()].map((a) => a.want).join(' ')]);
      },
      [code, O, id],
    ),
  );
  const get = (o) =>
    p.evaluate(async (o) => {
      const { exportModel } = await import('/src/io/export.ts');
      let l = '';
      const f = await exportModel(window.argila.studio, {
        ...o,
        onStep: (s) => {
          if (s !== l) console.log('[t] ' + (l = s));
        },
      });
      let s = '';
      for (let i = 0; i < f.data.length; i += 32768) s += String.fromCharCode(...f.data.subarray(i, i + 32768));
      return [f.name, btoa(s)];
    }, o);
  const put = ([n, d]) => {
    fs.writeFileSync(dir + '/' + n, Buffer.from(d, 'base64'));
    T(n + ' ' + (fs.statSync(dir + '/' + n).size / 1048576).toFixed(1) + ' MB');
  };
  put(await get({ format: 'glb', jogo: true, tris: O.tris, tex: O.tex, image: 'png' }));
  if (O.completo) put(await get({ format: 'glb', tex: 2048, image: 'jpeg' }));
  await b.close();
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
