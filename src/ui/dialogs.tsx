import { useEffect, useState } from 'preact/hooks';
import type { Studio } from '../doc/studio.ts';
import { GALLERY, TIPOS, type Sample } from '../gallery.ts';
import { exportModel, type Format } from '../io/export.ts';
import { openAny } from '../io/import.ts';
import { toBlob } from '../claude/sheet.ts';
import { Choice, Dialog, Flag, Fold, pickFile, saveFile } from './controls.tsx';
import { Icon } from './icons.tsx';
import { appleHint, canInstall, install } from './install.ts';

/** abre um modelo pronto rodando a receita dele */
export async function openSample(s: Studio, g: Sample) {
  const code = await g.load();
  await s.create(g.name);
  const r = await s.run(code, {}, { name: g.name, fresh: true, quiet: true });
  if (r.ok) s.view?.focus(undefined, {});
  else s.say(r.error ?? 'A receita não rodou.', 'erro');
}
const when = (t: number) => {
  const d = (Date.now() - t) / 60000;
  return d < 1
    ? 'agora'
    : d < 60
      ? `há ${Math.round(d)} min`
      : d < 1440
        ? `há ${Math.round(d / 60)} h`
        : new Date(t).toLocaleDateString('pt-BR');
};

export function Projects({ s, onClose }: { s: Studio; onClose: () => void }) {
  const [busy, setBusy] = useState(''),
    [ask, setAsk] = useState(''),
    [find, setFind] = useState(''),
    [tipo, setTipo] = useState(''),
    plain = (t: string) =>
      t
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase(),
    shown = GALLERY.filter((g) => (!tipo || g.tipo === tipo) && plain(`${g.name} ${g.tipo} ${g.note}`).includes(plain(find.trim()))),
    cards = s.cards.value;
  useEffect(() => {
    void s.list();
  }, []);
  const go = (id: string, f: () => Promise<unknown>) => {
    setBusy(id);
    onClose();
    void f().catch((e) => s.say(e.message ?? String(e), 'erro'));
  };
  const open = async () => {
    const f = await pickFile('.forja,.argila,.wav,.mp3,.ogg,.m4a,.zip,.glb,.gltf,.obj,.stl,.ply,.fbx', true);
    if (f.length) {
      onClose();
      if (!/\.(forja|argila|zip)$/i.test(f[0].name) && !s.objs.value.length) await s.create(f[0].name.replace(/\.\w+$/, ''));
      void openAny(s, f);
    }
  };
  return (
    <Dialog title="Modelos" onClose={onClose} wide>
      <div class="bar">
        <button class="btn main" onClick={() => go('novo', () => s.create())}>
          <Icon n="plus" s={17} />
          Novo
        </button>
        <button class="btn" onClick={open}>
          <Icon n="import" s={17} />
          Abrir arquivo
        </button>
        {canInstall.value && (
          <button class="btn" onClick={() => void install()}>
            <Icon n="install" s={17} />
            Instalar o app
          </button>
        )}
      </div>
      {appleHint() && <p class="soft">Para instalar: toque em Compartilhar e depois em Adicionar à Tela de Início.</p>}
      {cards.length > 0 && (
        <>
          <h3 class="gap">Seus projetos</h3>
          <div class="cards">
            {cards.map((c) => (
              <div class="card" key={c.id}>
                <button onClick={() => go(c.id, () => s.openLocal(c.id))}>
                  <span class="pic" style={c.thumb ? { backgroundImage: `url(${c.thumb})` } : undefined}>
                    {!c.thumb && <Icon n="cube" s={30} />}
                  </span>
                  <b>{c.name}</b>
                  <small>{when(c.when)}</small>
                </button>
                {ask === c.id ? (
                  <button
                    class="btn"
                    style={{ position: 'absolute', top: '6px', right: '6px' }}
                    onClick={() => {
                      setAsk('');
                      void s.drop(c.id);
                    }}
                  >
                    Apagar mesmo
                  </button>
                ) : (
                  <button class="ic" aria-label={`Apagar ${c.name}`} onClick={() => setAsk(c.id)}>
                    <Icon n="trash" s={16} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </>
      )}
      <h3 class="gap">Modelos prontos</h3>
      {GALLERY.length > 8 && (
        <div class="catalog">
          <input
            type="search"
            placeholder="Procurar por nome, país ou calibre"
            aria-label="Procurar modelo"
            value={find}
            onInput={(e) => setFind(e.currentTarget.value)}
          />
          {TIPOS.length > 1 && (
            <select aria-label="Categoria" value={tipo} onChange={(e) => setTipo(e.currentTarget.value)}>
              <option value="">Tudo ({GALLERY.length})</option>
              {TIPOS.map((t) => (
                <option key={t} value={t}>
                  {t} ({GALLERY.filter((g) => g.tipo === t).length})
                </option>
              ))}
            </select>
          )}
        </div>
      )}
      {!shown.length && <p class="hint">Nenhum modelo com esse nome.</p>}
      <div class="cards">
        {shown.map((g) => (
          <div class="card" key={g.id}>
            <button disabled={!!busy} onClick={() => go(g.id, () => openSample(s, g))}>
              <span class="pic" style={g.thumb ? { backgroundImage: `url(${g.thumb})` } : undefined}>
                {!g.thumb && <Icon n="cube" s={30} />}
              </span>
              <b>{g.name}</b>
              <small>{g.note}</small>
            </button>
          </div>
        ))}
      </div>
    </Dialog>
  );
}

const FORMATS: [Format, string, string][] = [
  ['glb', 'GLB', 'Blender, Unity, Unreal, Godot e web'],
  ['usdz', 'USDZ', 'Realidade aumentada no iPhone e iPad'],
  ['obj', 'OBJ', 'Compatível com quase todo programa 3D'],
  ['stl', 'STL', 'Impressão 3D, sem cor'],
  ['ply', 'PLY', 'Cor gravada nos vértices'],
  ['texturas', 'PNG', 'Só as imagens de textura'],
];
const SIZES: Record<string, [string, number, number]> = {
  hd: ['Paisagem 1920 × 1080', 1920, 1080],
  quadrado: ['Quadrada 2048 × 2048', 2048, 2048],
  retrato: ['Retrato 1440 × 1920', 1440, 1920],
  uhd: ['4K 3840 × 2160', 3840, 2160],
};
export function ExportDialog({ s, onClose }: { s: Studio; onClose: () => void }) {
  const [f, setF] = useState<Format>('glb'),
    [tex, setTex] = useState('2048'),
    [img, setImg] = useState('png'),
    [only, setOnly] = useState(false),
    [tris, setTris] = useState('0'),
    [game, setGame] = useState(false),
    [step, setStep] = useState(''),
    [size, setSize] = useState('hd'),
    [clear, setClear] = useState(false),
    sel = s.sel.value,
    busy = !!step;
  const model = async () => {
    setStep('Preparando');
    try {
      const r = await exportModel(s, {
        format: f,
        tex: +tex,
        image: img as any,
        only: only && sel.length ? sel : undefined,
        tris: +tris || undefined,
        jogo: game && f !== 'texturas',
        onStep: setStep,
      });
      await saveFile(r.name, r.data, r.type);
      s.say(`${r.name} pronto, ${(r.data.length / 1048576).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} MB`);
    } catch (e: any) {
      s.say(e.message ?? String(e), 'erro');
    }
    setStep('');
  };
  const photo = async () => {
    const v = s.view;
    if (!v) return;
    setStep('Renderizando');
    try {
      const [, w, h] = SIZES[size],
        c = v.cam.state;
      const [im] = await v.shots([{ az: c.az, el: c.el, dist: c.dist, fov: c.fov, target: c.target }], {
        w,
        h,
        samples: 128,
        alpha: clear,
        cam: c,
        env: s.env.value,
      });
      const cv = document.createElement('canvas');
      cv.width = w;
      cv.height = h;
      cv.getContext('2d')!.putImageData(im, 0, 0);
      await saveFile(`${s.doc.value.name || 'modelo'}.png`, await toBlob(cv, 'image/png'));
    } catch (e: any) {
      s.say(e.message ?? String(e), 'erro');
    }
    setStep('');
  };
  const project = async () => {
    await s.save();
    await saveFile(`${s.doc.value.name || 'projeto'}.forja`, s.file(), 'application/zip');
  };
  return (
    <Dialog title="Exportar" onClose={onClose}>
      <div class="fmts" role="radiogroup" aria-label="Formato">
        {FORMATS.map(([k, t, d]) => (
          <button role="radio" aria-checked={f === k} onClick={() => setF(k)}>
            <b>{t}</b>
            <span>{d}</span>
          </button>
        ))}
      </div>
      {f !== 'stl' && f !== 'ply' && (
        <Choice
          label="Tamanho das texturas"
          value={tex}
          options={[
            ['1024', '1024 px'],
            ['2048', '2048 px'],
            ['4096', '4096 px'],
          ]}
          onChange={setTex}
        />
      )}
      {(f === 'glb' || f === 'obj' || f === 'texturas') && (
        <Choice
          label="Imagens"
          value={img}
          options={[
            ['png', 'PNG, sem perda'],
            ['jpeg', 'JPEG, menor'],
            ['webp', 'WebP, menor ainda'],
          ]}
          onChange={setImg}
        />
      )}
      {f !== 'texturas' && <Flag label="Versão para jogo: leve, uma textura só" value={game} onChange={setGame} />}
      {f !== 'texturas' && (
        <Choice
          label="Triângulos"
          value={tris}
          options={[
            ['0', game ? 'Automático' : 'Todos'],
            ['100000', 'Até 100 mil'],
            ['40000', 'Até 40 mil'],
            ['15000', 'Até 15 mil'],
            ['5000', 'Até 5 mil'],
          ]}
          onChange={setTris}
        />
      )}
      {sel.length > 0 && (
        <Flag label={sel.length === 1 ? `Só ${sel[0]}` : `Só as ${sel.length} peças escolhidas`} value={only} onChange={setOnly} />
      )}
      <div class="go">
        <p role="status">{step}</p>
        <button class="btn main" disabled={busy || !s.objs.value.length} onClick={model}>
          <Icon n="export" s={17} />
          Baixar {FORMATS.find((x) => x[0] === f)![1]}
        </button>
      </div>
      <Fold title="Foto" open={false}>
        <Choice
          label="Tamanho"
          value={size}
          options={Object.entries(SIZES).map(([k, v]) => [k, v[0]] as [string, string])}
          onChange={setSize}
        />
        <Flag label="Fundo transparente" value={clear} onChange={setClear} />
        <div class="go">
          <button class="btn" disabled={busy} onClick={photo}>
            <Icon n="camera" s={17} />
            Baixar foto
          </button>
        </div>
      </Fold>
      <Fold title="Projeto editável" open={false}>
        <p class="tip">Guarda a receita, as peças, os materiais e as edições num arquivo .forja.</p>
        <div class="go">
          <button class="btn" onClick={project}>
            Baixar projeto
          </button>
        </div>
      </Fold>
    </Dialog>
  );
}
