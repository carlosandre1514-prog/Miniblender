import { describe, expect, it } from 'vitest';
import { ACOES, mira, PEGADAS, toca } from '../ferramentas/manejo.ts';

const ARMAS = Object.keys(PEGADAS.armas),
  /** a mão que atira só larga o cabo para o ferrolho da AWM, para a manopla das AK, que fica do lado direito, e para municiar a Puma */
  LARGA = (id: string, acao: string) =>
    (id === 'awm' && /vazia|tiro/.test(acao)) || (/^ak/.test(id) && acao === 'vazia') || (id === 'puma' && /recarga|vazia/.test(acao));

describe('armas nas mãos do operador, dentro do que uma pessoa consegue', () => {
  it.each(ARMAS)('%s: mira para cima, para baixo e para os lados', (id) => {
    for (const pitch of [-55, -40, -20, 0, 20, 40, 55])
      for (const yaw of [-15, 0, 15]) {
        const { pior, falta } = mira(id, { yaw, pitch });
        // o que passa disso a mão cede: nenhuma junta gira além do limite
        expect(pior.graus, `olhando ${yaw}, ${pitch}: ${pior.onde}`).toBeLessThan(8);
        expect(falta.cm, `olhando ${yaw}, ${pitch}: alcance ${falta.onde}`).toBeLessThan(4);
      }
  });
  it.each(ARMAS)('%s: recarrega, atira, troca e baixa o visor', async (id) => {
    for (const acao of ACOES(id)) {
      const { pior, falta, cotovelo, cabo } = await toca(id, acao);
      expect(pior.graus, `${acao}: ${pior.onde}`).toBeLessThan(8);
      expect(falta.cm, `${acao}: ${falta.onde}`).toBeLessThan(1);
      // no saque, o mais rápido de todos, o cotovelo passa um pouco de 7 m/s
      expect(cotovelo.ms, `${acao}: ${cotovelo.onde}`).toBeLessThan(9);
      if (!LARGA(id, acao)) expect(cabo, `${acao}: a mão que atira largou o cabo`).toBe(true);
    }
  });
});
