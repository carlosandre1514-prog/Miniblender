import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { Icon } from './icons.tsx';

export const fmt = (v: number, step = 0.01) => {
  const d = Math.max(0, Math.min(5, -Math.floor(Math.log10(step) + 1e-9)));
  return v
    .toFixed(d)
    .replace(/(\.\d*?)0+$/, '$1')
    .replace(/\.$/, '')
    .replace('.', ',');
};
const parse = (s: string) => parseFloat(s.replace(',', '.'));
/** campo numérico que aceita vírgula e setas */
export function Num({
  value,
  onChange,
  step = 0.01,
  min = -Infinity,
  max = Infinity,
  label,
}: {
  value: number;
  onChange: (v: number) => void;
  step?: number;
  min?: number;
  max?: number;
  label: string;
}) {
  const [t, setT] = useState<string | null>(null);
  const done = () => {
    if (t !== null) {
      const v = parse(t);
      if (Number.isFinite(v)) onChange(Math.min(max, Math.max(min, v)));
      setT(null);
    }
  };
  return (
    <input
      class="num"
      type="text"
      inputMode="decimal"
      aria-label={label}
      value={t ?? fmt(value, step)}
      onFocus={(e) => e.currentTarget.select()}
      onInput={(e) => setT(e.currentTarget.value)}
      onBlur={done}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          done();
          e.currentTarget.blur();
        } else if (e.key === 'Escape') {
          setT(null);
          e.currentTarget.blur();
        } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
          e.preventDefault();
          onChange(Math.min(max, Math.max(min, value + (e.key === 'ArrowUp' ? 1 : -1) * step * (e.shiftKey ? 10 : 1))));
        }
      }}
    />
  );
}
export function Slider({
  label,
  value,
  min,
  max,
  step = 0.01,
  onChange,
  hint,
  onReset,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  hint?: string;
  onReset?: () => void;
}) {
  const k = max > min ? Math.max(0, Math.min(1, (value - min) / (max - min))) : 0;
  return (
    <div class="row slider" title={hint}>
      <label onDblClick={onReset}>{label}</label>
      <Num label={label} value={value} step={step} onChange={onChange} />
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={value}
        style={{ '--k': k } as any}
        onInput={(e) => onChange(+e.currentTarget.value)}
      />
    </div>
  );
}
export function Color({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const v = /^#[0-9a-f]{6}/i.test(value) ? value.slice(0, 7) : '#888888';
  return (
    <div class="row color">
      <label>{label}</label>
      <input
        class="hex"
        type="text"
        aria-label={`${label}, código`}
        value={v}
        onChange={(e) => {
          const t = e.currentTarget.value.trim(),
            h = /^#?[0-9a-f]{6}$/i.test(t) ? '#' + t.replace('#', '') : null;
          h ? onChange(h) : (e.currentTarget.value = v);
        }}
      />
      <span class="well" style={{ background: v }}>
        <input type="color" aria-label={label} value={v} onInput={(e) => onChange(e.currentTarget.value)} />
      </span>
    </div>
  );
}
export const Flag = ({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) => (
  <div class="row flag">
    <label>{label}</label>
    <button class="switch" role="switch" aria-checked={value} aria-label={label} onClick={() => onChange(!value)}>
      <i />
    </button>
  </div>
);
export const Choice = ({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: (string | [string, string])[];
  onChange: (v: string) => void;
}) => (
  <div class="row choice">
    <label>{label}</label>
    <span class="select">
      <select aria-label={label} value={value} onChange={(e) => onChange(e.currentTarget.value)}>
        {options.map((o) => {
          const [k, t] = Array.isArray(o) ? o : [o, o];
          return <option value={k}>{t}</option>;
        })}
      </select>
      <Icon n="down" s={14} />
    </span>
  </div>
);
export function Vec({
  label,
  value,
  onChange,
  step = 0.01,
  unit = '',
}: {
  label: string;
  value: [number, number, number];
  onChange: (v: [number, number, number]) => void;
  step?: number;
  unit?: string;
}) {
  return (
    <div class="row vec">
      <label>
        {label}
        {unit && <small> {unit}</small>}
      </label>
      <span class="xyz">
        {(['X', 'Y', 'Z'] as const).map((a, i) => (
          <span class={'ax ' + a}>
            <b>{a}</b>
            <Num
              label={`${label} ${a}`}
              value={value[i]}
              step={step}
              onChange={(v) => {
                const n = value.slice() as [number, number, number];
                n[i] = v;
                onChange(n);
              }}
            />
          </span>
        ))}
      </span>
    </div>
  );
}
export const Seg = ({
  value,
  options,
  onChange,
  label,
}: {
  value: string;
  options: [string, string][];
  onChange: (v: string) => void;
  label: string;
}) => (
  <div class="seg" role="radiogroup" aria-label={label}>
    {options.map(([k, t]) => (
      <button role="radio" aria-checked={k === value} onClick={() => onChange(k)}>
        {t}
      </button>
    ))}
  </div>
);
export function Fold({
  title,
  children,
  open = true,
  right,
}: {
  title: string;
  children: ComponentChildren;
  open?: boolean;
  right?: ComponentChildren;
}) {
  const [o, setO] = useState(open);
  return (
    <section class={'fold' + (o ? ' open' : '')}>
      <header>
        <button class="ttl" aria-expanded={o} onClick={() => setO(!o)}>
          <Icon n="right" s={14} w={2} />
          <h3>{title}</h3>
        </button>
        {right}
      </header>
      {o && <div class="body">{children}</div>}
    </section>
  );
}
/** janela sobreposta com foco preso e fechamento por Esc */
export function Dialog({
  title,
  onClose,
  children,
  wide,
}: {
  title: string;
  onClose: () => void;
  children: ComponentChildren;
  wide?: boolean;
}) {
  const r = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const old = document.activeElement as HTMLElement | null;
    r.current?.focus();
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    document.addEventListener('keydown', k, true);
    return () => {
      document.removeEventListener('keydown', k, true);
      old?.focus?.();
    };
  }, []);
  return (
    <div class="veil" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div class={'dialog' + (wide ? ' wide' : '')} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={r}>
        <header>
          <h2>{title}</h2>
          <button class="ic" aria-label="Fechar" onClick={onClose}>
            <Icon n="close" />
          </button>
        </header>
        <div class="body">{children}</div>
      </div>
    </div>
  );
}
/** baixar um arquivo; na página publicada quem salva é o próprio Claude */
export async function saveFile(name: string, data: Uint8Array | Blob | string, type = 'application/octet-stream') {
  const b = data instanceof Blob ? data : new Blob([data as any], { type }),
    c = (window as any).claude;
  if (c?.use) {
    const d = await c.use('downloads').catch(() => null);
    if (d) {
      await d.save({ filename: name, data: b });
      return;
    }
  }
  const u = URL.createObjectURL(b),
    a = document.createElement('a');
  a.href = u;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(u), 20000);
}
export const pickFile = (accept: string, multiple = false): Promise<File[]> =>
  new Promise((ok) => {
    const i = document.createElement('input');
    i.type = 'file';
    i.accept = accept;
    i.multiple = multiple;
    i.style.display = 'none';
    i.onchange = () => {
      ok([...(i.files ?? [])]);
      i.remove();
    };
    i.oncancel = () => {
      ok([]);
      i.remove();
    };
    document.body.append(i);
    i.click();
  });
