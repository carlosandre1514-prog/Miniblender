/** Ajustes desenhados a partir da lista de controles: a mesma lista que o Claude recebe e que confere os valores. */
import type { Ctl, Value } from '../doc/ctl.ts';
import { Choice, Color, Num, fmt } from './controls.tsx';
import { Icon } from './icons.tsx';

/** régua que dá mais espaço à faixa usada: faixas enormes ficam finas perto do valor comum e largas no fim */
export function ruler(c: Ctl) {
  const a = c.min ?? 0,
    b = c.max ?? 1,
    d = Number(c.def) || 0,
    both = a < 0 && b > 0 && b - a > 12,
    pow = (q: number, top: number, mid: number) =>
      q >= 0.12 ? 1 : q > 0 ? Math.min(7, Math.log(q) / Math.log(mid)) : top > 50 ? 5 : top > 5 ? 3 : top > 1.5 ? 2 : 1;
  if (both) {
    const p = pow(Math.abs(d) / Math.max(b, -a), Math.max(b, -a), 0.3);
    return {
      to: (k: number) => {
        const x = 2 * k - 1;
        return Math.abs(x) ** p * (x < 0 ? a : b);
      },
      from: (v: number) => (1 + Math.sign(v) * Math.min(1, Math.abs(v) / (v < 0 ? -a : b)) ** (1 / p)) / 2,
    };
  }
  const p = pow((d - a) / (b - a), b - a, 0.4);
  return {
    to: (k: number) => a + (b - a) * k ** p,
    from: (v: number) => Math.min(1, Math.max(0, (v - a) / (b - a))) ** (1 / p),
  };
}
/** três algarismos bastam para um ajuste no dedo */
const tidy = (v: number, step: number) => {
  const s = Math.max(step, 10 ** (Math.floor(Math.log10(Math.abs(v) || 1)) - 2));
  return +(Math.round(v / s) * s).toPrecision(8);
};
export function Knob({ c, value, onChange }: { c: Ctl; value: number; onChange: (v: number) => void }) {
  const R = ruler(c),
    k = R.from(value),
    st = c.step ?? 0.01,
    fit = (v: number) => Math.min(c.max ?? Infinity, Math.max(c.min ?? -Infinity, v));
  return (
    <div class="row slider" title={c.hint}>
      <label onDblClick={() => onChange(Number(c.def))}>
        {c.label}
        {c.unit && <small> {c.unit}</small>}
      </label>
      <Num
        label={c.label}
        value={value}
        step={Math.min(st, 10 ** (Math.floor(Math.log10(Math.abs(value) || 1)) - 2))}
        onChange={(v) => onChange(fit(v))}
      />
      <input
        type="range"
        aria-label={c.label}
        aria-valuetext={`${fmt(value, st)}${c.unit ? ' ' + c.unit : ''}`}
        min={0}
        max={1000}
        step={1}
        value={Math.round(k * 1000)}
        style={{ '--k': k } as any}
        onInput={(e) => onChange(fit(tidy(R.to(+e.currentTarget.value / 1000), st)))}
      />
    </div>
  );
}
/** cor que pode ficar em branco */
function MaybeColor({ c, value, onChange }: { c: Ctl; value: string; onChange: (v: string) => void }) {
  if (!value)
    return (
      <div class="row" title={c.hint}>
        <label>{c.label}</label>
        <button class="btn ghost" onClick={() => onChange('#8a35ff')}>
          Escolher
        </button>
      </div>
    );
  return (
    <div class="maybe">
      <Color label={c.label} value={value} onChange={onChange} />
      <button class="ic s" aria-label={`${c.label}: tirar a cor`} title="Tirar a cor" onClick={() => onChange('')}>
        <Icon n="close" s={15} />
      </button>
    </div>
  );
}
export function CtlRow({ c, value, onChange }: { c: Ctl; value: Value | undefined; onChange: (v: Value) => void }) {
  const v = value ?? c.def;
  if (c.options) return <Choice label={c.label} value={String(v)} options={c.options} onChange={onChange} />;
  if (c.color)
    return c.def === '' ? (
      <MaybeColor c={c} value={String(v)} onChange={onChange} />
    ) : (
      <Color label={c.label} value={String(v)} onChange={onChange} />
    );
  return <Knob c={c} value={Number(v)} onChange={onChange} />;
}
/** nome que se edita tocando nele */
export const NameBox = ({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) => (
  <input
    class="nameb"
    aria-label={label}
    value={value}
    onFocus={(e) => e.currentTarget.select()}
    onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
    onChange={(e) => {
      const t = e.currentTarget.value.trim().slice(0, 60);
      t && t !== value ? onChange(t) : (e.currentTarget.value = value);
    }}
  />
);
/** quando acontece: os sinais que o projeto conhece, e um campo para outros */
export function When({ value, known, onChange }: { value: string[]; known: string[]; onChange: (v: string[]) => void }) {
  const all = [...new Set([...value, ...known])];
  return (
    <div class="when">
      <label>Acontece quando</label>
      <div class="chips">
        {all.map((k) => (
          <button
            aria-pressed={value.includes(k)}
            onClick={() => onChange(value.includes(k) ? value.filter((x) => x !== k) : [...value, k])}
          >
            {k.replace(/_/g, ' ')}
          </button>
        ))}
        <input
          class="chipin"
          aria-label="Outro acontecimento"
          placeholder="outro…"
          size={8}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          onChange={(e) => {
            const t = e.currentTarget.value.trim();
            e.currentTarget.value = '';
            if (t && !value.includes(t)) onChange([...value, t]);
          }}
        />
      </div>
    </div>
  );
}
