// Tela inicial: a porta de contêiner que fecha durante o carregamento e, aberta, vira o menu ao lado do operador.
import { NOME, MAPA } from './nome.js';

const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...filhos) => { const e = Object.assign(document.createElement(tag), props); e.append(...filhos); return e; };

/** onde o operador posa e de que lado a câmera olha para ele */
const PALCO = { x: 2, z: 20, lado: -0.6, giro: 0.45 };
/** quanto da altura da tela o corpo ocupa e para que altura (m) a câmera aponta */
const PLANOS = { inicio: { corpo: 0.93, alvo: 0.98 }, arsenal: { corpo: 1.6, alvo: 1.22 } };

const TECLADO = [['W A S D', 'andar'], ['Shift', 'correr'], ['Espaço', 'pular'], ['C', 'agachar'], ['Botão esquerdo', 'atirar'], ['Botão direito', 'mirar'], ['R', 'recarregar'], ['1 a 0', 'trocar de arma'], ['Q', 'pistola'], ['V', 'trocar a vista'], ['N', 'visão noturna'], ['B', 'lista de armas'], ['M', 'voltar ao menu']];
const TOQUE = [['Arrastar na esquerda', 'andar'], ['Empurrar até o fim', 'correr'], ['Arrastar na direita', 'olhar'], ['Botão grande', 'atirar'], ['Alvo', 'mirar'], ['Seta para cima', 'pular'], ['Seta para baixo', 'agachar'], ['Seta em volta', 'recarregar'], ['Binóculo', 'visão noturna']];

const TITULOS = { loja: 'Loja', mercado: 'Mercado', arsenal: 'Arsenal', personagem: 'Personagem', perfil: 'Seu perfil', ajustes: 'Ajustes' };
/** cores da farda: multiplicam a textura do operador (passar de 1 clareia) */
export const FARDAS = [
  { id: 'urbano', nome: 'Urbano', cor: [1, 1, 1], amostra: '#5b5d66' },
  { id: 'areia', nome: 'Areia', cor: [2.5, 1.95, 1.25], amostra: '#b3956a' },
  { id: 'mata', nome: 'Mata', cor: [1.05, 1.45, 0.65], amostra: '#5f7a3c' },
  { id: 'naval', nome: 'Naval', cor: [0.6, 1.0, 1.9], amostra: '#3c608f' },
  { id: 'noturno', nome: 'Noturno', cor: [0.38, 0.4, 0.46], amostra: '#22242a' },
];
const FOTO = 'doca7-foto', leFoto = () => { try { return localStorage.getItem(FOTO); } catch { return null; } }, guardaFoto = (u) => { try { if (u) localStorage.setItem(FOTO, u); else localStorage.removeItem(FOTO); } catch {} };

/**
 * jogo: { armas, arma(), ocupado(), troca(a), ajustes(destino), clique(), toque, perfil, guarda(), veste(farda), retrato() }
 * perfil guarda nick e farda; retrato() devolve a foto do operador como imagem
 */
export class Menu {
  constructor(jogo) {
    this.jogo = jogo; this.aberto = true; this.carregou = false; this.pagina = 'inicio'; this.quer = null; this.plano = { ...PLANOS.inicio }; this.t = 0;
    this.raiz = $('menu'); this.corpo = $('mCorpo');
    this.foto = leFoto(); this.mostraNick(); document.title = NOME; $('mNome').textContent = NOME; $('mMapa').textContent = `Mapa ${MAPA}, treino com alvos`;
    for (const b of this.raiz.querySelectorAll('[data-pagina]')) b.onclick = () => { jogo.clique(); this.vai(b.dataset.pagina); };
    this.raiz.addEventListener('keydown', (e) => this.tecla(e));
    addEventListener('resize', () => this.ajustaNome()); document.fonts?.ready.then(() => this.ajustaNome()); this.ajustaNome();
    this.giraComODedo();
  }

  /** o maior tamanho em que o nome cabe na porta, em até duas linhas */
  ajustaNome() {
    const h = $('mNome'), porta = $('mPorta'); if (!h.offsetParent) return;
    const teto = Math.min(innerHeight * 0.2, porta.clientWidth * 0.3, 132);
    for (let s = teto; s >= 20; s -= 2) { h.style.fontSize = s + 'px'; if (h.scrollWidth <= h.clientWidth && h.offsetHeight <= s * 0.9 * 2 + 2 && porta.scrollHeight <= porta.clientHeight) break; }
  }

  mostraNick() { $('mNick').textContent = this.jogo.perfil.nick || 'Jogador'; }
  /** a foto escolhida pela pessoa ou, sem ela, o retrato do operador */
  mostraFoto() { this.retrato = this.jogo.retrato(); for (const i of [$('mFoto'), $('pFoto')]) if (i) i.src = this.foto ?? this.retrato; }

  farda() { return FARDAS.find((f) => f.id === this.jogo.perfil.farda) ?? FARDAS[0]; }
  paginaPersonagem() {
    for (const f of FARDAS) { const b = el('button', { onclick: () => { this.jogo.clique(); this.jogo.perfil.farda = f.id; this.jogo.guarda(); this.jogo.veste(f); marca(); this.pedeFoto = true; } }, f.nome, el('i')); b.dataset.farda = f.id; b.lastChild.style.background = f.amostra; this.corpo.append(b); }
    const marca = () => { for (const b of this.corpo.children) b.setAttribute('aria-pressed', b.dataset.farda === this.farda().id); }; marca();
  }

  paginaPerfil() {
    const P = this.jogo.perfil, nick = el('input', { id: 'pNick', type: 'text', maxLength: 16, value: P.nick ?? '', placeholder: 'Jogador', autocomplete: 'off', spellcheck: false, oninput: () => { P.nick = nick.value.trim(); this.jogo.guarda(); this.mostraNick(); }, onkeydown: (e) => { if (e.key === 'Enter') nick.blur(); } });
    const aviso = el('p', { hidden: true }), arquivo = el('input', { type: 'file', accept: 'image/*', hidden: true, onchange: async () => { const f = arquivo.files[0]; arquivo.value = ''; if (!f) return; try { this.foto = await quadrada(f); guardaFoto(this.foto); aviso.hidden = true; pinta(); } catch { aviso.textContent = 'Não consegui abrir essa imagem. Tente outra foto.'; aviso.hidden = false; } } });
    const volta = el('button', { onclick: () => { this.foto = null; guardaFoto(null); pinta(); } }, 'Usar o retrato do personagem'), pinta = () => { this.mostraFoto(); volta.hidden = !this.foto; };
    this.corpo.append(el('div', { className: 'perfil' }, el('img', { id: 'pFoto', alt: 'Sua foto' }), el('div', {}, el('label', { htmlFor: 'pNick' }, 'Nick'), nick)), el('button', { onclick: () => arquivo.click() }, 'Escolher uma foto'), volta, aviso, arquivo); pinta();
  }

  /** terminou de baixar: abre a porta */
  pronto() { this.mostraFoto(); this.carregou = true; this.raiz.classList.add('aberto'); $('mCarga').hidden = true; this.vai('inicio'); }

  mostra(continua) { this.aberto = true; this.raiz.hidden = false; if (continua) $('entrar').textContent = 'Continuar'; this.t = 0; this.quer = null; this.vai('inicio'); this.ajustaNome(); this.pedeFoto = false; }
  esconde() { this.aberto = false; this.raiz.hidden = true; this.corpo.replaceChildren(); }

  vai(pagina) {
    const veio = this.pagina; this.pagina = pagina; const inicio = pagina === 'inicio';
    $('mLista').hidden = !inicio; $('mPagina').hidden = inicio; $('mCapa').hidden = !inicio; $('mFicha').hidden = pagina !== 'arsenal'; this.corpo.replaceChildren(); this.corpo.scrollTop = 0;
    if (inicio) { this.ajustaNome(); const volta = this.raiz.querySelector(`#mLista [data-pagina="${veio}"], #mAlto [data-pagina="${veio}"]`) ?? $('entrar'); if (!this.jogo.toque) volta.focus({ preventScroll: true }); return; }
    $('mTitulo').textContent = TITULOS[pagina];
    if (pagina === 'arsenal') this.listaArmas();
    if (pagina === 'personagem') this.paginaPersonagem();
    if (pagina === 'perfil') this.paginaPerfil();
    if (pagina === 'loja') this.corpo.append(el('p', { className: 'vazio' }, 'A loja ainda está vazia. As skins à venda vão aparecer aqui.'));
    if (pagina === 'mercado') this.corpo.append(el('p', { className: 'vazio' }, 'O mercado abre junto com o modo online. Aqui os jogadores vão vender e trocar skins entre si.'));
    if (pagina === 'ajustes') this.jogo.ajustes(this.corpo);
    if (pagina === 'ajustes') this.corpo.append(el('h3', {}, 'Controles'), el('dl', {}, ...(this.jogo.toque ? TOQUE : TECLADO).map(([q, f]) => el('div', {}, el('dt', { textContent: q }), el('dd', { textContent: f })))));
    if (!this.jogo.toque) $('mVolta').focus({ preventScroll: true });
  }

  listaArmas() {
    for (const a of this.jogo.armas) {
      const b = el('button', { onclick: () => { this.jogo.clique(); this.quer = a; this.falha = false; this.marcaArma(); } }, a.nome, el('small', { textContent: a.calibre }));
      b.dataset.arma = a.id; this.corpo.append(b);
    }
    this.marcaArma();
  }
  marcaArma() {
    if (this.pagina !== 'arsenal') return; const a = this.quer ?? this.jogo.arma(), baixando = a !== this.jogo.arma();
    for (const b of this.corpo.children) b.setAttribute('aria-pressed', b.dataset.arma === a.id);
    $('mArma').textContent = a.nome; $('mDados').textContent = this.falha ? 'Não consegui baixar. Toque na arma para tentar de novo.' : baixando ? 'Trocando de arma' : `${a.tiros} tiros, ${a.auto ? `automática, ${Math.round(60 / a.cad / 10) * 10} por minuto` : 'um tiro por vez'}`;
  }
  /** a arma pedida não baixou */
  falhou() { this.falha = true; this.marcaArma(); this.quer = null; }

  tecla(e) {
    if (!this.carregou) return;
    if (e.key === 'Escape' && this.pagina !== 'inicio') { e.preventDefault(); e.stopPropagation(); this.vai('inicio'); return; }
    const passo = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!passo || e.target.tagName === 'INPUT') return;
    const L = [...this.raiz.querySelectorAll('button')].filter((b) => b.offsetParent), i = L.indexOf(document.activeElement); L[(i + passo + L.length) % L.length]?.focus(); e.preventDefault();
  }

  giraComODedo() {
    const area = $('mVista'); let x = null; this.giro = 0;
    area.addEventListener('pointerdown', (e) => { x = e.clientX; area.setPointerCapture(e.pointerId); });
    area.addEventListener('pointermove', (e) => { if (x === null) return; this.giro += (e.clientX - x) * 0.009; x = e.clientX; });
    for (const f of ['pointerup', 'pointercancel']) area.addEventListener(f, () => (x = null));
  }

  /** põe o operador no palco */
  posa(J, fis) {
    const y = fis.piso(PALCO.x, PALCO.z, 1); J.p.set(PALCO.x, isFinite(y) ? y : 0, PALCO.z); J.v.set(0, 0, 0);
    J.yaw = J.corpo = PALCO.lado + PALCO.giro + this.giro; J.pitch = 0; J.anda = 0; J.chao = true;
  }

  quadro(dt, cam, J) {
    this.t += dt; const a = this.jogo.arma(); if (this.pedeFoto) { this.pedeFoto = false; this.mostraFoto(); }
    if (this.quer && this.quer !== a && !this.jogo.ocupado()) this.jogo.troca(this.quer);
    if (this.vista !== a) { this.vista = a; this.marcaArma(); }
    const alvo = PLANOS[this.pagina] ?? PLANOS.inicio, k = 1 - Math.exp(-dt * 5); for (const n in alvo) this.plano[n] += (alvo[n] - this.plano[n]) * k;
    // o operador fica no meio do pedaço da tela que a porta deixa livre
    const w = innerWidth, h = innerHeight, r = $('mVista').getBoundingClientRect(), livre = r.height / h;
    const fov = 32, d = 1.92 / (this.plano.corpo * livre * 2 * Math.tan((fov * Math.PI) / 360)), quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
    const lado = PALCO.lado + (quieto ? 0 : Math.sin(this.t * 0.22) * 0.035), y = J.p.y + this.plano.alvo;
    cam.setViewOffset(w, h, w / 2 - (r.left + r.width / 2), h / 2 - (r.top + r.height / 2), w, h);
    cam.fov = fov; cam.position.set(J.p.x + Math.sin(lado) * d, y - 0.16 * Math.min(d / 3.6, 1.2), J.p.z + Math.cos(lado) * d); cam.up.set(0, 1, 0); cam.lookAt(J.p.x, y, J.p.z); cam.updateProjectionMatrix();
  }
}

/** recorta a foto no meio e reduz, para caber no armazenamento do aparelho */
async function quadrada(arquivo, lado = 256) {
  const f = await createImageBitmap(arquivo), m = Math.min(f.width, f.height), c = el('canvas', { width: lado, height: lado });
  c.getContext('2d').drawImage(f, (f.width - m) / 2, (f.height - m) / 2, m, m, 0, 0, lado, lado); f.close(); return c.toDataURL('image/jpeg', 0.85);
}
