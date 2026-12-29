// Contas emprestadas: vetores, giros e matrizes que valem só até o fim do quadro. Nada nasce nem morre durante a partida,
// então o navegador não precisa parar o jogo para recolher lixo.
import * as T from './lib/tres.js';
const DONOS = [];
const faz = (novo) => {
  const L = [];
  let n = 0;
  DONOS.push({ L, volta: () => (n = 0), usados: () => n });
  return () => (n < L.length ? L[n++] : ((n = L.push(novo())), L[n - 1]));
};
const pv = faz(() => new T.Vector3()),
  pq = faz(() => new T.Quaternion()),
  pm = faz(() => new T.Matrix4());
/** vetor do quadro */
export const v3 = (x = 0, y = 0, z = 0) => pv().set(x, y, z);
/** giro do quadro */
export const q4 = () => pq().identity();
/** matriz do quadro */
export const m4 = () => pm().identity();
/** devolve tudo o que foi emprestado; o laço chama uma vez por quadro */
export const devolve = () => {
  for (let i = 0; i < DONOS.length; i++) DONOS[i].volta();
};
/** quantas contas o quadro mais cheio pediu (para conferir) */
export const cheias = () => DONOS.map((d) => d.L.length);
