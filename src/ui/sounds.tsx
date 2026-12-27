/** Área de Som: lista, catálogo, mesa com o desenho do som, ajustes por camada e arquivo WAV. */
import { signal } from '@preact/signals';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Studio } from '../doc/studio.ts';
import { origin } from '../doc/shelf.ts';
import { plain } from '../doc/ctl.ts';
import type { Voice } from '../sound/booth.ts';
import { GROUPS, KINDS, type Layer, MASTER, PART, type Sound, type Take, fixLayer, label, loops } from '../sound/engine.ts';
import { SOUND_PRESETS, type SoundPreset, soundOf } from '../sound/presets.ts';
import { measure, mono, outline, spectrum } from '../sound/metrics.ts';
import { wav } from '../sound/dsp.ts';
import { Dialog, Flag, Fold, pickFile, saveFile } from './controls.tsx';
import { CtlRow, NameBox, When } from './ctl.tsx';
import { known } from './effects.tsx';
import { Icon } from './icons.tsx';

export const sonDialog = signal<null | 'novo' | 'trocar'>(null);
/** o que está tocando na mesa ou no catálogo */
const playing = signal<{ key: string; voice: Voice } | null>(null);
const loading = signal('');
const variation = signal(0);
const FAMILY = [...new Set(SOUND_PRESETS.map((p) => p.grupo))];
const AUDIO = 'audio/*,.wav,.mp3,.ogg,.oga,.m4a,.aac,.flac,.opus,.webm';

function stop() {
  playing.value?.voice.stop();
  playing.value = null;
}
/** toca, ou para se já era este */
async function toggle(s: Studio, key: string, x: Sound, v = 0, from = 0) {
  const was = playing.value?.key;
  stop();
  if (was === key && !from) return;
  loading.value = key;
  try {
    const voice = await s.booth.play(x, { variation: v, from });
    if (loading.value !== key) return voice?.stop();
    if (!voice) return s.say('Este navegador não toca som.', 'erro');
    playing.value = { key, voice };
    void voice.done.then(() => playing.value?.voice === voice && (playing.value = null));
  } catch (e: any) {
    s.say(e.message ?? String(e), 'erro');
  } finally {
    if (loading.value === key) loading.value = '';
  }
}
/** barra de espaço: toca ou para o som aberto */
export const playSound = (s: Studio) => {
  const x = s.sounds.value.find((q) => q.nome === s.sonOpen.value);
  if (x) void toggle(s, 's:' + x.nome, x, Math.min(variation.value, Math.max(1, Math.round(x.variacoes)) - 1));
};
const PlayBtn = ({ s, k, x, v = 0, small, name }: { s: Studio; k: string; x: () => Sound; v?: number; small?: boolean; name: string }) => {
  const on = playing.value?.key === k,
    wait = loading.value === k;
  return (
    <button
      class={'ic play' + (small ? ' s' : '')}
      aria-label={on ? `Parar ${name}` : `Tocar ${name}`}
      title={on ? 'Parar' : 'Tocar'}
      onClick={() => void toggle(s, k, x(), v)}
    >
      {wait ? <i class="spin" /> : <Icon n={on ? 'stop' : 'play'} s={small ? 17 : 20} />}
    </button>
  );
};
const when = (x: Sound) => (x.quando?.length ? x.quando.map((k) => k.replace(/_/g, ' ')).join(', ') : label(x));

async function bring(s: Studio) {
  for (const f of await pickFile(AUDIO, true))
    try {
      await s.addTake(f, f.name);
    } catch (e: any) {
      s.say(e.message ?? String(e), 'erro');
    }
}
export function Sounds({ s, edit }: { s: Studio; edit: () => void }) {
  const L = s.sounds.value;
  return (
    <div class="panel sonlist">
      <div class="adds">
        <button class="btn main" onClick={() => (sonDialog.value = 'novo')}>
          <Icon n="plus" s={17} />
          Som
        </button>
        <button class="btn" onClick={() => void bring(s).then(edit)}>
          Trazer gravação
        </button>
      </div>
      {!L.length && (
        <p class="empty">
          Tiros, recargas, passos, explosões, energia, criaturas e ambientes, feitos aqui na hora. Escolha um pronto e ajuste.
        </p>
      )}
      <ul class="items">
        {L.map((x) => (
          <li class={'item' + (x.nome === s.sonOpen.value ? ' on' : '')} key={x.nome}>
            <PlayBtn s={s} k={'s:' + x.nome} x={() => x} small name={x.nome} />
            <button
              class="nm"
              aria-pressed={x.nome === s.sonOpen.value}
              onClick={() => {
                s.sonOpen.value = x.nome;
                variation.value = 0;
                edit();
              }}
            >
              <b>{x.nome}</b>
              <small>{when(x)}</small>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------- ajustes ---------- */
function LayerEdit({ s, x, i }: { s: Studio; x: Sound; i: number }) {
  const l = x.camadas[i],
    K = KINDS[l.fonte],
    [open, setOpen] = useState(x.camadas.length === 1),
    put = (L: Layer[], tag = '') => s.putSound({ ...x, camadas: L }, x.nome, tag),
    set = (k: string, v: any) => {
      const n = { ...l, [k]: v };
      if (v === undefined) delete n[k];
      put(
        x.camadas.map((y, j) => (j === i ? n : y)),
        `${i}:${k}`,
      );
    };
  return (
    <li class={'layer' + (l.mudo ? ' off' : '')}>
      <header>
        <button class="nm" aria-expanded={open} onClick={() => setOpen(!open)}>
          <Icon n="right" s={14} w={2} />
          <span>{K.name}</span>
        </button>
        <button
          class="ic s"
          aria-label={l.mudo ? 'Ligar camada' : 'Calar camada'}
          title={l.mudo ? 'Ligar' : 'Calar'}
          onClick={() => set('mudo', l.mudo ? undefined : true)}
        >
          <Icon n={l.mudo ? 'mute' : 'speaker'} s={16} />
        </button>
      </header>
      {open && (
        <div class="body">
          <p class="tip">{K.note}</p>
          {K.ctl.map((c) => (
            <CtlRow key={c.k} c={c} value={l[c.k] as any} onChange={(v) => set(c.k, v)} />
          ))}
          <h4>Na mistura</h4>
          {PART.map((c) => (
            <CtlRow key={'p' + c.k} c={c} value={l[c.k] as any} onChange={(v) => set(c.k, v)} />
          ))}
          <div class="acts line">
            <button
              class="ic"
              aria-label="Duplicar camada"
              title="Duplicar"
              onClick={() => put([...x.camadas.slice(0, i + 1), { ...l }, ...x.camadas.slice(i + 1)])}
            >
              <Icon n="copy" s={18} />
            </button>
            <button
              class="ic"
              aria-label="Apagar camada"
              title="Apagar"
              disabled={x.camadas.length < 2}
              onClick={() => put(x.camadas.filter((_, j) => j !== i))}
            >
              <Icon n="trash" s={18} />
            </button>
          </div>
        </div>
      )}
    </li>
  );
}
export function SoundEdit({ s, test }: { s: Studio; test: (ev: string) => void }) {
  const x = s.sounds.value.find((q) => q.nome === s.sonOpen.value);
  if (!x)
    return (
      <div class="panel">
        <p class="empty">{s.sounds.value.length ? 'Escolha um som da lista para ajustar.' : 'Nenhum som ainda. Comece por um pronto.'}</p>
        <button class="btn" onClick={() => (sonDialog.value = 'novo')}>
          <Icon n="plus" s={17} />
          Som
        </button>
      </div>
    );
  const set = (p: Partial<Sound>, tag = '') => {
    const n = { ...x, ...p } as any;
    for (const k in p) if (n[k] === undefined) delete n[k];
    s.putSound(n, x.nome, tag);
  };
  return (
    <div class="panel" key={x.nome}>
      <div class="who">
        <NameBox label="Nome do som" value={x.nome} onChange={(v) => s.putSound({ ...x, nome: s.freeSound(v) }, x.nome)} />
        <span class="acts">
          <button
            class="ic"
            aria-label="Duplicar"
            title="Duplicar"
            onClick={() => {
              const nome = s.freeSound(x.nome);
              s.putSound({ ...x, nome });
              s.sonOpen.value = nome;
            }}
          >
            <Icon n="copy" s={18} />
          </button>
          {origin(s.doc.value.sons, x.nome) === 'mudado' && (
            <button
              class="ic"
              aria-label="Voltar ao que a receita fez"
              title="Voltar ao que a receita fez"
              onClick={() => s.restoreSound(x.nome)}
            >
              <Icon n="reset" s={18} />
            </button>
          )}
          <button class="ic" aria-label="Apagar" title="Apagar" onClick={() => s.dropSound(x.nome)}>
            <Icon n="trash" s={18} />
          </button>
        </span>
      </div>
      <Fold title="Do que é feito">
        <ul class="layers">
          {x.camadas.map((l, i) => (
            <LayerEdit key={i + l.fonte} s={s} x={x} i={i} />
          ))}
        </ul>
        <label class="select addl">
          <span class="sr">Somar camada</span>
          <select
            value=""
            onChange={(e) => {
              const t = e.currentTarget.value;
              e.currentTarget.value = '';
              if (t) set({ camadas: [...x.camadas, fixLayer({ fonte: t }, x.nome)] });
            }}
          >
            <option value="">Somar camada…</option>
            {GROUPS.map(([g, L]) => (
              <optgroup label={g}>
                {L.filter((k) => k.id !== 'amostra').map((k) => (
                  <option value={k.id}>{k.name}</option>
                ))}
              </optgroup>
            ))}
          </select>
          <Icon n="plus" s={16} />
        </label>
        <button class="btn ghost" onClick={() => (sonDialog.value = 'trocar')}>
          Trocar por outro som pronto
        </button>
      </Fold>
      <Fold title="Lugar e volume">
        {MASTER.map((c) => (
          <CtlRow key={c.k} c={c} value={(x as any)[c.k]} onChange={(v) => set({ [c.k]: v } as any, c.k)} />
        ))}
        <Flag label="Repete sem emenda" value={loops(x)} onChange={(v) => set({ repete: v })} />
      </Fold>
      <Fold title="No jogo">
        <When value={x.quando ?? []} known={known(s)} onChange={(v) => set({ quando: v.length ? v : undefined })} />
        {x.quando?.length ? (
          <button class="btn" disabled={s.show.waiting.value} onClick={() => test(x.quando![0])}>
            {s.show.waiting.value ? <i class="spin" /> : <Icon n="target" s={17} />}
            Testar com a animação
          </button>
        ) : null}
      </Fold>
    </div>
  );
}

/* ---------- mesa ---------- */
const hz = (f: number) => (f >= 1000 ? `${fmt1(f / 1000)} kHz` : `${Math.round(f)} Hz`),
  fmt1 = (v: number, d = 1) => v.toFixed(d).replace(/\.0+$/, '').replace('.', ','),
  LO = 40,
  HI = 20000,
  /** passo do eixo do tempo: de 4 a 8 marcas */ ticks = (d: number) => {
    const p = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 30, 60].find((q) => d / q <= 7) ?? 120;
    return Array.from({ length: Math.floor(d / p + 1e-6) + 1 }, (_, i) => i * p);
  };
const rgb = (s: string): [number, number, number] => {
  const m = /^#(..)(..)(..)/.exec(s.trim());
  return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [128, 128, 128];
};
/** onda e espectro do som aberto; tocar no desenho ouve daquele ponto */
function Scope({ t, onSeek, at }: { t: Take; onSeek: (sec: number) => void; at: () => number | null }) {
  const box = useRef<HTMLDivElement>(null),
    wave = useRef<HTMLCanvasElement>(null),
    spec = useRef<HTMLCanvasElement>(null),
    head = useRef<HTMLElement>(null),
    [w, setW] = useState(0),
    [theme, setTheme] = useState(0),
    [tip, setTip] = useState<{ x: number; y: number; text: string } | null>(null),
    x = useMemo(() => mono(t), [t]),
    dur = x.length / t.rate;
  useEffect(() => {
    const o = new ResizeObserver(() => box.current && setW(box.current.clientWidth));
    o.observe(box.current!);
    const m = matchMedia('(prefers-color-scheme: light)'),
      f = () => setTheme((q) => q + 1);
    m.addEventListener('change', f);
    return () => {
      o.disconnect();
      m.removeEventListener('change', f);
    };
  }, []);
  const S = useMemo(
    () => (w ? spectrum(x, Math.min(520, Math.max(120, Math.round(w / 2))), 96, LO, HI) : null),
    [x, w > 0 && Math.round(w / 80)],
  );
  useEffect(() => {
    if (!w) return;
    const css = getComputedStyle(box.current!),
      col = (k: string) => rgb(css.getPropertyValue(k)),
      dpr = Math.min(2, devicePixelRatio || 1),
      A = col('--accent'),
      B = col('--sink'),
      C = col('--text');
    {
      const c = wave.current!,
        W = Math.round(w * dpr),
        H = Math.round(c.clientHeight * dpr);
      c.width = W;
      c.height = H;
      const g = c.getContext('2d')!,
        o = outline(x, W);
      g.fillStyle = css.getPropertyValue('--line');
      g.fillRect(0, H / 2 - dpr / 2, W, dpr);
      g.fillStyle = `rgb(${A})`;
      for (let i = 0; i < W; i++) {
        const a = H / 2 - (o[2 * i + 1] * H) / 2,
          b = H / 2 - (o[2 * i] * H) / 2;
        g.fillRect(i, a, 1, Math.max(dpr, b - a));
      }
    }
    if (S) {
      const rows = 96,
        cols = S.length / rows,
        im = new ImageData(cols, rows),
        mix = (p: number[], q: number[], k: number, i: number) => p[i] + (q[i] - p[i]) * k;
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++) {
          const v = S[r * cols + c] ** 1.25,
            j = 4 * ((rows - 1 - r) * cols + c);
          for (let i = 0; i < 3; i++) im.data[j + i] = v < 0.62 ? mix(B, A, v / 0.62, i) : mix(A, C, (v - 0.62) / 0.38, i);
          im.data[j + 3] = 255;
        }
      const c = spec.current!;
      c.width = cols;
      c.height = rows;
      c.getContext('2d')!.putImageData(im, 0, 0);
    }
  }, [x, S, w, theme]);
  // cabeça de leitura: anda direto no elemento, sem redesenhar o resto
  useEffect(() => {
    let r = 0;
    const f = () => {
      const p = at();
      if (head.current) {
        head.current.style.opacity = p === null ? '0' : '1';
        if (p !== null) head.current.style.left = `${(p / dur) * 100}%`;
      }
      r = requestAnimationFrame(f);
    };
    f();
    return () => cancelAnimationFrame(r);
  }, [dur, at]);
  const where = (e: PointerEvent) => {
    const b = box.current!.getBoundingClientRect();
    return Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)) * dur;
  };
  return (
    <div
      class="scope"
      ref={box}
      onPointerMove={(e) => {
        const b = box.current!.getBoundingClientRect(),
          q = spec.current!.getBoundingClientRect(),
          sec = where(e),
          k = 1 - (e.clientY - q.top) / q.height;
        setTip({
          x: e.clientX - b.left,
          y: e.clientY - b.top,
          text: `${fmt1(sec, 2)} s` + (k >= 0 && k <= 1 ? ` · ${hz(LO * (HI / LO) ** k)}` : ''),
        });
      }}
      onPointerLeave={() => setTip(null)}
      onClick={(e) => onSeek(where(e as any))}
    >
      <canvas ref={wave} class="wave" aria-label="Onda do som" />
      <div class="specbox">
        <canvas ref={spec} class="spec" aria-label="Frequências ao longo do tempo" />
        {[100, 1000, 10000].map((f) => (
          <span class="hz" style={{ bottom: `${(Math.log(f / LO) / Math.log(HI / LO)) * 100}%` }}>
            {hz(f)}
          </span>
        ))}
      </div>
      <div class="secs">
        {ticks(dur).map((v) => (
          <span style={{ left: `${(v / dur) * 100}%` }}>{fmt1(v, v < 1 && dur < 1 ? 2 : 1)}</span>
        ))}
      </div>
      <i class="head" ref={head as any} />
      {tip && (
        <span class="tipbox" style={{ left: `${Math.min(tip.x, (box.current?.clientWidth ?? 0) - 110)}px`, top: `${tip.y}px` }}>
          {tip.text}
        </span>
      )}
    </div>
  );
}
const QUICK = ['ak47', 'recarga_ak', 'passo_concreto', 'granada', 'cristal', 'dragao'];
export function SoundDesk({ s }: { s: Studio }) {
  const x = s.sounds.value.find((q) => q.nome === s.sonOpen.value),
    n = x ? Math.max(1, Math.round(x.variacoes)) : 1,
    v = Math.min(variation.value, n - 1),
    [t, setT] = useState<Take | null>(null),
    [busy, setBusy] = useState(false),
    k = x ? 's:' + x.nome : '';
  useEffect(() => {
    if (!x) return setT(null);
    let on = true;
    // quem arrasta um ajuste não quer um cálculo por milímetro
    const w = setTimeout(
      () => {
        setBusy(true);
        s.booth.take(x, v).then(
          (q) => {
            if (!on) return;
            setT(q);
            setBusy(false);
          },
          (e) => {
            if (!on) return;
            setBusy(false);
            s.say(e.message ?? String(e), 'erro');
          },
        );
      },
      s.booth.ready(x, v) ? 0 : 160,
    );
    return () => {
      on = false;
      clearTimeout(w);
    };
  }, [x, v]);
  const m = useMemo(() => t && measure(t), [t]),
    at = useMemo(() => () => (playing.value?.key === k ? playing.value.voice.at() : null), [k]);
  if (!x)
    return (
      <div class="desk empty0">
        <h2>Mesa de som</h2>
        <p>Escolha um som para ouvir e ver a onda dele.</p>
        <div class="chips">
          {QUICK.map((id) => {
            const p = SOUND_PRESETS.find((q) => q.id === id);
            return (
              p && (
                <button
                  onClick={() => {
                    addPreset(s, p);
                    s.booth.unlock();
                    void toggle(
                      s,
                      's:' + s.sonOpen.value,
                      s.sounds.value.find((q) => q.nome === s.sonOpen.value)!,
                    );
                  }}
                >
                  {p.nome}
                </button>
              )
            );
          })}
        </div>
      </div>
    );
  return (
    <div class={'desk' + (busy ? ' wait' : '')}>
      <header>
        <PlayBtn s={s} k={k} x={() => x} v={v} name={x.nome} />
        <b>{x.nome}</b>
        {n > 1 && (
          <span class="vars" role="group" aria-label="Variação">
            <button class="ic s" aria-label="Variação anterior" onClick={() => (variation.value = (v + n - 1) % n)}>
              <Icon n="left" s={16} />
            </button>
            <span>
              {v + 1} de {n}
            </span>
            <button class="ic s" aria-label="Próxima variação" onClick={() => (variation.value = (v + 1) % n)}>
              <Icon n="right" s={16} />
            </button>
          </span>
        )}
        <button class="btn" onClick={() => void saveWav(s, x)}>
          <Icon n="import" s={17} />
          WAV
        </button>
      </header>
      {t && <Scope t={t} at={at} onSeek={(sec) => void toggle(s, k, x, v, Math.max(0.0001, sec))} />}
      {m && (
        <p class="meas">
          <span>{fmt1(m.seconds, 2)} s</span>
          <span title="Volume percebido no trecho mais forte">{fmt1(m.loud)} LUFS</span>
          <span title="Quanto o pico passa da média: alto = estalado">{fmt1(m.crest)} dB de ataque</span>
          <span title="Centro do espectro">{hz(m.center)}</span>
        </p>
      )}
    </div>
  );
}
/** um arquivo por variação; mais de um sai num zip */
export async function saveWav(s: Studio, x: Sound) {
  const n = Math.max(1, Math.round(x.variacoes)),
    base =
      x.nome
        .normalize('NFD')
        .replace(/[^\w -]/g, '')
        .trim()
        .replace(/ +/g, '_')
        .toLowerCase() || 'som';
  const L = await Promise.all(Array.from({ length: n }, (_, v) => s.booth.take(x, v)));
  if (n === 1) return saveFile(`${base}.wav`, wav(L[0].ch, 24), 'audio/wav');
  const { zipSync } = await import('fflate');
  return saveFile(
    `${base}.zip`,
    zipSync(Object.fromEntries(L.map((t, i) => [`${base}_${i + 1}.wav`, wav(t.ch, 24)])), { level: 0 }),
    'application/zip',
  );
}

/* ---------- catálogo ---------- */
function addPreset(s: Studio, p: SoundPreset, swap = false) {
  const cur = s.sounds.value.find((q) => q.nome === s.sonOpen.value);
  if (swap && cur) {
    s.putSound({ ...soundOf(cur.nome, p.id), ...(cur.quando ? { quando: cur.quando } : {}) });
    return;
  }
  const nome = s.freeSound(p.nome);
  s.putSound(soundOf(nome, p.id));
  s.sonOpen.value = nome;
  variation.value = 0;
}
export function SoundDialogs({ s, edit }: { s: Studio; edit: () => void }) {
  const [g, setG] = useState(FAMILY[0]),
    [q, setQ] = useState(''),
    d = sonDialog.value,
    close = () => {
      stop();
      sonDialog.value = null;
    };
  if (!d) return null;
  const w = plain(q),
    L = SOUND_PRESETS.filter((p) => (w ? plain(p.nome + p.nota + p.grupo + p.id).includes(w) : p.grupo === g));
  return (
    <Dialog title={d === 'trocar' ? 'Trocar o som' : 'Sons prontos'} wide onClose={close}>
      <input
        class="find"
        type="search"
        placeholder="Procurar: AK-47, passos, vidro…"
        aria-label="Procurar som"
        value={q}
        onInput={(e) => setQ(e.currentTarget.value)}
      />
      {!w && (
        <div class="chips">
          {FAMILY.map((k) => (
            <button aria-pressed={k === g} onClick={() => setG(k)}>
              {k}
            </button>
          ))}
        </div>
      )}
      <ul class="items two">
        {L.map((p) => (
          <li class="item" key={p.id}>
            <PlayBtn s={s} k={'p:' + p.id} x={() => soundOf(p.nome, p.id)} small name={p.nome} />
            <button
              class="nm"
              onClick={() => {
                addPreset(s, p, d === 'trocar');
                close();
                edit();
              }}
            >
              <b>{p.nome}</b>
              <small>{p.nota}</small>
            </button>
            <Icon n="plus" s={16} />
          </li>
        ))}
      </ul>
      {!L.length && <p class="empty">Nada com esse nome.</p>}
    </Dialog>
  );
}
