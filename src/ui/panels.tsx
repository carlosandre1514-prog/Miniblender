import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { Obj } from '../doc/types.ts';
import type { Studio } from '../doc/studio.ts';
import { LAYERS, type LayerDef, type PDef } from '../material/library.ts';
import type { LayerSpec, MatSpec } from '../material/spec.ts';
import { ENVS } from '../render/env.ts';
import { LOOKS } from '../render/tone.ts';
import { Choice, Color, Dialog, Flag, Fold, Seg, Slider, Vec } from './controls.tsx';
import { Icon } from './icons.tsx';
import swatches from '../assets/swatches.json';

type P = { s: Studio };
const nf = new Intl.NumberFormat('pt-BR'),
  CATS = [...new Set(Object.values(LAYERS).map((l) => l.cat))];
/** amostra redonda do material, recortada da prancha pré-renderizada */
export const Ball = ({ id, color, size = 40 }: { id?: string; color?: string; size?: number }) => {
  const i = id ? (swatches.ids as string[]).indexOf(id) : -1,
    n = swatches.cols;
  return (
    <span
      class="ball"
      style={{
        width: size + 'px',
        height: size + 'px',
        ...(i >= 0
          ? {
              backgroundImage: `url(${swatchUrl})`,
              backgroundSize: `${n * 100}% ${Math.ceil(swatches.ids.length / n) * 100}%`,
              backgroundPosition: `${((i % n) / (n - 1)) * 100}% ${(Math.floor(i / n) / Math.max(1, Math.ceil(swatches.ids.length / n) - 1)) * 100}%`,
            }
          : { background: color ?? '#999' }),
      }}
    />
  );
};
const swatchUrl = new URL('../assets/swatches.webp', import.meta.url).href;

/* ---------- peças ---------- */
export function Pieces({ s }: P) {
  const objs = s.objs.value,
    sel = new Set(s.sel.value),
    [q, setQ] = useState(''),
    [shut, setShut] = useState<Set<string>>(new Set()),
    [edit, setEdit] = useState('');
  const kids = useMemo(() => {
    const m = new Map<string | null, Obj[]>();
    for (const o of objs) {
      const l = m.get(o.parent);
      l ? l.push(o) : m.set(o.parent, [o]);
    }
    return m;
  }, [objs]);
  const warn = new Map(s.report.value.filter((r) => r.warn.length).map((r) => [r.id, r.warn.join('\n')])),
    pick = (id: string, add: boolean) => {
      s.sel.value = add
        ? sel.has(id)
          ? s.sel.value.filter((x) => x !== id)
          : [...s.sel.value, id]
        : sel.has(id) && sel.size === 1
          ? []
          : [id];
    };
  const row = (o: Obj, d: number): any => {
    const c = kids.get(o.id) ?? [],
      hit = !q || o.id.toLowerCase().includes(q.toLowerCase()),
      sub = c.flatMap((k) => row(k, d + 1)),
      main = Object.values(o.mats)[0],
      id0 = main?.layers.find((l) => l.id && l.on !== false)?.id,
      col = main?.layers[0]?.p.color;
    if (!hit && !sub.length) return [];
    return [
      <li class={'piece' + (sel.has(o.id) ? ' on' : '') + (o.hidden ? ' off' : '')} style={{ '--d': d } as any}>
        {c.length ? (
          <button
            class="ic s"
            aria-label={shut.has(o.id) ? 'Abrir grupo' : 'Fechar grupo'}
            aria-expanded={!shut.has(o.id)}
            onClick={() => {
              const n = new Set(shut);
              n.has(o.id) ? n.delete(o.id) : n.add(o.id);
              setShut(n);
            }}
          >
            <Icon n={shut.has(o.id) ? 'right' : 'down'} s={14} />
          </button>
        ) : (
          <i class="sp" />
        )}
        {o.mesh ? (
          <Ball id={id0} color={typeof col === 'string' ? col : undefined} size={22} />
        ) : (
          <span class="gicon">
            <Icon n="group" s={18} />
          </span>
        )}
        {edit === o.id ? (
          <input
            class="ren"
            autoFocus
            defaultValue={o.id}
            aria-label="Nome da peça"
            onFocus={(e) => e.currentTarget.select()}
            onBlur={(e) => {
              s.rename(o.id, e.currentTarget.value);
              setEdit('');
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur();
              if (e.key === 'Escape') setEdit('');
            }}
          />
        ) : (
          <button class="nm" onClick={(e) => pick(o.id, e.shiftKey || e.ctrlKey || e.metaKey)} onDblClick={() => setEdit(o.id)}>
            {o.id}
          </button>
        )}
        {warn.has(o.id) && (
          <span class="warn" title={warn.get(o.id)}>
            <Icon n="info" s={16} />
          </span>
        )}
        {(o.hand || o.paint) && (
          <span class="hand" title="Tem edição manual">
            <Icon n="sculpt" s={14} />
          </span>
        )}
        <button
          class="ic s eye"
          aria-label={o.hidden ? `Mostrar ${o.id}` : `Esconder ${o.id}`}
          onClick={() => s.patch(o.id, { hidden: !o.hidden })}
        >
          <Icon n={o.hidden ? 'eyeoff' : 'eye'} s={17} />
        </button>
      </li>,
      ...(shut.has(o.id) ? [] : sub),
    ];
  };
  const rows = (kids.get(null) ?? []).flatMap((o) => row(o, 0)),
    tri = s.report.value.reduce((a, r) => a + r.tris * r.copies, 0);
  return (
    <div class="panel pieces">
      {objs.length > 8 && (
        <input
          class="find"
          type="search"
          placeholder="Procurar peça"
          aria-label="Procurar peça"
          value={q}
          onInput={(e) => setQ(e.currentTarget.value)}
        />
      )}
      {rows.length ? (
        <ul class="list">{rows}</ul>
      ) : (
        <p class="empty">
          {q ? 'Nenhuma peça com esse nome.' : 'A cena está vazia. Peça um modelo ao Claude, abra um exemplo ou some uma forma.'}
        </p>
      )}
      {tri > 0 && (
        <p class="foot">
          {((n) => `${nf.format(n)} ${n === 1 ? 'peça' : 'peças'}`)(objs.filter((o) => o.mesh).length)}, {nf.format(tri)} triângulos
        </p>
      )}
    </div>
  );
}

/* ---------- peça e material ---------- */
const nameOf = (l: LayerSpec) => l.label ?? (l.id ? LAYERS[l.id]?.l : l.decal ? 'Decalque' : 'GLSL') ?? 'Camada';
function Library({ onPick, onClose, base }: { onPick: (d: LayerDef) => void; onClose: () => void; base: boolean }) {
  const [cat, setCat] = useState(base ? 'Metal' : 'Efeito'),
    [q, setQ] = useState(''),
    L = Object.values(LAYERS).filter((l) => (q ? (l.l + l.id).toLowerCase().includes(q.toLowerCase()) : l.cat === cat));
  return (
    <Dialog title={base ? 'Escolher material' : 'Somar camada'} onClose={onClose} wide>
      <input
        class="find"
        type="search"
        placeholder={`Procurar entre ${swatches.ids.length} materiais`}
        aria-label="Procurar material"
        value={q}
        onInput={(e) => setQ(e.currentTarget.value)}
      />
      {!q && (
        <div class="chips">
          {CATS.map((c) => (
            <button aria-pressed={c === cat} onClick={() => setCat(c)}>
              {c}
            </button>
          ))}
        </div>
      )}
      <div class="lib">
        {L.map((l) => (
          <button
            onClick={() => {
              onPick(l);
              onClose();
            }}
          >
            <Ball id={l.id} size={72} />
            <span>{l.l}</span>
          </button>
        ))}
        {!L.length && <p class="empty">Nada encontrado.</p>}
      </div>
    </Dialog>
  );
}
/** nomes dos parâmetros de um material direto ou de shader próprio */
const LABELS: Record<string, string> = {
  color: 'Cor',
  color2: 'Segunda cor',
  rough: 'Rugosidade',
  metal: 'Metal',
  emit: 'Luz própria',
  power: 'Força da luz',
  alpha: 'Opacidade',
  bump: 'Relevo',
  size: 'Tamanho',
  scale: 'Escala',
};
function Layer({
  l,
  i,
  n,
  onChange,
  onMove,
  onDrop,
  open,
}: {
  l: LayerSpec;
  i: number;
  n: number;
  onChange: (l: LayerSpec) => void;
  onMove: (d: number) => void;
  onDrop: () => void;
  open: boolean;
}) {
  const [o, setO] = useState(open),
    d = l.id ? LAYERS[l.id] : null,
    set = (k: string, v: any) => onChange({ ...l, p: { ...l.p, [k]: v } });
  const ps: [string, PDef][] = d
    ? Object.entries(d.p)
    : Object.entries(l.p).map(([k, v]) => [
        k,
        {
          v,
          l: LABELS[k] ?? k,
          min: typeof v === 'number' ? Math.min(0, v * 2) : undefined,
          max: typeof v === 'number' ? Math.max(1, v * 2) : undefined,
        },
      ]);
  return (
    <li class={'layer' + (l.on === false ? ' off' : '')}>
      <header>
        <button class="nm" aria-expanded={o} onClick={() => setO(!o)}>
          <Ball id={l.id} color={typeof l.p.color === 'string' ? l.p.color : l.decal?.color} size={24} />
          <span>{nameOf(l)}</span>
        </button>
        {n > 1 && (
          <>
            <button class="ic s" aria-label="Descer camada" disabled={i === 0} onClick={() => onMove(-1)}>
              <Icon n="down" s={15} />
            </button>
            <button class="ic s" aria-label="Subir camada" disabled={i === n - 1} onClick={() => onMove(1)}>
              <Icon n="up" s={15} />
            </button>
          </>
        )}
        <button
          class="ic s"
          aria-label={l.on === false ? 'Ligar camada' : 'Desligar camada'}
          onClick={() => onChange({ ...l, on: l.on === false ? undefined : false })}
        >
          <Icon n={l.on === false ? 'eyeoff' : 'eye'} s={16} />
        </button>
        {n > 1 && (
          <button class="ic s" aria-label="Remover camada" onClick={onDrop}>
            <Icon n="trash" s={16} />
          </button>
        )}
      </header>
      {o && (
        <div class="body">
          {ps.map(([k, p]) => {
            const v = l.p[k] ?? p.v,
              t = p.l ?? k;
            return typeof v === 'number' ? (
              <Slider
                label={t}
                value={v}
                min={p.min ?? 0}
                max={p.max ?? 1}
                step={+(((p.max ?? 1) - (p.min ?? 0)) / 200).toPrecision(1)}
                onChange={(x) => set(k, x)}
                onReset={() => set(k, p.v)}
              />
            ) : typeof v === 'string' ? (
              <Color label={t} value={v} onChange={(x) => set(k, x)} />
            ) : null;
          })}
          {l.decal && l.decal.color && (
            <Color label="Cor" value={l.decal.color} onChange={(c) => onChange({ ...l, decal: { ...l.decal!, color: c } })} />
          )}
          {i > 0 && <Slider label="Força" value={l.opacity ?? 1} min={0} max={1} onChange={(x) => onChange({ ...l, opacity: x })} />}
        </div>
      )}
    </li>
  );
}
const PHYS: [string, string, number, number][] = [
  ['clearcoat', 'Verniz', 0, 1],
  ['clearcoatRoughness', 'Verniz fosco', 0, 1],
  ['transmission', 'Transparência', 0, 1],
  ['ior', 'Refração', 1, 2.4],
  ['subsurface', 'Luz por dentro', 0, 1],
  ['sheen', 'Aveludado', 0, 1],
  ['iridescence', 'Iridescência', 0, 1],
  ['anisotropy', 'Brilho direcional', 0, 1],
  ['emissiveIntensity', 'Força da luz', 0, 8],
];
export function Piece({ s, tool }: P & { tool: (t: string) => void }) {
  const id = s.sel.value[s.sel.value.length - 1],
    o = s.objs.value.find((q) => q.id === id),
    [lib, setLib] = useState<null | 'base' | 'soma'>(null),
    pk = o?.mesh ? s.mesh(o.id) : null,
    gs = pk ? pk.groups.filter((_, i) => pk.G.includes(i)) : [],
    [grp, setGrp] = useState('*');
  if (!o)
    return (
      <div class="panel">
        <p class="empty">Toque numa peça do modelo para mudar posição, forma e material.</p>
      </div>
    );
  const keys = [...new Set(gs.map((g) => (o.mats[g] ? g : '*')))],
    g = keys.includes(grp) ? grp : (keys[0] ?? '*'),
    m: MatSpec = o.mats[g] ?? { layers: [], phys: {} },
    setM = (x: MatSpec, t = 'mat' + g) => s.setMat(o.id, g, x, t),
    split = gs.filter((q) => q && !o.mats[q]),
    many = s.sel.value.length > 1;
  const op = (code: string, label: string) => void s.edit(`const p = get(${JSON.stringify(o.id)}); p.mesh = ${code};`, { label });
  return (
    <div class="panel piecep">
      <div class="who">
        <b>{many ? `${s.sel.value.length} peças` : o.id}</b>
        <span class="acts">
          <button class="ic" aria-label="Duplicar" title="Duplicar" onClick={() => s.duplicate()}>
            <Icon n="copy" s={18} />
          </button>
          {s.doc.value.over[o.id] && s.doc.value.code ? (
            <button class="ic" aria-label="Voltar ao que a receita fez" title="Voltar ao que a receita fez" onClick={() => s.restore(o.id)}>
              <Icon n="reset" s={18} />
            </button>
          ) : null}
          <button class="ic" aria-label="Apagar" title="Apagar" onClick={() => s.remove()}>
            <Icon n="trash" s={18} />
          </button>
        </span>
      </div>
      {o.mesh && (
        <Fold title="Material">
          {keys.length > 1 && (
            <div class="chips">
              {keys.map((k) => (
                <button aria-pressed={k === g} onClick={() => setGrp(k)}>
                  {k === '*' ? 'Resto' : k}
                </button>
              ))}
            </div>
          )}
          <button class="mat" onClick={() => setLib('base')}>
            <Ball
              id={m.layers.find((l) => l.id)?.id}
              color={typeof m.layers[0]?.p.color === 'string' ? (m.layers[0].p.color as string) : undefined}
              size={52}
            />
            <span>
              <b>{m.name ?? (m.layers[0] ? nameOf(m.layers[0]) : 'Sem material')}</b>
              <small>Trocar material</small>
            </span>
            <Icon n="right" s={16} />
          </button>
          <ul class="layers">
            {m.layers.map((l, i) => (
              <Layer
                key={i + (l.id ?? '')}
                l={l}
                i={i}
                n={m.layers.length}
                open={i === 0}
                onChange={(x) => setM({ ...m, layers: m.layers.map((y, k) => (k === i ? x : y)) })}
                onMove={(d) => {
                  const L = m.layers.slice();
                  [L[i], L[i + d]] = [L[i + d], L[i]];
                  setM({ ...m, layers: L }, '');
                }}
                onDrop={() => setM({ ...m, layers: m.layers.filter((_, k) => k !== i) }, '')}
              />
            ))}
          </ul>
          <button class="btn ghost" onClick={() => setLib('soma')}>
            <Icon n="plus" s={16} />
            Somar camada
          </button>
          <Fold title="Óptica" open={false}>
            {PHYS.map(([k, t, a, b]) => (
              <Slider
                label={t}
                value={(m.phys as any)[k] ?? (k === 'ior' ? 1.5 : k === 'emissiveIntensity' ? 1 : 0)}
                min={a}
                max={b}
                onChange={(v) => setM({ ...m, phys: { ...m.phys, [k]: v } })}
              />
            ))}
            <Flag label="Ver os dois lados" value={!!m.phys.double} onChange={(v) => setM({ ...m, phys: { ...m.phys, double: v } })} />
            <Slider label="Nitidez da textura" value={m.res ?? 1} min={0.25} max={4} step={0.25} onChange={(v) => setM({ ...m, res: v })} />
          </Fold>
          {split.length > 0 && gs.length > 1 && (
            <p class="tip">
              Dar material próprio para:{' '}
              {split.slice(0, 8).map((q) => (
                <button
                  class="lnk"
                  onClick={() => {
                    s.setMat(o.id, q, structuredClone(m));
                    setGrp(q);
                  }}
                >
                  {q}
                </button>
              ))}
            </p>
          )}
        </Fold>
      )}
      <Fold title="Posição">
        <Vec
          label="Lugar"
          unit="cm"
          value={o.at.map((v) => v * 100) as any}
          step={0.1}
          onChange={(v) => s.patch(o.id, { at: v.map((x) => x / 100) as any }, 'at')}
        />
        <Vec label="Giro" unit="°" value={o.rot} step={1} onChange={(v) => s.patch(o.id, { rot: v }, 'rot')} />
        <Vec label="Tamanho" value={o.scale} step={0.01} onChange={(v) => s.patch(o.id, { scale: v }, 'scale')} />
        <Choice
          label="Preso a"
          value={o.parent ?? ''}
          options={[['', 'Nada'], ...s.objs.value.filter((q) => q.id !== o.id).map((q) => [q.id, q.id] as [string, string])]}
          onChange={(v) => s.patch(o.id, { parent: v || null })}
        />
      </Fold>
      {o.mesh && (
        <Fold title="Forma">
          <div class="ops">
            <button onClick={() => tool('esculpir')}>
              <Icon n="sculpt" />
              Esculpir
            </button>
            <button onClick={() => tool('pintar')}>
              <Icon n="paint" />
              Pintar
            </button>
            {many ? (
              <>
                <button onClick={() => void s.edit(joinCode(s, 'union'), { label: 'Unindo' })}>
                  <Icon n="union" />
                  Unir
                </button>
                <button onClick={() => void s.edit(joinCode(s, 'subtract'), { label: 'Recortando' })}>
                  <Icon n="layers" />
                  Recortar
                </button>
              </>
            ) : null}
            <button onClick={() => op('p.mesh.bevel({ width: Math.max(...p.mesh.bounds().size) * 0.012, segments: 3 })', 'Chanfrando')}>
              <Icon n="cube" />
              Chanfrar
            </button>
            <button onClick={() => op('p.mesh.subdivide(1)', 'Subdividindo')}>
              <Icon n="grid" />
              Subdividir
            </button>
            <button onClick={() => op('p.mesh.relax(6)', 'Suavizando')}>
              <Icon n="wave" />
              Suavizar
            </button>
            <button onClick={() => op('p.mesh.remesh({ detail: 140 })', 'Refazendo a malha')}>
              <Icon n="mesh" />
              Refazer malha
            </button>
            <button onClick={() => op('p.mesh.decimate(0.5)', 'Simplificando')}>
              <Icon n="mesh" />
              Simplificar
            </button>
            <button onClick={() => op('p.mesh.mirror("x")', 'Espelhando')}>
              <Icon n="size" />
              Espelhar
            </button>
          </div>
        </Fold>
      )}
      {lib && (
        <Library
          base={lib === 'base'}
          onClose={() => setLib(null)}
          onPick={(d) => {
            if (lib === 'base')
              setM(
                {
                  layers: [{ id: d.id, p: {} }, ...m.layers.slice(1).filter((l) => l.id && LAYERS[l.id].cat === 'Efeito')],
                  phys: { ...d.phys },
                },
                '',
              );
            else setM({ ...m, layers: [...m.layers, { id: d.id, p: {} }] }, '');
          }}
        />
      )}
    </div>
  );
}
/** junta ou recorta as peças escolhidas numa só, mantendo o material de cada uma */
const joinCode = (s: Studio, k: 'union' | 'subtract') => `const list = ${JSON.stringify(s.sel.value)}.map(get), look = {};
const parts = list.map((q) => {
  for (const g of q.mesh.groups) look[(q.name + ' ' + g).trim()] = q.mat[g] ?? q.mat['*'];
  return q.world().regroup((f) => (q.name + ' ' + f.group).trim());
});
const [a, ...rest] = list;
a.mesh = ${k}(...parts);
a.mat = look;
a.attach(null).place(0, 0, 0).rotate(0, 0, 0).size(1);
rest.forEach((q) => q.remove());`;

/* ---------- cena ---------- */
export function Scene({ s }: P) {
  const e = s.env.value,
    set = (k: string, v: any) => s.setEnv({ [k]: v } as any, 'env' + k),
    bg = typeof e.bg === 'string' ? e.bg : '';
  return (
    <div class="panel">
      <Fold title="Luz">
        <div class="envs" role="radiogroup" aria-label="Ambiente">
          {Object.entries(ENVS).map(([k, v]) => (
            <button role="radio" aria-checked={k === e.id} onClick={() => s.setEnv({ id: k, bg: null })}>
              <i style={{ background: `linear-gradient(${v.bg[0]}, ${v.bg[1]} 55%, ${v.bg[2]})` }} />
              <span>{v.l}</span>
            </button>
          ))}
        </div>
        <Slider label="Girar luz" value={e.turn} min={-180} max={180} step={1} onChange={(v) => set('turn', v)} />
        <Slider label="Força" value={e.power} min={0} max={3} onChange={(v) => set('power', v)} />
      </Fold>
      <Fold title="Fundo">
        <Flag label="Cor própria" value={!!bg} onChange={(v) => set('bg', v ? ENVS[e.id].bg[1] : null)} />
        {bg && <Color label="Cor" value={bg} onChange={(v) => set('bg', v)} />}
        <Flag label="Chão com sombra" value={e.floor} onChange={(v) => set('floor', v)} />
        <Flag label="Grade" value={e.grid} onChange={(v) => set('grid', v)} />
      </Fold>
      <Fold title="Câmera">
        <Cam s={s} />
      </Fold>
      <Fold title="Acabamento">
        <Choice label="Tom" value={e.look} options={Object.entries(LOOKS)} onChange={(v) => set('look', v)} />
        <Slider label="Exposição" value={e.exposure} min={0.2} max={3} onChange={(v) => set('exposure', v)} />
        <Slider label="Brilho" value={e.bloom} min={0} max={0.4} onChange={(v) => set('bloom', v)} />
        <Slider label="Vinheta" value={e.vignette} min={0} max={0.8} onChange={(v) => set('vignette', v)} />
      </Fold>
    </div>
  );
}
function Cam({ s }: P) {
  const [, tick] = useState(0),
    c = s.view?.cam.state;
  if (!c) return null;
  const set = (o: any) => {
    s.view!.cam.set(o);
    tick((x) => x + 1);
  };
  return (
    <>
      <Slider
        label="Campo de visão"
        value={c.fov}
        min={8}
        max={90}
        step={1}
        onChange={(v) => set({ fov: v, dist: (c.dist * Math.tan((c.fov * Math.PI) / 360)) / Math.tan((v * Math.PI) / 360) })}
      />
      <Slider label="Desfoque" value={c.blur ?? 0} min={0} max={6} step={0.05} onChange={(v) => set({ blur: v })} />
      <div class="cams">
        {(
          [
            ['Frente', 0, 6],
            ['Lado', 90, 6],
            ['Trás', 180, 6],
            ['Cima', 0, 88],
            ['3/4', 32, 16],
          ] as [string, number, number][]
        ).map(([t, az, el]) => (
          <button onClick={() => s.view?.focus(undefined, { az, el })}>{t}</button>
        ))}
      </div>
    </>
  );
}

/* ---------- receita ---------- */
const KW =
  /\b(const|let|var|function|return|if|else|for|of|in|while|do|break|continue|new|await|async|true|false|null|undefined|class|extends|typeof|switch|case|default|throw|try|catch)\b/;
const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
export function paintCode(c: string): string {
  const re =
    /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(`(?:\\.|[^`\\])*`|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*")|(\b\d[\d_]*\.?\d*(?:e[+-]?\d+)?\b|\B\.\d+)|([A-Za-z_$][\w$]*)(?=\s*\()|([A-Za-z_$][\w$]*)/g;
  let o = '',
    l = 0;
  for (let m = re.exec(c); m; m = re.exec(c)) {
    o += esc(c.slice(l, m.index));
    const t = esc(m[0]);
    o += m[1]
      ? `<i class="c">${t}</i>`
      : m[2]
        ? `<i class="s">${t}</i>`
        : m[3]
          ? `<i class="n">${t}</i>`
          : KW.test(m[0]) && m[0].match(KW)![0] === m[0]
            ? `<i class="k">${t}</i>`
            : m[4]
              ? `<i class="f">${t}</i>`
              : t;
    l = re.lastIndex;
  }
  return o + esc(c.slice(l)) + '\n';
}
export function Params({ s }: P) {
  const d = s.doc.value,
    by = new Map<string, typeof d.defs>();
  for (const p of d.defs) {
    const k = p.section ?? '';
    by.has(k) ? by.get(k)!.push(p) : by.set(k, [p]);
  }
  const one = (p: (typeof d.defs)[0]) => {
    const v = d.params[p.name] ?? p.value,
      set = (x: any) => s.setParam(p.name, x);
    return p.kind === 'number' ? (
      <Slider label={p.label} value={v as number} min={p.min!} max={p.max!} step={p.step} onChange={set} onReset={() => set(p.value)} />
    ) : p.kind === 'color' ? (
      <Color label={p.label} value={v as string} onChange={set} />
    ) : p.kind === 'flag' ? (
      <Flag label={p.label} value={v as boolean} onChange={set} />
    ) : p.kind === 'choice' ? (
      <Choice label={p.label} value={v as string} options={p.options!} onChange={set} />
    ) : (
      <div class="row text">
        <label>{p.label}</label>
        <input type="text" aria-label={p.label} value={v as string} onChange={(e) => set(e.currentTarget.value)} />
      </div>
    );
  };
  if (!d.defs.length) return null;
  return (
    <>
      {[...by].map(([k, L]) => (
        <Fold title={k || 'Ajustes'}>{L.map(one)}</Fold>
      ))}
      {Object.keys(d.params).length > 0 && (
        <button class="btn ghost" onClick={() => void s.resetParams()}>
          <Icon n="reset" s={16} />
          Voltar aos valores da receita
        </button>
      )}
    </>
  );
}
export function Recipe({ s }: P) {
  const d = s.doc.value,
    [t, setT] = useState(d.code),
    pre = useRef<HTMLPreElement>(null),
    last = useRef(d.code),
    er = s.error.value;
  useEffect(() => {
    if (d.code !== last.current) {
      last.current = d.code;
      setT(d.code);
    }
  }, [d.code]);
  const dirty = t !== d.code,
    go = () => {
      last.current = t;
      void s.run(t, d.params, { keepCam: !!d.base.length });
    };
  return (
    <div class="panel recipe">
      <Params s={s} />
      <Fold
        title="Código"
        open={!d.defs.length || !!er}
        right={
          <button class={'btn' + (dirty ? ' main' : '')} onClick={go}>
            <Icon n="play" s={14} />
            Rodar
          </button>
        }
      >
        <div class="code">
          <pre ref={pre} aria-hidden="true">
            <ol>
              {t.split('\n').map((_, i) => (
                <li class={er?.line === i + 1 ? 'bad' : ''} />
              ))}
            </ol>
            <code dangerouslySetInnerHTML={{ __html: paintCode(t) }} />
          </pre>
          <textarea
            spellcheck={false}
            autocapitalize="off"
            autocomplete="off"
            aria-label="Código da receita"
            value={t}
            placeholder={'// Exemplo\nadd("Vaso", lathe([[0,0],[.05,0],[.08,.08],[.04,.18]]), "glaze")'}
            onInput={(e) => setT(e.currentTarget.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                go();
              }
              if (e.key === 'Tab') {
                e.preventDefault();
                const a = e.currentTarget,
                  i = a.selectionStart;
                const v = t.slice(0, i) + '  ' + t.slice(a.selectionEnd);
                setT(v);
                requestAnimationFrame(() => a.setSelectionRange(i + 2, i + 2));
              }
            }}
          />
        </div>
      </Fold>
      {er && (
        <p class="err" role="alert">
          {er.line ? <b>Linha {er.line}: </b> : null}
          {er.message}
        </p>
      )}
      {s.logs.value.length > 0 && (
        <Fold title="Mensagens" open={false}>
          <pre class="logs">{s.logs.value.join('\n')}</pre>
        </Fold>
      )}
    </div>
  );
}
