// O nome do jogo mora só aqui. Troque o texto abaixo e a tela inicial se ajusta sozinha ao tamanho dele.
// Para experimentar sem mexer no arquivo, abra a página com ?nome=Outro nome
export const NOME = new URLSearchParams(location.search).get('nome') || 'Nome do jogo';
/** o mapa em que se joga */
export const MAPA = 'Doca 7';
