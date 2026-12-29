// O samurai oni na vitrine 3D: de onde a câmera olha e o que o vento balança
const S = (a, b, x) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export default {
  titulo: 'Samurai Oni',
  busca: 'Personagem samurai oni em 3D para girar com o dedo: máscara vermelha, cabelo branco, armadura e onis de bronze',
  tema: 'sol',
  cores: {
    osso: '#efe6e2',
    cinza: '#b3a5a3',
    marca: '#d3242b',
    noite: '#0a0708',
    chapa: 'rgb(16 11 12 / 0.72)',
    fio: 'rgb(239 230 226 / 0.16)',
    abertura: 'radial-gradient(circle at 50% 44%, #4b0c10 0 min(29vw, 19vh), #0a0708 calc(min(29vw, 19vh) + 1px))',
  },
  botao: { parte: 'colar', nome: 'Colar de contas' },
  luz: 'duelo',
  partes: ['corpo', 'cabeca', 'cabelo', 'colar'],
  metades: ['corpo'],
  // az: para que lado ele vira; alto e largo: metros que cabem na tela
  vistas: {
    corpo: { nome: 'Corpo', az: 18, el: 3, alvo: [0, 1.04, 0], alto: 2.3, largo: 1.22 },
    rosto: { nome: 'Rosto', az: 14, el: 1, alvo: [0, 1.83, 0.06], alto: 0.56, largo: 0.4 },
    peito: { nome: 'Peito', az: -10, el: 4, alvo: [0, 1.45, 0.05], alto: 0.8, largo: 0.74 },
    costas: { nome: 'Costas', az: 196, el: 4, alvo: [0, 1.1, 0], alto: 2.2, largo: 1.2 },
    cintura: { nome: 'Cintura', az: 10, el: 6, alvo: [0, 1.0, 0.1], alto: 0.72, largo: 0.62 },
    pes: { nome: 'Pés', az: 20, el: 14, alvo: [0, 0.27, 0.04], alto: 0.6, largo: 0.92 },
  },
  // quanto cada ponto balança (0 a 1) e em que compasso
  vento({ parte, peca, x, y, z }) {
    if (parte === 'cabelo') return [Math.max(0, (Math.hypot(x, (y - 1.96) * 0.9, z - 0.05) - 0.15) / 0.5) ** 1.35, 0.35 * x + 0.3 * Math.max(0, 2 - y)];
    if (peca === 'Cordões e borlas dos ombros') return Math.abs(x) > 0.16 && z > 0.09 ? [0.62 * S(1.665, 1.48, y), x > 0 ? 0.2 : 0.7] : null;
    if (peca === 'Cordões e borlas' || peca === 'Pingentes e continhas')
      return [0.75 * S(1.22, 0.62, y) * (z > 0 ? 1 : 0.6), 0.1 + Math.abs(Math.round(x / 0.06)) * 0.17];
    if (/^(Abas da frente|Nuvens da frente|Vivos das abas|Saia de trás|Barra vermelha da saia|Tiras rasgadas|Painel das costas|Oni bordado)/.test(peca))
      return [0.7 * S(1.08, 0.45, y) ** 1.2, 0.4 + 0.9 * x + 0.5 * z];
    return null;
  },
};
