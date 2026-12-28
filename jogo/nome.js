// O nome do jogo mora só aqui. Enquanto ele não é escolhido, a tela inicial não mostra nome nenhum.
// A pessoa pode experimentar um nome em Ajustes (fica guardado no aparelho) ou abrindo a página com ?nome=Outro nome
const ESCOLHIDO = '';
const CHAVE = 'jogo-nome';
const le = () => {
  try {
    return localStorage.getItem(CHAVE);
  } catch {
    return null;
  }
};
export const nome = () => new URLSearchParams(location.search).get('nome') ?? le() ?? ESCOLHIDO;
export function mudaNome(t) {
  try {
    if (t) localStorage.setItem(CHAVE, t);
    else localStorage.removeItem(CHAVE);
  } catch {}
}
/** o mapa em que se joga */
export const MAPA = 'Doca 7';
