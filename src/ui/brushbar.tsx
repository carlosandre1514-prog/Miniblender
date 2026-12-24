import { signal } from '@preact/signals';
import { useEffect, useRef } from 'preact/hooks';
import type { BrushKind } from '../kernel/sculpt.ts';
import type { Studio } from '../doc/studio.ts';
import { B, type Kind, type PaintTool, Session } from './brush.ts';
import { Icon } from './icons.tsx';

/** sessão de pincel aberta, se houver */
export const session = signal<Session | null>(null);
const SCULPT: [BrushKind, string, string, string][] = [
  ['grab', 'Puxar', 'grab', 'Pega a massa e leva para onde o dedo for'],
  ['clay', 'Argila', 'clay', 'Soma massa em camadas'],
  ['inflate', 'Inflar', 'inflate', 'Estufa a superfície'],
  ['smooth', 'Alisar', 'smooth', 'Desmancha marcas (ou segure Shift em qualquer pincel)'],
  ['crease', 'Vincar', 'crease', 'Risca um sulco fino'],
  ['flatten', 'Achatar', 'flatten', 'Nivela a região'],
  ['pinch', 'Juntar', 'pinch', 'Aproxima os lados e afia'],
];
const PAINT: [PaintTool, string, string, string][] = [
  ['pincel', 'Pincel', 'paint', 'Pinta direto na peça'],
  ['borracha', 'Borracha', 'eraser', 'Tira a pintura e volta ao material'],
  ['gotas', 'Conta-gotas', 'dropper', 'Pega a cor de um ponto da peça'],
  ['balde', 'Balde', 'bucket', 'Pinta a peça inteira'],
];
const Range = ({
  label,
  value,
  min = 0,
  max = 1,
  step = 0.01,
  show,
  on,
}: {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  show?: string;
  on: (v: number) => void;
}) => (
  <label class="brange">
    <span>
      {label} <b>{show ?? Math.round(value * 100)}</b>
    </span>
    <input
      type="range"
      aria-label={label}
      min={min}
      max={max}
      step={step}
      value={value}
      style={{ '--k': (value - min) / (max - min) } as any}
      onInput={(e) => on(+e.currentTarget.value)}
    />
  </label>
);
const Toggle = ({
  icon,
  label,
  title,
  on,
  set,
}: {
  icon: string;
  label: string;
  title: string;
  on: boolean;
  set: (v: boolean) => void;
}) => (
  <button class="btool" aria-pressed={on} title={title} onClick={() => set(!on)}>
    <Icon n={icon} />
    {label}
  </button>
);
/** cores já usadas na peça, para repetir sem procurar */
const swatches = (s: Studio, id: string) => {
  const o = s.objs.value.find((q) => q.id === id);
  return [...new Set((JSON.stringify(o?.mats ?? []).match(/#[0-9a-f]{6}/gi) ?? []).map((c) => c.toLowerCase()))].slice(0, 7);
};

export function BrushBar({ s, kind, end }: { s: Studio; kind: Kind; end: () => void }) {
  const q = session.value,
    bar = useRef<HTMLElement>(null);
  const dead = useRef(false),
    open = async (id: string, faces?: number) => {
      try {
        const x = await Session.open(s, id, kind, faces);
        if (dead.current) return x.close();
        session.value = x;
        // a peça ocupa o espaço livre acima da barra
        if (!faces) requestAnimationFrame(() => s.view?.focus([id], { pad: (bar.current?.offsetHeight ?? 150) + 12 }));
      } catch (e: any) {
        if (dead.current) return;
        s.say(String(e?.message ?? e), 'erro');
        end();
      }
    },
    finer = async () => {
      const x = session.peek()!;
      if (x.faces > 320000) return s.say('Esta peça já está no máximo de detalhe.');
      session.value = null;
      await x.finish();
      // faces conta triângulos; o pedido é em quadrados
      await open(x.id, Math.max(52000, x.faces * 1.15));
    };
  useEffect(() => {
    const id = s.sel.value[s.sel.value.length - 1];
    if (id) void open(id);
    else {
      s.say('Escolha uma peça primeiro.', 'erro');
      end();
    }
    return () => {
      dead.current = true;
      session.peek()?.close();
      session.value = null;
    };
  }, []);
  // a peça mudou por fora: receita, desfazer, Claude
  const objs = s.objs.value;
  useEffect(() => {
    if (!session.peek()?.lost) return;
    s.say('A peça mudou por fora e o trabalho com o pincel foi encerrado.');
    end();
  }, [objs]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && (el as HTMLInputElement).type !== 'range') return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === '[') B.size.value = Math.max(4, Math.round(B.size.value / 1.15));
      else if (e.key === ']') B.size.value = Math.min(160, Math.round(B.size.value * 1.15) + 1);
      else if (/^[1-7]$/.test(e.key)) {
        const L = kind === 'esculpir' ? SCULPT : PAINT,
          t = L[+e.key - 1];
        if (t) kind === 'esculpir' ? (B.sculpt.value = t[0] as BrushKind) : (B.paint.value = t[0] as PaintTool);
      }
    };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  }, [kind]);
  if (!q)
    return (
      <div class="bbar wait" role="status">
        <i class="spin" />
        Preparando a peça
      </div>
    );
  const can = q.can.value,
    paint = kind === 'pintar',
    pt = B.paint.value,
    brushy = !paint || pt === 'pincel' || pt === 'borracha',
    done = () => {
      const x = session.peek();
      session.value = null;
      end();
      void x?.finish().catch((e) => s.say('Não deu para guardar: ' + (e?.message ?? e), 'erro'));
    };
  return (
    <section class="bbar" ref={bar} aria-label={paint ? 'Pintar' : 'Esculpir'}>
      <header>
        <strong>
          {paint ? 'Pintar' : 'Esculpir'} <span>{q.id}</span>
        </strong>
        <button class="ic" aria-label="Desfazer traço" title="Desfazer traço (Ctrl+Z)" disabled={!can.undo} onClick={() => q.undo()}>
          <Icon n="undo" />
        </button>
        <button class="ic" aria-label="Refazer traço" title="Refazer traço" disabled={!can.redo} onClick={() => q.redo()}>
          <Icon n="redo" />
        </button>
        <button class="btn ghost" onClick={end}>
          Cancelar
        </button>
        <button class="btn main" onClick={done}>
          Concluir
        </button>
      </header>
      <div class="btools" role="radiogroup" aria-label="Pincel">
        {(paint ? PAINT : SCULPT).map(([k, l, i, t]) => (
          <button
            class="btool"
            role="radio"
            aria-checked={paint ? pt === k : B.sculpt.value === k}
            title={t}
            onClick={() => (paint ? (B.paint.value = k as PaintTool) : (B.sculpt.value = k as BrushKind))}
          >
            <Icon n={i} />
            {l}
          </button>
        ))}
        <i class="sep" />
        {!paint && (
          <Toggle icon="dig" label="Cavar" title="Tira em vez de somar (ou segure Ctrl)" on={B.dig.value} set={(v) => (B.dig.value = v)} />
        )}
        {!paint && (
          <button class="btool" title="Guarda e divide a malha para detalhes menores" onClick={() => void finer()}>
            <Icon n="mesh" />
            Refinar
          </button>
        )}
        <Toggle icon="mirror" label="Espelhar" title="Repete do outro lado da peça" on={B.mirror.value} set={(v) => (B.mirror.value = v)} />
      </div>
      {paint && pt !== 'borracha' && (
        <div class="bcolors">
          <span class="well big" style={{ background: B.color.value }}>
            <input type="color" aria-label="Cor do pincel" value={B.color.value} onInput={(e) => (B.color.value = e.currentTarget.value)} />
          </span>
          {[...new Set([...swatches(s, q.id), '#f4f1ea', '#1b1d1f'])].map((c) => (
            <button
              class="sw"
              style={{ background: c }}
              aria-label={'Usar a cor ' + c}
              aria-pressed={c === B.color.value}
              onClick={() => (B.color.value = c)}
            />
          ))}
        </div>
      )}
      <div class="branges">
        {brushy && (
          <Range
            label="Tamanho"
            value={Math.sqrt(B.size.value)}
            min={2}
            max={12.6}
            step={0.05}
            show={String(Math.round(B.size.value * 2))}
            on={(v) => (B.size.value = Math.round(v * v))}
          />
        )}
        {paint ? (
          <>
            <Range label="Cobertura" value={B.cover.value} min={0.02} on={(v) => (B.cover.value = v)} />
            {brushy && <Range label="Dureza" value={B.hard.value} on={(v) => (B.hard.value = v)} />}
          </>
        ) : (
          <Range label="Força" value={B.force.value} min={0.02} on={(v) => (B.force.value = v)} />
        )}
        {paint && pt !== 'borracha' && (
          <>
            <button class="btool line" aria-pressed={B.surf.value} onClick={() => (B.surf.value = !B.surf.value)}>
              <Icon n={B.surf.value ? 'check' : 'plus'} s={16} />
              Mudar o brilho
            </button>
            {B.surf.value && (
              <>
                <Range label="Rugosidade" value={B.rough.value} on={(v) => (B.rough.value = v)} />
                <Range label="Metal" value={B.metal.value} on={(v) => (B.metal.value = v)} />
              </>
            )}
          </>
        )}
      </div>
    </section>
  );
}
