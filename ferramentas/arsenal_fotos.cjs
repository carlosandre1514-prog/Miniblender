// com a página do arsenal aberta em 5398 (npx vite --config arsenal/vite.config.ts): node ferramentas/arsenal_fotos.cjs [ids…]
// recorte de cada arma, sem fundo, para a prateleira: arsenal/dados/<id>/foto.webp
const { chromium } = require('playwright'),
  { execFileSync } = require('child_process'),
  fs = require('fs'),
  path = require('path'),
  D = path.join(__dirname, '../arsenal/dados');
(async () => {
  const todas = JSON.parse(fs.readFileSync(D + '/lista.json', 'utf8')).map((x) => x.id),
    ids = process.argv.slice(2).length ? process.argv.slice(2) : todas,
    b = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }),
    p = await b.newPage({ viewport: { width: 828, height: 372 }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => console.log('ERRO', e.message.slice(0, 300)));
  await p.goto('http://127.0.0.1:5398/?teste#' + ids[0]);
  await p.addStyleTag({ content: '#pe,#titulo,#mudo,#espera{display:none!important}' });
  for (const id of ids) {
    await p.evaluate((id) => (location.hash = id), id);
    await p.waitForFunction((id) => window.arsenal?.posto()?.f.id === id && document.body.dataset.fase === 'pronta', id, {
      timeout: 60000,
    });
    const tira = (cor) =>
        p.evaluate((cor) => {
          const a = window.arsenal,
            T = a.THREE;
          a.para();
          a.chega();
          a.sala.group.visible = false;
          a.look.bloom = a.look.vignette = 0;
          a.look.exposure = 1.05;
          Object.assign(a.olho, { tocou: true, giro: -0.32, alvoG: -0.32, sobe: 0.1, alvoS: 0.1 });
          a.lamp.fase = 0;
          for (let i = 0; i < 3; i++) a.passo(0);
          const P = a.posto(),
            m = P.arma.root.matrixWorld,
            B = new T.Box3();
          for (const q of P.pontas) if (!P.clarao.includes(q)) B.expandByPoint(q.clone().applyMatrix4(m));
          const c = B.getCenter(new T.Vector3()),
            s = B.getSize(new T.Vector3()),
            f = 9,
            t = Math.tan((f * Math.PI) / 360),
            d = Math.max(s.y / 2 / t, s.x / 2 / t / (innerWidth / innerHeight)) * 1.04 + s.z / 2;
          a.cam.position.set(c.x, c.y, c.z + d);
          a.cam.quaternion.identity();
          a.cam.fov = f;
          a.cam.near = 0.1;
          a.cam.updateProjectionMatrix();
          a.cam.updateMatrixWorld();
          a.r.setClearColor(cor, 1);
          a.desenha();
        }, cor),
      foto = async (cor, f) => (await tira(cor), await p.screenshot({ path: f }));
    await foto(0x000000, `/tmp/f_${id}_p.png`);
    await foto(0xffffff, `/tmp/f_${id}_b.png`);
    execFileSync('python3', [
      '-c',
      `import sys,numpy as np
from PIL import Image
i,o=sys.argv[1:3]
P,B=[np.asarray(Image.open(f'/tmp/f_{i}_{k}.png').convert('RGB')).astype(float)/255 for k in 'pb']
v=B[4:12,4:12].mean()-P[4:12,4:12].mean()
a=np.clip(1-(B-P).mean(2)/v,0,1); a=np.where(a>0.97,1,np.where(a<0.03,0,a))
c=np.where(a[...,None]>0.01,np.clip(P/np.maximum(a[...,None],0.01),0,1),0)
im=Image.fromarray((np.dstack([c,a])*255).round().astype(np.uint8),'RGBA')
# reduz com a cor já multiplicada pela transparência: a borda não escurece
q=np.asarray(im).astype(float)/255; q[...,:3]*=q[...,3:]
L=[np.asarray(Image.fromarray(q[...,k].astype(np.float32)).resize((276,124),Image.LANCZOS)) for k in range(4)]
al=np.clip(L[3],0,1); r=np.dstack([np.clip(x/np.maximum(al,1e-3),0,1) for x in L[:3]]+[al])
Image.fromarray((r*255).round().astype(np.uint8),'RGBA').save(o,quality=84,method=6,alpha_quality=90)`,
      id,
      `${D}/${id}/foto.webp`,
    ]);
    for (const k of 'pb') fs.unlinkSync(`/tmp/f_${id}_${k}.png`);
    console.log(id, fs.statSync(`${D}/${id}/foto.webp`).size);
    await p.evaluate(() => window.arsenal.corre());
  }
  await b.close();
})().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
