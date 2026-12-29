// Tira as imagens prontas da tela inicial na própria cena: retratos, armas e os cartazes que aparecem enquanto o 3D carrega.
// node ferramentas/lobby/miniaturas.cjs http://127.0.0.1:5301/ jogo/dados/lobby [cdp] [retrato,arma,cartaz]
const { chromium } = require('playwright'),
  fs = require('fs');
const [, , base, saida, cdp, quais = 'retrato,arma,cartaz'] = process.argv,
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
    window.pose = cais.giro; // como ele aparece quando a tela abre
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
        cais.estudio(new T.Vector3(...alvo));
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
              cais.giro = window.pose;
              render.setPixelRatio(2);
              render.setSize(w, h, false);
              cais.mede(w, h, 2);
              cais.livre = () => d.lobby.livre();
              cais.salta = true;
              cais.chega = false; // sem a aproximação da câmera de quando a tela abre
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
    // cada um com uma skin e uma luz: hora, volta da câmera e quanto ele está virado para fora dela
    for (const [nome, hora, az, vira] of [
      ['urbano', 'tarde', 0.36, 0.42],
      ['areia', 'dia', 1, -0.4],
      ['naval', 'noite', 0.36, 0.36],
      ['carmim', 'tarde', 1.1, -0.36],
    ])
      grava(
        'retrato-' + nome,
        await F(
          ([nome, hora, az, vira]) => (
            window.doca.op.farda(window.doca.FARDAS.find((f) => f.id === nome).partes),
            window.tira({
              hora,
              giro: az + vira,
              olho: [Math.sin(az) * 1.62, 1.68, Math.cos(az) * 1.62],
              alvo: [0, 1.67, 0],
              fov: 19,
              w: 256,
              h: 256,
            })
          ),
          [nome, hora, az, vira],
        ),
      );
  await F(() => window.doca.op.farda());
  // armas: sozinhas, com fundo transparente
  const armas = (await F(() => window.doca.ARMAS.map((a) => a.id))).filter(
    (id) => !process.env.ARMAS || process.env.ARMAS.split(',').includes(id),
  );
  /** o metal polido devolve muita luz, e cristal e osso têm luz própria: cada uma pede menos estúdio */
  const LUZ = { akcristal: 0.1, ak47dragao: 0.42 };
  for (const id of armas) {
    if (!quer('arma')) continue;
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
    grava(
      'arma-' + id,
      await F((k) => {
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
        for (const v of d.mundo.uni.uSonda.value) v.setScalar(0.42 * k); // luz neutra de estúdio
        cais.luzA.color.setRGB(3.2 * k, 3.2 * k, 3.3 * k);
        cais.luzB.color.setRGB(1.5 * k, 1.55 * k, 1.7 * k);
        cais.cena.environmentIntensity = k;
        cais.luzC.color.setRGB(0, 0, 0);
        d.mundo.uni.uAmb.value.setScalar(1);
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
        cais.cena.environmentIntensity = 1;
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
      }, LUZ[id] ?? 0.46),
    );
  }
  await p.close();
  process.exit(0);
})().catch((e) => {
  console.log(e.message.slice(0, 900));
  process.exit(1);
});
