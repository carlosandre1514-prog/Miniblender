// node ferramentas/vitrine.mjs <arma> <arma_jogo.glb> <pasta> : pacote leve de uma arma para as páginas e para o jogo.
// Sai arma.json (malha, eixos, animações, efeitos e sons, tudo em texto), as texturas soltas em PNG e os sons em WAV e MP3.
// Depois: python3 ferramentas/vitrine_texturas.py <pasta> : WebP para qualquer aparelho e KTX2 para os que abrem textura compactada
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { abre, empacota, grava } from './pacote.mjs';
import { soundOf } from '../src/sound/presets.ts';
const [id, glb, dir] = process.argv.slice(2);
if (!dir) throw new Error('Use: node ferramentas/vitrine.mjs <arma> <arma_jogo.glb> <pasta>');
mkdirSync(dir + '/sons', { recursive: true });
const doc = await abre(id),
  { arma, imagens, grupos, bruto } = empacota(doc, readFileSync(glb), { alfa: false });
for (const k in imagens) writeFileSync(`${dir}/${k}.png`, imagens[k]);
const tiro = (s) => !!s.quando?.includes('tiro'),
  sons = doc.sounds.map((s) => grava(dir, s, s.nome, tiro(s) ? 8 : Math.min(3, Math.max(1, Math.round(s.variacoes))), { cru: tiro(s) }));
sons.push(grava(dir, { ...soundOf('Disparo de fuzil', { modelo: /^m4|^m16/.test(id) ? 'm4a1' : 'ak47' }), quando: [] }, 'Fuzil de verdade', 6, { cru: true }));
const out = JSON.stringify({ ...arma, nome: arma.nome ?? id, sons });
writeFileSync(`${dir}/arma.json`, out);
console.log(
  `arma.json ${(out.length / 1e6).toFixed(2)} MB · malha ${(bruto / 1e6).toFixed(2)} MB · grupos ${grupos} · sons ${sons.map((s) => `${s.nome} ×${s.arquivos.length} ${s.seg}s`).join(', ')}`,
);
