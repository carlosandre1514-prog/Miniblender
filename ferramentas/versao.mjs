// Escreve jogo/dados/versao.json: a lista do que o jogo usa, com o tamanho e a impressão digital de cada arquivo.
// O jogo compara essa lista com o que já está guardado no aparelho e baixa só o que falta ou mudou (jogo/deposito.js).
// Rodar sempre que mudar algo em jogo/dados ou jogo/lib:  node ferramentas/versao.mjs   (com --confere, só diz se está em dia)
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = fileURLToPath(new URL('../jogo/', import.meta.url)),
  SAIDA = 'dados/versao.json';
/** ficam de fora: a própria lista e os cartazes em pé, que só aparecem em janela de computador estreita */
const FORA = [/^dados\/versao\.json$/, /-em-pe\.webp$/],
  SO_LIB = /^lib\/basis_transcoder\.(js|wasm)$/;

export function lista(raiz = RAIZ) {
  const nomes = ['dados', 'lib'].flatMap((p) =>
    readdirSync(join(raiz, p), { recursive: true, withFileTypes: true })
      .filter((f) => f.isFile())
      .map((f) => join(f.parentPath, f.name).slice(raiz.length).replaceAll('\\', '/')),
  );
  const L = {};
  for (const n of nomes.sort()) {
    if (FORA.some((r) => r.test(n)) || (n.startsWith('lib/') && !SO_LIB.test(n))) continue;
    const b = readFileSync(join(raiz, n));
    L[n] = [b.length, createHash('sha256').update(b).digest('hex').slice(0, 16)];
  }
  return L;
}
export const texto = (L) =>
  `{"arquivos":{\n${Object.entries(L)
    .map(([n, v]) => JSON.stringify(n) + ':' + JSON.stringify(v))
    .join(',\n')}\n}}\n`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const L = lista(),
    novo = texto(L);
  let velho = '';
  try {
    velho = readFileSync(join(RAIZ, SAIDA), 'utf8');
  } catch {}
  const antes = velho ? JSON.parse(velho).arquivos : {},
    mudou = [...new Set([...Object.keys(L), ...Object.keys(antes)])].filter((n) => L[n]?.[1] !== antes[n]?.[1]),
    MB = (f) =>
      (
        Object.entries(L)
          .filter(([n]) => f(n))
          .reduce((s, [, v]) => s + v[0], 0) / 1048576
      ).toFixed(1),
    leve = (n) => L[n.replace('dados/', 'dados/leve/')];
  if (process.argv.includes('--confere')) {
    console.log(mudou.length ? `versao.json está atrasada: ${mudou.join(', ')}` : 'versao.json está em dia');
    process.exit(mudou.length ? 1 : 0);
  }
  writeFileSync(join(RAIZ, SAIDA), novo);
  console.log(
    `${Object.keys(L).length} arquivos; mudaram ${mudou.length}: ${mudou.slice(0, 12).join(', ')}${mudou.length > 12 ? '…' : ''}`,
  );
  console.log(`Alto ${MB((n) => !n.startsWith('dados/leve/'))} MB, Médio e Baixo ${MB((n) => !leve(n))} MB`);
}
