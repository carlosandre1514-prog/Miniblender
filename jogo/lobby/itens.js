// O que se veste, se compra e se vende: fardas do personagem, pinturas de arma, moedas e ofertas do dia.
/** quatro tons, do escuro ao claro, que trocam as cores da textura sem perder dobra nem desgaste; sem tons = a cor de fábrica */
export const FARDAS = [
  { id: 'urbano', nome: 'Urbano', preco: 0 },
  { id: 'areia', nome: 'Areia', preco: 0, tons: ['#1d160e', '#6d5535', '#a98a5c', '#d9c49a'] },
  { id: 'mata', nome: 'Mata', preco: 0, tons: ['#10140b', '#2f3b1c', '#5c6a34', '#99a06a'] },
  { id: 'naval', nome: 'Naval', preco: 0, tons: ['#0a1220', '#1d3354', '#466a96', '#9db6cc'] },
  { id: 'noturno', nome: 'Noturno', preco: 0, tons: ['#050506', '#121316', '#26282d', '#4c4f56'] },
  { id: 'carmim', nome: 'Carmim', preco: 600, tons: ['#120505', '#4a0d0a', '#9c1d14', '#d9a79a'] },
  { id: 'gelo', nome: 'Gelo', preco: 600, tons: ['#20262b', '#7d8b95', '#c3ccd1', '#f3f5f4'] },
  { id: 'estaleiro', nome: 'Estaleiro', preco: 800, tons: ['#171410', '#5a4a1e', '#d99a0c', '#ffd257'] },
  { id: 'mare', nome: 'Maré alta', preco: 900, tons: ['#04161a', '#0c4a4e', '#2f9a93', '#d8efe2'] },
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
export const PERSONAGENS = [
  { id: 'operador', nome: 'Operador', linha: 'Pronto para a partida' },
  { id: 'samurai', nome: 'Samurai Oni', linha: 'Já dá para vestir aqui. Na partida ele entra quando ganhar os movimentos.' },
  { id: 'rei', nome: 'Rei dos Mares', linha: 'Em produção', embreve: true },
];
export const RETRATOS = ['operador', 'samurai', 'rei'];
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
