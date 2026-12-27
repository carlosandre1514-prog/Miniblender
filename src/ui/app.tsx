import { render } from 'preact';
import { signal, useSignalEffect } from '@preact/signals';
import { useEffect, useRef, useState } from 'preact/hooks';
import { type Area, Studio } from '../doc/studio.ts';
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
import { EffectEdit, Effects, FxBar, FxDialogs, fxDialog } from './effects.tsx';
import { SoundDesk, SoundDialogs, SoundEdit, Sounds, playSound, sonDialog } from './sounds.tsx';
import { GALLERY } from '../gallery.ts';
import { openAny } from '../io/import.ts';
import { startBridge } from '../claude/bridge.ts';
import { startApp } from './install.ts';
import './style.css';

export const base = new URL('.', document.baseURI).href;
export const studio = new Studio({ human: new URL('human.txt', base).href });
type Tab = 'claude' | 'pecas' | 'peca' | 'cena' | 'receita' | 'efeitos' | 'efeito' | 'sons' | 'som';
export const tab = signal<Tab | null>(null),
  dialog = signal<null | 'projetos' | 'exportar'>(null),
  tool = signal<string>(''),
  mode = signal<Mode>('final');
const TABS: Record<Tab, [string, string]> = {
  claude: ['Claude', 'claude'],
  pecas: ['Peças', 'pieces'],
  peca: ['Material', 'material'],
  cena: ['Cena', 'scene'],
  receita: ['Receita', 'recipe'],
  efeitos: ['Efeitos', 'fx'],
  efeito: ['Ajustes', 'sliders'],
  sons: ['Sons', 'sound'],
  som: ['Ajustes', 'sliders'],
};
/** áreas de trabalho: nome, ícone, abas (a segunda é a lista, que no computador fica à esquerda) e a aba de ajustes */
const AREAS: Record<Area, { name: string; icon: string; tabs: Tab[]; edit: Tab }> = {
  modelo: { name: 'Modelo', icon: 'cube', tabs: ['claude', 'pecas', 'peca', 'cena', 'receita'], edit: 'peca' },
  efeitos: { name: 'Efeitos', icon: 'fx', tabs: ['claude', 'efeitos', 'efeito', 'cena'], edit: 'efeito' },
  som: { name: 'Som', icon: 'sound', tabs: ['claude', 'sons', 'som'], edit: 'som' },
};
/** troca de área: solta o pincel e a seleção, que são só do modelo */
export function go(a: Area) {
  if (studio.area.value === a) return;
  tool.value = '';
  if (a !== 'modelo') studio.sel.value = [];
  if (a === 'efeitos' && studio.fxOpen.value === null) studio.fxOpen.value = studio.effects.value[0]?.nome ?? null;
  if (a === 'som' && studio.sonOpen.value === null) studio.sonOpen.value = studio.sounds.value[0]?.nome ?? null;
  studio.area.value = a;
  // um clarão ou uma bala passam do modelo: a câmera abre espaço para eles
  if (a === 'efeitos' && studio.fxOpen.value) studio.show.fit();
}
/** abre os ajustes do que acabou de ser escolhido; na lista do celular só quando é novo */
const edit = (now = false) => {
  if (now || wide()) tab.value = AREAS[studio.area.value].edit;
};
const MODES: [Mode, string][] = [
  ['final', 'Final'],
  ['argila', 'Forma'],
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
    const small = Math.min(screen.width, screen.height) < 600,
      hidden = new URLSearchParams(location.search).has('invisivel');
    let v: View;
    try {
      v = new View(c, studio.rt, {
        lights: small ? 2 : 4,
        shadow: small ? 1024 : 2048,
        samples: small ? 64 : 96,
        quality: small ? QUALITY.leve : QUALITY.alta,
        // janela aberta pelo conector só para o Claude: ninguém olha a tela, e o processador fica livre para as fotos
        loop: !hidden,
      });
    } catch (e: any) {
      studio.say('Este navegador não abriu o WebGL 2, necessário para o 3D.', 'erro');
      return;
    }
    if (hidden) {
      studio.show.clock.value = { ...studio.show.clock.value, on: false };
      studio.show.loud.value = false;
    }
    studio.connect(v);
    (window as any).forja = (window as any).argila = { studio, view: v, session };
    giz.current = new Gizmo(v, studio);
    v.onPick = (id, e) => {
      if (tool.value || studio.area.value !== 'modelo') return;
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
      on = !tool.value && studio.area.value === 'modelo';
    if (!g || g.on === on) return;
    g.on = on;
    g.follow();
  });
  const st = studio.status.value,
    a = studio.area.value,
    b = studio.busy.value,
    t = b ?? (st.cooking ? 'Preparando peças' : st.baking ? `Texturas ${st.baking[0]} de ${st.baking[1]}` : '');
  return (
    <main
      class={'view ' + a}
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
      {!tool.value && (a === 'efeitos' && !studio.playing.value ? <FxBar s={studio} /> : <Player s={studio} />)}
      {a === 'som' && <SoundDesk s={studio} />}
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
        {a === 'efeitos' && (
          <button
            class="ic"
            aria-pressed={studio.dark.value}
            aria-label="Fundo escuro"
            title="Fundo escuro, só para trabalhar"
            onClick={() => (studio.dark.value = !studio.dark.value)}
          >
            <Icon n="moon" s={18} />
          </button>
        )}
        <button class="ic" aria-label="Enquadrar" title="Enquadrar (F)" onClick={reframe}>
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
const reframe = () =>
  studio.area.value === 'efeitos' ? studio.show.fit() : studio.view?.focus(studio.sel.value.length ? studio.sel.value : undefined);
const handle = signal<'mover' | 'girar' | 'escalar'>('mover');
function GizmoBar({ g }: { g: { current: Gizmo | null } }) {
  const m = handle.value;
  useSignalEffect(() => {
    const k = handle.value;
    g.current?.setMode(k);
  });
  if (!studio.sel.value.length || tool.value || studio.area.value !== 'modelo') return null;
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
const Areas = () => (
  <nav class="areas" role="tablist" aria-label="Área de trabalho">
    {(Object.keys(AREAS) as Area[]).map((k) => (
      <button role="tab" aria-selected={studio.area.value === k} onClick={() => go(k)}>
        <Icon n={AREAS[k].icon} s={17} />
        {AREAS[k].name}
      </button>
    ))}
  </nav>
);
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
        <span>Forja Game 3D</span>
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
      <Areas />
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
  ) : t === 'efeitos' ? (
    <Effects s={studio} edit={edit} />
  ) : t === 'efeito' ? (
    <EffectEdit s={studio} />
  ) : t === 'sons' ? (
    <Sounds s={studio} edit={edit} />
  ) : t === 'som' ? (
    <SoundEdit
      s={studio}
      test={(ev) => (!wide() && studio.anims.value.length && (go('modelo'), (tab.value = null)), void studio.show.test(ev))}
    />
  ) : (
    <Recipe s={studio} />
  );
function App() {
  const [w, setW] = useState(wide()),
    t = tab.value,
    a = studio.area.value,
    A = AREAS[a],
    [tall, setTall] = useState(false);
  // a área pode mudar por aqui ou pelo Claude: a aba aberta acompanha
  useSignalEffect(() => {
    const T = AREAS[studio.area.value],
      k = tab.peek();
    if (k && !T.tabs.includes(k)) tab.value = wide() ? T.edit : T.tabs[1];
    else if (!k && studio.area.value !== 'modelo') tab.value = T.tabs[1];
  });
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
      if (typing || dialog.value || fxDialog.value || sonDialog.value) return;
      const where = studio.area.value;
      if (e.key === ' ' && el.tagName !== 'BUTTON' && where !== 'modelo' && !studio.playing.value) {
        e.preventDefault();
        const C = studio.show.clock;
        where === 'som' ? playSound(studio) : (C.value = { ...C.value, on: !C.value.on });
        return;
      }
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
      } else if (e.key === 'f' && !e.ctrlKey && !e.metaKey) reframe();
      else if (where !== 'modelo') {
        if (e.key !== 'Delete') return;
        if (where === 'efeitos' && studio.fxOpen.value) studio.dropFx(studio.fxOpen.value);
        if (where === 'som' && studio.sonOpen.value) studio.dropSound(studio.sonOpen.value);
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        studio.duplicate();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        studio.remove();
      } else if (e.key === 'Escape') studio.sel.value = [];
      else if (!e.ctrlKey && !e.metaKey && !e.altKey) {
        const h = ({ g: 'mover', r: 'girar', s: 'escalar' } as const)[e.key.toLowerCase() as 'g'];
        if (h) handle.value = h;
      }
    };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, []);
  const right = t && A.tabs.includes(t) && t !== A.tabs[1] ? t : a === 'modelo' ? 'claude' : A.edit,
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
          <h2>{TABS[A.tabs[1]][0]}</h2>
          <Body t={A.tabs[1]} />
        </aside>
      )}
      <Viewport />
      {w ? (
        <aside class="right">
          <nav class="tabs" role="tablist">
            {A.tabs
              .filter((_, i) => i !== 1)
              .map((k) => (
                <button role="tab" aria-selected={right === k} onClick={() => (tab.value = k)}>
                  {TABS[k][0]}
                </button>
              ))}
          </nav>
          <div class="scroll">
            <Body t={right} />
          </div>
        </aside>
      ) : (
        <>
          {t && A.tabs.includes(t) && !tool.value && (
            <section class="sheet" aria-label={TABS[t][0]}>
              <button class="grip" aria-label={tall ? 'Diminuir painel' : 'Aumentar painel'} onClick={() => setTall(!tall)}>
                <i />
              </button>
              <div class="scroll">
                <Body t={t} />
              </div>
            </section>
          )}
          <nav class="dock" role="tablist" style={{ '--n': A.tabs.length } as any}>
            {A.tabs.map((k) => (
              <button
                role="tab"
                aria-selected={t === k}
                onClick={() => {
                  tab.value = t === k ? null : k;
                  setTall(false);
                }}
              >
                <Icon n={TABS[k][1]} s={22} />
                {TABS[k][0]}
              </button>
            ))}
          </nav>
        </>
      )}
      {dialog.value === 'projetos' && <Projects s={studio} onClose={() => (dialog.value = null)} />}
      <FxDialogs s={studio} edit={() => edit(true)} />
      <SoundDialogs s={studio} edit={() => edit(true)} />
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
