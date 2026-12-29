import { Runtime } from '../src/runtime/client.ts';
import { View } from '../src/render/view.ts';
import { QUALITY } from '../src/render/assets.ts';
import { sheet } from '../src/claude/sheet.ts';
const rt = new Runtime({ human: new URL('/human.txt', location.href).href });
let view: View;
(window as any).go = async (code: string, o: any = {}) => {
  const T: any = {},
    t0 = performance.now(),
    tick = (k: string) => {
      T[k] = Math.round(performance.now() - t0);
    };
  view ??= new View(document.getElementById('c') as HTMLCanvasElement, rt, {
    loop: false,
    lights: 4,
    shadow: o.shadow ?? 1024,
    quality: { ...QUALITY.rapida, budget: o.budget ?? 5e6, max: o.max ?? 1024, ss: o.ss ?? 1, aoDirs: o.ao ?? 48 },
  });
  (window as any).view = view;
  let r;
  try {
    r = await rt.run({ code, params: o.params ?? {}, check: true }, {});
  } catch (e: any) {
    return { erro: e.message, linha: e.line };
  }
  tick('script');
  const bank = { meshes: new Map(Object.entries(r.meshes)), blobs: new Map(Object.entries(r.blobs)) } as any;
  view.setEnv({ id: 'estudio', ...r.env, ...(o.env ?? {}) });
  await view.sync(r.objs, bank);
  tick('assado');
  const cm = r.cam ?? {},
    vs = (o.views ?? [{ az: cm.az ?? 32, el: cm.el ?? 16, label: 'Câmera', fov: cm.fov, margin: 1.1 * (cm.fit ?? 1) }]) as any[];
  // efeitos contínuos num instante: um número para todos, ou por vista em v.t
  const live = (t: number) => (r.fx ?? []).filter((e: any) => e.continuo && !e.oculto).map((e: any) => ({ e, t }));
  if (o.fx !== undefined) for (const v of vs) v.fx = live(v.t ?? o.fx);
  const im = await view.shots(vs, { w: o.w ?? 640, h: o.h ?? 480, samples: o.n ?? 10, mode: o.mode, cam: cm });
  tick('fotos');
  const c = sheet(
    im,
    vs.map((v) => v.label ?? `az ${v.az} el ${v.el}`),
    { cols: o.cols },
  );
  document.querySelector('#s')?.remove();
  c.id = 's';
  c.style.cssText = 'position:absolute;left:0;top:500px';
  document.body.append(c);
  return {
    T,
    logs: r.logs,
    erros: view.status.errors,
    report: r.report.map(
      (q) =>
        `${q.id}: ${q.tris} tris, ${q.size.map((x) => (x * 100).toFixed(1)).join('×')} cm${q.closed ? '' : ', aberta'}${q.copies > 1 ? ', ' + q.copies + ' cópias' : ''}${q.warn.length ? ' ⚠ ' + q.warn.join('; ') : ''}`,
    ),
    tex: [...view.assets.map.values()].map((a) => a.tex?.res),
    defs: r.defs.map((d) => d.name + '=' + d.value),
  };
};
(window as any).ready = true;
