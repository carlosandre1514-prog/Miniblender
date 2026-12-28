// node monta.mjs <pasta do pacote.mjs> <pasta da página> : junta o código, a página, as letras e os dados.
// As figuras já vêm em .ktx2 na pasta do pacote (texturas_ktx2.mjs); as letras, em letras/titulo.woff2 e letras/texto.woff2.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
const [, , de, para] = process.argv,
  aqui = import.meta.dirname,
  raiz = path.join(aqui, '../..'),
  ficha = JSON.parse(fs.readFileSync(`${de}/ficha.json`));
for (const d of ['', 'dados', 'lib', 'letras']) fs.mkdirSync(path.join(para, d), { recursive: true });
execFileSync('npx', ['rolldown', path.join(aqui, 'vitrine.js'), '--format', 'esm', '--minify', '-o', path.join(para, 'vitrine.js')], {
  cwd: raiz,
});
for (const f of ['basis_transcoder.js', 'basis_transcoder.wasm'])
  fs.copyFileSync(path.join(raiz, 'jogo/lib', f), path.join(para, 'lib', f));
for (const f of ['titulo.woff2', 'texto.woff2']) fs.copyFileSync(path.join(de, 'letras', f), path.join(para, 'letras', f));
ficha.pesos = {};
const nomes = [
  'malha.bin',
  'chao.bin',
  ...ficha.partes.flatMap((p) => ['cor', 'orm', 'normal', ...(p.luz ? ['luz'] : [])].map((k) => `${p.nome}_${k}.ktx2`)),
];
for (const n of nomes) {
  fs.copyFileSync(path.join(de, n), path.join(para, 'dados', n));
  ficha.pesos[n] = fs.statSync(path.join(de, n)).size;
}
fs.writeFileSync(path.join(para, 'dados/ficha.json'), JSON.stringify(ficha));
const botoes = Object.entries(ficha.vistas)
  .map(([k, v]) => `<button data-v="${k}" aria-pressed="false">${v.nome}</button>`)
  .join('');
const C = ficha.cores,
  troca = {
    '<!--titulo-->': ficha.titulo,
    '<!--busca-->': ficha.busca,
    '<!--noite-->': C.noite,
    '/*cores*/': Object.entries(C)
      .map(([k, v]) => `--${k}: ${v};`)
      .join('\n        '),
    '<!--peca-->': ficha.botao ? `<button id="peca" aria-pressed="true"><i></i>${ficha.botao.nome}</button>` : '',
    '<!--vistas-->': botoes,
  };
fs.writeFileSync(
  path.join(para, 'index.html'),
  Object.entries(troca).reduce((h, [a, b]) => h.replaceAll(a, () => b), fs.readFileSync(path.join(aqui, 'index.html'), 'utf8')),
);
const soma = Object.values(ficha.pesos).reduce((a, b) => a + b, 0);
console.log('página pronta:', (soma / 1048576).toFixed(1), 'MB de dados');
