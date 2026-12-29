// O rei dos mares na vitrine 3D: tema, vistas, o que o vento balança e que matéria cada peça mostra de perto
const S = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export default {
  titulo: 'Rei dos Mares',
  busca: 'Personagem rei dos mares em 3D para girar com o dedo: coroa e armadura de ouro, cabelo branco, gemas azuis e capa de água',
  tema: 'mar',
  cores: {
    osso: '#eaf3f8',
    cinza: '#a4b9c7',
    marca: '#146fb3',
    noite: '#040b14',
    chapa: 'rgb(6 17 29 / 0.72)',
    fio: 'rgb(234 243 248 / 0.17)',
    abertura: 'radial-gradient(ellipse 90% 70% at 50% 0%, #0f4a78, #06192c 55%, #040b14)',
  },
  botao: { parte: 'capa', nome: 'Capa' },
  luz: 'duelo',
  exposicao: 1.5,
  partes: ['corpo', 'cabeca', 'cabelo', 'capa'],
  metades: ['corpo'],
  // az: para que lado ele vira; alto e largo: metros que cabem na tela
  vistas: {
    corpo: { nome: 'Corpo', az: 14, el: 3, alvo: [0, 1.07, 0], alto: 2.32, largo: 1.3 },
    rosto: { nome: 'Rosto', az: 12, el: 1, alvo: [0, 1.87, 0.06], alto: 0.6, largo: 0.42 },
    peito: { nome: 'Peito', az: -8, el: 4, alvo: [0, 1.5, 0.05], alto: 0.8, largo: 0.86 },
    costas: { nome: 'Costas', az: 194, el: 4, alvo: [0, 1.08, 0], alto: 2.24, largo: 1.3 },
    cintura: { nome: 'Cintura', az: 8, el: 5, alvo: [0, 0.98, 0.1], alto: 0.76, largo: 0.68 },
    pes: { nome: 'Pés', az: 22, el: 12, alvo: [0, 0.29, 0.04], alto: 0.64, largo: 0.92 },
  },
  // quanto cada ponto balança (0 a 1) e em que compasso
  vento({ parte, peca, x, y, z }) {
    if (peca === 'Barba') return [0.32 * S(1.78, 1.56, y), 0.3 + 0.5 * x];
    if (parte === 'cabelo') return [0.9 * Math.max(0, (Math.hypot(x, (y - 1.93) * 0.9, z - 0.03) - 0.16) / 0.45) ** 1.35, 0.35 * x + 0.3 * Math.max(0, 2 - y)];
    if (parte === 'capa') return [S(1.42, 0.2, y) ** 1.15, 0.35 + 0.75 * x + 0.35 * z];
    // saia, tabardo, véu e correntes balançam juntos: quem está por cima não atravessa quem está por baixo
    if (/^(Saia|Tabardo|Véu|Correntes|Xale)/.test(peca)) return [0.62 * S(1.02, 0.3, y) ** 1.2, 0.4 + 0.8 * x + 0.5 * z];
    return null;
  },
  // detalhe miúdo que aparece quando se chega perto
  materia({ peca }) {
    if (/^(Rosto|Tronco|Mãos|Pés)$/.test(peca)) return 'pele';
    if (/^(Luvas|Botas|Sandálias couro)/.test(peca)) return 'couro';
    if (/ (pano|manga)$|^(Véu|Capa|Calça)/.test(peca)) return 'pano';
    if (/ (ouro|escuro|corrente|prata)$|^Correntes/.test(peca)) return 'metal';
    return '';
  },
};
