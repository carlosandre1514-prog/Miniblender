import type { Studio } from '../doc/studio.ts';
import { Icon } from './icons.tsx';

const SPEEDS = [0.25, 0.5, 1];
/** barra das animações do modelo: escolher, tocar, parar e correr o tempo */
export function Player({ s }: { s: Studio }) {
  const L = s.anims.value,
    p = s.playing.value,
    c = p && L.find((q) => q.name === p.name);
  if (!L.length) return null;
  return (
    <div class={'player' + (c ? ' on' : '')} role="group" aria-label="Animações">
      <button
        class="ic"
        aria-label={p?.on ? 'Pausar' : 'Tocar animação'}
        title={p?.on ? 'Pausar' : 'Tocar'}
        onClick={() => (p?.on ? s.seek(p.t) : s.play(c?.name ?? L[0].name))}
      >
        {s.show.waiting.value ? <i class="spin" /> : <Icon n={p?.on ? 'pause' : 'play'} />}
      </button>
      <label class="select">
        <span class="sr">Animação</span>
        <select
          value={c?.name ?? ''}
          onChange={(e) => {
            const k = e.currentTarget.value;
            k ? s.play(k, { from: 0 }) : s.rest();
          }}
        >
          <option value="">{c ? 'Em repouso' : 'Animações'}</option>
          {L.map((q) => (
            <option value={q.name}>{q.name}</option>
          ))}
        </select>
        <Icon n="down" s={14} />
      </label>
      {c && p && (
        <>
          <input
            type="range"
            aria-label="Instante da animação"
            min={0}
            max={c.seconds}
            step={0.01}
            value={p.t}
            style={{ '--k': p.t / c.seconds } as any}
            onInput={(e) => s.seek(+e.currentTarget.value)}
          />
          <output>{p.t.toFixed(1).replace('.', ',')} s</output>
          <button
            class="speed"
            aria-label={`Velocidade ${p.speed}`}
            title="Velocidade"
            onClick={() => {
              const v = SPEEDS[(SPEEDS.indexOf(p.speed) + 1) % SPEEDS.length];
              p.on ? s.play(c.name, { from: p.t, speed: v }) : (s.playing.value = { ...p, speed: v });
            }}
          >
            {String(p.speed).replace('.', ',')}×
          </button>
          {s.sounds.value.length > 0 && (
            <button
              class="ic"
              aria-label={s.show.loud.value ? 'Calar os sons' : 'Ligar os sons'}
              title={s.show.loud.value ? 'Calar os sons' : 'Ligar os sons'}
              onClick={() => (s.show.loud.value = !s.show.loud.value)}
            >
              <Icon n={s.show.loud.value ? 'speaker' : 'mute'} s={18} />
            </button>
          )}
          <button class="ic" aria-label="Voltar ao repouso" title="Voltar ao repouso" onClick={() => s.rest()}>
            <Icon n="close" s={17} />
          </button>
        </>
      )}
    </div>
  );
}
