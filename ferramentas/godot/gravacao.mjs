/**
 * Troca o nome gravado no metal das armas do Godot, sem refazer a textura inteira: apaga só as letras velhas e grava as novas no mesmo lugar,
 * com a mesma letra, a mesma tinta e o mesmo relevo que a receita usa. O emblema, a marca e o número de série continuam os mesmos.
 *   npm i --prefix <pasta>/npm ktx2-encoder --ignore-scripts        (uma vez; o codificador fica fora do projeto)
 *   GODOT=<motor> node ferramentas/godot/gravacao.mjs <pasta de trabalho> [ids…]
 * Precisa de python3 com numpy, pillow e zstandard. Roda em cima de godot/dados, depois do aperta.py. Se a gravação velha não estiver onde
 * a receita diz (já foi trocada, por exemplo), a arma fica como está.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { cpus } from 'node:os';
import { pathToFileURL } from 'node:url';

const R = new URL('../..', import.meta.url).pathname,
  T = R + 'godot/dados/tex/',
  [dir, ...pedidas] = process.argv.slice(2),
  /** arma: nome novo e o g.brand() da receita dela: centro em mm, largura, desenho, nome velho, calibre, série e um resto a apagar */
  ARMAS = {
    m4a1mk2: ['M4A1', -50, -45.6, -14, 54, 'placa', 'CARCARÁ', '5,56x45', 'FB-26-002', [609, 349, 616, 359]],
    akm: ['', // nesta face a textura está esticada e a gravação só saía como mancha: some inteira
      -186, -11, -16, 40, 'placa', 'SERTÃO', '7,62x39', 'FB-26-001'],
    scarl: ['MK16', -32, -37, -15, 43, 'placa', 'ONÇA', '5,56x45', 'FB-26-008'],
    parafal: ['PARAFAL', -54, -35.6, -15.8, 58, 'placa', 'BOITATÁ', '7,62x51', 'FB-26-004'],
    mp5a3: ['SMG-9', -288, 31, -12, 118, 'linha', 'QUATI', '9x19', 'FB-26-005'],
    ump45: ['SMG-45', -329, -4.6, -17.04, 40, 'placa', 'CAITITU', '.45', 'FB-26-011'],
    rem870: ['L74A1', -66, -4, -16.2, 82, 'placa', 'BACAMARTE', '12', 'FB-26-006'],
    puma: ['M1892', -54, 1.5, -15.04, 46, 'placa', 'BOIADEIRA', '.357', 'FB-26-010'],
    awm: ['L115A3', -118, -0.6, -17.5, 82, 'linha', 'SUINDARA', '.338', 'FB-26-007'],
    glock17: ['L131A1', -62, 1, -12.75, 74, 'linha', 'MUTUCA', '9x19', 'FB-26-003'],
  };

if (process.env.PARTE) await codifica(JSON.parse(readFileSync(`${dir}/codifica.json`)), +process.env.PARTE - 1);
else await tudo();

async function tudo() {
  const ids = pedidas.length ? pedidas : Object.keys(ARMAS);
  mkdirSync(dir, { recursive: true });
  execFileSync(process.env.GODOT ?? 'godot', ['--headless', '--path', R + 'godot', '--script', 'res://ferramentas/gravacao.gd', '--', dir, ...ids], { stdio: 'pipe' });

  const { initManifold } = await import(R + 'src/kernel/wasm.ts'),
    { setFonts, textShape } = await import(R + 'src/kernel/text.ts'),
    { brandShape, emblem, MARCA } = await import(R + 'src/runtime/marca.ts');
  await initManifold();
  setFonts(JSON.parse(readFileSync(R + 'src/assets/fonts.json', 'utf8')));
  /** uma linha com o pé das maiúsculas em y, sem passar de larga */
  const linha = (t, font, size, x, y, larga = 99) => {
      const L = textShape(t, { font, size, align: 'left', center: false }).loops,
        X = L.flat().map((p) => p[0]),
        a = Math.min(...X),
        k = Math.min(1, larga / (Math.max(...X) - a));
      return L.map((l) => l.map((p) => [(p[0] - a) * k + x, p[1] * k + y]));
    },
    /** a gravação nova. Na placa, o nome da marca sobe um pouco: no desenho da receita o acento do Á o empurrava para cima da linha de baixo */
    nova = (look, model, cal, serial, larga) =>
      look === 'linha'
        ? brandShape({ look, model, cal, serial }).loops
        : [
            ...emblem().map((l) => l.map((p) => [p[0] * 0.025 + 1.25, p[1] * 0.025 + 1.25])),
            ...linha(MARCA, 'display', 1.06, 2.85, 1.1),
            ...linha(`${model}  CAL. ${cal}`, 'sans', 0.5, 2.85, 0.43, larga - 2.85),
            ...linha(`${serial}   BRASIL`, 'sans', 0.5, 2.85, -0.25),
          ],
    abre = await leitor(),
    fichas = ids.map((id) => {
      const [nome, x, y, z, w, look, velho, cal, serial, resto] = ARMAS[id],
        forma = (model) => brandShape({ look, model, cal, serial }),
        a = forma(velho),
        b = a.bounds();
      for (let k = 0; k < 3; k++) writeFileSync(`${dir}/${id}_${k}.rgba`, abre(readFileSync(`${T}${id}_${k}.tx`)));
      return { id, nome, resto, centro: [x, y, z], w, look, velha: a.loops, nova: nome ? nova(look, nome, cal, serial, b.max[0]) : [], min: b.min, max: b.max };
    });
  writeFileSync(`${dir}/fichas.json`, JSON.stringify(fichas));
  execFileSync('python3', [R + 'ferramentas/godot/gravacao.py', 'pinta', dir], { stdio: 'inherit' });

  // cada imagem é um trabalho separado: um processo por núcleo
  const { spawn } = await import('node:child_process'),
    n = cpus().length;
  await Promise.all(
    Array.from({ length: n }, (_, i) =>
      new Promise((ok, mal) =>
        spawn(process.execPath, [process.argv[1], dir], { stdio: 'inherit', env: { ...process.env, PARTE: i + 1, DE: n } }).on('exit', (c) => (c ? mal(new Error('codificar falhou')) : ok())),
      ),
    ),
  );
  execFileSync('python3', [R + 'ferramentas/godot/gravacao.py', 'guarda', dir, T], { stdio: 'inherit' });
}

/** abre o primeiro tamanho de um KTX2 em cores puras: largura, altura e os bytes */
async function leitor() {
  const P = R + 'node_modules/three/examples/jsm/libs/basis/',
    m = { exports: {} };
  new Function('module', 'exports', 'require', '__dirname', readFileSync(P + 'basis_transcoder.js', 'utf8') + ';module.exports=BASIS')(m, m.exports, createRequire(import.meta.url), P);
  const B = await new Promise((ok) => {
    const q = { wasmBinary: readFileSync(P + 'basis_transcoder.wasm') };
    Promise.resolve(m.exports(q)).then((x) => ok(x ?? q));
  });
  B.initializeBasis();
  return (b) => {
    const f = new B.KTX2File(new Uint8Array(b));
    f.startTranscoding();
    const w = f.getWidth(),
      h = f.getHeight(),
      s = Buffer.alloc(8 + w * h * 4),
      d = new Uint8Array(f.getImageTranscodedSizeInBytes(0, 0, 0, 13));
    if (!f.transcodeImage(d, 0, 0, 0, 13, 0, -1, -1)) throw new Error('não abriu a textura');
    s.writeUInt32LE(w, 0);
    s.writeUInt32LE(h, 4);
    s.set(d, 8);
    f.close();
    f.delete();
    return s;
  };
}

async function codifica(L, i) {
  const { encodeToKTX2 } = await import(pathToFileURL(`${dir}/npm/node_modules/ktx2-encoder/dist/node/index.js`).href);
  for (let k = i; k < L.length; k += +process.env.DE) {
    const b = readFileSync(`${dir}/${L[k]}.novo.rgba`),
      relevo = L[k].endsWith('_2'),
      base = {
        imageDecoder: async () => ({ width: b.readUInt32LE(0), height: b.readUInt32LE(4), data: new Uint8Array(b.subarray(8)) }),
        generateMipmap: true,
        isKTX2File: true,
        enableDebug: false,
        isSetKTX2SRGBTransferFunc: false,
      };
    writeFileSync(
      `${dir}/${L[k]}.ktx2`,
      await encodeToKTX2(
        new Uint8Array(4),
        relevo
          ? { ...base, isUASTC: true, isNormalMap: true, isPerceptual: false, needSupercompression: true, uastcLDRQualityLevel: 2 }
          : { ...base, isUASTC: false, qualityLevel: 255, compressionLevel: 2, isPerceptual: L[k].endsWith('_1') },
      ),
    );
  }
}
