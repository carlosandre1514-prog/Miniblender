// Sons do jogo, calculados pelo motor de som da ferramenta: tiros (com a munição e o cano de cada arma), mãos na arma, cápsulas, passos e balas batendo.
// node ferramentas/sons.ts   escreve jogo/dados/sons/pacote.bin: um índice em JSON e, atrás dele, um WAV por som
import { writeFileSync } from 'node:fs';
import { makeSound, render } from '../src/sound/engine.ts';
import { soundPreset } from '../src/sound/presets.ts';
import { wav } from '../src/sound/dsp.ts';

const RITMO = 32000;
type Pedido = { nome: string; som: any; vezes?: number; dura?: number; ganho?: number };
const de = (id: string, o: any = {}) => ({ ...soundPreset(id)!.som, ...o });
/** tiro de cada arma: o som pronto de base e o que ela tem de seu */
const TIRO: Record<string, any> = {
    m4a1mk2: de('m4a1', { cano: 368, cadencia: 710 }),
    ak47dragao: de('ak47', { agudos: 1.5 }),
    akm: de('ak47', { graves: 1.5 }),
    scarl: de('scarl'),
    parafal: de('parafal', { cano: 436 }),
    mp5a3: de('mp5'),
    ump45: de('ump45'),
    rem870: de('calibre12'),
    puma: de('puma'),
    awm: de('awm'),
    glock17: de('glock17'),
  },
  LONGO = new Set(['awm', 'rem870', 'parafal', 'puma']),
  mao = (arma: string, acao: string) => ({ fonte: 'recarga', arma, acao, distancia: 0.6, lugar: 'patio', eco: 0.12 });
const L: Pedido[] = [];
for (const [id, som] of Object.entries(TIRO)) {
  L.push({
    nome: `tiro_${id}_fora`,
    som: { ...som, lugar: 'patio', distancia: 1.2, eco: 0.9 },
    vezes: 2,
    dura: LONGO.has(id) ? 1.5 : 1.15,
  });
  L.push({
    nome: `tiro_${id}_dentro`,
    som: { ...som, lugar: 'galpao', distancia: 1.2, eco: 0.55 },
    vezes: 1,
    dura: LONGO.has(id) ? 1.6 : 1.25,
  });
}
for (const f of ['ak', 'ar', 'submetralhadora', 'pistola'])
  for (const a of ['sai', 'encaixa', 'abre', 'fecha']) L.push({ nome: `${f}_${a}`, som: mao(f, a), dura: 0.42 });
for (const a of ['cartucho', 'bomba_tras', 'bomba_frente'])
  L.push({ nome: `escopeta_${a}`, som: mao('escopeta', a), dura: 0.36, vezes: a === 'cartucho' ? 2 : 1 });
for (const a of ['abre', 'fecha', 'sai', 'encaixa']) L.push({ nome: `ferrolho_${a}`, som: mao('ferrolho', a), dura: 0.4 });
L.push({ nome: 'seco', som: de('seco', { lugar: 'patio', eco: 0.1 }), dura: 0.2 }, { nome: 'seletor', som: de('seletor'), dura: 0.2 });
L.push(
  { nome: 'capsula', som: de('capsula'), vezes: 3, dura: 0.75 },
  { nome: 'cartucho', som: de('cartucho12', { piso: 'concreto' }), vezes: 2, dura: 0.6 },
);
for (const [n, p] of [
  ['chao', 'passo_concreto'],
  ['grade', 'passo_grade'],
  ['madeira', 'passo_madeira'],
  ['saco', 'passo_areia'],
])
  L.push({ nome: `passo_${n}`, som: de(p, { equipamento: 0.35 }), vezes: 5, dura: 0.38 });
L.push({ nome: 'queda', som: de('queda'), dura: 0.6 });
for (const [n, p] of [
  ['metal', 'bala_metal'],
  ['concreto', 'bala_concreto'],
  ['madeira', 'bala_madeira'],
  ['terra', 'bala_terra'],
])
  L.push({ nome: `bala_${n}`, som: de(p, { lugar: 'patio', eco: 0.4 }), vezes: 3, dura: 0.6 });
L.push({ nome: 'ricochete', som: de('ricochete', { lugar: 'patio', eco: 0.5 }), vezes: 2, dura: 0.7 });
L.push({
  nome: 'alvo',
  som: { fonte: 'impacto', material: 'metal', tipo: 'bala', tamanho: 45, lugar: 'patio', eco: 0.5 },
  vezes: 2,
  dura: 1.1,
});
for (const n of ['clique', 'confirmar', 'negar', 'acerto']) L.push({ nome: `tela_${n}`, som: de(n), dura: 0.5 });

/** meio-termo dos dois lados, sem os agudos que o ritmo menor não guarda, e com o fim apagado aos poucos */
function enxuga(ch: Float32Array[], rate: number, dura: number) {
  const n = Math.min(Math.floor(dura * RITMO), Math.floor((ch[0].length * RITMO) / rate)),
    k = rate / RITMO,
    s = new Float32Array(n),
    M = 24,
    c = 0.94 / k;
  for (let i = 0; i < n; i++) {
    const p = i * k,
      a = Math.ceil(p - M),
      b = Math.floor(p + M);
    let v = 0;
    for (let j = Math.max(0, a); j <= Math.min(ch[0].length - 1, b); j++) {
      const x = j - p,
        w = 0.5 + 0.5 * Math.cos((Math.PI * x) / M),
        y = Math.PI * x * c;
      v += (ch[0][j] + ch[1][j]) * 0.5 * (Math.abs(y) < 1e-6 ? 1 : Math.sin(y) / y) * w * c;
    }
    s[i] = v * Math.min(1, ((n - i) / n) * 4) ** 1.5;
  }
  return s;
}
const J: Record<string, [number, number]> = {},
  P: Uint8Array[] = [];
let em = 0;
for (const { nome, som, vezes = 1, dura = 1, ganho = 0.9 } of L)
  for (let v = 0; v < vezes; v++) {
    const t = render(makeSound(nome, { ...som, variacoes: Math.max(1, vezes) }), v),
      s = enxuga(t.ch, t.rate, dura),
      pico = s.reduce((m, x) => Math.max(m, Math.abs(x)), 1e-6);
    for (let i = 0; i < s.length; i++) s[i] *= ganho / pico;
    const b = wav([s], 16, RITMO);
    J[vezes > 1 ? `${nome}${v + 1}` : nome] = [em, b.length];
    P.push(b);
    em += b.length;
  }
const j = Buffer.from(JSON.stringify(J)),
  cab = Buffer.alloc(4);
cab.writeUInt32LE(j.length);
writeFileSync(new URL('../jogo/dados/sons/pacote.bin', import.meta.url), Buffer.concat([cab, j, ...P]));
console.log(`${Object.keys(J).length} sons, ${((em + j.length) / 1048576).toFixed(2)} MB`);
