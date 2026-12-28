// O que se veste, se compra e se vende: fardas do personagem, pinturas de arma, moedas e ofertas do dia.
/** estampa de uma parte da roupa: quatro tons, do escuro ao claro, e o desenho (0 o da própria roupa, 1 floresta, 2 digital, 3 tigre, 4 nuvem, 5 estilhaço, 6 veios) */
const E = (desenho, tons, tamanho = 1, metal = 0) => ({ desenho, tons: tons.split(' ').map((c) => '#' + c), tamanho, metal }),
  veste = (uniforme, equipo, cabeca = equipo, rosto = equipo, maos = equipo, pes = maos) => ({
    camisa: uniforme,
    calca: uniforme,
    colete: equipo,
    mochila: equipo,
    capacete: cabeca,
    rosto,
    luva: maos,
    bota: pes,
  });
/** sem partes = a cor de fábrica */
export const FARDAS = [
  { id: 'urbano', nome: 'Urbano', preco: 0 },
  {
    id: 'areia',
    nome: 'Areia',
    preco: 0,
    partes: veste(
      E(4, '4a3520 927347 b99a69 e3d1a8'),
      E(0, '21180e 6b5535 a78a5e d8c59b'),
      E(4, '4a3520 8a6c44 b5976a dccaa0'),
      E(0, '1d150d 5a472c 8f754d bba67c'),
      E(0, '15100b 3d2f1e 6b5538 9a8259'),
    ),
  },
  {
    id: 'mata',
    nome: 'Mata',
    preco: 0,
    partes: veste(
      E(1, '12140b 34401f 5a4a2a 8c8f55'),
      E(0, '0f120a 2e371c 535d33 868c58'),
      E(1, '12140b 34401f 5a4a2a 8c8f55', 1.3),
      E(0, '0e1109 28311a 465030 717a4b'),
      E(0, '0d0e09 23281a 3d4229 626644'),
    ),
  },
  {
    id: 'naval',
    nome: 'Naval',
    preco: 0,
    partes: veste(
      E(2, '0a1222 1f3a63 4c719f a3b9cf'),
      E(0, '070c16 16243c 2f4a70 6f8bab'),
      E(2, '0a1222 1b3254 3f6390 8fa8c2', 1.2),
      E(0, '070b14 131f33 263a58 56708d'),
      E(0, '06080d 10151f 222b3a 465262'),
    ),
  },
  {
    id: 'noturno',
    nome: 'Noturno',
    preco: 0,
    partes: veste(
      E(5, '08090b 14161a 1f2227 30343b'),
      E(0, '050506 0f1013 1e2025 3d4047'),
      E(5, '08090b 131518 1c1f24 2a2e34', 1.4),
      E(0, '040405 0d0e10 191b1f 30333a'),
    ),
  },
  {
    id: 'carmim',
    nome: 'Carmim',
    preco: 600,
    partes: veste(
      E(5, '120405 3f0a0d 8f1518 c62a22'),
      E(0, '060506 131114 28242a 4d474f'),
      E(5, '0c0405 5a0c10 a5181a d23a2a', 1.5),
      E(0, '1a0405 5c0d10 a81b1c d8533f'),
      E(0, '060506 131114 28242a 4d474f'),
    ),
  },
  {
    id: 'gelo',
    nome: 'Gelo',
    preco: 600,
    partes: veste(
      E(1, '5b6b78 b5c1c9 d6dee2 f4f6f5'),
      E(0, '3a454d 8b98a1 c2cbd0 eef1f1'),
      E(1, '64747f bcc7ce dbe2e5 f5f7f6', 1.3),
      E(0, '3c4750 929ea6 cdd5d9 f5f6f5'),
      E(0, '20272c 55626b 8f9ca4 c6cfd3'),
    ),
  },
  {
    id: 'estaleiro',
    nome: 'Estaleiro',
    preco: 800,
    partes: veste(
      E(3, '0e0d0b 2a2722 57524a 7d776b'),
      E(0, '1f1503 8f5a05 e8a50a ffd052'),
      E(3, '161005 3a2a08 f0a80c ffcf4a', 1.1),
      E(0, '0d0c0a 24211c 443f37 6f6a5e'),
      E(0, '1f1503 7a4d05 d29408 f3c045'),
      E(0, '0d0c0a 24211c 443f37 6f6a5e'),
    ),
  },
  {
    id: 'mare',
    nome: 'Maré alta',
    preco: 900,
    partes: veste(
      E(6, '03141a 0b4650 1d8388 d5f3ea'),
      E(0, '020b0f 07272f 11505a 3f9a9b'),
      E(6, '03141a 0a3f49 1a767c d5f3ea', 1.2),
      E(0, '020b0f 08303a 156470 58b3b0'),
      E(0, '02070a 061a20 0d343c 2a6469'),
    ),
  },
];
/** p: metal, aspereza e desenho (0 liso, 1 rajado de tigre, 2 blocos, 3 ondas) */
export const PINTURAS = [
  { id: 'fabrica', nome: 'De fábrica', preco: 0 },
  { id: 'zarcao', nome: 'Zarcão', preco: 400, tons: ['#1a0604', '#6d140c', '#b3261a', '#e8563c'], p: [0.1, 0.5, 0] },
  { id: 'blocos', nome: 'Porto em blocos', preco: 700, tons: ['#14181a', '#43504f', '#8b9890', '#e3ddcb'], p: [0.1, 0.55, 2] },
  { id: 'tigre', nome: 'Tigre do cais', preco: 900, tons: ['#120d06', '#2a1d0c', '#f0a010', '#ffcf4a'], p: [0.2, 0.42, 1] },
  { id: 'onda', nome: 'Onda grande', preco: 900, tons: ['#04171f', '#0d5560', '#3fb3ac', '#eef6ec'], p: [0.2, 0.38, 3] },
  { id: 'ouro', nome: 'Ouro velho', preco: 1500, tons: ['#2a1704', '#8a5a14', '#d9a33a', '#ffe3a0'], p: [1, 0.26, 0] },
];
/** raridade pelo preço: é a cor do cartão */
export const raridade = (i) => (!i.preco ? 'comum' : i.preco < 700 ? 'raro' : i.preco < 1000 ? 'epico' : 'lendario');
export const RARIDADES = { comum: 'Comum', raro: 'Raro', epico: 'Épico', lendario: 'Lendário' };
/** nível do jogador pelos alvos que já derrubou: o primeiro pede 10 e cada um pede 5 a mais que o anterior */
export function nivelDe(n) {
  let nivel = 1,
    de = 10;
  while (n >= de) {
    n -= de;
    nivel++;
    de += 5;
  }
  return { nivel, tem: n, de };
}
/** retratos prontos para quem não quer usar foto */
export const RETRATOS = ['urbano', 'areia', 'naval', 'carmim'];
export const INICIO = 1000;
/** o que a partida paga */
export const PAGA = { alvo: 25, cabeca: 50 };

const TUDO = [...FARDAS.map((f) => ({ ...f, tipo: 'farda' })), ...PINTURAS.map((p) => ({ ...p, tipo: 'pintura' }))];
export const chave = (i) => `${i.tipo}:${i.id}`;
export const acha = (k) => TUDO.find((i) => chave(i) === k);
export const aVenda = (tipo) => TUDO.filter((i) => i.preco && (!tipo || i.tipo === tipo));

/** as ofertas mudam à meia-noite do aparelho; no mesmo dia são sempre as mesmas */
export function ofertas(dia = new Date()) {
  let s = dia.getFullYear() * 372 + dia.getMonth() * 31 + dia.getDate();
  const r = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff), s / 0x7fffffff),
    L = aVenda();
  r();
  return Array.from({ length: 3 }, () => {
    const [i] = L.splice(Math.floor(r() * L.length), 1),
      corte = [20, 25, 30, 40][Math.floor(r() * 4)];
    return { ...i, corte, por: Math.round((i.preco * (100 - corte)) / 1000) * 10 };
  });
}
/** quanto o mercado paga por um item usado */
export const usado = (i) => Math.round(i.preco / 20) * 10;

/** a bolsa da pessoa: moedas, o que já tem e o que está usando. guarda() grava no aparelho */
export class Bolsa {
  constructor(perfil, guarda) {
    this.P = perfil;
    this.guarda = guarda;
    perfil.moedas ??= INICIO;
    perfil.tem ??= [];
    perfil.pinta ??= {};
    perfil.derrubados ??= 0;
  }
  get moedas() {
    return this.P.moedas;
  }
  ganha(n) {
    this.P.moedas += n;
    this.guarda();
  }
  tem(i) {
    return !i.preco || this.P.tem.includes(chave(i));
  }
  compra(i, por = i.preco) {
    if (this.tem(i) || this.P.moedas < por) return false;
    this.P.moedas -= por;
    this.P.tem.push(chave(i));
    this.guarda();
    return true;
  }
  vende(i) {
    if (!i.preco || !this.tem(i)) return 0;
    const v = usado(i);
    this.P.tem = this.P.tem.filter((k) => k !== chave(i));
    // o que estava em uso volta para a cor de fábrica
    if (i.tipo === 'farda' && this.P.farda === i.id) this.P.farda = 'urbano';
    if (i.tipo === 'pintura') for (const a in this.P.pinta) if (this.P.pinta[a] === i.id) delete this.P.pinta[a];
    this.P.moedas += v;
    this.guarda();
    return v;
  }
  farda() {
    return FARDAS.find((f) => f.id === this.P.farda) ?? FARDAS[0];
  }
  pintura(arma) {
    return PINTURAS.find((p) => p.id === this.P.pinta[arma]) ?? PINTURAS[0];
  }
}
