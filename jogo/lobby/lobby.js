// Tela inicial: jogador, moedas, as quatro portas (Loja, Mercado, Arsenal, Personagem), a hora do dia e o botão de começar.
import { nome, mudaNome, MAPA } from '../nome.js';
import { FARDAS, PINTURAS, RETRATOS, Bolsa, chave, aVenda, ofertas, usado } from './itens.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...filhos) => {
  const { dados, ...p } = props,
    e = Object.assign(document.createElement(tag), p);
  if (dados) Object.assign(e.dataset, dados);
  e.append(...filhos.flat().filter((f) => f != null && f !== false));
  return e;
};
const num = (n) => Math.round(n).toLocaleString('pt-BR');
const ICONE = {
  volta: '<path d="M15 5l-7 7 7 7"/>',
  cadeado: '<path d="M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3"/>',
};
const icone = (n) => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('aria-hidden', 'true');
  s.innerHTML = ICONE[n];
  return s;
};
const moeda = (n, velho) => el('span', { className: 'moeda' }, velho ? el('s', {}, num(velho)) : null, el('i'), num(n));
const retrato = (id) => `dados/lobby/retrato-${id}.webp`;

const TECLADO = [
  ['W A S D', 'andar'],
  ['Shift', 'correr'],
  ['Espaço', 'pular'],
  ['C', 'agachar'],
  ['Botão esquerdo', 'atirar'],
  ['Botão direito', 'mirar'],
  ['R', 'recarregar'],
  ['1 a 0', 'trocar de arma'],
  ['Q', 'pistola'],
  ['V', 'trocar a vista'],
  ['N', 'visão noturna'],
  ['B', 'lista de armas'],
  ['M', 'voltar para cá'],
];
const TOQUE = [
  ['Arrastar na esquerda', 'andar'],
  ['Empurrar até o fim', 'correr'],
  ['Arrastar na direita', 'olhar'],
  ['Botão grande', 'atirar'],
  ['Alvo', 'mirar'],
  ['Seta para cima', 'pular'],
  ['Seta para baixo', 'agachar'],
  ['Seta em volta', 'recarregar'],
  ['Binóculo', 'visão noturna'],
];
const TITULOS = {
  loja: 'Loja',
  mercado: 'Mercado',
  arsenal: 'Arsenal',
  personagem: 'Personagem',
  perfil: 'Seu perfil',
  ajustes: 'Ajustes',
};
export const HORAS = [
  ['dia', 'Dia'],
  ['tarde', 'Fim de tarde'],
  ['noite', 'Noite'],
];
/** sem escolha, a hora segue o relógio do aparelho */
export const horaDoRelogio = (h = new Date().getHours()) => (h >= 6 && h < 16 ? 'dia' : h >= 16 && h < 19 ? 'tarde' : 'noite');

const FOTO = 'doca7-foto',
  leFoto = () => {
    try {
      return localStorage.getItem(FOTO);
    } catch {
      return null;
    }
  },
  guardaFoto = (u) => {
    try {
      if (u) localStorage.setItem(FOTO, u);
      else localStorage.removeItem(FOTO);
    } catch {}
  };

/**
 * jogo: { toque, armas, arma(), ocupado(), troca(a), baixando(), clique(), perfil, guarda(), ajustes(destino),
 *         veste(farda), pinta(idArma, pintura), hora(nome), vista(pagina), comeca() }
 */
export class Lobby {
  constructor(jogo) {
    this.jogo = jogo;
    this.P = jogo.perfil;
    this.bolsa = new Bolsa(this.P, () => jogo.guarda());
    this.aberto = true;
    this.pagina = 'inicio';
    this.raiz = $('lobby');
    this.corpo = $('lCorpo');
    this.pe = $('lPe');
    this.foto = leFoto();
    this.parte = 0;
    this.moedasNaTela = this.P.moedas;
    this.prova = null;
    for (const b of this.raiz.querySelectorAll('[data-pagina]'))
      b.onclick = () => {
        jogo.clique();
        this.vai(b.dataset.pagina);
      };
    this.raiz.addEventListener('keydown', (e) => this.tecla(e));
    for (const [h, t] of HORAS) {
      const b = $('lHora').querySelector(`[data-hora=${h}]`);
      b.setAttribute('aria-label', t);
      b.onclick = () => {
        jogo.clique();
        this.P.hora = h;
        jogo.guarda();
        this.mostraHora();
        jogo.hora(h);
      };
    }
    $('entrar').onclick = () => this.entra();
    this.mostraTudo();
    this.mostraHora();
    this.cartaz();
    addEventListener('resize', () => this.cartaz());
  }

  get hora() {
    return this.P.hora ?? horaDoRelogio();
  }
  /** a imagem pronta que aparece enquanto a cena 3D não chega */
  cartaz() {
    if (this.cena3d) return;
    const d = Giro.w > Giro.h ? 'deitado' : 'em-pe';
    $('lCartaz').style.backgroundImage = `url(dados/lobby/cartaz-${this.hora}-${d}.webp)`;
  }
  mostraHora() {
    for (const b of $('lHora').children) b.setAttribute('aria-pressed', b.dataset.hora === this.hora);
    this.raiz.dataset.hora = this.hora;
  }
  mostraTudo() {
    $('lNick').textContent = this.P.nick || 'Jogador';
    const n = this.P.derrubados;
    $('lLinha').textContent = n || this.P.nick ? `${num(n)} ${n === 1 ? 'alvo derrubado' : 'alvos derrubados'}` : 'Escolha seu nick';
    for (const i of this.raiz.querySelectorAll('[data-foto]'))
      i.src = this.foto ?? retrato(RETRATOS.includes(this.P.retrato) ? this.P.retrato : RETRATOS[0]);
    const t = nome();
    $('lNome').textContent = t;
    $('lNome').hidden = !t;
    $('lMapa').textContent = `Mapa ${MAPA}`;
    $('lMoedas').lastChild.textContent = num(this.moedasNaTela);
  }

  /* ---------- carregamento ---------- */
  progresso(parte, texto) {
    this.parte = Math.max(this.parte, parte);
    this.texto = texto;
    const p = Math.floor(this.parte * 100);
    $('entrar').style.setProperty('--p', this.parte.toFixed(3));
    if (!this.partida)
      $('fase').textContent = this.erro ?? (this.quer ? `Começa assim que carregar: ${p}%` : `${texto ?? 'Carregando a partida'}: ${p}%`);
  }
  falhou(t) {
    this.erro = t;
    $('fase').textContent = t;
    $('entrar').classList.add('erro');
  }
  cenaPronta() {
    this.cena3d = true;
    this.raiz.classList.add('viva');
  }
  partidaPronta() {
    this.partida = true;
    this.parte = 1;
    const b = $('entrar');
    b.style.setProperty('--p', 1);
    b.classList.add('pronto');
    $('fase').textContent = 'Treino com alvos';
    if (this.quer) this.entra();
  }
  entra() {
    this.jogo.clique();
    if (this.erro) return this.jogo.tentaDeNovo?.();
    if (!this.partida) {
      this.quer = !this.quer;
      this.progresso(this.parte, this.texto);
      $('entrar').classList.toggle('quer', this.quer);
      return;
    }
    this.quer = false;
    $('entrar').classList.remove('quer');
    this.jogo.comeca();
  }

  mostra(ganho) {
    this.aberto = true;
    this.raiz.hidden = false;
    this.vai('inicio');
    this.mostraTudo();
    if (this.partida) $('fase').textContent = 'Treino com alvos';
    if (ganho?.moedas)
      this.avisa(
        `Você ganhou ${num(ganho.moedas)} moedas: ${ganho.alvos} ${ganho.alvos === 1 ? 'alvo' : 'alvos'}${ganho.cabecas ? `, ${ganho.cabecas} na cabeça` : ''}.`,
      );
  }
  esconde() {
    this.aberto = false;
    this.raiz.hidden = true;
    this.corpo.replaceChildren();
    this.pe.replaceChildren();
  }
  avisa(t) {
    const a = $('lAviso');
    a.textContent = t;
    a.classList.add('ve');
    clearTimeout(this.tAviso);
    this.tAviso = setTimeout(() => a.classList.remove('ve'), 4200);
  }

  /* ---------- páginas ---------- */
  vai(pagina) {
    const veio = this.pagina;
    this.pagina = pagina;
    this.desprova();
    const inicio = pagina === 'inicio';
    this.raiz.classList.toggle('pagina', !inicio);
    $('lPainel').hidden = inicio;
    this.corpo.replaceChildren();
    this.pe.replaceChildren();
    this.corpo.scrollTop = 0;
    this.jogo.vista(pagina);
    if (inicio) {
      this.mostraTudo();
      if (!this.jogo.toque && veio !== 'inicio')
        (this.raiz.querySelector(`[data-pagina="${veio}"]`) ?? $('entrar')).focus({ preventScroll: true });
      return;
    }
    $('lTitulo').textContent = TITULOS[pagina];
    this[pagina]();
    if (!this.jogo.toque) $('lVolta').focus({ preventScroll: true });
  }
  tecla(e) {
    if (e.key === 'Escape' && this.pagina !== 'inicio') {
      e.preventDefault();
      e.stopPropagation();
      this.vai('inicio');
    }
  }
  /** desfaz o que estava só sendo experimentado */
  desprova() {
    if (!this.prova) return;
    this.prova = null;
    this.jogo.veste(this.bolsa.farda());
    this.jogo.pinta(this.jogo.arma().id, this.bolsa.pintura(this.jogo.arma().id));
  }
  experimenta(i) {
    this.desprova();
    this.prova = i;
    if (i.tipo === 'farda') this.jogo.veste(i);
    else this.jogo.pinta(this.jogo.arma().id, i);
  }

  amostra(i) {
    const t = i.tons ?? ['#23252a', '#4b4d55', '#83868f', '#c4c6cb'],
      a = el('i', { className: 'amostra' + (i.tipo === 'pintura' || i.p ? ' tinta' : '') });
    t.forEach((c, k) => a.style.setProperty('--t' + k, c));
    a.dataset.desenho = i.p?.[2] ?? 'camuflado';
    return a;
  }
  cartao(i, aoTocar, { preco, velho, corte } = {}) {
    const tem = this.bolsa.tem(i),
      b = el(
        'button',
        {
          className: 'cartao',
          onclick: () => {
            this.jogo.clique();
            aoTocar(i, b);
          },
          dados: { item: chave(i) },
        },
        this.amostra(i),
        el('b', {}, i.nome),
        tem ? el('small', {}, 'É seu') : moeda(preco ?? i.preco, velho),
        corte && !tem ? el('em', {}, `-${corte}%`) : null,
      );
    b.setAttribute('aria-pressed', 'false');
    return b;
  }
  marca(b) {
    for (const x of this.corpo.querySelectorAll('.cartao')) x.setAttribute('aria-pressed', x === b);
  }
  /** o rodapé com a compra do item escolhido */
  rodape(i, por = i.preco) {
    const usa = () => {
        if (i.tipo === 'farda') {
          this.P.farda = i.id;
        } else this.P.pinta[this.jogo.arma().id] = i.id;
        this.jogo.guarda();
        this.prova = null;
        this.jogo.veste(this.bolsa.farda());
        this.jogo.pinta(this.jogo.arma().id, this.bolsa.pintura(this.jogo.arma().id));
        this.rodape(i, por);
      },
      emUso = i.tipo === 'farda' ? this.bolsa.farda().id === i.id : this.bolsa.pintura(this.jogo.arma().id).id === i.id,
      falta = por - this.P.moedas,
      onde = i.tipo === 'farda' ? 'Farda' : `Pintura, na ${this.jogo.arma().nome}`;
    let b;
    if (emUso) b = el('button', { className: 'acao', disabled: true }, 'Em uso');
    else if (this.bolsa.tem(i))
      b = el(
        'button',
        {
          className: 'acao',
          onclick: () => {
            this.jogo.clique();
            usa();
          },
        },
        'Usar',
      );
    else if (falta > 0) b = el('button', { className: 'acao', disabled: true }, `Faltam ${num(falta)}`);
    else
      b = el(
        'button',
        {
          className: 'acao',
          onclick: () => {
            if (!this.bolsa.compra(i, por)) return;
            this.jogo.caixa?.();
            usa();
            this.avisa(`${i.nome} agora é sua.`);
            const c = this.corpo.querySelector(`[data-item="${chave(i)}"]`);
            c?.querySelector('.moeda')?.replaceWith(el('small', {}, 'É seu'));
            c?.querySelector('em')?.remove();
          },
        },
        'Comprar',
        moeda(por),
      );
    this.pe.replaceChildren(
      el(
        'p',
        {},
        el('b', {}, i.nome),
        el('small', {}, falta > 0 && !this.bolsa.tem(i) ? 'Cada alvo derrubado paga 25 moedas, na cabeça 50.' : onde),
      ),
      b,
    );
  }

  loja() {
    const grade = el('div', { className: 'grade' }),
      abas = el('div', { className: 'abas' }),
      mostra = (tipo) => {
        for (const b of abas.children) b.setAttribute('aria-pressed', b.dataset.tipo === tipo);
        grade.replaceChildren(
          ...aVenda(tipo).map((i) =>
            this.cartao(i, (q, b) => {
              this.marca(b);
              this.experimenta(q);
              this.rodape(q);
            }),
          ),
        );
        this.pe.replaceChildren(
          el(
            'p',
            {},
            el(
              'small',
              {},
              tipo === 'farda' ? 'Toque numa farda para ver no personagem.' : `Toque numa pintura para ver na ${this.jogo.arma().nome}.`,
            ),
          ),
        );
      };
    for (const [t, n] of [
      ['farda', 'Fardas'],
      ['pintura', 'Pinturas de arma'],
    ])
      abas.append(
        el(
          'button',
          {
            onclick: () => {
              this.jogo.clique();
              this.desprova();
              mostra(t);
            },
            dados: { tipo: t },
          },
          n,
        ),
      );
    this.corpo.append(abas, grade);
    mostra('farda');
  }

  mercado() {
    const O = ofertas(),
      seus = aVenda().filter((i) => this.bolsa.tem(i)),
      vende = el('div', { className: 'lista' }),
      vazio = () =>
        vende.children.length ||
        vende.append(el('p', { className: 'nada' }, 'O que você comprar na loja pode ser vendido aqui por metade do preço.'));
    for (const i of seus) {
      const l = el(
        'div',
        { className: 'linha' },
        this.amostra(i),
        el('b', {}, i.nome),
        el(
          'button',
          {
            onclick: () => {
              const v = this.bolsa.vende(i);
              this.jogo.caixa?.();
              l.remove();
              vazio();
              this.jogo.veste(this.bolsa.farda());
              this.jogo.pinta(this.jogo.arma().id, this.bolsa.pintura(this.jogo.arma().id));
              this.avisa(`Vendido por ${num(v)} moedas.`);
            },
          },
          'Vender',
          moeda(usado(i)),
        ),
      );
      vende.append(l);
    }
    vazio();
    this.corpo.append(
      el('h3', {}, 'Ofertas de hoje'),
      el(
        'div',
        { className: 'grade' },
        O.map((o) =>
          this.cartao(
            o,
            (q, b) => {
              this.marca(b);
              this.experimenta(q);
              this.rodape(q, o.por);
            },
            { preco: o.por, velho: o.preco, corte: o.corte },
          ),
        ),
      ),
      el('h3', {}, 'Vender'),
      vende,
    );
    this.pe.replaceChildren(
      el('p', {}, el('small', {}, 'As ofertas mudam todo dia. A troca entre jogadores abre junto com o modo online.')),
    );
  }

  arsenal() {
    const dados = el('div', { className: 'dados' }),
      tira = el('div', { className: 'tira' }),
      cores = el('div', { className: 'cores' });
    for (const a of this.jogo.armas) {
      const b = el(
        'button',
        {
          onclick: () => {
            this.jogo.clique();
            this.querArma = a;
            this.falha = false;
            this.mostraArma();
          },
          dados: { arma: a.id },
        },
        el('img', { src: `dados/lobby/arma-${a.id}.webp`, alt: '', loading: 'lazy' }),
        el('span', {}, a.nome),
      );
      tira.append(b);
    }
    this.corpo.append(dados, tira, el('h3', {}, 'Pintura'), cores);
    this.mostraArma();
    tira.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  mostraArma() {
    if (this.pagina !== 'arsenal') return;
    const a = this.querArma ?? this.jogo.arma(),
      vem = a !== this.jogo.arma(),
      D = this.corpo.querySelector('.dados'),
      c = this.corpo.querySelector('.cores');
    for (const b of this.corpo.querySelectorAll('.tira button')) b.setAttribute('aria-pressed', b.dataset.arma === a.id);
    const linha = (n, v) => el('div', {}, el('dt', {}, n), el('dd', {}, v));
    D.replaceChildren(
      el('h2', {}, a.nome),
      this.falha
        ? el('p', {}, 'Não consegui baixar. Toque na arma para tentar de novo.')
        : vem
          ? el('p', {}, 'Baixando a arma')
          : el(
              'dl',
              {},
              linha('Calibre', a.calibre),
              linha('Pente', `${a.tiros} tiros`),
              linha('Disparo', a.auto ? 'Automático' : 'Um por vez'),
              a.auto ? linha('Cadência', `${Math.round(60 / a.cad / 10) * 10}/min`) : null,
              a.luneta ? linha('Luneta', `${a.luneta}x`) : null,
            ),
    );
    c.replaceChildren(
      ...PINTURAS.map((p) => {
        const i = { ...p, tipo: 'pintura' },
          tem = this.bolsa.tem(i),
          b = el(
            'button',
            {
              onclick: () => {
                this.jogo.clique();
                if (tem) {
                  this.P.pinta[a.id] = p.id;
                  this.jogo.guarda();
                  this.prova = null;
                  this.jogo.pinta(a.id, p);
                  this.pe.replaceChildren();
                  this.mostraArma();
                } else {
                  this.experimenta(i);
                  this.rodape(i);
                  for (const x of c.children) x.setAttribute('aria-pressed', x === b);
                }
              },
            },
            this.amostra(i),
            el('span', {}, p.nome),
            tem ? null : icone('cadeado'),
          );
        b.setAttribute('aria-pressed', this.bolsa.pintura(a.id).id === p.id);
        return b;
      }),
    );
  }
  falhouArma() {
    this.falha = true;
    this.mostraArma();
    this.querArma = null;
  }

  personagem() {
    const grade = el('div', { className: 'grade' });
    for (const f of FARDAS) {
      const i = { ...f, tipo: 'farda' },
        b = this.cartao(i, () => {
          this.marca(b);
          this.experimenta(i);
          this.rodape(i);
        });
      grade.append(b);
      if (this.bolsa.farda().id === f.id) this.marca((this.usando = b));
    }
    this.corpo.append(el('h3', {}, 'Farda'), grade);
    this.usando?.setAttribute('aria-pressed', 'true');
    this.rodape({ ...this.bolsa.farda(), tipo: 'farda' });
  }

  perfil() {
    const P = this.P,
      campo = el('input', {
        id: 'pNick',
        type: 'text',
        maxLength: 16,
        value: P.nick ?? '',
        placeholder: 'Jogador',
        autocomplete: 'off',
        spellcheck: false,
        oninput: () => {
          P.nick = campo.value.trim();
          this.jogo.guarda();
          this.mostraTudo();
        },
        onkeydown: (e) => e.key === 'Enter' && campo.blur(),
      }),
      aviso = el('p', { className: 'nada', hidden: true }),
      arquivo = el('input', {
        type: 'file',
        accept: 'image/*',
        hidden: true,
        onchange: async () => {
          const f = arquivo.files[0];
          arquivo.value = '';
          if (!f) return;
          try {
            this.foto = await quadrada(f);
            guardaFoto(this.foto);
            aviso.hidden = true;
            pinta();
          } catch {
            aviso.textContent = 'Não consegui abrir essa imagem. Tente outra foto.';
            aviso.hidden = false;
          }
        },
      }),
      fotos = el('div', { className: 'fotos' }),
      pinta = () => {
        this.mostraTudo();
        for (const b of fotos.children) b.setAttribute('aria-pressed', !this.foto && b.dataset.r === (P.retrato ?? RETRATOS[0]));
      };
    for (const r of RETRATOS)
      fotos.append(
        el(
          'button',
          {
            onclick: () => {
              this.jogo.clique();
              this.foto = null;
              guardaFoto(null);
              P.retrato = r;
              this.jogo.guarda();
              pinta();
            },
            dados: { r },
          },
          el('img', { src: retrato(r), alt: 'Operador, farda ' + FARDAS.find((f) => f.id === r).nome }),
        ),
      );
    this.corpo.append(
      el(
        'div',
        { className: 'quem' },
        el('img', { alt: 'Sua foto', dados: { foto: '' } }),
        el('div', {}, el('label', { htmlFor: 'pNick' }, 'Nick'), campo),
      ),
      el('button', { className: 'larga', onclick: () => arquivo.click() }, 'Escolher uma foto do aparelho'),
      aviso,
      arquivo,
      el('h3', {}, 'Ou use um retrato'),
      fotos,
    );
    escreveEmPe(campo, 'Nick');
    pinta();
  }

  ajustes() {
    this.jogo.ajustes(this.corpo);
    const campo = el('input', {
      id: 'pNome',
      type: 'text',
      maxLength: 28,
      value: nome(),
      placeholder: 'Ainda sem nome',
      autocomplete: 'off',
      spellcheck: false,
      oninput: () => {
        mudaNome(campo.value.trim());
        this.mostraTudo();
      },
      onkeydown: (e) => e.key === 'Enter' && campo.blur(),
    });
    this.corpo.append(
      el('h3', {}, 'Nome do jogo'),
      el('p', { className: 'nada' }, 'Experimente um nome: ele aparece na tela inicial, só neste aparelho.'),
      campo,
      el('h3', {}, 'Controles'),
      el(
        'dl',
        { className: 'teclas' },
        (this.jogo.toque ? TOQUE : TECLADO).map(([q, f]) => el('div', {}, el('dt', {}, q), el('dd', {}, f))),
      ),
    );
    campo.setAttribute('aria-label', 'Nome do jogo');
    escreveEmPe(campo, 'Nome do jogo');
  }

  /** a cada quadro: troca de arma pedida e contagem das moedas */
  quadro(dt) {
    const a = this.jogo.arma();
    if (this.querArma && !this.jogo.ocupado()) {
      if (this.querArma === a) this.querArma = null;
      else this.jogo.troca(this.querArma);
    }
    if (this.arma !== a) {
      this.arma = a;
      this.mostraArma();
    }
    const m = this.P.moedas;
    if (this.moedasNaTela !== m) {
      const d = m - this.moedasNaTela;
      this.moedasNaTela = Math.abs(d) < 2 ? m : this.moedasNaTela + d * Math.min(1, dt * 7);
      $('lMoedas').lastChild.textContent = num(this.moedasNaTela);
    }
  }

  /** o pedaço da tela onde o personagem aparece inteiro */
  livre() {
    const { w, h } = Giro,
      topo = Giro.caixa($('lTopo')),
      t = topo.y + topo.h,
      deitado = w > h;
    if (this.pagina !== 'inicio') {
      const p = Giro.caixa($('lPainel'));
      return deitado ? { x: 0, y: 12, w: p.x, h: h - 24 } : { x: 0, y: t, w, h: Math.max(120, p.y - t - 6) };
    }
    const a = Giro.caixa($('lPortas')),
      b = Giro.caixa($('lPartida'));
    return deitado
      ? { x: a.x + a.w, y: 20, w: Math.max(200, b.x - a.x - a.w), h: h - 34 }
      : { x: 0, y: t + 4, w, h: Math.max(160, Math.min(a.y, b.y) - t - 14) };
  }
}

/** com o jogo girado, escreve-se num campo em pé, na mesma posição do teclado do aparelho */
function escreveEmPe(campo, rotulo) {
  const olha = () => (campo.readOnly = Giro.gira);
  olha();
  campo.addEventListener('pointerdown', olha);
  campo.addEventListener('click', () => {
    if (!Giro.gira) return;
    const d = $('lTeclado'),
      i = $('lEscreve');
    d.querySelector('label').textContent = rotulo;
    Object.assign(i, { maxLength: campo.maxLength, placeholder: campo.placeholder, value: campo.value });
    d.onclose = () => {
      campo.value = i.value;
      campo.dispatchEvent(new Event('input'));
      campo.blur();
    };
    d.showModal();
    i.focus();
  });
}

/** recorta a foto no meio e reduz, para caber no armazenamento do aparelho */
async function quadrada(arquivo, lado = 256) {
  const f = await createImageBitmap(arquivo),
    m = Math.min(f.width, f.height),
    c = el('canvas', { width: lado, height: lado });
  c.getContext('2d').drawImage(f, (f.width - m) / 2, (f.height - m) / 2, m, m, 0, 0, lado, lado);
  f.close();
  return c.toDataURL('image/jpeg', 0.85);
}
