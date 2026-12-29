// O jogo inteiro fica guardado no aparelho. Na primeira entrada baixa tudo de uma vez; nas outras, compara a lista
// dados/versao.json com o que já está aqui e baixa só o que uma atualização mudou.
// Cada arquivo é gravado sob "caminho|impressão digital do conteúdo": a lista de nomes, sozinha, já diz o que está em dia,
// e um arquivo pela metade nunca entra.
const BANCO = 'jogo-guardado',
  LOJA = 'arquivos',
  VERSAO = '@versao',
  LISTA = 'dados/versao.json',
  AO_MESMO_TEMPO = 4,
  PARADO = 20000; // ms sem chegar nada: a rede travou, começa o arquivo de novo
/** onde procurar a versão de cada arquivo feita para o nível, antes da normal */
const PASTAS = { baixo: ['baixo', 'leve'], medio: ['leve'], alto: [] };
const VARIANTE = /^dados\/(baixo|leve)\//;
/** imagens que a página mostra direto: abertas de uma vez e entregues como endereço local */
const FIGURA = /^dados\/lobby\/(cartaz|mapa|retrato|arma)-[^/]+\.webp$/;

const espera = (ms) => new Promise((f) => setTimeout(f, ms));
const pede = (r) =>
  new Promise((f, n) => {
    r.onsuccess = () => f(r.result);
    r.onerror = () => n(r.error);
  });
/** espera a internet voltar, no máximo ms */
const volta = (ms) =>
  Promise.race([espera(ms), new Promise((f) => (navigator.onLine === false ? addEventListener('online', f, { once: true }) : null))]);

/** lê um arquivo da internet aos pedaços, para o progresso andar de verdade */
async function daRede(url, tam = 0, anda) {
  const c = new AbortController();
  let guarda = setTimeout(() => c.abort(), PARADO);
  try {
    const r = await fetch(url, { cache: 'no-store', signal: c.signal }); // quem guarda é este arquivo: sem cópia dobrada no navegador
    if (!r.ok) throw new Error(`${url} ${r.status}`);
    if (!r.body) {
      const b = await r.arrayBuffer();
      anda?.(b.byteLength);
      return b;
    }
    const L = r.body.getReader();
    let b = new Uint8Array(tam || 65536),
      n = 0;
    for (;;) {
      const { done, value } = await L.read();
      if (done) break;
      clearTimeout(guarda);
      guarda = setTimeout(() => c.abort(), PARADO);
      if (n + value.length > b.length) {
        const m = new Uint8Array(Math.max(b.length * 2, n + value.length));
        m.set(b.subarray(0, n));
        b = m;
      }
      b.set(value, n);
      n += value.length;
      anda?.(value.length);
    }
    return n === b.length ? b.buffer : b.slice(0, n).buffer;
  } finally {
    clearTimeout(guarda);
  }
}
/** o mesmo, tentando de novo quando a rede falha */
async function insiste(url, tam, anda, vezes = 5) {
  for (let k = 1; ; k++) {
    let li = 0;
    try {
      return await daRede(url, tam, (n) => {
        li += n;
        anda?.(n);
      });
    } catch (e) {
      anda?.(-li);
      if (k >= vezes) throw e;
      await volta(400 * 2 ** k);
    }
  }
}
/** o conteúdo é mesmo o da lista? (tamanho e, onde o navegador deixa, impressão digital) */
async function confere(b, [tam, marca]) {
  if (b.byteLength !== tam) return false;
  if (!globalThis.crypto?.subtle) return true;
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', b));
  let t = '';
  for (let i = 0; i < 8; i++) t += h[i].toString(16).padStart(2, '0');
  return t === marca;
}

export class Deposito {
  constructor(pacote) {
    this.pastas = PASTAS[pacote] ?? [];
    this.db = null;
    this.tem = new Set(); // "caminho|marca" já gravados
    this.lista = {}; // caminho → [tamanho, marca]
    this.enderecos = new Map(); // caminho → blob:
    this.soltos = new Set(); // o servidor manda diferente da lista, ou não coube: usa da internet, sem guardar
    this.cheio = false;
  }
  /** abre o que há no aparelho, sem internet */
  async abre() {
    try {
      const r = indexedDB.open(BANCO, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(LOJA);
      const db = await Promise.race([pede(r), espera(5000)]); // há navegador que nunca responde
      if (!db) return;
      db.onversionchange = () => db.close();
      db.onclose = () => (this.db = null);
      const l = db.transaction(LOJA).objectStore(LOJA),
        [chaves, v] = await Promise.all([pede(l.getAllKeys()), pede(l.get(VERSAO))]);
      this.tem = new Set(chaves);
      this.lista = v ?? {};
      this.db = db;
    } catch {
      this.db = null; // navegação anônima ou armazenamento bloqueado: o jogo baixa a cada entrada
    }
  }
  /** pergunta o que há de novo: 'primeira' entrada, 'atualizou' ou 'igual'. Sem internet, vale a última lista, se tudo dela estiver aqui */
  async atualiza() {
    const antes = this.lista;
    try {
      const b = await insiste(LISTA, 0, null, Object.keys(antes).length ? 2 : 5);
      this.lista = JSON.parse(new TextDecoder().decode(b)).arquivos;
    } catch (e) {
      if (!Object.keys(antes).length || this.falta().length) throw e;
    }
    // figura que mudou: larga o endereço velho, mas só depois, porque a tela ainda pode estar abrindo a antiga
    for (const [u, end] of this.enderecos)
      if (this.lista[u]?.[1] !== antes[u]?.[1]) {
        setTimeout(() => URL.revokeObjectURL(end), 60000);
        this.enderecos.delete(u);
      }
    return !Object.keys(antes).length ? 'primeira' : JSON.stringify(antes) === JSON.stringify(this.lista) ? 'igual' : 'atualizou';
  }
  chave(u) {
    return `${u}|${this.lista[u]?.[1]}`;
  }
  /** o arquivo certo para o nível do aparelho */
  acha(u) {
    for (const p of this.pastas) {
      const v = u.replace('dados/', `dados/${p}/`);
      if (this.lista[v]) return v;
    }
    return u;
  }
  /** tudo o que este nível usa */
  usa() {
    return [
      ...new Set(
        Object.keys(this.lista)
          .filter((u) => !VARIANTE.test(u))
          .map((u) => this.acha(u)),
      ),
    ];
  }
  /** disso, o que ainda não está guardado */
  falta() {
    return this.usa().filter((u) => !this.tem.has(this.chave(u)) && !this.soltos.has(u));
  }
  tamanho(l) {
    return l.reduce((s, u) => s + (this.lista[u]?.[0] ?? 0), 0);
  }
  /** baixa o que falta, os maiores primeiro, cada um gravado assim que chega; anda(feito, total) em bytes. Se cair, o que já veio fica */
  async baixaTudo(anda) {
    if (!this.db) return;
    navigator.storage?.persist?.().catch?.(() => {});
    const fila = this.falta().sort((a, b) => this.lista[b][0] - this.lista[a][0]),
      total = this.tamanho(fila);
    let feito = 0,
      erro = null;
    const um = async () => {
      while (fila.length && !erro && !this.cheio) {
        const u = fila.shift();
        try {
          await this.traz(u, (n) => anda?.((feito += n), total));
        } catch (e) {
          erro = e;
        }
      }
    };
    anda?.(0, total);
    await Promise.all(Array.from({ length: AO_MESMO_TEMPO }, um));
    if (erro) throw erro;
    if (this.cheio) return;
    await this.poe(VERSAO, this.lista);
    await this.limpa();
  }
  async traz(u, anda) {
    for (let k = 0; k < 2; k++) {
      let li = 0;
      const b = await insiste(u, this.lista[u][0], (n) => {
        li += n;
        anda(n);
      });
      if (await confere(b, this.lista[u])) {
        if (!(await this.poe(this.chave(u), b))) {
          await this.limpa(); // faltou espaço: tira as versões velhas e tenta mais uma vez
          if (!(await this.poe(this.chave(u), b))) this.cheio = true;
        }
        return;
      }
      anda(-li);
    }
    this.soltos.add(u);
    anda(this.lista[u][0]);
  }
  async poe(chave, valor) {
    try {
      const t = this.db.transaction(LOJA, 'readwrite', { durability: 'relaxed' });
      t.objectStore(LOJA).put(valor, chave);
      await new Promise((f, n) => {
        t.oncomplete = f;
        t.onerror = t.onabort = () => n(t.error);
      });
      this.tem.add(chave);
      return true;
    } catch {
      return false;
    }
  }
  /** joga fora o que não é mais desta versão */
  async limpa() {
    const vale = new Set([VERSAO, ...Object.keys(this.lista).map((u) => this.chave(u))]),
      velhos = [...this.tem].filter((k) => !vale.has(k));
    if (!velhos.length) return;
    try {
      const t = this.db.transaction(LOJA, 'readwrite');
      for (const k of velhos) t.objectStore(LOJA).delete(k);
      await new Promise((f, n) => {
        t.oncomplete = f;
        t.onerror = t.onabort = () => n(t.error);
      });
      for (const k of velhos) this.tem.delete(k);
    } catch {}
  }
  /** o conteúdo de um arquivo: do aparelho ou, se não estiver nele, da internet. anda(bytes que chegaram) */
  async pega(u, anda) {
    const c = this.acha(u),
      k = this.chave(c);
    if (this.db && this.tem.has(k)) {
      try {
        const b = await pede(this.db.transaction(LOJA).objectStore(LOJA).get(k));
        if (b?.byteLength === this.lista[c][0]) {
          anda?.(b.byteLength);
          return b;
        }
      } catch {}
      this.tem.delete(k); // sumiu ou estragou: na próxima entrada baixa de novo
    }
    return insiste(c, this.lista[c]?.[0], anda);
  }
  /** abre as imagens da tela inicial que já estão no aparelho */
  async figuras() {
    if (!this.db) return;
    const L = Object.keys(this.lista).filter((u) => FIGURA.test(u) && !this.enderecos.has(u) && this.tem.has(this.chave(u)));
    if (!L.length) return;
    try {
      const l = this.db.transaction(LOJA).objectStore(LOJA),
        B = await Promise.all(L.map((u) => pede(l.get(this.chave(u))))),
        E = B.map((b) => URL.createObjectURL(new Blob([b], { type: 'image/webp' })));
      // a página deixa mostrar imagem daqui? se não deixar, elas seguem vindo pelo caminho normal
      await new Promise((f, n) => Object.assign(new Image(), { onload: f, onerror: n, src: E[0] }));
      L.forEach((u, i) => this.enderecos.set(u, E[i]));
    } catch {}
  }
  endereco(u) {
    return this.enderecos.get(u) ?? u;
  }
}
