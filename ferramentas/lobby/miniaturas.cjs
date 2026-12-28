// Tira as imagens prontas da tela inicial na própria cena: retratos, portas, armas e os cartazes que aparecem enquanto o 3D carrega.
// node ferramentas/lobby/miniaturas.cjs http://127.0.0.1:5301/ jogo/dados/lobby [cdp] [retrato,porta,arma,cartaz]
const { chromium } = require('playwright'),
  fs = require('fs');
const [, , base, saida, cdp, quais = 'retrato,porta,arma,cartaz'] = process.argv,
  quer = (k) => quais.split(',').includes(k);
(async () => {
  const b = cdp
      ? await chromium.connectOverCDP(cdp)
      : await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }),
    ctx = cdp ? b.contexts()[0] : await b.newContext(),
    p = await ctx.newPage(),
    grava = (nome, u) => {
      fs.writeFileSync(`${saida}/${nome}.webp`, Buffer.from(u.split(',')[1], 'base64'));
      console.log(nome, (fs.statSync(`${saida}/${nome}.webp`).size / 1024).toFixed(0) + ' KB');
    };
  p.on('pageerror', (e) => console.log('ERRO', e.message));
  await p.setViewportSize({ width: 640, height: 640 });
  await p.goto(base + 'index.html?semmapa&nivel=medio');
  await p.waitForFunction(() => window.doca?.lobby.cena3d, null, { timeout: 60000 });
  await p.evaluate(() => {
    const d = window.doca,
      { T, cais, render } = d;
    d.resol.anda = () => false;
    requestAnimationFrame = () => 0; // daqui em diante só esta ferramenta desenha
    cais.quadro = () => {};
    /** quadro com câmera própria: olho, alvo, abertura; devolve webp no tamanho pedido */
    window.tira = ({ hora = 'tarde', giro = 0, olho, alvo, fov = 28, w, h, q = 0.84, depois }) => {
      cais.hora(hora);
      cais.giro = giro;
      render.setPixelRatio(1);
      render.setSize(w * 2, h * 2, false);
      cais.mede(w * 2, h * 2, 1);
      const c = cais.cam;
      cais.quadro = () => {
        c.clearViewOffset();
        c.aspect = w / h;
        c.fov = fov;
        c.position.set(...olho);
        c.up.set(0, 1, 0);
        c.lookAt(...alvo);
        c.updateProjectionMatrix();
        c.updateMatrixWorld();
        cais.domo.position.copy(c.position);
      };
      for (let i = 0; i < 4; i++) d.passo(0.05);
      depois?.();
      const o = document.createElement('canvas');
      o.width = w;
      o.height = h;
      const x = o.getContext('2d');
      x.imageSmoothingQuality = 'high';
      x.drawImage(render.domElement, 0, 0, w, h);
      return o.toDataURL('image/webp', q);
    };
  });
  const F = (f, a) => p.evaluate(f, a);
  if (quer('cartaz')) {
    for (const [nome, w, h] of [
      ['em-pe', 412, 860],
      ['deitado', 860, 412],
    ])
      for (const hora of ['dia', 'tarde', 'noite']) {
        await p.setViewportSize({ width: w, height: h });
        grava(
          `cartaz-${hora}-${nome}`,
          await F(
            async ([hora, w, h]) => {
              const d = window.doca,
                { cais, render } = d;
              await new Promise((f) => setTimeout(f, 60));
              delete cais.quadro;
              cais.hora(hora);
              cais.giro = 0;
              render.setPixelRatio(2);
              render.setSize(w, h, false);
              cais.mede(w, h, 2);
              cais.livre = () => d.lobby.livre();
              cais.salta = true;
              cais.t = 0;
              for (let i = 0; i < 3; i++) d.passo(0.001);
              const o = document.createElement('canvas');
              o.width = Math.round(w * 1.5);
              o.height = Math.round(h * 1.5);
              o.getContext('2d').drawImage(render.domElement, 0, 0, o.width, o.height);
              return o.toDataURL('image/webp', 0.72);
            },
            [hora, w, h],
          ),
        );
      }
    await p.setViewportSize({ width: 640, height: 640 });
  }
  if (quer('retrato'))
    for (const [nome, hora, giro, x] of [
      ['urbano', 'tarde', 0.42, 0],
      ['areia', 'dia', -0.5, 0],
      ['naval', 'noite', 0.1, 0],
      ['carmim', 'tarde', -0.25, 0],
    ])
      grava(
        'retrato-' + nome,
        await F(
          ([nome, hora, giro, x]) => (
            window.doca.op.farda(window.doca.FARDAS.find((f) => f.id === nome).tons),
            window.tira({ hora, giro, olho: [x, 1.7, 1.62], alvo: [x, 1.68, 0], fov: 19, w: 256, h: 256 })
          ),
          [nome, hora, giro, x],
        ),
      );
  if (quer('porta') && !process.env.ARMAS)
    for (const [nome, farda, o] of [
      ['loja', 'carmim', { hora: 'dia', giro: -0.75, olho: [0.1, 1.44, 1.8], alvo: [0.08, 1.36, 0], fov: 31 }],
      ['personagem', 'urbano', { hora: 'noite', giro: 0.35, olho: [0, 1.62, 1.7], alvo: [0, 1.58, 0], fov: 25 }],
    ])
      grava(
        'porta-' + nome,
        await F(
          ([farda, o]) => (
            window.doca.op.farda(window.doca.FARDAS.find((f) => f.id === farda).tons),
            window.tira({ ...o, w: 360, h: 360 })
          ),
          [farda, o],
        ),
      );
  await F(() => window.doca.op.farda());
  // armas: sozinhas, com fundo transparente
  const armas = (await F(() => window.doca.ARMAS.map((a) => a.id))).filter(
    (id) => !process.env.ARMAS || process.env.ARMAS.split(',').includes(id),
  );
  for (const id of armas) {
    if (!quer('arma') && !(quer('porta') && /ak47dragao|awm/.test(id))) continue;
    await F(async (id) => {
      const d = window.doca,
        a = d.ARMAS.find((q) => q.id === id);
      d.J.acao = null;
      d.cais.desenha = () => {}; // trocar de arma não precisa desenhar
      for (let i = 0; i < 40 && d.lobby.jogo.arma() !== a; i++) {
        d.troca(a);
        await new Promise((f) => setTimeout(f, 60));
        d.passo(2);
      }
      delete d.cais.desenha;
      if (d.lobby.jogo.arma() !== a) throw new Error('não trocou para ' + id);
    }, id);
    if (quer('arma'))
      grava(
        'arma-' + id,
        await F(() => {
          const d = window.doca,
            { T, render, cais, op } = d,
            w = 960,
            h = 384,
            rt = new T.WebGLRenderTarget(w, h, { colorSpace: T.SRGBColorSpace }),
            cx = new T.Box3(),
            C = new T.Vector3(),
            S = new T.Vector3(),
            c = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 20);
          rt.isXRRenderTarget = true;
          cais.hora('dia');
          cais.ilumina(d.mundo.uni, 0);
          for (const v of d.mundo.uni.uSonda.value) v.setScalar(0.42); // luz neutra de estúdio
          cais.luzA.color.setRGB(3.2, 3.2, 3.3);
          cais.luzB.color.setRGB(1.5, 1.55, 1.7);
          op.arma.visible = true;
          op.arma.matrix.identity();
          op.arma.updateMatrixWorld(true);
          cx.setFromObject(op.w.g);
          cx.getCenter(C);
          cx.getSize(S);
          const m = Math.max(S.x / w, S.y / h) * 0.54;
          Object.assign(c, { left: -m * w, right: m * w, top: m * h, bottom: -m * h });
          c.position.set(C.x, C.y + 0.7, C.z - 6);
          c.lookAt(C);
          c.updateProjectionMatrix();
          c.updateMatrixWorld();
          const esc = cais.cena.children.filter((o) => o !== op.arma && !o.isLight && o.visible);
          esc.forEach((o) => (o.visible = false));
          cais.luzA.position.set(-3, 7, -8);
          cais.luzB.position.set(6, 2, -4);
          const e = render.toneMappingExposure;
          render.toneMappingExposure = 0.95;
          render.setRenderTarget(rt);
          render.setClearColor(0, 0);
          render.clear();
          render.render(cais.cena, c);
          const b = new Uint8Array(w * h * 4);
          render.readRenderTargetPixels(rt, 0, 0, w, h, b);
          render.setRenderTarget(null);
          render.toneMappingExposure = e;
          esc.forEach((o) => (o.visible = true));
          rt.dispose();
          const o = document.createElement('canvas');
          o.width = w;
          o.height = h;
          const x = o.getContext('2d'),
            I = x.createImageData(w, h);
          for (let y = 0; y < h; y++) I.data.set(b.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
          x.putImageData(I, 0, 0);
          const q = document.createElement('canvas');
          q.width = 320;
          q.height = 128;
          const z = q.getContext('2d');
          z.imageSmoothingQuality = 'high';
          z.drawImage(o, 0, 0, 320, 128);
          return q.toDataURL('image/webp', 0.86);
        }),
      );
    if (quer('porta') && /ak47dragao|awm/.test(id))
      grava(
        id === 'awm' ? 'porta-arsenal' : 'porta-mercado',
        await F((id) => {
          const d = window.doca,
            l = d.lobby,
            b = d.cais.J.lugar.bancada,
            k = id === 'awm' ? 0.95 : 0.82;
          l.pagina = 'arsenal';
          const p =
            id === 'awm'
              ? { tons: ['#1a0604', '#6d140c', '#b3261a', '#e8563c'], p: [0.1, 0.5, 0] }
              : { tons: ['#2a1704', '#8a5a14', '#d9a33a', '#ffe3a0'], p: [1, 0.26, 0] };
          d.op.pintaArma(id, p.tons, p.p);
          const u = window.tira({
            hora: 'noite',
            giro: -0.1,
            olho: [b[0] + 0.55 * k, b[1] + 0.22 * k, b[2] + 0.8 * k],
            alvo: [b[0] - 0.02, b[1] + 0.01, b[2]],
            fov: 30,
            w: 360,
            h: 360,
          });
          d.op.pintaArma(id);
          l.pagina = 'inicio';
          return u;
        }, id),
      );
  }
  await p.close();
  process.exit(0);
})().catch((e) => {
  console.log(e.message.slice(0, 900));
  process.exit(1);
});
