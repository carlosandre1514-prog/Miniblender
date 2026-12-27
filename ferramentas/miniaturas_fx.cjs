/**
 * Fotografa os efeitos prontos e monta a folha de miniaturas do catálogo (src/assets/efeitos.webp).
 * Com o estúdio aberto por `npm run dev`:  node ferramentas/miniaturas_fx.cjs [saida.webp] [endereço] [só estes, com vírgula]
 */
const { chromium } = require('playwright');
const fs = require('fs'),
  path = require('path');
const W = 200,
  H = 150,
  COLS = 10,
  root = path.join(__dirname, '..');
const chao = `const c = mat('concrete', { color: '#8d8a84' });
add('Chão', box(6, 0.04, 6).move(0, -0.02, 0), c);`;
const CENAS = {
  arma: { code: fs.readFileSync(path.join(root, 'recipes/armas/akm.js'), 'utf8'), env: 'grafite' },
  chao: { code: chao, env: 'noite' },
  caixas: {
    code: `${chao}
add('Caixote', box(0.5, 0.5, 0.5, { round: 0.01 }).move(-1.3, 0.25, -0.9), mat('wood', {}));
add('Barril', cylinder(0.28, 0.85, { segments: 64, bevel: 0.01 }).move(1.3, 0.425, -1), mat('steel', { color: '#5a6a5a' }));`,
    env: 'nublado',
  },
  parede: {
    code: `const c = mat('concrete', { color: '#9a958c' });
add('Parede', box(0.1, 1.2, 1.8).move(-0.05, 0.6, 0), c);
add('Chão', box(1.4, 0.04, 1.8).move(0.65, -0.02, 0), c);`,
    env: 'dia',
  },
};
// cena, instante (nada = o melhor), câmera. perto: distância contada a partir de onde o efeito sai
const boca = (dist, off = [0.02, 0, 0], az = 24) => ({ cena: 'arma', perto: dist, off, az, el: 8 });
const muro = (t, dist = 1.05) => ({ cena: 'parede', em: [0, 0.6, 0], t, target: [0.14, 0.6, 0], dist, az: 58, el: 12 });
const piso = (dist, y = 0.45, o = {}) => ({ cena: 'chao', em: [0, 0.01, 0], target: [0, y, 0], dist, az: 20, el: 10, ...o });
const skin = { cena: 'arma', target: 'meio', dist: 1.5, az: 12, el: 8, t: 1.1 };
const V = {
  tiro_ak47: { ...boca(0.95, [0.06, 0, 0]), t: 0.012 },
  tiro_m4: { ...boca(0.95, [0.06, 0, 0]), t: 0.012 },
  tiro_pistola: { ...boca(0.75, [0.04, 0, 0]), t: 0.01 },
  tiro_escopeta: { ...boca(1.2, [0.12, 0, 0]), t: 0.016 },
  tiro_sniper: { ...boca(1.2, [0.08, 0, 0]), t: 0.014 },
  tiro_supressor: { ...boca(0.7, [0.05, 0, 0]), t: 0.05 },
  tiro_cristal: { ...boca(1.05, [0.08, 0, 0]), t: 0.034 },
  tiro_plasma: { ...boca(1.05, [0.08, 0, 0]), t: 0.03 },
  tiro_dragao: { ...boca(2.6, [0.55, 0, 0]), t: 0.12 },
  bala: { ...boca(0.5, [0.1, 0, 0]), t: 0.0004 },
  tracante: { ...boca(1.1, [0.25, 0, 0]), t: 0.001 },
  bala_cristal: { ...boca(0.9, [0.2, 0, 0]), t: 0.002 },
  projetil_energia: piso(0.8, 0.5, { em: [0.1, 0.5, 0] }),
  capsula: { ...boca(0.42, [0, 0.03, 0.06], 30), t: 0.03 },
  capsula_pistola: { ...boca(0.42, [0, 0.03, 0.06], 30), t: 0.03 },
  cartucho: { ...boca(0.5, [0, 0.03, 0.08], 30), t: 0.035 },
  impacto_metal: muro(0.05),
  impacto_concreto: muro(0.1),
  impacto_madeira: muro(0.12),
  impacto_terra: piso(1.1, 0.18, { t: 0.15, env: 'dia' }),
  impacto_vidro: muro(0.1),
  impacto_agua: piso(1.2, 0.18, { t: 0.2, env: 'dia' }),
  impacto_cristal: muro(0.07),
  impacto_corpo: muro(0.07, 0.8),
  explosao: { cena: 'caixas', em: [0, 0.02, 0], target: [0, 1, 0], dist: 7.5, az: 20, el: 12, t: 0.16 },
  explosao_grande: { cena: 'caixas', em: [0, 0.02, 0], target: [0, 5, 0], dist: 42, az: 20, el: 8, t: 0.7 },
  explosao_cristal: { cena: 'caixas', em: [0, 0.02, 0], target: [0, 1, 0], dist: 7.5, az: 20, el: 12, t: 0.16, env: 'noite' },
  granada_fumaca: { cena: 'caixas', em: [0, 0.02, 0], target: [0, 1, 0], dist: 8, az: 20, el: 12, t: 4 },
  granada_luz: { cena: 'caixas', em: [0, 0.02, 0], target: [0, 0.8, 0], dist: 6, az: 20, el: 12, t: 0.09, env: 'noite' },
  fogueira: piso(3.2, 0.6, { t: 1.7 }),
  tocha: piso(1, 0.2),
  coluna_fumaca: piso(8.5, 1.7, { env: 'dia' }),
  lanca_chamas: piso(4.6, 0.6, { em: [-1, 0.5, 0], target: [0, 0.6, 0] }),
  propulsor: piso(1.7, 0.5, { em: [-0.1, 0.5, 0], target: [0.12, 0.5, 0] }),
  brasas: piso(3, 0.7),
  curto: piso(1.3, 0.5, { em: [0, 0.5, 0], t: 0.1 }),
  arco: piso(0.9, 0.5, { em: [-0.2, 0.5, 0] }),
  relampago: piso(15, 3, { t: 0.08 }),
  laser: { cena: 'arma', em: '+x', perto: 1.6, off: [0.25, 0, 0], az: 24, el: 8 },
  raio_energia: { ...boca(1.9, [0.4, 0, 0]) },
  portal: piso(4.4, 1.05, { em: [0, 1.05, 0], az: 66 }),
  circulo_magico: piso(3.2, 0.25, { el: 26 }),
  cura: piso(3.4, 0.8, { t: 0.8 }),
  escudo: piso(4.6, 1.05, { em: [0, 1.05, 0] }),
  carregar: { ...boca(0.8, [0.02, 0, 0]), t: 1.05 },
  coletar: piso(1.9, 0.5, { em: [0, 0.5, 0], t: 0.12 }),
  passo_poeira: piso(0.9, 0.1, { t: 0.2, env: 'dia' }),
  passo_agua: piso(0.8, 0.08, { t: 0.12, env: 'dia' }),
  poeira_no_ar: piso(3, 0.8, { em: undefined }),
  vagalumes: piso(3.4, 0.7, { em: undefined }),
  chuva: piso(4, 0.9, { em: undefined, el: 14 }),
  neve: piso(4, 0.9, { em: undefined }),
  folhas: piso(3.6, 0.9, { em: undefined, env: 'dia' }),
  nevoa: piso(6, 0.7),
};
/** na página: fotografa os efeitos de uma lista e devolve cada quadro pronto */
const fotos = async ({ V, CENAS, W, H, skin, ids }) => {
  const { studio, view } = window.argila,
    M = await import('/src/fx/presets.ts'),
    E = await import('/src/fx/engine.ts'),
    out = {};
  let aberta = '',
    mid = [0, 0, 0];
  for (const id of ids) {
    const q = M.fxPreset(id),
      v = V[id] ?? skin;
    if (aberta !== v.cena) {
      const R = await studio.run(CENAS[v.cena].code, {}, { check: false, quiet: true, fresh: true });
      if (!R.ok) throw new Error(v.cena + ': ' + R.error);
      await studio.settle();
      const box = view.fx.box(undefined);
      mid = box.min.map((a, k) => (a + box.max[k]) / 2);
      aberta = v.cena;
    }
    const e = M.effectOf(q.nome, { modelo: id, ...(v.em ? { em: v.em } : {}) }, undefined, (k) => view.nodes.has(k)),
      a = view.fx.anchor(e).at,
      target = v.perto ? a.map((x, k) => x + v.off[k]) : v.target === 'meio' ? mid : v.target,
      [im] = await view.shots([{ az: v.az, el: v.el, target, dist: v.perto ?? v.dist, fov: 30, fx: [{ e, t: v.t ?? E.peakTime(e) }] }], {
        w: W * 2,
        h: H * 2,
        samples: 12,
        env: { id: v.env ?? CENAS[v.cena].env, bg: null, bloom: 0.07 },
      }),
      k = document.createElement('canvas'),
      c = document.createElement('canvas');
    [k.width, k.height, c.width, c.height] = [W * 2, H * 2, W, H];
    k.getContext('2d').putImageData(im, 0, 0);
    const g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(k, 0, 0, W, H);
    out[id] = c.toDataURL('image/png');
  }
  return out;
};
(async () => {
  const out = process.argv[2] || path.join(root, 'src/assets/efeitos.webp'),
    url = process.argv[3] || 'http://127.0.0.1:5199/?vazio',
    only = process.argv[4] ? process.argv[4].split(',') : null,
    abre = async () => {
      const b = await chromium.launch({
          args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
        }),
        p = await b.newPage({ viewport: { width: 320, height: 200 } });
      p.on('pageerror', (e) => console.log('erro na página:', e.message));
      await p.goto(url);
      await p.waitForFunction(() => window.argila?.view, null, { timeout: 60000 });
      return { b, p };
    },
    first = await abre(),
    all = await first.p.evaluate(async () => (await import('/src/fx/presets.ts')).FX_PRESETS.map((q) => [q.id, q.grupo])),
    miss = all.filter(([id, g]) => !V[id] && g !== 'Skins');
  if (miss.length) throw new Error('sem câmera: ' + miss.join(' '));
  const ids = all.map((q) => q[0]).filter((id) => !only || only.includes(id)),
    // os da mesma cena juntos, em pedaços pequenos que os navegadores vão pegando
    line = [...ids].sort((a, b) => ((V[a] ?? skin).cena < (V[b] ?? skin).cena ? -1 : 1)),
    todo = [],
    got = {};
  while (line.length) todo.push(line.splice(0, 6));
  const work = async (w) => {
    const { b, p } = await w;
    while (todo.length) {
      const L = todo.shift(),
        t = Date.now();
      Object.assign(got, await p.evaluate(fotos, { V, CENAS, W, H, skin, ids: L }));
      console.log(`${Math.round((Date.now() - t) / 100) / 10} s  ${L.join(' ')}`);
    }
    return { b, p };
  };
  const [{ b, p }, ...rest] = await Promise.all([work(first), work(abre()), work(abre())]);
  for (const r of rest) await r.b.close();
  const sheet = await p.evaluate(
    async ({ L, W, H, COLS }) => {
      const c = document.createElement('canvas');
      c.width = COLS * W;
      c.height = Math.ceil(L.length / COLS) * H;
      const g = c.getContext('2d');
      for (let i = 0; i < L.length; i++) {
        const m = new Image();
        m.src = L[i];
        await m.decode();
        g.drawImage(m, (i % COLS) * W, Math.floor(i / COLS) * H);
      }
      return c.toDataURL('image/webp', 0.82);
    },
    { L: ids.map((id) => got[id]), W, H, COLS },
  );
  const u = Buffer.from(sheet.split(',')[1], 'base64');
  fs.writeFileSync(out, u);
  console.log(out, Math.round(u.length / 1024) + ' KB');
  await b.close();
})().catch((e) => {
  console.error(e.message.slice(0, 3000));
  process.exit(1);
});
