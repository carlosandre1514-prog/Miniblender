/** Painel da conversa: pedir, acompanhar o trabalho e ligar o Claude ao estúdio. */
import { useComputed, useSignal } from '@preact/signals';
import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import type { Studio } from '../doc/studio.ts';
import { type Entry, log } from '../claude/log.ts';
import { Chat, inClaude } from '../claude/agent.ts';
import { link } from '../claude/bridge.ts';
import { INSTRUCTIONS } from '../claude/defs.mjs';
import { TOPICS, guide } from '../claude/guide.ts';
import { Dialog, Seg, pickFile } from './controls.tsx';
import { Icon } from './icons.tsx';

let chat: Chat | null = null;
const IDEAS = [
  'Uma cafeteira italiana de alumínio, com a base queimada pelo fogão',
  'Uma luneta de latão antiga, com couro gasto e tripé de madeira',
  'Um robô de brinquedo de lata dos anos 60, com tinta lascada e corda nas costas',
];
const MORE = [
  'Deixe o material mais gasto nas arestas e sujo nas frestas',
  'Procure defeitos no modelo e corrija',
  'Crie controles para as medidas principais',
];
const EFFORT: Record<string, string> = { low: 'rápido', medium: 'médio', high: 'caprichado', xhigh: 'muito caprichado', max: 'máximo' };

/** negrito, código e listas simples, montados como texto: nada do que o Claude escreve vira HTML */
function Words({ text }: { text: string }) {
  const line = (t: string): ComponentChildren[] =>
    t
      .split(/(\*\*[^*]+\*\*|`[^`]+`)/)
      .map((x) => (/^\*\*.+\*\*$/.test(x) ? <b>{x.slice(2, -2)}</b> : /^`.+`$/.test(x) ? <code>{x.slice(1, -1)}</code> : x));
  return (
    <>
      {text
        .replace(/```\w*\n?/g, '')
        .split('\n')
        .map((l) => l.replace(/^#+\s*/, '').replace(/^\s*[-*]\s+/, '• '))
        .map((l, i, L) => [...line(l), i < L.length - 1 ? '\n' : ''])}
    </>
  );
}
function Shot({ url, label }: { url: string; label: string }) {
  const big = useSignal(false);
  return (
    <>
      <button class="shot" onClick={() => (big.value = true)} aria-label={`Ampliar: ${label}`}>
        <img src={url} alt={label} />
      </button>
      {big.value && (
        <Dialog title={label} wide onClose={() => (big.value = false)}>
          <img class="full" src={url} alt={label} />
        </Dialog>
      )}
    </>
  );
}
function Row({ e }: { e: Entry }) {
  if (e.kind === 'pessoa')
    return (
      <div class="me">
        {e.pics.map((p) => (
          <img src={p.url} alt={p.label} />
        ))}
        {e.text}
      </div>
    );
  if (e.kind === 'claude')
    return (
      <div class={`ai${e.live ? ' live' : ''}`}>
        <Words text={e.text} />
      </div>
    );
  if (e.kind === 'aviso') return <div class="step bad">{e.text}</div>;
  const head = (
    <>
      {e.title}
      {e.note && <small> · {e.note}</small>}
    </>
  );
  return (
    <>
      <div class={`step${e.state === 'erro' ? ' bad' : ''}`}>
        {e.state === 'indo' ? <i class="spin" /> : <Icon n={e.state === 'erro' ? 'info' : 'check'} s={16} />}
        {e.detail ? (
          <details>
            <summary>{head}</summary>
            <pre>{e.detail}</pre>
          </details>
        ) : (
          <span>{head}</span>
        )}
      </div>
      {e.pics.map((p) => (
        <Shot {...p} />
      ))}
    </>
  );
}

/** como ligar o Claude quando ele ainda não está ao alcance */
function Ways({ s, c }: { s: Studio; c: Chat }) {
  const key = useSignal(''),
    err = useSignal(''),
    wait = useSignal(false),
    ask = useSignal(''),
    way = useSignal<'chave' | 'computador' | 'copiar'>(inClaude() ? 'copiar' : 'chave');
  const enter = async (e: Event) => {
    e.preventDefault();
    wait.value = true;
    err.value = '';
    try {
      await c.setKey(key.value);
    } catch (x: any) {
      err.value =
        x?.status === 401
          ? 'A Anthropic recusou esta chave. Confira se copiou inteira.'
          : 'Não deu para falar com a Anthropic. Confira a internet e tente de novo.';
    }
    wait.value = false;
  };
  const copy = async () => {
    const all = await Promise.all(Object.keys(TOPICS).map((t) => guide(t)));
    await navigator.clipboard.writeText(
      `${INSTRUCTIONS}\n\nAqui você não tem as ferramentas: responda com a receita completa num único bloco de código JavaScript.\n\n${all.join('\n\n')}\n\n# Pedido\n${ask.value || '(descreva o modelo aqui)'}`,
    );
    s.say('Pedido copiado. Cole numa conversa com o Claude.', 'ok');
  };
  const CMD = 'claude mcp add argila -- node "$PWD/mcp/server.mjs"',
    JSONC =
      '{\n  "mcpServers": {\n    "argila": {\n      "command": "node",\n      "args": ["/caminho/do/projeto/mcp/server.mjs"]\n    }\n  }\n}';
  return (
    <div class="ways">
      <p>O Claude comanda este estúdio por inteiro: escreve a receita, vê os renders e corrige. Escolha como ligar.</p>
      {!inClaude() && (
        <Seg
          label="Como ligar o Claude"
          value={way.value}
          options={[
            ['chave', 'Minha chave'],
            ['computador', 'No computador'],
            ['copiar', 'Copiar'],
          ]}
          onChange={(v) => (way.value = v as any)}
        />
      )}
      {way.value === 'chave' && (
        <form onSubmit={enter}>
          <label for="chave">Chave da API da Anthropic</label>
          <div class="key">
            <input
              id="chave"
              type="password"
              autocomplete="off"
              spellcheck={false}
              placeholder="sk-ant-…"
              value={key.value}
              onInput={(e) => (key.value = e.currentTarget.value)}
            />
            <button class="btn main" disabled={!key.value.trim() || wait.value}>
              {wait.value ? 'Conferindo' : 'Ligar'}
            </button>
          </div>
          {err.value && <p class="bad">{err.value}</p>}
          <p>
            Crie uma em{' '}
            <a href="https://platform.claude.com/settings/keys" target="_blank" rel="noreferrer">
              platform.claude.com
            </a>
            . Ela fica guardada só neste aparelho e vai direto para a Anthropic, que cobra o uso na sua conta da API.
          </p>
        </form>
      )}
      {way.value === 'computador' && (
        <section>
          <p>Com o Claude Code, rode isto na pasta do projeto e peça o modelo por lá. O estúdio abre sozinho e você acompanha aqui.</p>
          <pre>{CMD}</pre>
          <p>No aplicativo Claude para computador, abra Configurações, Desenvolvedor, Editar configuração:</p>
          <pre>{JSONC}</pre>
        </section>
      )}
      {way.value === 'copiar' && (
        <section>
          <p>
            Sem ligar nada: copie o pedido já com o guia do estúdio, cole numa conversa com o Claude e traga a receita dele para a aba
            Receita.
          </p>
          <textarea
            rows={3}
            aria-label="O que você quer modelar"
            placeholder="O que você quer modelar?"
            value={ask.value}
            onInput={(e) => (ask.value = e.currentTarget.value)}
          />
          <button class="btn main" onClick={() => void copy().catch(() => s.say('O navegador não deixou copiar.', 'erro'))}>
            <Icon n="copy" s={17} /> Copiar pedido
          </button>
        </section>
      )}
    </div>
  );
}

function Thumbs({ files, onDrop }: { files: File[]; onDrop: (i: number) => void }) {
  const urls = useRef(new Map<File, string>());
  useEffect(() => () => urls.current.forEach((u) => URL.revokeObjectURL(u)), []);
  const url = (f: File) => urls.current.get(f) ?? (urls.current.set(f, URL.createObjectURL(f)), urls.current.get(f)!);
  return (
    <div class="thumbs">
      {files.map((f, i) => (
        <span key={f.name + i}>
          <img src={url(f)} alt={f.name} />
          <button class="ic" aria-label={`Tirar ${f.name}`} onClick={() => onDrop(i)}>
            <Icon n="close" s={14} />
          </button>
        </span>
      ))}
    </div>
  );
}

export function ClaudePanel({ s }: { s: Studio }) {
  const c = (chat ??= new Chat(s)),
    text = useSignal(''),
    talk = useRef<HTMLDivElement>(null),
    stick = useRef(true),
    way = c.way.value,
    L = log.value,
    ready = way === 'claude.ai' || way === 'chave',
    byCable = link.value === 'ligado' && !ready;
  const model = useComputed(() => c.models.value.find((m) => m.id === c.model.value));
  useLayoutEffect(() => {
    if (stick.current && talk.current) talk.current.scrollTop = talk.current.scrollHeight;
  }, [L, c.busy.value]);
  const send = (t = text.value) => {
    if (!t.trim() || c.busy.value) return;
    text.value = '';
    stick.current = true;
    void c.send(t.trim());
  };
  const attach = (F: Iterable<File>) =>
    (c.files.value = [...c.files.value, ...[...F].filter((f) => f.type.startsWith('image/'))].slice(0, 4));
  if (way === 'nenhum' && !byCable && !L.length)
    return (
      <div class="chat">
        <div class="talk bare">
          <Ways s={s} c={c} />
        </div>
      </div>
    );
  return (
    <div
      class="chat"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        const F = [...(e.dataTransfer?.files ?? [])];
        if (!ready || !F.some((f) => f.type.startsWith('image/'))) return;
        e.preventDefault();
        e.stopPropagation();
        attach(F);
      }}
    >
      <div
        class="talk"
        ref={talk}
        onScroll={(e) => {
          const t = e.currentTarget;
          stick.current = t.scrollHeight - t.scrollTop - t.clientHeight < 60;
        }}
      >
        {byCable && <p class="empty">Ligado ao Claude do seu computador. Peça por lá; cada passo aparece aqui.</p>}
        {ready && !L.length && (
          <div class="ideas">
            <p>Descreva um objeto, de preferência com medidas, materiais e época. Uma foto de referência ajuda.</p>
            {(s.doc.value.code ? MORE : IDEAS).map((t) => (
              <button onClick={() => send(t)}>{t}</button>
            ))}
          </div>
        )}
        {L.map((e) => (
          <Row key={e.k} e={e} />
        ))}
        {c.busy.value && !L.some((e) => e.kind === 'claude' && e.live) && (
          <div class="step now" aria-live="polite">
            <i class="spin" />
            <span>{c.busy.value}</span>
          </div>
        )}
      </div>
      {ready && (
        <div class="ask">
          {c.files.value.length > 0 && (
            <Thumbs files={c.files.value} onDrop={(i) => (c.files.value = c.files.value.filter((_, k) => k !== i))} />
          )}
          <div class="box">
            <button
              class="ic"
              aria-label="Anexar imagem de referência"
              title="Anexar imagem de referência"
              onClick={async () => attach(await pickFile('image/*', true))}
            >
              <Icon n="image" />
            </button>
            <textarea
              rows={1}
              aria-label="Pedido ao Claude"
              placeholder={s.doc.value.code ? 'O que mudar no modelo?' : 'O que vamos modelar?'}
              value={text.value}
              onInput={(e) => (text.value = e.currentTarget.value)}
              onPaste={(e) => {
                const F = [...(e.clipboardData?.files ?? [])];
                if (F.length) {
                  e.preventDefault();
                  attach(F);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(pointer: fine)').matches) {
                  e.preventDefault();
                  send();
                }
              }}
            />
            {c.busy.value ? (
              <button class="ic send" aria-label="Parar" title="Parar" onClick={() => c.stop()}>
                <Icon n="stop" />
              </button>
            ) : (
              <button class="ic send" aria-label="Enviar" title="Enviar" disabled={!text.value.trim()} onClick={() => send()}>
                <Icon n="send" />
              </button>
            )}
          </div>
          <div class="under">
            {way === 'chave' && c.models.value.length > 0 && (
              <label class="select">
                <select aria-label="Modelo do Claude" value={c.model.value} onChange={(e) => c.prefer({ model: e.currentTarget.value })}>
                  {c.models.value.map((m) => (
                    <option value={m.id}>{m.name}</option>
                  ))}
                </select>
                <Icon n="down" s={14} />
              </label>
            )}
            {way === 'chave' && !!model.value?.efforts.length && (
              <label class="select">
                <select aria-label="Esforço" value={c.effort.value} onChange={(e) => c.prefer({ effort: e.currentTarget.value })}>
                  {model.value.efforts.map((e) => (
                    <option value={e}>{EFFORT[e] ?? e}</option>
                  ))}
                </select>
                <Icon n="down" s={14} />
              </label>
            )}
            {way === 'claude.ai' && (
              <label class="select">
                <select
                  aria-label="Conferências"
                  value={String(c.passes.value)}
                  onChange={(e) => c.prefer({ passes: +e.currentTarget.value })}
                >
                  {[0, 1, 2, 3, 5].map((n) => (
                    <option value={String(n)}>{n === 0 ? 'sem conferência' : n === 1 ? '1 conferência' : `${n} conferências`}</option>
                  ))}
                </select>
                <Icon n="down" s={14} />
              </label>
            )}
            <i class="grow" />
            {c.usage.value.wrote > 0 && (
              <span title="Tokens lidos e escritos nesta conversa">
                {Math.round(c.usage.value.read / 1000)} mil lidos, {(c.usage.value.wrote / 1000).toFixed(1).replace('.', ',')} mil escritos
              </span>
            )}
            {L.length > 0 && !c.busy.value && (
              <button class="ic s" aria-label="Nova conversa" title="Nova conversa" onClick={() => c.reset()}>
                <Icon n="plus" s={17} />
              </button>
            )}
            {way === 'chave' && !c.busy.value && (
              <button class="ic s" aria-label="Esquecer a chave" title="Esquecer a chave deste aparelho" onClick={() => c.forgetKey()}>
                <Icon n="key" s={17} />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
