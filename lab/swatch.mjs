// Gera src/assets/swatches.webp e swatches.json com o servidor de desenvolvimento ligado.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const url = process.env.URL ?? 'http://127.0.0.1:5199/lab/swatch.html',
  b = await chromium.launch(),
  T = 2;
const open = async () => {
  const p = await b.newPage();
  p.on('pageerror', (e) => console.log('ERRO', e.message));
  p.on('console', (m) => m.type() === 'error' && console.log(m.text().slice(0, 300)));
  await p.goto(url);
  await p.waitForFunction('window.ready');
  return p;
};
const pages = await Promise.all(Array.from({ length: T }, open)),
  all = await pages[0].evaluate('ids'),
  out = new Map();
let next = 0;
// sem argumentos refaz tudo; com nomes, refaz só esses e aproveita o resto da imagem atual
const only = process.argv.slice(2),
  ids = only.length ? all.filter((i) => only.includes(i)) : all,
  dir = new URL('../src/assets/', import.meta.url);
if (only.length) {
  const old = JSON.parse(readFileSync(new URL('swatches.json', dir), 'utf8')),
    src = 'data:image/webp;base64,' + readFileSync(new URL('swatches.webp', dir)).toString('base64');
  for (const [k, v] of Object.entries(await pages[0].evaluate(([s, o]) => window.split(s, o), [src, old])))
    if (!only.includes(k)) out.set(k, v);
}
await Promise.all(
  pages.map(async (p) => {
    while (next < ids.length) {
      const part = ids.slice(next, (next += 4)),
        r = await p.evaluate((l) => window.make(l), part);
      part.forEach((id, i) => out.set(id, r[i]));
      console.log(out.size, '/', all.length);
    }
  }),
);
// folhagem e terreno não têm bolinha: ficam de fora quando só algumas são refeitas
const tem = all.filter((i) => out.has(i)),
  webp = await pages[0].evaluate(
    (l) => window.pack(l),
    tem.map((i) => [i, out.get(i)]),
  );
writeFileSync(new URL('../src/assets/swatches.webp', import.meta.url), Buffer.from(webp.split(',')[1], 'base64'));
writeFileSync(new URL('../src/assets/swatches.json', import.meta.url), JSON.stringify({ cols: 10, ids: tem }));
await b.close();
