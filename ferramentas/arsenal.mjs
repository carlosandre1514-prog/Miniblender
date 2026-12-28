// node ferramentas/arsenal.mjs <pasta com os GLB de jogo> [ids…] : pacotes leves da página do arsenal, em arsenal/dados.
// Cada arma sai com arma.json, três texturas em WebP e três disparos; a foto pequena é do arsenal_fotos.cjs; os sons de manuseio são divididos entre as armas.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { leCodigo, seloDe, serieDe } from '../src/io/assinatura.ts';
import { openPack } from '../src/player/pack.ts';
import { abre, empacota, grava, slug } from './pacote.mjs';

const [pasta, ...ids] = process.argv.slice(2),
  R = new URL('..', import.meta.url).pathname,
  D = R + 'arsenal/dados',
  biblioteca = JSON.parse(readFileSync(R + 'recipes/armas/index.json', 'utf8'));
if (!pasta || !ids.length) throw new Error('Use: node ferramentas/arsenal.mjs <pasta com os GLB> <ids…>');
mkdirSync(D + '/sons', { recursive: true });
/** PNG para WebP; sem alfa quando nada é transparente, para a cor não sujar nas bordas */
const webp = (de, para, q, alfa) =>
  execFileSync('python3', [
    '-c',
    `import sys,io
from PIL import Image
im=Image.open(${de === '-' ? 'io.BytesIO(sys.stdin.buffer.read())' : JSON.stringify(de)}).convert('${alfa ? 'RGBA' : 'RGB'}')
im.save(${JSON.stringify(para)},quality=${q},method=6${alfa ? ',exact=True' : ''})`,
  ]);

for (const id of ids) {
  const glb = readdirSync(pasta).find((f) => slug(f.replace(/_jogo\.glb$/, '')) === id && f.endsWith('_jogo.glb'));
  if (!glb) throw new Error('Falta o GLB de ' + id);
  const ficha = biblioteca.find((x) => x.id === id),
    doc = await abre(id),
    { arma, imagens } = empacota(doc, readFileSync(`${pasta}/${glb}`)),
    vidro = arma.materiais?.some((m) => m.vidro || m.recorte),
    dir = `${D}/${id}`;
  mkdirSync(dir, { recursive: true });
  for (const k in imagens) {
    const png = `${dir}/${k}.png`;
    writeFileSync(png, imagens[k]);
    webp(png, `${dir}/${k}.webp`, k === 'normal' ? 93 : 90, k === 'cor' && vidro);
    execFileSync('rm', [png]);
  }

  /* quem mexe o ferrolho tem um nome em cada arma; a página procura sempre o mesmo */
  const puxa = arma.clipes.find((c) => /^Puxar /.test(c.nome));
  if (puxa) puxa.nome = 'Puxar o ferrolho';
  writeFileSync(`${dir}/arma.json`, JSON.stringify(arma));
  // a assinatura escondida tem de chegar até aqui: sem ela o pacote não prova de quem é
  const serie = seloDe(doc.objs)?.serie,
    achou = [...openPack(arma).values()].map((g) => leCodigo(g.getAttribute('position').array, g.index.array)).find(Boolean);
  if (!achou || !serie?.endsWith(serieDe(achou))) throw new Error(`O pacote de ${id} saiu sem a assinatura ${serie}`);

  /* sons: o disparo é só dela; os outros se repetem entre armas da mesma família */
  const sons = [];
  for (const s of doc.sounds) {
    if (s.quando?.includes('tiro')) {
      sons.push({ ...grava(dir, s, 'tiro', 3, { q: 0, pasta: '.' }), nome: `${id} tiro` });
      sons.at(-1).arquivos = sons.at(-1).arquivos.map((f) => `${id}/${f.slice(2)}`);
      continue;
    }
    // o mesmo som em duas armas é um arquivo só; se a receita dele muda, vira outro
    const marca = createHash('sha256')
        .update(JSON.stringify({ ...s, quando: 0 }))
        .digest('hex')
        .slice(0, 5),
      nome = `${s.nome} ${marca}`,
      feito = `${D}/sons/${slug(nome)}.json`;
    if (!existsSync(feito)) writeFileSync(feito, JSON.stringify(grava(D, s, nome, 2, { q: 3 })));
    sons.push({ ...JSON.parse(readFileSync(feito, 'utf8')), quando: s.quando });
  }
  // o primeiro campo diz em que arma real ela se inspira: fica só na biblioteca, a página mostra o nome próprio
  const [, calibre, medida] = ficha.note.split(' · '),
    tiros = +(
      /(\d+) tiros|cinta de (\d+)|carregador de (\d+)|com (\d+) tiros/
        .exec(ficha.note.replace(/[\d.]+ tiros por minuto/, ''))
        ?.slice(1)
        .find(Boolean) ?? 100
    ),
    rpm = +(/rate: (\d+)/.exec(readFileSync(`${R}recipes/armas/${id}.js`, 'utf8'))?.[1] ?? 700),
    fixos = ['Tirar o carregador', 'Colocar o carregador', 'Recarga', 'Recarga vazia', 'Puxar o ferrolho', 'Atirar', 'Rajada'];
  writeFileSync(
    `${dir}/ficha.json`,
    JSON.stringify({
      id,
      nome: ficha.name,
      serie,
      tipo: ficha.tipo,
      calibre,
      cm: Math.round(+medida.match(/^[\d.]+/)[0].replace('.', '') / 10),
      tiros,
      rpm,
      cinta: arma.nos.some((q) => /cinta/.test(q.id)),
      extras: arma.clipes.map((c) => c.nome).filter((n) => !fixos.includes(n)),
      sons,
      peso: ['arma.json', 'cor.webp', 'orm.webp', 'normal.webp', ...sons[0].arquivos.map((f) => f.split('/')[1])].reduce(
        (n, f) => n + statSync(`${dir}/${f}`).size,
        0,
      ),
    }),
  );
  console.log(
    id,
    ficha.name,
    tiros,
    'tiros',
    rpm,
    'rpm',
    (JSON.parse(readFileSync(`${dir}/ficha.json`)).peso / 1e6).toFixed(2),
    'MB',
    vidro ? 'com vidro' : '',
  );
}
/* a lista de todas as que já estão prontas, na ordem da série */
const prontas = biblioteca
  .filter((x) => existsSync(`${D}/${x.id}/ficha.json`))
  .map((x) => JSON.parse(readFileSync(`${D}/${x.id}/ficha.json`, 'utf8')))
  .sort((a, b) => (a.serie < b.serie ? -1 : 1));
writeFileSync(`${D}/lista.json`, JSON.stringify(prontas));
console.log(prontas.length, 'armas na lista');
