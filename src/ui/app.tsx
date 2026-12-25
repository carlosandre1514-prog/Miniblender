import { render } from 'preact';
import { signal, useSignalEffect } from '@preact/signals';
import { useEffect, useRef, useState } from 'preact/hooks';
import { Studio } from '../doc/studio.ts';
import { QUALITY } from '../render/assets.ts';
import type { Mode } from '../render/stage.ts';
import { View } from '../render/view.ts';
import { BrushBar, session } from './brushbar.tsx';
import { ClaudePanel } from './claude.tsx';
import { pickFile, saveFile } from './controls.tsx';
import { Gizmo } from './gizmo.ts';
import { Player } from './player.tsx';
import { Icon, Mark } from './icons.tsx';
import { Pieces, Piece, Recipe, Scene } from './panels.tsx';
import { ExportDialog, Projects, openSample } from './dialogs.tsx';
import { GALLERY } from '../gallery.ts';
import { openAny } from '../io/import.ts';
import { startBridge } from '../claude/bridge.ts';
import { startApp } from './install.ts';
import './style.css';

export const base = new URL('.', document.baseURI).href;
export const studio = new Studio({ human: new URL('human.txt', base).href });
type Tab = 'claude' | 'pecas' | 'peca' | 'cena' | 'receita';
export const tab = signal<Tab | null>(null),
  dialog = signal<null | 'projetos' | 'exportar'>(null),
  tool = signal<string>(''),
  mode = signal<Mode>('final');
const TABS: [Tab, string, string][] = [
  ['claude', 'Claude', 'claude'],
  ['pecas', 'Peças', 'pieces'],
  ['peca', 'Material', 'material'],
  ['cena', 'Cena', 'scene'],
  ['receita', 'Receita', 'recipe'],
];
const MODES: [Mode, string][] = [
  ['final', 'Final'],
  ['argila', 'Argila'],
  ['malha', 'Malha'],
  ['cor', 'Cor'],
  ['normais', 'Relevo'],
  ['rugosidade', 'Rugosidade'],
  ['metal', 'Metal'],
  ['oclusao', 'Oclusão'],
  ['uv', 'UV'],
  ['grupos', 'Grupos'],
];
/** três colunas; um celular deitado, mesmo largo, fica com o painel ao lado do modelo */
const WIDE = '(min-width: 900px) and (min-height: 520px)',
  wide = () => matchMedia(WIDE).matches;

/** abre o último projeto; na primeira visita, um modelo pronto */
async function start() {
  if (new URLSearchParams(location.search).has('vazio')) return studio.refresh();
  const last = Studio.last();
  if (last)
    try {
      return await studio.openLocal(last);
    } catch {
      /* apagado: segue para o exemplo */
    }
  const first = GALLERY[0];
  if (first) await openSample(studio, first);
}
function Viewport() {
  const box = useRef<HTMLDivElement>(null),
    giz = useRef<Gizmo | null>(null);
  useEffect(() => {
    const c = document.createElement('canvas');
    c.setAttribute('aria-label', 'Modelo 3D. Arraste para girar.');
    c.tabIndex = 0;
    box.current!.prepend(c);
    const small = Math.min(screen.width, screen.height) < 600;
    let v: View;
    try {
      v = new View(c, studio.rt, {
        lights: small ? 2 : 4,
        shadow: small ? 1024 : 2048,
        samples: small ? 64 : 96,
        quality: small ? QUALITY.leve : QUALITY.alta,
        // janela aberta pelo conector só para o Claude: ninguém olha a tela, e o processador fica livre para as fotos
        loop: !new URLSearchParams(location.search).has('invisivel'),
      });
    } catch (e: any) {
      studio.say('Este navegador não abriu o WebGL 2, necessário para o 3D.', 'erro');
      return;
    }
    studio.connect(v);
    (window as any).argila = { studio, view: v, session };
    giz.current = new Gizmo(v, studio);
    v.onPick = (id, e) => {
      if (tool.value) return;
      const cur = studio.sel.value;
      studio.sel.value = id ? (e.shiftKey ? (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]) : [id]) : [];
      if (id && wide() && tab.value !== 'claude') tab.value = 'peca';
    };
    studio.ready = start().catch(() => {});
    startBridge(studio);
    startApp((f) => void studio.ready.then(() => openAny(studio, f)));
    return () => {
      v.dispose();
      studio.view = null;
    };
  }, []);
  useSignalEffect(() => {
    studio.view?.select(studio.sel.value);
  });
  useSignalEffect(() => {
    studio.view?.setMode(mode.value);
  });
  // com o pincel na mão, as alças de mover somem
  useSignalEffect(() => {
    const g = giz.current,
      on = !tool.value;
    if (!g || g.on === on) return;
    g.on = on;
    g.follow();
  });
  const st = studio.status.value,
    b = studio.busy.value,
    t = b ?? (st.cooking ? 'Preparando peças' : st.baking ? `Texturas ${st.baking[0]} de ${st.baking[1]}` : '');
  return (
    <main
      class="view"
      ref={box}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        void openAny(studio, [...(e.dataTransfer?.files ?? [])]);
      }}
    >
      {t && (
        <div class="busy" role="status">
          <i class="spin" />
          {t}
          {b && (
            <button class="ic s" aria-label="Parar" onClick={() => studio.stop()}>
              <Icon n="stop" s={16} />
            </button>
          )}
        </div>
      )}
      <GizmoBar g={giz} />
      {tool.value && <BrushBar key={tool.value} s={studio} kind={tool.value as any} end={() => (tool.value = '')} />}
      {!tool.value && <Player s={studio} />}
      <div class="viewbar">
        <label class="select">
          <span class="sr">Modo de exibição</span>
          <select value={mode.value} onChange={(e) => (mode.value = e.currentTarget.value as Mode)}>
            {MODES.map(([k, l]) => (
              <option value={k}>{l}</option>
            ))}
          </select>
          <Icon n="down" s={14} />
        </label>
        <button
          class="ic"
          aria-label="Enquadrar"
          title="Enquadrar (F)"
          onClick={() => studio.view?.focus(studio.sel.value.length ? studio.sel.value : undefined)}
        >
          <Icon n="frame" />
        </button>
      </div>
      {st.errors.length > 0 && !b && (
        <div class="err float" role="alert">
          {st.errors[0]}
        </div>
      )}
    </main>
  );
}
const handle = signal<'mover' | 'girar' | 'escalar'>('mover');
function GizmoBar({ g }: { g: { current: Gizmo | null } }) {
  const m = handle.value;
  useSignalEffect(() => {
    const k = handle.value;
    g.current?.setMode(k);
  });
  if (!studio.sel.value.length || tool.value) return null;
  return (
    <div class="gbar" role="radiogroup" aria-label="Alça">
      {(
        [
          ['mover', 'move', 'Mover (G)'],
          ['girar', 'turn', 'Girar (R)'],
          ['escalar', 'size', 'Escalar (S)'],
        ] as const
      ).map(([k, i, l]) => (
        <button class="ic" role="radio" aria-checked={m === k} aria-label={l} title={l} onClick={() => (handle.value = k)}>
          <Icon n={i} />
        </button>
      ))}
    </div>
  );
}
/** desfazer vale para o traço do pincel enquanto ele está na mão */
const undo = () => (tool.value ? session.value?.undo() : studio.undo()),
  redo = () => (tool.value ? session.value?.redo() : studio.redo());
function Top() {
  const d = studio.doc.value,
    sv = studio.saved.value,
    q = session.value,
    canUndo = tool.value ? !!q?.can.value.undo : studio.canUndo.value,
    canRedo = tool.value ? !!q?.can.value.redo : studio.canRedo.value;
  return (
    <header class="top">
      <button class="brand" onClick={() => (dialog.value = 'projetos')} aria-label="Modelos e projetos">
        <Mark />
        <span>Argila</span>
      </button>
      <input
        class="pname"
        aria-label="Nome do projeto"
        value={d.name}
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => studio.commit({ ...studio.doc.value, name: e.currentTarget.value.trim() || 'Sem título' })}
      />
      <span class="sv" title={sv === 'off' ? 'Este navegador não deixou salvar' : ''}>
        {studio.id.value ? (sv === 'sim' ? 'Salvo' : sv === 'off' ? 'Só nesta sessão' : 'Salvando') : ''}
      </span>
      <i class="grow" />
      <button class="ic" aria-label="Desfazer" title="Desfazer (Ctrl+Z)" disabled={!canUndo} onClick={undo}>
        <Icon n="undo" />
      </button>
      <button class="ic" aria-label="Refazer" title="Refazer (Ctrl+Shift+Z)" disabled={!canRedo} onClick={redo}>
        <Icon n="redo" />
      </button>
      <button class="btn" onClick={() => (dialog.value = 'projetos')}>
        <Icon n="folder" s={17} />
        <span>Modelos</span>
      </button>
      <button class="btn main" onClick={() => (dialog.value = 'exportar')}>
        <Icon n="export" s={17} />
        <span>Exportar</span>
      </button>
    </header>
  );
}
const Body = ({ t }: { t: Tab }) =>
  t === 'claude' ? (
    <ClaudePanel s={studio} />
  ) : t === 'pecas' ? (
    <Pieces s={studio} />
  ) : t === 'peca' ? (
    <Piece s={studio} tool={(x) => (tool.value = x)} />
  ) : t === 'cena' ? (
    <Scene s={studio} />
  ) : (
    <Recipe s={studio} />
  );
function App() {
  const [w, setW] = useState(wide()),
    t = tab.value,
    [tall, setTall] = useState(false);
  useEffect(() => {
    const m = matchMedia(WIDE),
      f = () => {
        setW(m.matches);
        if (m.matches && !tab.value) tab.value = 'claude';
      };
    f();
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement,
        typing = /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && (el as HTMLInputElement).type !== 'range';
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        void studio.save();
        return;
      }
      if (typing || dialog.value) return;
      if (e.key === ' ' && studio.anims.value.length && el.tagName !== 'BUTTON') {
        e.preventDefault();
        const p = studio.playing.value;
        p?.on ? studio.seek(p.t) : studio.play(p?.name ?? studio.anims.value[0].name);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        e.shiftKey ? redo() : undo();
      } else if (tool.value) {
        if (e.key === 'Escape') tool.value = '';
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        studio.duplicate();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        studio.remove();
      } else if (e.key === 'f' && !e.ctrlKey && !e.metaKey) studio.view?.focus(studio.sel.value.length ? studio.sel.value : undefined);
      else if (e.key === 'Escape') studio.sel.value = [];
      else if (!e.ctrlKey && !e.metaKey && !e.altKey) {
        const h = ({ g: 'mover', r: 'girar', s: 'escalar' } as const)[e.key.toLowerCase() as 'g'];
        if (h) handle.value = h;
      }
    };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, []);
  const side = t ?? 'claude',
    toast = studio.toast.value;
  const [seen, setSeen] = useState(0);
  useEffect(() => {
    if (!toast) return;
    const x = setTimeout(() => setSeen(toast.n), 4200);
    return () => clearTimeout(x);
  }, [toast?.n]);
  return (
    <div class={'app ' + (w ? 'wide' : 'slim') + (t && !w ? ' open' : '') + (tall ? ' tall' : '') + (tool.value ? ' brushing' : '')}>
      <Top />
      {w && (
        <aside class="left">
          <h2>Peças</h2>
          <Pieces s={studio} />
        </aside>
      )}
      <Viewport />
      {w ? (
        <aside class="right">
          <nav class="tabs" role="tablist">
            {TABS.filter((x) => x[0] !== 'pecas').map(([k, l]) => (
              <button role="tab" aria-selected={side === k || (side === 'pecas' && k === 'claude')} onClick={() => (tab.value = k)}>
                {l}
              </button>
            ))}
          </nav>
          <div class="scroll">
            <Body t={side === 'pecas' ? 'claude' : side} />
          </div>
        </aside>
      ) : (
        <>
          {t && !tool.value && (
            <section class="sheet" aria-label={TABS.find((x) => x[0] === t)![1]}>
              <button class="grip" aria-label={tall ? 'Diminuir painel' : 'Aumentar painel'} onClick={() => setTall(!tall)}>
                <i />
              </button>
              <div class="scroll">
                <Body t={t} />
              </div>
            </section>
          )}
          <nav class="dock" role="tablist">
            {TABS.map(([k, l, i]) => (
              <button
                role="tab"
                aria-selected={t === k}
                onClick={() => {
                  tab.value = t === k ? null : k;
                  setTall(false);
                }}
              >
                <Icon n={i} s={22} />
                {l}
              </button>
            ))}
          </nav>
        </>
      )}
      {dialog.value === 'projetos' && <Projects s={studio} onClose={() => (dialog.value = null)} />}
      {dialog.value === 'exportar' && <ExportDialog s={studio} onClose={() => (dialog.value = null)} />}
      {toast && toast.n !== seen && (
        <div class={'toast ' + toast.kind} role="status">
          {toast.text}
        </div>
      )}
    </div>
  );
}
export function mount(el: HTMLElement) {
  render(<App />, el);
}
export { pickFile, saveFile };
