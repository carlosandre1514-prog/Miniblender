import { beforeAll, describe, expect, test } from 'vitest';
import { initManifold } from '../src/kernel/wasm.ts';
import { execute } from '../src/runtime/api.ts';
import { guide, TOPICS } from '../src/claude/guide.ts';
import { buildShader } from '../src/material/shader.ts';
import { loadFonts, loadHuman } from './ajuda.ts';

beforeAll(async () => {
  await initManifold();
  loadHuman();
  loadFonts();
});
/** todo exemplo do manual precisa rodar do jeito que está escrito, sem aviso */
const blocks: [string, string][] = [];
for (const t of Object.keys(TOPICS)) {
  const text = await guide(t);
  [...text.matchAll(/```js\n([\s\S]*?)```/g)].forEach((m, i) => blocks.push([`${t} ${i + 1}`, m[1]]));
}
describe('exemplos do manual', () => {
  test('todos os temas têm conteúdo', async () => {
    for (const t of Object.keys(TOPICS)) expect((await guide(t)).length, t).toBeGreaterThan(400);
  });
  test.each(blocks)(
    '%s',
    async (_, code) => {
      const r = await execute({ code, params: {} }, () => {});
      expect(r.objs.length).toBeGreaterThan(0);
      expect(r.report.flatMap((p) => p.warn.map((w) => `${p.id}: ${w}`))).toEqual([]);
      for (const o of r.objs)
        for (const k in o.mats)
          expect(() =>
            buildShader(o.mats[k], ['scalp', 'beard', 'brow', 'lip', 'cheek', 'nail', 'borda', 'rx', 'ry', 'rz', 'cos', 'root', 'strand']),
          ).not.toThrow();
    },
    90000,
  );
  test('tema desconhecido lista os que existem', async () => {
    await expect(guide('naves')).rejects.toThrow(/não tem o tema "naves"/);
  });
});
