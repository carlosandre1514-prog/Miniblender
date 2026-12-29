// Tela inicial: jogador, moedas, arma na mão, os quatro lugares (Personagem, Arsenal, Loja, Mercado), a hora do dia e o botão de começar.
import { nome, mudaNome, MAPA } from '../nome.js';
import { FARDAS, PINTURAS, RETRATOS, RARIDADES, PAGA, Bolsa, chave, aVenda, ofertas, usado, raridade, nivelDe } from './itens.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...filhos) => {
  const { dados, ...p } = props,
    e = Object.assign(document.createElement(tag), p);
  if (dados) Object.assign(e.dataset, dados);
  e.append(...filhos.flat().filter((f) => f != null && f !== false));
  return e;
};
const num = (n) => Math.round(n).toLocaleString('pt-BR');
const CALMO = matchMedia('(prefers-reduced-motion: reduce)');
const ICONE = {
  cadeado: '<path d="M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3"/>',
  certo: '<path d="M5 12.500l4.500 4.500L19 7.500"/>',
};
const icone = (n) => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('aria-hidden', 'true');
  s.innerHTML = ICONE[n];
  return s;
};
const moeda = (n, velho) => el('span', { className: 'moeda' }, el('i'), velho ? el('s', {}, num(velho)) : null, num(n));
const retrato = (id) => `dados/lobby/retrato-${id}.webp`,
  daArma = (id) => `dados/lobby/arma-${id}.webp`;
const emMB = (b) => (b / 1048576).toLocaleString('pt-BR', { maximumFractionDigits: b < 10485760 ? 1 : 0 });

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
  perfil: 'Perfil',
  ajustes: 'Ajustes',
  resultado: 'Resultado',
};
const CAMUFLAGEM = ['', 'floresta', 'digital', 'tigre', 'nuvem', 'estilhaço', 'veios'];
/** famílias de arma, na ordem em que aparecem */
const CLASSES = {
  m4a1mk2: 'Fuzil de assalto',
  ak47dragao: 'Fuzil de assalto',
  akcristal: 'Fuzil de assalto',
  akm: 'Fuzil de assalto',
  scarl: 'Fuzil de assalto',
  parafal: 'Fuzil de batalha',
  mp5a3: 'Submetralhadora',
  ump45: 'Submetralhadora',
  rem870: 'Escopeta',
  puma: 'Carabina de alavanca',
  awm: 'Fuzil de precisão',
  glock17: 'Pistola',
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
 *         veste(farda, agora), pinta(idArma, pintura), hora(nome), vista(pagina), foto(item, w, h), semFotos(), comeca(),
 *         figura(caminho): endereço da imagem, do aparelho quando ela já está nele }
 */
export class Lobby {
  constructor(jogo) {
    this.jogo = jogo;
    this.P = jogo.perfil;
    this.bolsa = new Bolsa(this.P, () => jogo.guarda());
    this.aberto = true;
    this.pagina = 'inicio';
    this.raiz = $('lobby');
    this.painel = $('lPainel');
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
    this.raiz.style.setProperty('--fuzil', `url("${new URL(jogo.figura(daArma('m4a1mk2')), location.href)}")`);
    this.mostraTudo();
    this.mostraHora();
    this.cartaz();
    addEventListener('resize', () => this.cartaz());
    setInterval(() => this.viraOferta(), 5200);
  }

  get hora() {
    return this.P.hora ?? horaDoRelogio();
  }
  /** a imagem pronta que aparece enquanto a cena 3D não chega */
  cartaz() {
    if (this.cena3d) return;
    const d = Giro.w > Giro.h ? 'deitado' : 'em-pe';
    $('lCartaz').style.backgroundImage = `url(${this.jogo.figura(`dados/lobby/cartaz-${this.hora}-${d}.webp`)})`;
  }
  mostraHora() {
    for (const b of $('lHora').children) b.setAttribute('aria-pressed', b.dataset.hora === this.hora);
    this.raiz.dataset.hora = this.hora;
    $('lLocal').style.backgroundImage = `url(${this.jogo.figura(`dados/lobby/mapa-${this.hora}.webp`)})`;
  }
  mostraTudo() {
    const { nivel, tem, de } = nivelDe(this.P.derrubados),
      t = nome();
    $('lNick').textContent = this.P.nick || 'Jogador';
    $('lNivel').textContent = nivel;
    $('lBarra').style.setProperty('--p', tem / de);
    $('lLinha').textContent = `${tem}/${de} alvos`;
    for (const i of this.raiz.querySelectorAll('[data-foto]'))
      i.src = this.foto ?? this.jogo.figura(retrato(RETRATOS.includes(this.P.retrato) ? this.P.retrato : RETRATOS[0]));
    $('lNome').textContent = t;
    $('lNome').hidden = !t;
    $('lMapa').textContent = MAPA;
    $('lMoedas').lastChild.textContent = num(this.moedasNaTela);
    this.armaNaMao();
    this.ofertaDoDia();
  }
  /** a imagem viva entra num cartão da tela inicial assim que a cena 3D existe */
  poeImagem(cartao, i, w, h, troca = false) {
    cartao.dataset.raro = raridade(i);
    if (!this.cena3d || this.pagina !== 'inicio') return;
    const [velha, ...sobra] = cartao.querySelectorAll('canvas'),
      nova = this.jogo.foto(i, w, h);
    for (const c of sobra) c.remove();
    if (!troca) return velha.replaceWith(nova);
    velha.after(nova);
    nova.animate([{ opacity: 0 }, { opacity: 1 }], 420).onfinish = () => velha.remove();
  }
  /** o cartão da arma que ele está segurando */
  armaNaMao() {
    const a = this.jogo.arma(),
      p = { ...this.bolsa.pintura(a.id), tipo: 'pintura' },
      c = $('lArma');
    $('lArmaNome').textContent = a.curto ?? a.nome;
    $('lArmaCor').textContent = p.id === 'fabrica' ? CLASSES[a.id] : p.nome;
    c.style.backgroundImage = `url(${this.jogo.figura(daArma(a.id))})`;
    this.poeImagem(c, p, 240, 106);
  }
  /** as ofertas de hoje que ainda faltam a ele, uma por vez; com tudo comprado, o cartão some */
  ofertaDoDia(vira = false) {
    const L = ofertas().filter((i) => !this.bolsa.tem(i)),
      c = $('lOferta');
    this.vez = ((this.vez ?? 0) + (vira ? 1 : 0)) % (L.length || 1);
    const o = L[this.vez];
    c.hidden = !o;
    if (!o) return;
    $('lOfertaNome').textContent = o.nome;
    $('lOfertaPor').replaceChildren(moeda(o.por), el('em', {}, `-${o.corte}%`));
    $('lOfertaVez').replaceChildren(...(L.length > 1 ? L.map((x) => el('i', { className: x === o ? 'agora' : '' })) : []));
    this.poeImagem(c, o, 240, 72, vira);
    if (vira)
      for (const id of ['lOfertaNome', 'lOfertaPor'])
        $(id).animate([{ opacity: 0, transform: 'translateX(-10px)' }, {}], { duration: 380, easing: 'ease-out' });
  }
  /** o cartão passa para a próxima oferta sozinho, só com a tela inicial à vista */
  viraOferta() {
    if (
      this.aberto &&
      this.cena3d &&
      this.pagina === 'inicio' &&
      !document.hidden &&
      !CALMO.matches &&
      !this.abrindo &&
      $('lOfertaVez').children.length
    )
      this.ofertaDoDia(true);
  }

  /* ---------- carregamento ---------- */
  get abrindo() {
    return this.raiz.classList.contains('abrindo');
  }
  /** a tela de abertura: título, quanto já foi (0 a 1), bytes que chegaram e que são no total, linha de explicação */
  abertura(titulo, parte, { feito = 0, total = 0, linha = '' } = {}) {
    const p = Math.floor(parte * 100),
      agora = performance.now(),
      R = (this.ritmo ??= { t: agora, b: feito });
    let falta = '';
    if (total && agora - R.t > 2500 && feito > R.b) {
      const s = ((total - feito) * (agora - R.t)) / (feito - R.b) / 1000;
      falta = s < 5 ? '' : s < 55 ? `, faltam ${Math.ceil(s / 5) * 5} s` : `, faltam ${Math.ceil(s / 60)} min`;
    }
    for (const [id, t] of [
      ['aTitulo', titulo],
      ['aQuanto', total ? `${emMB(feito)} de ${emMB(total)} MB${falta}` : `${p}%`],
      ['aLinha', linha],
    ])
      if ($(id).textContent !== t) $(id).textContent = t;
    $('aBarra').style.setProperty('--p', parte.toFixed(4));
    $('aBarra').setAttribute('aria-valuenow', p);
    $('abertura').classList.remove('parada');
    $('aDeNovo').hidden = true;
  }
  /** a rede caiu: espera a pessoa tocar ou a internet voltar */
  esperaRede(titulo, linha) {
    $('aTitulo').textContent = titulo;
    $('aQuanto').textContent = $('aQuanto').textContent.split(',')[0];
    $('aLinha').textContent = linha;
    $('abertura').classList.add('parada');
    $('aDeNovo').hidden = false;
    this.ritmo = null;
    return new Promise((f) => {
      const vai = () => {
        removeEventListener('online', vai);
        f();
      };
      $('aDeNovo').onclick = vai;
      addEventListener('online', vai);
    });
  }
  abriu() {
    this.raiz.classList.replace('abrindo', 'abriu');
  }
  progresso(parte, texto) {
    this.parte = Math.max(this.parte, parte);
    this.texto = texto;
    const p = Math.floor(this.parte * 100);
    $('entrar').style.setProperty('--p', this.parte.toFixed(3));
    if (!this.partida)
      $('fase').textContent = this.erro ?? (this.quer ? `Começa assim que carregar: ${p}%` : `${texto ?? 'Preparando a partida'}: ${p}%`);
  }
  falhou(t) {
    this.erro = t;
    $('fase').textContent = t;
    $('entrar').classList.add('erro');
  }
  cenaPronta() {
    this.abriu();
    this.cena3d = true;
    this.raiz.classList.add('viva');
    this.mostraTudo();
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
    if (this.partida) $('fase').textContent = 'Treino com alvos';
    this.ganho = ganho?.tiros ? { ...ganho } : null;
    this.vai(this.ganho ? 'resultado' : 'inicio');
    this.mostraTudo();
  }
  esconde() {
    this.aberto = false;
    this.raiz.hidden = true;
    this.jogo.semFotos();
    this.painel.replaceChildren();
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
    const veio = this.pagina,
      inicio = pagina === 'inicio';
    this.pagina = pagina;
    this.desprova();
    this.jogo.semFotos();
    clearInterval(this.relogio);
    this.raiz.classList.toggle('pagina', !inicio);
    this.painel.hidden = $('lOnde').hidden = inicio;
    this.raiz.dataset.pag = pagina;
    this.painel.replaceChildren();
    this.ficha = this.sel = this.refaz = null;
    this.olha(pagina);
    if (inicio) {
      this.mostraTudo();
      if (!this.jogo.toque && veio !== 'inicio')
        (this.raiz.querySelector(`#lPortas [data-pagina="${veio}"]`) ?? $('entrar')).focus({ preventScroll: true });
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
  /** para onde a câmera olha: o personagem ou só a arma */
  olha(vista) {
    this.vista = vista;
    this.jogo.vista(vista);
  }
  /** veste e pinta o que está valendo */
  valendo(agora) {
    this.jogo.veste(this.bolsa.farda(), agora);
    this.jogo.pinta(this.jogo.arma().id, this.bolsa.pintura(this.jogo.arma().id));
  }
  /** o que está à mostra agora: o que se experimenta ou, sem isso, o que está valendo */
  repoe() {
    const i = this.prova,
      a = this.jogo.arma().id;
    this.jogo.veste(i?.tipo === 'farda' ? i : this.bolsa.farda());
    this.jogo.pinta(a, i?.tipo === 'pintura' ? i : this.bolsa.pintura(a));
  }
  /** desfaz o que estava só sendo experimentado */
  desprova() {
    if (!this.prova) return;
    this.prova = null;
    this.valendo();
  }
  experimenta(i) {
    this.desprova();
    this.prova = i;
    if (this.pagina !== 'personagem' && this.pagina !== 'arsenal') this.olha(i.tipo === 'farda' ? 'loja' : 'lojaArma');
    if (i.tipo === 'farda') this.jogo.veste(i, true);
    else this.jogo.pinta(this.jogo.arma().id, i);
  }
  emUso(i) {
    return (i.tipo === 'farda' ? this.bolsa.farda() : this.bolsa.pintura(this.jogo.arma().id)).id === i.id;
  }

  /** a coluna da ficha: o que foi tocado, quanto vale e o botão */
  poeFicha(...filhos) {
    this.ficha ??= this.painel.appendChild(el('aside', { className: 'ficha' }));
    const foco = this.ficha.contains(document.activeElement);
    this.ficha.replaceChildren(...filhos.flat().filter(Boolean));
    if (foco) (this.ficha.querySelector('button:enabled') ?? $('lVolta')).focus({ preventScroll: true });
  }
  /** cartão com a imagem viva do item, de w por h. oferta: { por, corte }; vende: mostra por quanto o mercado compra; mudo: sem preço */
  cartao(i, aoTocar, { por, corte, vende, mudo, w = 129, h = 142 } = {}) {
    const tem = this.bolsa.tem(i),
      k = (vende ? 'venda ' : '') + chave(i),
      b = el(
        'button',
        {
          className: 'cartao',
          onclick: () => {
            this.jogo.clique();
            this.marca(k);
            aoTocar(i);
          },
          dados: { raro: raridade(i), item: k },
        },
        this.jogo.foto(i, w, h),
        el('b', {}, i.nome),
        vende ? moeda(usado(i)) : tem || mudo ? null : moeda(por ?? i.preco, por && i.preco),
        corte && !tem ? el('em', {}, `-${corte}%`) : null,
        el('u', { className: 'marca' }, icone(tem ? 'certo' : 'cadeado')),
      );
    b.setAttribute('aria-pressed', k === this.sel);
    b.classList.toggle('usa', tem && !vende && this.emUso(i));
    b.classList.toggle('falta', !tem);
    return b;
  }
  /** o cartão escolhido */
  marca(k) {
    this.sel = k;
    for (const x of this.painel.querySelectorAll('.cartao')) x.setAttribute('aria-pressed', x.dataset.item === k);
  }
  /** gastar ou vender pede dois toques: o primeiro troca o botão por "Confirmar" durante três segundos */
  comCerteza(b, faz) {
    const t = b.firstChild,
      antes = t.textContent;
    b.onclick = () => {
      if (b.dataset.certeza) return faz();
      this.jogo.clique();
      b.dataset.certeza = 1;
      t.textContent = 'Confirmar';
      setTimeout(() => {
        delete b.dataset.certeza;
        t.textContent = antes;
      }, 3200);
    };
    return b;
  }
  /** nome, raridade, preço e o botão do item escolhido */
  mostraItem(i, por = i.preco) {
    const farda = i.tipo === 'farda',
      arma = this.jogo.arma(),
      falta = por - this.P.moedas,
      usa = () => {
        if (farda) this.P.farda = i.id;
        else this.P.pinta[arma.id] = i.id;
        this.jogo.guarda();
        this.prova = null;
        this.valendo(true);
        this.refaz();
        this.mostraItem(i, por);
      },
      botao = (texto, onclick, extra) => el('button', { className: 'acao', disabled: !onclick, onclick }, texto, extra);
    let b;
    if (this.emUso(i)) b = botao('Em uso');
    else if (this.bolsa.tem(i))
      b = botao(farda ? 'Vestir' : 'Aplicar', () => {
        this.jogo.clique();
        usa();
      });
    else if (falta > 0) b = botao(`Faltam ${num(falta)}`);
    else
      b = this.comCerteza(
        botao('Comprar', () => {}, moeda(por)),
        () => {
          if (!this.bolsa.compra(i, por)) return;
          this.jogo.caixa?.();
          usa();
          this.avisa(`${i.nome} agora é sua.`);
        },
      );
    const d = i.partes?.camisa.desenho;
    this.poeFicha(
      el('span', { className: 'selo', dados: { raro: raridade(i) } }, RARIDADES[raridade(i)]),
      el('h3', {}, i.nome),
      el(
        'p',
        {},
        falta > 0 && !this.bolsa.tem(i)
          ? `Cada alvo derrubado paga ${PAGA.alvo} moedas, na cabeça ${PAGA.cabeca}.`
          : farda
            ? d
              ? `Camuflagem ${CAMUFLAGEM[d]}`
              : 'Camuflagem de fábrica'
            : `Pintura na ${arma.nome}`,
      ),
      b,
    );
  }
  abas(lista, escolhe) {
    const n = el('nav', { className: 'abas' }),
      vai = (t) => {
        for (const b of n.children) b.setAttribute('aria-pressed', b.dataset.aba === t);
        this.desprova();
        this.jogo.semFotos();
        escolhe(t);
      };
    for (const [t, nome] of lista)
      n.append(
        el(
          'button',
          {
            dados: { aba: t },
            onclick: () => {
              this.jogo.clique();
              vai(t);
            },
          },
          nome,
        ),
      );
    return [n, vai];
  }

  personagem() {
    const grade = el('div', { className: 'grade' }),
      minha = { ...this.bolsa.farda(), tipo: 'farda' };
    this.sel = chave(minha);
    this.refaz = () => grade.replaceChildren(...FARDAS.map((f) => this.cartao({ ...f, tipo: 'farda' }, (i) => this.escolhe(i))));
    this.refaz();
    this.painel.append(el('div', { className: 'lista' }, grade));
    this.mostraItem(minha);
  }
  escolhe(i, por) {
    this.experimenta(i);
    this.mostraItem(i, por);
  }

  loja() {
    const grade = el('div', { className: 'grade' }),
      [abas, vai] = this.abas(
        [
          ['farda', 'Skins'],
          ['pintura', 'Pinturas de arma'],
        ],
        (tipo) => {
          const L = aVenda(tipo),
            i = L.find((x) => !this.bolsa.tem(x)) ?? L[0],
            tam = { w: 198, h: tipo === 'pintura' ? 104 : 168 };
          grade.className = `grade duas ${tipo}`;
          this.sel = chave(i);
          this.refaz = () => grade.replaceChildren(...L.map((x) => this.cartao(x, (q) => this.escolhe(q), tam)));
          this.refaz();
          this.escolhe(i);
        },
      );
    this.painel.append(abas, el('div', { className: 'lista' }, grade));
    vai('farda');
  }

  mercado() {
    const conta = el('span', { className: 'conta' }),
      mostraHora = () => {
        const a = new Date(),
          f = new Date(a.getFullYear(), a.getMonth(), a.getDate() + 1) - a,
          d = (n) => String(Math.floor(n)).padStart(2, '0');
        conta.textContent = `Trocam em ${d(f / 36e5)}:${d((f / 6e4) % 60)}:${d((f / 1e3) % 60)}`;
      },
      hoje = el('div', { className: 'grade duas destaque' }),
      seus = el('div', { className: 'grade meia' }),
      nada = el('p', { className: 'nada' }, 'O que você comprar pode ser vendido aqui pela metade do preço.'),
      // a primeira que falta a ele é a do cartão grande, a mesma da tela inicial
      O = ofertas().sort((a, b) => this.bolsa.tem(a) - this.bolsa.tem(b));
    this.sel = chave(O[0]);
    this.refaz = () => {
      const L = aVenda().filter((i) => this.bolsa.tem(i));
      hoje.replaceChildren(
        ...O.map((o, n) => this.cartao(o, (i) => this.escolhe(i, o.por), { ...o, ...(n ? { w: 198, h: 104 } : { w: 402, h: 128 }) })),
      );
      seus.replaceChildren(...L.map((i) => this.cartao(i, () => this.mostraVenda(i), { vende: true, h: 104 })));
      nada.hidden = !!L.length;
    };
    this.refaz();
    mostraHora();
    this.relogio = setInterval(mostraHora, 1000);
    this.painel.append(el('div', { className: 'lista' }, el('h3', {}, 'Ofertas de hoje', conta), hoje, el('h3', {}, 'Vender'), nada, seus));
    this.escolhe(O[0], O[0].por);
  }
  mostraVenda(i) {
    this.experimenta(i);
    this.poeFicha(
      el('span', { className: 'selo', dados: { raro: raridade(i) } }, RARIDADES[raridade(i)]),
      el('h3', {}, i.nome),
      el('p', {}, i.tipo === 'farda' ? 'Skin' : 'Pintura de arma'),
      this.comCerteza(el('button', { className: 'acao vende' }, 'Vender', moeda(usado(i))), () => {
        const v = this.bolsa.vende(i);
        this.jogo.caixa?.();
        this.prova = null;
        this.valendo(true);
        this.sel = null;
        this.refaz();
        this.poeFicha(el('p', {}, `Vendido por ${num(v)} moedas.`));
      }),
    );
  }

  arsenal() {
    const dados = el('div', { className: 'dados' }),
      tira = el('div', { className: 'tira' }),
      grade = el('div', { className: 'grade uma' });
    for (const a of this.jogo.armas)
      tira.append(
        el(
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
          el('img', { src: this.jogo.figura(daArma(a.id)), alt: '' }),
          el('span', {}, a.curto ?? a.nome),
        ),
      );
    this.painel.append(dados, tira, el('div', { className: 'lista' }, el('h3', {}, 'Pintura'), grade));
    this.mostraArma();
    tira.querySelector('[aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  mostraArma() {
    if (this.pagina === 'inicio') this.armaNaMao();
    if (this.pagina !== 'arsenal') return;
    const a = this.querArma ?? this.jogo.arma(),
      vem = a !== this.jogo.arma(),
      D = this.painel.querySelector('.dados'),
      G = this.painel.querySelector('.grade');
    for (const b of this.painel.querySelectorAll('.tira button')) b.setAttribute('aria-pressed', b.dataset.arma === a.id);
    const auto = this.jogo.armas.filter((x) => x.auto),
      rapida = Math.max(...auto.map((x) => 1 / x.cad)),
      cheia = Math.max(...this.jogo.armas.map((x) => x.tiros)),
      linha = (n, v, p) => el('div', {}, el('dt', {}, n), el('dd', {}, v), p == null ? null : barra(p)),
      barra = (p) => {
        const i = el('i', { className: 'nivel' });
        i.style.setProperty('--p', p);
        return i;
      };
    D.replaceChildren(
      el('span', {}, CLASSES[a.id]),
      el('h2', {}, a.nome),
      this.falha
        ? el('p', {}, 'Não consegui baixar. Toque na arma para tentar de novo.')
        : vem
          ? el('p', {}, 'Baixando a arma')
          : el(
              'dl',
              {},
              a.auto
                ? linha('Cadência', `${Math.round(60 / a.cad / 10) * 10}/min`, 1 / a.cad / rapida)
                : linha('Disparo', a.pistola ? 'Semiautomático' : 'Um por vez'),
              linha('Pente', `${a.tiros} tiros`, a.tiros / cheia),
              linha('Calibre', a.calibre.replace('calibre ', '')),
              a.luneta ? linha('Luneta', `${a.luneta}x`) : null,
            ),
    );
    this.jogo.semFotos();
    const minha = { ...this.bolsa.pintura(a.id), tipo: 'pintura' },
      tam = { w: 136, h: 78, mudo: true };
    this.sel = chave(minha);
    this.refaz = () =>
      G.replaceChildren(...(vem ? [] : PINTURAS.map((p) => this.cartao({ ...p, tipo: 'pintura' }, (i) => this.escolhe(i), tam))));
    this.refaz();
    if (vem) this.poeFicha();
    else this.mostraItem(minha);
  }
  falhouArma() {
    this.falha = true;
    this.mostraArma();
    this.querArma = null;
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
      },
      conta = (n, v) => el('div', {}, el('dd', {}, v), el('dt', {}, n)),
      tem = (L, tipo) => L.filter((i) => this.bolsa.tem({ ...i, tipo })).length;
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
          el('img', { src: this.jogo.figura(retrato(r)), alt: 'Operador, skin ' + FARDAS.find((f) => f.id === r).nome }),
        ),
      );
    this.painel.append(
      el(
        'div',
        { className: 'lista' },
        el(
          'div',
          { className: 'cracha' },
          el('img', { alt: 'Sua foto', dados: { foto: '' } }),
          el('div', {}, el('label', { htmlFor: 'pNick' }, 'Nick'), campo),
        ),
        el(
          'dl',
          { className: 'contas' },
          conta('Nível', num(nivelDe(P.derrubados).nivel)),
          conta(P.derrubados === 1 ? 'Alvo derrubado' : 'Alvos derrubados', num(P.derrubados)),
          conta('Skins', `${tem(FARDAS, 'farda')}/${FARDAS.length}`),
          conta('Pinturas', `${tem(PINTURAS, 'pintura')}/${PINTURAS.length}`),
        ),
        el('h3', {}, 'Foto'),
        fotos,
        el('button', { className: 'larga', onclick: () => arquivo.click() }, 'Escolher uma foto do aparelho'),
        aviso,
        arquivo,
      ),
    );
    escreveEmPe(campo, 'Nick');
    pinta();
  }

  ajustes() {
    const lista = el('div', { className: 'lista' }),
      campo = el('input', {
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
    this.painel.append(lista);
    this.jogo.ajustes(lista);
    lista.append(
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
    lista.append(
      el(
        'p',
        { className: 'nada direitos' },
        '© 2026 Ferrabrás. Todos os direitos reservados. Uso, cópia ou venda do jogo e dos modelos só com autorização por escrito.',
      ),
    );
    campo.setAttribute('aria-label', 'Nome do jogo');
    escreveEmPe(campo, 'Nome do jogo');
  }

  /** o que o treino rendeu: os números sobem, a barra do nível anda e avisa quando a pessoa passa de nível */
  resultado() {
    const g = this.ganho,
      antes = nivelDe(g.antes),
      agora = nivelDe(this.P.derrubados),
      subiu = agora.nivel > antes.nivel,
      falta = agora.de - agora.tem,
      sobem = [],
      n = (rotulo, valor, f = num) => {
        const b = el('b', {}, f(0));
        sobem.push((k) => (b.textContent = f(valor * k)));
        return el('div', {}, b, el('small', {}, rotulo));
      },
      barra = el('i', { className: 'barra' });
    this.painel.append(
      el(
        'div',
        { className: 'lista resultado' },
        el('p', { className: 'nada' }, 'Treino com alvos, ' + $('lMapa').textContent),
        el(
          'div',
          { className: 'numeros' },
          n(g.alvos === 1 ? 'Alvo' : 'Alvos', g.alvos),
          n('Na cabeça', g.cabecas),
          n('Precisão', (100 * g.pegou) / g.tiros, (v) => num(v) + '%'),
          n('Moedas', g.moedas, (v) => '+' + num(v)),
        ),
        el(
          'div',
          { className: 'sobe' + (subiu ? ' subiu' : '') },
          el('em', {}, num(agora.nivel)),
          el(
            'div',
            {},
            el('b', {}, subiu ? `Você chegou ao nível ${num(agora.nivel)}` : `Nível ${num(agora.nivel)}`),
            barra,
            el('small', {}, `${falta === 1 ? 'Falta 1 alvo' : `Faltam ${num(falta)} alvos`} para o próximo nível`),
          ),
        ),
        el('button', { className: 'acao', onclick: () => this.jogo.comeca() }, 'Jogar de novo'),
        el(
          'button',
          {
            className: 'larga',
            onclick: () => {
              this.jogo.clique();
              this.vai('inicio');
            },
          },
          'Ir para a tela inicial',
        ),
      ),
    );
    const de = subiu ? 0 : antes.tem / antes.de,
      ate = agora.tem / agora.de,
      dura = matchMedia('(prefers-reduced-motion:reduce)').matches ? 1 : 900,
      t0 = performance.now() + (dura > 1 ? 350 : 0),
      anda = (t) => {
        const k = Math.min(1, Math.max(0, (t - t0) / dura)),
          s = 1 - (1 - k) ** 3;
        for (const f of sobem) f(s);
        barra.style.setProperty('--k', de + (ate - de) * s);
        if (k < 1 && barra.isConnected) requestAnimationFrame(anda);
        else if (subiu) this.jogo.caixa();
      };
    barra.style.setProperty('--k', de);
    requestAnimationFrame(anda);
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

  /** o pedaço da tela onde o personagem ou a arma aparece inteiro */
  livre() {
    const { w, h } = Giro,
      deitado = w > h,
      cx = (q) => {
        const e = typeof q === 'string' ? this.painel.querySelector(q) : q;
        return e ? Giro.caixa(e) : null;
      };
    if (!deitado) {
      const t = Giro.caixa($('lTopo')),
        b = this.pagina === 'inicio' ? Giro.caixa($('lPortas')) : cx('.lista');
      return { x: 0, y: t.y + t.h, w, h: Math.max(160, (b?.y ?? h) - t.y - t.h - 8) };
    }
    if (this.pagina === 'inicio') {
      const a = Giro.caixa($('lArma')),
        b = Giro.caixa($('lPartida'));
      return { x: a.x + a.w, y: 0, w: Math.max(200, b.x - a.x - a.w), h };
    }
    const l = cx('.lista'),
      f = cx('.ficha');
    if (this.pagina === 'arsenal') {
      const d = cx('.dados'),
        t = cx('.tira'),
        y = 56;
      return { x: d.x + d.w, y, w: Math.max(160, l.x - d.x - d.w), h: Math.max(120, t.y - y) };
    }
    const x = l ? l.x + l.w : 0;
    if (this.vista === 'lojaArma') return { x, y: 40, w: w - x, h: Math.max(140, (f?.y ?? h) - 40) };
    // ao lado das moedas, para o rosto não ficar atrás delas
    return { x, y: 0, w: Math.max(170, Giro.caixa($('lBolsa')).x + 40 - x), h };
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
