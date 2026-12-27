/** Área de Efeitos: lista, catálogo, ajustes por camada e a barra do tempo. */
import { signal } from '@preact/signals';
import { useState } from 'preact/hooks';
import type { Studio } from '../doc/studio.ts';
import type { V3 } from '../kernel/math.ts';
import { origin } from '../doc/shelf.ts';
import { KITS } from '../doc/kits.ts';
import { plain } from '../doc/ctl.ts';
import { happenings } from '../fx/cues.ts';
import { type Effect, FX_KINDS, FX_MASTER, type FxLayer, MASKS, PATTERNS, SHAPES, type Spot, duration, fixFxLayer } from '../fx/engine.ts';
import { FX_PRESETS, type FxPreset, effectOf } from '../fx/presets.ts';
import { SOLIDS } from '../fx/solids.ts';
import thumbs from '../assets/efeitos.webp?url';
import { Choice, Dialog, Flag, Fold, Vec } from './controls.tsx';
import { CtlRow, NameBox, When } from './ctl.tsx';
import { Icon } from './icons.tsx';

export const fxDialog = signal<null | 'novo' | 'trocar' | 'arma'>(null);
const COLS = 10,
  GROUPS = [...new Set(FX_PRESETS.map((p) => p.grupo))],
  SPOTS: [string, string][] = [
    ['', 'Automático'],
    ['centro', 'Centro'],
    ['+x', 'Lado +X'],
    ['-x', 'Lado −X'],
    ['+y', 'Em cima (+Y)'],
    ['-y', 'Embaixo (−Y)'],
    ['+z', 'Lado +Z'],
    ['-z', 'Lado −Z'],
    ['ponto', 'Num ponto'],
  ];
const words = (k: string) => k.replace(/_/g, ' ');
/** quando e onde, numa linha */
const about = (e: Effect) =>
  [e.continuo ? 'sempre' : e.quando?.length ? e.quando.map(words).join(', ') : 'só no teste', e.peca ? words(e.peca) : '']
    .filter(Boolean)
    .join(' · ');

export function Effects({ s, edit }: { s: Studio; edit: () => void }) {
  const L = s.effects.value,
    open = s.fxOpen.value;
  return (
    <div class="panel fxlist">
      <div class="adds">
        <button class="btn main" onClick={() => (fxDialog.value = 'novo')}>
          <Icon n="plus" s={17} />
          Efeito
        </button>
        <button class="btn" onClick={() => (fxDialog.value = 'arma')}>
          Conjunto de arma
        </button>
      </div>
      {!L.length && (
        <p class="empty">Fogo do tiro, bala, fumaça, faíscas, raios e skins com luz. Escolha um modelo pronto e ajuste do seu jeito.</p>
      )}
      <ul class="items">
        {L.map((e) => (
          <li class={'item' + (e.nome === open ? ' on' : '') + (e.oculto ? ' off' : '')} key={e.nome}>
            <button
              class="nm"
              aria-pressed={e.nome === open}
              onClick={() => {
                s.fxOpen.value = e.nome;
                s.show.clock.value = { ...s.show.clock.value, t: 0, on: true };
                edit();
              }}
            >
              <b>{e.nome}</b>
              <small>{about(e)}</small>
            </button>
            <button
              class="ic s"
              aria-label={e.oculto ? `Mostrar ${e.nome}` : `Esconder ${e.nome}`}
              title={e.oculto ? 'Mostrar' : 'Esconder'}
              onClick={() => s.putFx({ ...e, oculto: e.oculto ? undefined : true })}
            >
              <Icon n={e.oculto ? 'eyeoff' : 'eye'} s={17} />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------- ajustes ---------- */
const kindName = (l: FxLayer) =>
  l.nome ??
  (l.tipo === 'particulas'
    ? (SHAPES[String(l.forma ?? 'ponto')]?.name ?? 'Partículas')
    : l.tipo === 'skin'
      ? `Skin: ${PATTERNS[String(l.padrao ?? 'pulso')]?.name ?? ''}`
      : l.tipo === 'objeto'
        ? (SOLIDS[String(l.modelo ?? '')]?.name ?? 'Objeto')
        : FX_KINDS[l.tipo].name);
/** controles que só fazem sentido com outra escolha feita */
const useful = (l: FxLayer, k: string, once: boolean): boolean => {
  const o = String(l.origem ?? 'ponto');
  if (k === 'raio' && l.tipo === 'particulas') return !['ponto', 'superficie'].includes(o);
  if (k === 'comprimento') return ['linha', 'caixa'].includes(o);
  if (k === 'quique') return String(l.chao ?? (l.tipo === 'objeto' ? 'quica' : 'ignora')) === 'quica';
  if (k === 'alvo') return String(l.onde) === 'cor';
  if (k === 'ritmo') return !['clarao', 'constante', 'carrega'].includes(String(l.curva ?? (l.tipo === 'skin' ? 'pulso' : 'clarao')));
  if (l.tipo === 'skin' && (k === 'inicio' || k === 'dura')) return once;
  if (l.tipo === 'raio' && l.forma === 'feixe') return !['desvio', 'ramos', 'trechos', 'troca'].includes(k);
  return true;
};
function LayerEdit({ s, e, i }: { s: Studio; e: Effect; i: number }) {
  const l = e.camadas[i],
    K = FX_KINDS[l.tipo],
    groups = [...new Set(K.ctl.map((c) => c.group!))],
    [open, setOpen] = useState(e.camadas.length === 1),
    [tab, setTab] = useState(groups[0]),
    put = (L: FxLayer[], tag = '') => s.putFx({ ...e, camadas: L }, e.nome, tag),
    set = (k: string, v: any) => {
      const n = { ...l, [k]: v };
      if (v === undefined) delete n[k];
      put(
        e.camadas.map((x, j) => (j === i ? n : x)),
        `${i}:${k}`,
      );
    },
    move = (d: number) => {
      const L = e.camadas.slice();
      [L[i], L[i + d]] = [L[i + d], L[i]];
      put(L);
    },
    peca = s.objs.value.filter((o) => o.mesh).map((o) => o.id);
  return (
    <li class={'layer' + (l.oculta ? ' off' : '')}>
      <header>
        <button class="nm" aria-expanded={open} onClick={() => setOpen(!open)}>
          <i class="dot" style={{ background: String(l.cor ?? K.ctl.find((c) => c.k === 'cor')?.def ?? '') || 'var(--line)' }} />
          <span>{kindName(l)}</span>
        </button>
        <button
          class="ic s"
          aria-label={l.oculta ? 'Mostrar camada' : 'Esconder camada'}
          onClick={() => set('oculta', l.oculta ? undefined : true)}
        >
          <Icon n={l.oculta ? 'eyeoff' : 'eye'} s={16} />
        </button>
      </header>
      {open && (
        <div class="body">
          {groups.length > 1 && (
            <div class="chips tight">
              {groups.map((g) => (
                <button aria-pressed={g === tab} onClick={() => setTab(g)}>
                  {g}
                </button>
              ))}
            </div>
          )}
          {K.ctl
            .filter((c) => c.group === tab && useful(l, c.k, !e.continuo))
            .map((c) => (
              <CtlRow key={c.k} c={c} value={l[c.k] as any} onChange={(v) => set(c.k, v)} />
            ))}
          {((l.tipo === 'skin' && tab === 'Desenho') || (l.origem === 'superficie' && tab === 'De onde sai')) && (
            <Choice
              label="Peça"
              value={l.pecas?.length === 1 ? l.pecas[0] : l.pecas?.length ? '*' : ''}
              options={[
                ['', 'O modelo todo'],
                ...((l.pecas?.length ?? 0) > 1 ? [['*', `${l.pecas!.length} peças`] as [string, string]] : []),
                ...peca,
              ]}
              onChange={(v) => v !== '*' && set('pecas', v ? [v] : undefined)}
            />
          )}
          {l.tipo !== 'skin' && (tab === 'De onde sai' || tab === 'Luz' || tab === 'Movimento') && (
            <>
              <Vec
                label="Desloca"
                unit="m (frente, cima, direita)"
                step={0.01}
                value={(l.em as V3) ?? [0, 0, 0]}
                onChange={(v) => set('em', v.some((x) => x) ? v : undefined)}
              />
              {l.tipo !== 'luz' && (
                <Vec
                  label="Direção"
                  step={0.1}
                  value={(l.dir as V3) ?? [1, 0, 0]}
                  onChange={(v) => set('dir', v[0] === 1 && !v[1] && !v[2] ? undefined : v)}
                />
              )}
            </>
          )}
          <div class="acts line">
            <button class="ic" aria-label="Subir camada" title="Subir" disabled={!i} onClick={() => move(-1)}>
              <Icon n="up" s={18} />
            </button>
            <button class="ic" aria-label="Descer camada" title="Descer" disabled={i === e.camadas.length - 1} onClick={() => move(1)}>
              <Icon n="down" s={18} />
            </button>
            <button
              class="ic"
              aria-label="Duplicar camada"
              title="Duplicar"
              onClick={() => put([...e.camadas.slice(0, i + 1), { ...l }, ...e.camadas.slice(i + 1)])}
            >
              <Icon n="copy" s={18} />
            </button>
            <button
              class="ic"
              aria-label="Apagar camada"
              title="Apagar"
              disabled={e.camadas.length < 2}
              onClick={() => put(e.camadas.filter((_, j) => j !== i))}
            >
              <Icon n="trash" s={18} />
            </button>
          </div>
        </div>
      )}
    </li>
  );
}
export function EffectEdit({ s }: { s: Studio }) {
  const e = s.effects.value.find((q) => q.nome === s.fxOpen.value);
  if (!e)
    return (
      <div class="panel">
        <p class="empty">
          {s.effects.value.length ? 'Escolha um efeito da lista para ajustar.' : 'Nenhum efeito ainda. Comece por um modelo pronto.'}
        </p>
        <button class="btn" onClick={() => (fxDialog.value = 'novo')}>
          <Icon n="plus" s={17} />
          Efeito
        </button>
      </div>
    );
  const from = origin(s.doc.value.fx, e.nome),
    set = (p: Partial<Effect>, tag = '') => {
      const n = { ...e, ...p } as any;
      for (const k in p) if (n[k] === undefined) delete n[k];
      s.putFx(n, e.nome, tag);
    },
    O = s.objs.value,
    socks = O.filter((o) => !o.mesh && /^soquete/.test(o.id)).map((o) => o.id),
    rest = O.filter((o) => !socks.includes(o.id)).map((o) => o.id),
    em = Array.isArray(e.em) ? 'ponto' : (e.em ?? ''),
    M = FX_MASTER.filter((c) =>
      c.k === 'segundos' ? !!e.continuo : c.k === 'vezes' ? !e.continuo : c.k === 'intervalo' ? !e.continuo && e.vezes > 1 : true,
    );
  return (
    <div class="panel" key={e.nome}>
      <div class="who">
        <NameBox label="Nome do efeito" value={e.nome} onChange={(v) => s.putFx({ ...e, nome: s.freeFx(v) }, e.nome)} />
        <span class="acts">
          <button
            class="ic"
            aria-label="Duplicar"
            title="Duplicar"
            onClick={() => {
              const nome = s.freeFx(e.nome);
              s.putFx({ ...e, nome });
              s.fxOpen.value = nome;
            }}
          >
            <Icon n="copy" s={18} />
          </button>
          {from === 'mudado' && (
            <button
              class="ic"
              aria-label="Voltar ao que a receita fez"
              title="Voltar ao que a receita fez"
              onClick={() => s.restoreFx(e.nome)}
            >
              <Icon n="reset" s={18} />
            </button>
          )}
          <button class="ic" aria-label="Apagar" title="Apagar" onClick={() => s.dropFx(e.nome)}>
            <Icon n="trash" s={18} />
          </button>
        </span>
      </div>
      <Fold title="Geral">
        {M.map((c) => (
          <CtlRow key={c.k} c={c} value={(e as any)[c.k]} onChange={(v) => set({ [c.k]: v } as any, c.k)} />
        ))}
        <button class="btn ghost" onClick={() => (fxDialog.value = 'trocar')}>
          Trocar por outro modelo pronto
        </button>
      </Fold>
      <Fold title="Onde e quando">
        <div class="row choice">
          <label>Segue a peça</label>
          <span class="select">
            <select
              aria-label="Segue a peça"
              value={e.peca ?? ''}
              onChange={(x) => set({ peca: x.currentTarget.value || undefined, em: undefined })}
            >
              <option value="">Nenhuma: o modelo todo</option>
              {e.peca && !O.some((o) => o.id === e.peca) && <option value={e.peca}>{e.peca} (não existe mais)</option>}
              {socks.length > 0 && (
                <optgroup label="Soquetes">
                  {socks.map((k) => (
                    <option value={k}>{words(k)}</option>
                  ))}
                </optgroup>
              )}
              <optgroup label="Peças">
                {rest.map((k) => (
                  <option value={k}>{k}</option>
                ))}
              </optgroup>
            </select>
            <Icon n="down" s={14} />
          </span>
        </div>
        <Choice
          label="Sai de"
          value={em}
          options={SPOTS}
          onChange={(v) => {
            const a = s.view?.fx.anchor(e);
            set({ em: (v === 'ponto' ? ((a?.at.map((x) => +x.toFixed(4)) as V3) ?? [0, 0, 0]) : v || undefined) as Spot | undefined });
          }}
        />
        {Array.isArray(e.em) && <Vec label="Ponto" unit="m" value={e.em} onChange={(v) => set({ em: v }, 'em')} />}
        <Vec
          label="Aponta para"
          step={0.1}
          value={e.dir ?? ((s.view?.fx.anchor(e).dir.map((x) => +x.toFixed(3)) as V3) || [1, 0, 0])}
          onChange={(v) => set({ dir: v.some((x) => x) ? v : undefined }, 'dir')}
        />
        <Flag
          label="Nunca para"
          value={!!e.continuo}
          onChange={(v) => set({ continuo: v || undefined, quando: v ? undefined : e.quando })}
        />
        {!e.continuo && <When value={e.quando ?? []} known={known(s)} onChange={(v) => set({ quando: v.length ? v : undefined })} />}
      </Fold>
      <Fold title="Camadas">
        <ul class="layers">
          {e.camadas.map((l, i) => (
            <LayerEdit key={i + l.tipo} s={s} e={e} i={i} />
          ))}
        </ul>
        <label class="select addl">
          <span class="sr">Somar camada</span>
          <select
            value=""
            onChange={(x) => {
              const t = x.currentTarget.value;
              x.currentTarget.value = '';
              if (t) set({ camadas: [...e.camadas, fixFxLayer({ tipo: t }, e.nome)] });
            }}
          >
            <option value="">Somar camada…</option>
            {Object.values(FX_KINDS).map((k) => (
              <option value={k.id}>
                {k.name}: {k.note}
              </option>
            ))}
          </select>
          <Icon n="plus" s={16} />
        </label>
      </Fold>
      {e.camadas.some((l) => l.tipo === 'skin' && l.onde === 'luz') && (
        <p class="tip pad">{MASKS.luz.name}: dê brilho próprio ao material das partes que devem acender.</p>
      )}
    </div>
  );
}
/** sinais do projeto, com os mais comuns à mão */
export const known = (s: Studio) => {
  const L = happenings(s.anims.value, s.effects.value, s.sounds.value);
  for (const k of ['tiro', 'capsula', 'impacto', 'passo']) if (!L.some((q) => plain(q) === k)) L.push(k);
  return L;
};

/* ---------- tempo ---------- */
const SPEEDS = [1, 0.5, 0.25, 0.1];
export function FxBar({ s }: { s: Studio }) {
  const C = s.show.clock.value,
    e = s.effects.value.find((q) => q.nome === s.fxOpen.value),
    end = e ? duration(e) : 0,
    ev = e?.quando?.[0] ?? happenings(s.anims.value, s.effects.value, s.sounds.value)[0];
  if (!s.effects.value.length) return null;
  const put = (p: Partial<typeof C>) => (s.show.clock.value = { ...C, ...p });
  return (
    <div class="player on fxbar" role="group" aria-label="Tempo do efeito">
      <button class="ic" aria-label={C.on ? 'Pausar' : 'Tocar'} title={C.on ? 'Pausar' : 'Tocar'} onClick={() => put({ on: !C.on })}>
        <Icon n={C.on ? 'pause' : 'play'} />
      </button>
      <span class="what">{e ? e.nome : 'Todos os efeitos'}</span>
      {e && (
        <>
          <input
            type="range"
            aria-label="Instante do efeito"
            min={0}
            max={1000}
            value={Math.min(1000, (C.t / end) * 1000)}
            style={{ '--k': Math.min(1, C.t / end) } as any}
            onInput={(x) => {
              put({ on: false, t: (+x.currentTarget.value / 1000) * end });
              s.show.kick();
            }}
          />
          <output>
            {Math.min(C.t, end)
              .toFixed(end < 1 ? 3 : 2)
              .replace('.', ',')}{' '}
            s
          </output>
        </>
      )}
      <button
        class="speed"
        aria-label={`Velocidade ${C.speed}`}
        title="Câmera lenta"
        onClick={() => put({ speed: SPEEDS[(SPEEDS.indexOf(C.speed) + 1) % SPEEDS.length] })}
      >
        {String(C.speed).replace('.', ',')}×
      </button>
      {e && s.effects.value.length > 1 && (
        <button
          class="ic"
          aria-pressed={s.show.solo.value}
          aria-label="Ver só este efeito"
          title="Ver só este efeito"
          onClick={() => (s.show.solo.value = !s.show.solo.value)}
        >
          <Icon n="solo" s={18} />
        </button>
      )}
      {ev && (
        <button
          class="btn main test"
          aria-label="Testar com a animação"
          title="Testar com a animação"
          disabled={s.show.waiting.value}
          onClick={() => void s.show.test(ev)}
        >
          {s.show.waiting.value ? <i class="spin" /> : <Icon n="target" s={17} />}
          <span>Testar</span>
        </button>
      )}
    </div>
  );
}

/* ---------- catálogo ---------- */
const Pic = ({ p }: { p: FxPreset }) => {
  const i = FX_PRESETS.indexOf(p),
    rows = Math.ceil(FX_PRESETS.length / COLS);
  return (
    <span
      class="pic"
      style={{
        backgroundImage: `url(${thumbs})`,
        backgroundSize: `${COLS * 100}% ${rows * 100}%`,
        backgroundPosition: `${((i % COLS) / (COLS - 1)) * 100}% ${rows > 1 ? (Math.floor(i / COLS) / (rows - 1)) * 100 : 0}%`,
      }}
    />
  );
};
export function FxDialogs({ s, edit }: { s: Studio; edit: () => void }) {
  const [g, setG] = useState(''),
    [q, setQ] = useState(''),
    d = fxDialog.value,
    close = () => (fxDialog.value = null);
  if (!d) return null;
  if (d === 'arma')
    return (
      <Dialog title="Conjunto de arma" onClose={close}>
        <p class="tip">Clarão, bala, cápsula e os sons do tiro e da recarga, já ligados às animações do modelo.</p>
        <ul class="items kits">
          {KITS.map((k) => (
            <li class="item">
              <button
                class="nm"
                onClick={() => {
                  const r = s.addKit(k.id);
                  s.fxOpen.value = r.efeitos[0]?.nome ?? null;
                  s.say(`${k.nome}: ${r.efeitos.length} efeitos e ${r.sons.length} sons`);
                  close();
                  edit();
                  s.show.fit();
                }}
              >
                <b>{k.nome}</b>
                <small>{k.nota}</small>
              </button>
            </li>
          ))}
        </ul>
      </Dialog>
    );
  const w = plain(q),
    L = FX_PRESETS.filter((p) => (!g || p.grupo === g) && (!w || plain(p.nome + p.nota + p.grupo).includes(w))),
    has = (n: string) => s.objs.value.some((o) => o.id === n),
    take = (p: FxPreset) => {
      const cur = s.effects.value.find((e) => e.nome === s.fxOpen.value);
      if (d === 'trocar' && cur) s.putFx(effectOf(cur.nome, p.id, cur, has));
      else {
        const e = effectOf(s.freeFx(p.nome), p.id, undefined, has);
        s.putFx(e);
        s.fxOpen.value = e.nome;
      }
      s.show.clock.value = { ...s.show.clock.value, t: 0, on: true };
      close();
      edit();
      s.show.fit();
    };
  return (
    <Dialog title={d === 'trocar' ? 'Trocar o efeito' : 'Efeitos prontos'} wide onClose={close}>
      <input
        class="find"
        type="search"
        placeholder="Procurar"
        aria-label="Procurar efeito"
        value={q}
        onInput={(e) => setQ(e.currentTarget.value)}
      />
      <div class="chips">
        {['', ...GROUPS].map((k) => (
          <button aria-pressed={k === g} onClick={() => setG(k)}>
            {k || 'Todos'}
          </button>
        ))}
      </div>
      <div class="cards fx">
        {L.map((p) => (
          <div class="card" key={p.id}>
            <button onClick={() => take(p)}>
              <Pic p={p} />
              <b>{p.nome}</b>
              <small>{p.nota}</small>
            </button>
          </div>
        ))}
      </div>
      {!L.length && <p class="empty">Nada com esse nome.</p>}
    </Dialog>
  );
}
