import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { lista } from '../ferramentas/versao.mjs';

test('a lista de versão do jogo bate com os arquivos: sem isso quem já jogou não recebe a atualização', () => {
  const guardada = JSON.parse(readFileSync('jogo/dados/versao.json', 'utf8')).arquivos as Record<string, [number, string]>,
    agora = lista() as Record<string, [number, string]>;
  expect(Object.keys(guardada).sort()).toEqual(Object.keys(agora).sort());
  for (const [n, v] of Object.entries(agora)) expect(guardada[n], n).toEqual(v);
  // lê todos os arquivos do jogo: com o computador ocupado passa dos 5 segundos de sempre
}, 60000);
