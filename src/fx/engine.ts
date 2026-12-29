/**
 * Motor de efeitos: o quadro é uma função do tempo. O mesmo efeito, com a mesma semente e no mesmo instante, dá sempre o mesmo
 * desenho; por isso dá para pausar, voltar, ver quadro a quadro, fechar o ciclo sem emenda e exportar.
 * No efeito, x aponta para a frente (o sentido do tiro), y para cima e z para a direita; medidas em metros e segundos.
 */
import { type Ctl, Reader, type Value, hue, names as listOf, nearest, num, pick, plain, value } from '../doc/ctl.ts';
import { type M4, type V3, cross, dot, len, mad, norm, perp, s2l, smoothstep, srgb } from '../kernel/math.ts';
import { noise3 } from '../kernel/noise.ts';
import { type Lathe, SOLIDS } from './solids.ts';

export type { Lathe };
/** formas que o sombreador sabe desenhar; o número é o que chega nele */
export const SHAPES: Record<
  string,
  { id: number; name: string; /** 1 = só luz, 0 = tapa o que está atrás */ add: number; axis?: boolean; lit?: boolean }
> = {
  ponto: { id: 0, name: 'Ponto de luz', add: 1 },
  faisca: { id: 1, name: 'Faísca', add: 1, axis: true },
  clarao: { id: 2, name: 'Clarão em estrela', add: 1 },
  lingua: { id: 3, name: 'Língua de fogo', add: 0.92, axis: true },
  fogo: { id: 4, name: 'Bola de fogo', add: 0.75 },
  fumaca: { id: 5, name: 'Fumaça', add: 0, lit: true },
  poeira: { id: 6, name: 'Poeira', add: 0, lit: true },
  anel: { id: 7, name: 'Anel', add: 1 },
  estrela: { id: 8, name: 'Brilho em cruz', add: 1 },
  cristal: { id: 9, name: 'Lasca de cristal', add: 0.35, axis: true },
  gota: { id: 10, name: 'Gota', add: 0, axis: true, lit: true },
  lasca: { id: 11, name: 'Caco', add: 0, lit: true },
  raio: { id: 12, name: 'Trecho de raio', add: 1, axis: true },
  circulo: { id: 13, name: 'Círculo mágico', add: 1 },
  furo: { id: 14, name: 'Furo de bala', add: 0, lit: true },
  bolha: { id: 15, name: 'Bolha', add: 0.6 },
  floco: { id: 16, name: 'Floco', add: 0, lit: true },
  folha: { id: 17, name: 'Folha', add: 0, lit: true },
  orbe: { id: 18, name: 'Orbe de energia', add: 0.85 },
};
export const PATTERNS: Record<string, { id: number; name: string }> = {
  pulso: { id: 0, name: 'Pulsar' },
  fluxo: { id: 1, name: 'Energia correndo' },
  veias: { id: 2, name: 'Veias e rachaduras' },
  varredura: { id: 3, name: 'Faixa de luz passando' },
  borda: { id: 4, name: 'Contorno' },
  eletrico: { id: 5, name: 'Elétrico' },
  arcoiris: { id: 6, name: 'Arco-íris' },
  fogo: { id: 7, name: 'Em chamas' },
  galaxia: { id: 8, name: 'Galáxia' },
  circuito: { id: 9, name: 'Circuito' },
  escamas: { id: 10, name: 'Escamas' },
  gelo: { id: 11, name: 'Gelo' },
  dentro: { id: 12, name: 'Energia por dentro' },
};
export const MASKS: Record<string, { id: number; name: string }> = {
  tudo: { id: 0, name: 'Na peça toda' },
  luz: { id: 1, name: 'Só onde o material já brilha' },
  frestas: { id: 2, name: 'Só nas frestas' },
  metal: { id: 3, name: 'Só no metal' },
  cor: { id: 4, name: 'Só numa cor do material' },
};
const names = (o: Record<string, { name: string }>) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.name]));
const G = (group: string, ...c: Ctl[]): Ctl[] => c.map((q) => ({ ...q, group }));

/* ---------- controles ---------- */
const PARTICLES: Ctl[] = [
  ...G(
    'Forma',
    pick('forma', 'Forma', names(SHAPES), 'ponto'),
    num('quantos', 'Quantas', 20, 1, 3000, 1),
    num('tamanho', 'Tamanho', 0.05, 0.0002, 100, 0.001, 'm', 'Largura de cada uma ao nascer'),
    num('cresce', 'Cresce até', 1, 0, 40, 0.05, '×', 'Tamanho no fim da vida, em relação ao começo'),
    num('comprido', 'Comprimento', 1, 1, 80, 0.1, '×', 'Quantas vezes mais comprida do que larga'),
    num('rastro', 'Rastro', 0, 0, 1, 0.001, 's', 'Estica na direção do movimento'),
    num('detalhe', 'Detalhe', 0.5, 0, 1, 0.01),
    pick('vira', 'Virada para', { camera: 'Quem olha', frente: 'A frente do efeito', chao: 'O chão', solta: 'Girando solta' }),
  ),
  ...G(
    'Quando nasce',
    num('inicio', 'Começa em', 0, 0, 120, 0.001, 's'),
    num('emissao', 'Nasce durante', 0, 0, 120, 0.001, 's', '0 = todas de uma vez'),
    num('vida', 'Vida', 0.5, 0.004, 120, 0.001, 's'),
    num('varia', 'Variação', 0.3, 0, 1, 0.01, undefined, 'Diferença de vida, tamanho e velocidade entre elas'),
  ),
  ...G(
    'De onde sai',
    pick('origem', 'Origem', {
      ponto: 'Um ponto',
      esfera: 'Dentro de uma esfera',
      casca: 'Na casca de uma esfera',
      disco: 'Num disco',
      anel: 'Num anel',
      linha: 'Numa linha',
      caixa: 'Numa área',
      superficie: 'Da superfície das peças',
    }),
    num('raio', 'Raio da origem', 0, 0, 200, 0.001, 'm'),
    num('comprimento', 'Comprimento da origem', 0, 0, 200, 0.001, 'm'),
    pick('rumo', 'Rumo', { frente: 'Para a frente', fora: 'Para fora', dentro: 'Para dentro', cima: 'Para cima', livre: 'Para todo lado' }),
    num('abertura', 'Abertura', 15, 0, 180, 0.5, '°', 'Quanto o cone se abre para cada lado'),
    num('oco', 'Cone oco', 0, 0, 1, 0.01, undefined, '1 = só na borda do cone, como pétalas'),
  ),
  ...G(
    'Movimento',
    num('velocidade', 'Velocidade', 1, -200, 2000, 0.01, 'm/s'),
    num('arrasto', 'Freio do ar', 0, 0, 80, 0.1, '1/s'),
    num('gravidade', 'Peso', 0, -4, 4, 0.01, 'g', '1 cai de verdade; negativo sobe'),
    num('turbulencia', 'Turbulência', 0, 0, 20, 0.001, 'm'),
    num('redemoinho', 'Redemoinho', 0, -7200, 7200, 1, '°/s', 'Gira em volta do eixo do efeito'),
    num('giro', 'Giro próprio', 0, -7200, 7200, 1, '°/s'),
    pick('chao', 'No chão', { ignora: 'Atravessa', quica: 'Quica', para: 'Para', some: 'Some' }),
    num('quique', 'Força do quique', 0.4, 0, 1, 0.01),
  ),
  ...G(
    'Cor e luz',
    hue('cor', 'Cor', '#ff8a2a'),
    hue('cor2', 'Cor do miolo', '#fff2c8', 'A parte mais quente'),
    hue('corfim', 'Cor no fim', '', 'Para onde a cor vai; vazio = a mesma'),
    num('brilho', 'Brilho', 1, 0, 400, 0.1, undefined, 'Acima de 1 a luz transborda'),
    num('opacidade', 'Opacidade', 1, 0, 1, 0.01),
    num('soma', 'Só luz', -1, -1, 1, 0.01, undefined, '1 = soma luz; 0 = tapa o que está atrás; −1 = o natural da forma'),
    num('surge', 'Aparece em', 0.08, 0, 1, 0.01, 'da vida'),
    num('some', 'Some em', 0.5, 0, 1, 0.01, 'da vida'),
  ),
];
const CURVES = {
  clarao: 'Clarão que apaga',
  constante: 'Constante',
  pulso: 'Pulsar',
  chama: 'Tremer como chama',
  pisca: 'Piscar',
  carrega: 'Carregar',
} as const;
const LIGHT: Ctl[] = [
  ...G(
    'Luz',
    hue('cor', 'Cor', '#ffb056'),
    num('brilho', 'Força', 0.6, 0, 2000, 0.01, undefined, 'Quanto ilumina o que está perto'),
    num('raio', 'Tamanho da fonte', 0.03, 0.001, 20, 0.001, 'm', 'Maior = mais suave de perto'),
    pick('curva', 'Como varia', CURVES),
    num('ritmo', 'Ritmo', 1, 0.05, 60, 0.05, 'Hz'),
    num('inicio', 'Começa em', 0, 0, 120, 0.001, 's'),
    num('dura', 'Dura', 0.06, 0.004, 120, 0.001, 's'),
  ),
];
const SKIN: Ctl[] = [
  ...G(
    'Desenho',
    pick('padrao', 'Desenho', names(PATTERNS)),
    pick('onde', 'Onde aparece', names(MASKS)),
    num('escala', 'Tamanho do desenho', 0.05, 0.0005, 100, 0.001, 'm'),
    num('largura', 'Espessura das linhas', 0.3, 0, 1, 0.01),
    num('fundo', 'Brilho de base', 0.15, 0, 1, 0.01, undefined, 'Quanto brilha entre as linhas'),
    num('borda', 'Contorno', 0, 0, 3, 0.01, undefined, 'Brilho na silhueta'),
    num('fundura', 'Profundidade', 0.02, 0, 10, 0.001, 'm', 'Até onde se enxerga dentro da peça, no desenho "Energia por dentro"'),
  ),
  ...G(
    'Cor e luz',
    hue('cor', 'Cor', '#9a3cff'),
    hue('cor2', 'Cor mais quente', '#f0d8ff'),
    hue('alvo', 'Cor do material', '#7a2cff', 'Usada em "Só numa cor do material"'),
    num('brilho', 'Brilho', 2, 0, 200, 0.05),
  ),
  ...G(
    'Movimento',
    num('velocidade', 'Velocidade', 0.1, -20, 20, 0.01, 'm/s'),
    pick('curva', 'Como varia', { ...CURVES }, 'pulso'),
    num('ritmo', 'Ritmo', 0.5, 0, 60, 0.05, 'Hz'),
    num('varia', 'Quanto varia', 0.5, 0, 1, 0.01),
    num('inicio', 'Começa em', 0, 0, 120, 0.001, 's'),
    num('dura', 'Dura', 1, 0.004, 120, 0.001, 's', 'Só nos efeitos que não são contínuos'),
  ),
];
const AURA: Ctl[] = [
  ...G(
    'Forma',
    num('altura', 'Altura', 0.08, 0.002, 50, 0.001, 'm', 'Até onde o vapor vai antes de sumir'),
    num('escala', 'Tamanho dos fiapos', 0.03, 0.001, 50, 0.001, 'm'),
    num('fios', 'Fiapos', 0.5, 0, 1, 0.01, undefined, '0 = névoa macia; 1 = só fios'),
    num('detalhe', 'Detalhe', 0.5, 0, 1, 0.01, undefined, 'Maior = fios mais finos'),
    num('colada', 'Rente à peça', 0.3, 0, 1, 0.01, undefined, 'Névoa parada em volta da pele'),
  ),
  ...G(
    'Movimento',
    num('velocidade', 'Velocidade', 0.08, -20, 20, 0.01, 'm/s'),
    num('turbulencia', 'Turbulência', 0.02, 0, 20, 0.001, 'm'),
    num('inclina', 'Inclina para trás', 0.3, -3, 3, 0.01, undefined, '0 = sobe reto; use "dir" para outro rumo'),
  ),
  ...G(
    'Cor e luz',
    hue('cor', 'Cor', '#dff2ff'),
    hue('cor2', 'Cor perto da peça', '#ffffff'),
    num('brilho', 'Brilho', 1, 0, 200, 0.05),
    num('opacidade', 'Opacidade', 0.5, 0, 1, 0.01, undefined, 'De um vapor cheio, visto por toda a altura'),
    num('tapa', 'Quanto tapa', 0.4, 0, 1, 0.01, undefined, '0 = só luz; 1 = esconde o que está atrás'),
  ),
  ...G(
    'Quando',
    pick('curva', 'Como varia', { ...CURVES }, 'pulso'),
    num('ritmo', 'Ritmo', 0.5, 0, 60, 0.05, 'Hz'),
    num('varia', 'Quanto varia', 0.15, 0, 1, 0.01),
    num('inicio', 'Começa em', 0, 0, 120, 0.001, 's'),
    num('dura', 'Dura', 1, 0.004, 120, 0.001, 's', 'Só nos efeitos que não são contínuos'),
  ),
];
const BOLT: Ctl[] = [
  ...G(
    'Forma',
    pick('forma', 'Forma', { eletrico: 'Raio elétrico', feixe: 'Feixe reto' }),
    num('quantos', 'Quantos', 1, 1, 60, 1),
    num('alcance', 'Alcance', 0.3, 0.001, 500, 0.001, 'm'),
    num('espessura', 'Espessura', 0.004, 0.0001, 10, 0.0001, 'm'),
    num('desvio', 'Zigue-zague', 0.25, 0, 1, 0.01),
    num('ramos', 'Ramos', 1, 0, 6, 1),
    num('trechos', 'Trechos', 18, 2, 96, 1),
    num('troca', 'Muda a cada', 0.06, 0.008, 5, 0.001, 's'),
  ),
  ...G(
    'De onde sai',
    pick('origem', 'Origem', { ponto: 'Um ponto', superficie: 'Da superfície das peças' }),
    pick('rumo', 'Rumo', { frente: 'Para a frente', livre: 'Para todo lado' }),
    num('abertura', 'Abertura', 20, 0, 180, 0.5, '°'),
  ),
  ...G('Quando', num('inicio', 'Começa em', 0, 0, 120, 0.001, 's'), num('dura', 'Dura', 0.25, 0.004, 120, 0.001, 's')),
  ...G('Cor e luz', hue('cor', 'Cor', '#7aa8ff'), hue('cor2', 'Cor do miolo', '#ffffff'), num('brilho', 'Brilho', 14, 0, 400, 0.1)),
];
const OBJECT: Ctl[] = [
  ...G(
    'Objeto',
    pick('modelo', 'Objeto', Object.fromEntries(Object.entries(SOLIDS).map(([k, v]) => [k, v.name]))),
    num('quantos', 'Quantos', 1, 1, 400, 1),
    num('tamanho', 'Tamanho', 1, 0.01, 1000, 0.01, '×', '1 = tamanho real'),
    num('varia', 'Variação', 0.2, 0, 1, 0.01),
    hue('cor', 'Cor', '', 'Vazio = a cor de verdade'),
    num('brilho', 'Brilho próprio', 0, 0, 200, 0.1),
  ),
  ...G(
    'Quando nasce',
    num('inicio', 'Começa em', 0, 0, 120, 0.001, 's'),
    num('emissao', 'Nasce durante', 0, 0, 120, 0.001, 's'),
    num('vida', 'Vida', 1.4, 0.004, 120, 0.001, 's'),
  ),
  ...G(
    'Movimento',
    num('raio', 'Espalha na saída', 0, 0, 50, 0.001, 'm'),
    pick('rumo', 'Rumo', { frente: 'Para a frente', fora: 'Para fora', cima: 'Para cima', livre: 'Para todo lado' }),
    num('abertura', 'Abertura', 8, 0, 180, 0.5, '°'),
    num('velocidade', 'Velocidade', 3, -200, 2000, 0.01, 'm/s'),
    num('arrasto', 'Freio do ar', 0, 0, 80, 0.1, '1/s'),
    num('gravidade', 'Peso', 1, -4, 4, 0.01, 'g'),
    num('giro', 'Giro', 1400, -20000, 20000, 1, '°/s'),
    pick('chao', 'No chão', { quica: 'Quica', para: 'Para', some: 'Some', ignora: 'Atravessa' }),
    num('quique', 'Força do quique', 0.45, 0, 1, 0.01),
  ),
];
export interface FxKind {
  id: string;
  name: string;
  note: string;
  ctl: Ctl[];
}
export const FX_KINDS: Record<string, FxKind> = {
  particulas: { id: 'particulas', name: 'Partículas', note: 'fogo, fumaça, faísca, poeira, brilhos, gotas, cacos', ctl: PARTICLES },
  luz: { id: 'luz', name: 'Luz', note: 'ilumina o modelo e o chão', ctl: LIGHT },
  skin: { id: 'skin', name: 'Brilho de skin', note: 'luz desenhada na pele das peças: veias, energia, contorno, galáxia', ctl: SKIN },
  aura: { id: 'aura', name: 'Aura de vapor', note: 'névoa em volume que nasce nas peças, contorna o modelo e sobe em fiapos', ctl: AURA },
  raio: { id: 'raio', name: 'Raio e feixe', note: 'descarga elétrica ou laser', ctl: BOLT },
  objeto: { id: 'objeto', name: 'Objeto', note: 'cápsula, bala, pedra, cristal: malha de verdade que voa e quica', ctl: OBJECT },
};
/** controles do efeito inteiro */
export const FX_MASTER: Ctl[] = [
  num('tamanho', 'Tamanho', 1, 0.01, 200, 0.01, '×'),
  num('forca', 'Força', 1, 0, 5, 0.01, undefined, 'Brilho e densidade do conjunto'),
  num('velocidade', 'Rapidez', 1, 0.05, 10, 0.01, '×'),
  num('segundos', 'Duração do ciclo', 0, 0, 120, 0.01, 's', 'No contínuo, o ciclo que se repete sem emenda; 0 = automático'),
  num('vezes', 'Repetições', 1, 1, 60, 1, undefined, 'Uma rajada: o efeito inteiro de novo, com outro acaso'),
  num('intervalo', 'Entre repetições', 0.1, 0.01, 10, 0.001, 's'),
  hue('tinta', 'Tingir', '', 'Troca o tom de todas as cores do efeito'),
  num('semente', 'Semente', 1, 0, 9999, 1, undefined, 'Outro número, outro acaso'),
];

/* ---------- efeito ---------- */
export interface FxLayer {
  tipo: string;
  nome?: string;
  oculta?: boolean;
  /** deslocamento dentro do efeito: frente, cima, direita */ em?: V3;
  /** direção dentro do efeito */ dir?: V3;
  /** ponto final do raio, dentro do efeito */ ate?: V3;
  /** peças para "superfície" e para o brilho de skin */ pecas?: string[];
  [k: string]: Value | V3 | string[] | boolean | undefined;
}
export type Spot = V3 | 'centro' | '+x' | '-x' | '+y' | '-y' | '+z' | '-z';
export interface Effect {
  nome: string;
  camadas: FxLayer[];
  /** peça que o efeito acompanha */ peca?: string;
  /** ponto da cena em repouso, ou lado da caixa da peça; sem ele, a origem do soquete ou o centro da peça */ em?: Spot;
  /** para onde aponta, na cena em repouso */ dir?: V3;
  /** acontecimentos que o disparam: sinais das animações ("tiro", "capsula") ou nomes de outros efeitos */ quando?: string[];
  continuo?: boolean;
  /** não aparece na cena, mas continua guardado */ oculto?: boolean;
  tamanho: number;
  forca: number;
  velocidade: number;
  segundos: number;
  vezes: number;
  intervalo: number;
  tinta: string;
  semente: number;
  nota?: string;
}
const SPOTS = ['centro', '+x', '-x', '+y', '-y', '+z', '-z'];
const vec3 = (v: any, who: string): V3 => {
  if (!Array.isArray(v) || v.length !== 3 || !v.every((x) => Number.isFinite(Number(x)) && x !== null))
    throw new Error(`${who} é [x, y, z] em metros; veio ${JSON.stringify(v)}.`);
  return v.map(Number) as V3;
};
/** controle de cor que aceita ficar vazio */
const colour = (c: Ctl, v: any, who: string): Value => (c.color && c.def === '' && (v === '' || v === null) ? '' : value(c, v, who));
export function fixFxLayer(o: any, who: string): FxLayer {
  const id = String(o?.tipo ?? ''),
    K = FX_KINDS[id] ?? Object.values(FX_KINDS).find((k) => plain(k.id) === plain(id) || plain(k.name) === plain(id));
  if (!K) throw new Error(`${who}: o tipo de camada "${id}" não existe.${nearest(id, Object.keys(FX_KINDS))}`);
  const out: FxLayer = { tipo: K.id },
    w = `${who} (${K.id})`;
  for (const [k, v] of Object.entries(o)) {
    if (k === 'tipo' || v === undefined) continue;
    if (k === 'oculta') {
      if (v) out.oculta = true;
    } else if (k === 'nome') out.nome = String(v).slice(0, 60);
    else if (k === 'em' || k === 'dir' || k === 'ate') {
      if (v !== null) out[k] = vec3(v, `${w}: "${k}"`);
    } else if (k === 'pecas') {
      const L = listOf(v, w);
      if (L) out.pecas = L;
    } else {
      const c = K.ctl.find((q) => q.k === k);
      if (!c)
        throw new Error(
          `${w}: não existe o controle "${k}".${nearest(
            k,
            K.ctl.map((q) => q.k),
          )}`,
        );
      out[k] = colour(c, v, w);
    }
  }
  // fumaça, pó, cacos e folhas só têm luz própria quando alguém pede
  if (K.id === 'particulas' && out.brilho === undefined && SHAPES[String(out.forma)]?.lit) out.brilho = 0;
  return out;
}
/** monta um efeito a partir do que foi pedido, por cima de uma base (um modelo pronto ou a versão anterior) */
export function makeEffect(nome: string, o: any, base?: Effect): Effect {
  const who = `efeito "${nome}"`;
  if (!o || typeof o !== 'object') throw new Error(`${who}: descreva o efeito num objeto.`);
  const out: Effect = base
    ? { ...base, nome, camadas: base.camadas.map((c) => ({ ...c })) }
    : ({ nome, camadas: [], ...Object.fromEntries(FX_MASTER.map((c) => [c.k, c.def])) } as any);
  const loose: Record<string, any> = {},
    single = o.tipo !== undefined;
  for (const [k, v] of Object.entries(o)) {
    if (v === undefined || k === 'nome' || k === 'modelo') {
      // "modelo" também é o nome do objeto de uma camada: só vale como camada quando o tipo foi dito
      if (k === 'modelo' && single && v !== undefined) loose.modelo = v;
      continue;
    }
    const c = FX_MASTER.find((q) => q.k === k);
    if (k === 'camadas') {
      if (!Array.isArray(v) || !v.length) throw new Error(`${who}: "camadas" é uma lista com pelo menos uma camada.`);
      if (v.length > 40) throw new Error(`${who}: no máximo 40 camadas.`);
      out.camadas = v.map((l, i) => fixFxLayer(l, `${who}, camada ${i + 1}`));
    } else if (k === 'peca') out.peca = v === null || v === '' ? undefined : String((v as any)?.name ?? v);
    else if (k === 'em') {
      if (v === null || v === '') out.em = undefined;
      else if (typeof v === 'string') {
        if (!SPOTS.includes(v)) throw new Error(`${who}: "em" é [x, y, z] ou um lado da peça: ${SPOTS.join(', ')}.`);
        out.em = v as Spot;
      } else out.em = vec3(v, `${who}: "em"`);
    } else if (k === 'dir') out.dir = v === null ? undefined : vec3(v, `${who}: "dir"`);
    else if (k === 'quando') out.quando = listOf(v, who);
    else if (k === 'continuo') out.continuo = !!v || undefined;
    else if (k === 'oculto') out.oculto = !!v || undefined;
    else if (k === 'nota') out.nota = String(v ?? '').slice(0, 400) || undefined;
    else if (c && !(single && FX_KINDS[String(o.tipo)]?.ctl.some((q) => q.k === k))) (out as any)[k] = colour(c, v, who);
    else loose[k] = v;
  }
  if (single) out.camadas = [fixFxLayer(loose, who)];
  else if (Object.keys(loose).length)
    throw new Error(
      `${who}: não existe "${Object.keys(loose)[0]}" no efeito inteiro.${nearest(Object.keys(loose)[0], [
        ...FX_MASTER.map((q) => q.k),
        'peca',
        'em',
        'dir',
        'quando',
        'continuo',
        'camadas',
        'modelo',
      ])} Os controles de cada camada vão dentro de "camadas".`,
    );
  if (!out.camadas.length)
    throw new Error(`${who}: dê um "modelo" pronto, uma lista de "camadas", ou um "tipo" (${Object.keys(FX_KINDS).join(', ')}).`);
  for (const k of Object.keys(out)) if ((out as any)[k] === undefined) delete (out as any)[k];
  return out;
}
export const fxReader = (l: FxLayer) => new Reader(FX_KINDS[l.tipo].ctl, l as Record<string, Value>);

/* ---------- duração ---------- */
/** quando termina uma camada, em segundos do próprio efeito */
function layerEnd(l: FxLayer): number {
  const p = fxReader(l);
  if (l.tipo === 'particulas' || l.tipo === 'objeto') return p.n('inicio') + p.n('emissao') + p.n('vida') * (1 + p.n('varia') * 0.5);
  return p.n('inicio') + p.n('dura');
}
/** ciclo de um efeito contínuo, ou duração total de um que acontece uma vez */
export function duration(e: Effect): number {
  const on = e.camadas.filter((l) => !l.oculta);
  if (e.continuo)
    return (e.segundos || Math.min(8, Math.max(2, ...on.map((l) => (l.tipo === 'particulas' ? Number(l.vida ?? 0.5) : 0))))) / e.velocidade;
  const end = Math.max(0.05, ...on.map(layerEnd));
  return Math.max(e.segundos, end + (e.vezes - 1) * e.intervalo) / e.velocidade;
}
/** instante que melhor mostra o efeito parado */
export function peakTime(e: Effect): number {
  if (e.continuo) return duration(e) * 0.4;
  let best = 0,
    v = -1;
  for (const l of e.camadas) {
    if (l.oculta) continue;
    const p = fxReader(l),
      add = l.tipo === 'particulas' ? SHAPES[p.s('forma')].add : 0.4,
      k = (0.2 + add) * Math.min(60, p.n('brilho') + 0.5) * (l.tipo === 'luz' || l.tipo === 'skin' || l.tipo === 'aura' ? 0.2 : 1);
    if (k <= v) continue;
    v = k;
    const life = l.tipo === 'particulas' || l.tipo === 'objeto' ? p.n('vida') : p.n('dura');
    best =
      p.n('inicio') +
      p.n(l.tipo === 'particulas' || l.tipo === 'objeto' ? 'emissao' : 'inicio') * 0.5 +
      life * (l.tipo === 'skin' ? 0.12 : l.tipo === 'aura' ? 0.5 : 0.3);
  }
  return best / e.velocidade;
}

/* ---------- quadro ---------- */
/** números por partícula: centro+raio, eixo+giro, cor+opacidade, miolo+soma, forma+semente+idade+detalhe */
export const STRIDE = 20;
export interface GlowOut {
  pecas?: string[];
  padrao: number;
  onde: number;
  cor: V3;
  cor2: V3;
  alvo: V3;
  forca: number;
  /** quanto o desenho já andou, em tamanhos de desenho */ anda: number;
  /** o mesmo tempo, em voltas do ciclo */ fase: number;
  escala: number;
  largura: number;
  fundo: number;
  borda: number;
  /** até onde o olhar entra na peça, em metros */ fundura: number;
  dir: V3;
  semente: number;
}
/** o vapor é mais comprido no sentido do vento: quanto o desenho dele encolhe nesse eixo */
export const AURA_STRETCH = 0.6;
export interface AuraOut {
  pecas?: string[];
  cor: V3;
  cor2: V3;
  forca: number;
  opacidade: number;
  tapa: number;
  altura: number;
  escala: number;
  fios: number;
  detalhe: number;
  colada: number;
  turbulencia: number;
  /** para onde o vapor vai, na cena em repouso */ vento: V3;
  /** quanto cada tamanho de ruído já andou, em voltas da textura */ anda: [number, number, number, number];
  semente: number;
}
export interface SolidOut {
  modelo: string;
  m: number[];
  cor: V3 | null;
  brilho: number;
  opacidade: number;
}
export class Frame {
  a = new Float32Array(STRIDE * 256);
  n = 0;
  lights: { p: V3; c: V3; r: number }[] = [];
  glows: GlowOut[] = [];
  auras: AuraOut[] = [];
  solids: SolidOut[] = [];
  clear() {
    this.n = 0;
    this.lights.length = this.glows.length = this.auras.length = this.solids.length = 0;
  }
  /** lugar para mais uma partícula; devolve a posição em que os números dela começam */
  spot(): number {
    if ((this.n + 1) * STRIDE > this.a.length) {
      const b = new Float32Array(this.a.length * 2);
      b.set(this.a);
      this.a = b;
    }
    return this.n++ * STRIDE;
  }
}
export interface Surface {
  n: number;
  /** ponto e normal da amostra i, já na cena */ at: (i: number, out: Float64Array) => void;
}
export interface FxPlace {
  /** do efeito para a cena: colunas frente, cima, direita e origem, sem escala */ m: ArrayLike<number>;
  /** altura do chão, ou nulo */ floor: number | null;
  surface?: (pecas: string[] | undefined) => Surface | null;
}
export const PLACE0: FxPlace = { m: [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], floor: null };

/** acaso próprio de cada partícula: sempre na mesma ordem, para nada pular quando um controle muda */
function dice(seed: number, layer: number, i: number, rep: number) {
  let s =
    (Math.imul(seed + 1, 0x9e3779b1) ^
      Math.imul(layer + 11, 0x85ebca6b) ^
      Math.imul(i + 101, 0xc2b2ae35) ^
      Math.imul(rep + 1009, 0x27d4eb2f)) >>>
    0;
  return () => {
    let t = (s = (s + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
type Dice = () => number;
const GRAV = 9.81,
  LIN = new Map<string, V3>();
const linear = (hex: string): V3 => {
  let c = LIN.get(hex);
  if (!c) {
    c = srgb(hex).map(s2l) as V3;
    if (LIN.size > 500) LIN.clear();
    LIN.set(hex, c);
  }
  return c;
};
/** troca o tom de uma cor, mantendo o quanto ela é clara e o quanto é viva */
export function tinted(c: V3, tinta: string): V3 {
  if (!tinta) return c;
  const t = linear(tinta),
    hi = Math.max(...c),
    lo = Math.min(...c),
    s = hi > 1e-6 ? (hi - lo) / hi : 0;
  if (s < 0.06) return c;
  const m = Math.max(...t) || 1,
    // cores claras (o miolo quente) continuam claras, só puxadas para o tom novo
    k = Math.min(1, s * 1.15);
  return [0, 1, 2].map((i) => hi * (1 - k + (k * t[i]) / m)) as V3;
}
const sphere = (r: Dice): V3 => {
  const z = 2 * r() - 1,
    a = r() * Math.PI * 2,
    q = Math.sqrt(Math.max(0, 1 - z * z));
  return [q * Math.cos(a), z, q * Math.sin(a)];
};
/** direção sorteada dentro de um cone em volta de d */
function cone(d: V3, deg: number, u: number, v: number, hollow = 0): V3 {
  if (deg <= 0) return d;
  const top = Math.cos((Math.min(180, deg) * hollow * Math.PI) / 180),
    c = top - u * (top - Math.cos((Math.min(180, deg) * Math.PI) / 180)),
    s = Math.sqrt(Math.max(0, 1 - c * c)),
    a = v * Math.PI * 2,
    x = perp(d),
    y = cross(d, x);
  return norm([0, 1, 2].map((i) => d[i] * c + (x[i] * Math.cos(a) + y[i] * Math.sin(a)) * s) as V3);
}
const turn = (v: V3, ax: V3, a: number): V3 => {
  const c = Math.cos(a),
    s = Math.sin(a),
    k = dot(ax, v) * (1 - c),
    x = cross(ax, v);
  return [v[0] * c + x[0] * s + ax[0] * k, v[1] * c + x[1] * s + ax[1] * k, v[2] * c + x[2] * s + ax[2] * k];
};
interface Fall {
  p: V3;
  v: V3;
  /** segundos desde o primeiro toque no chão, ou −1 */ down: number;
  dead: boolean;
}
/** voo com freio do ar e peso; quando encontra o chão, anda em passos exatos e quica */
function fly(p0: V3, v0: V3, k: number, g: number, a: number, floor: number | null, chao: string, quique: number, pad: number): Fall {
  const run = (p: V3, v: V3, h: number): [V3, V3] => {
    const e = k > 1e-4 ? Math.exp(-k * h) : 1,
      f = k > 1e-4 ? (1 - e) / k : h,
      drop = k > 1e-4 ? (g * (h - f)) / k : 0.5 * g * h * h;
    return [
      [p[0] + v[0] * f, p[1] + v[1] * f - drop, p[2] + v[2] * f],
      [v[0] * e, v[1] * e - g * f, v[2] * e],
    ];
  };
  const [p, v] = run(p0, v0, a);
  if (floor === null || chao === 'ignora' || p0[1] < floor) return { p, v, down: -1, dead: false };
  const y0 = floor + pad;
  // o arco tem um só topo: se começou e continua acima do chão, nunca encostou
  if (p[1] > y0 && p0[1] > y0) return { p, v, down: -1, dead: false };
  let q: V3 = [p0[0], Math.max(p0[1], y0), p0[2]],
    w: V3 = [...v0],
    at = 0,
    down = -1;
  while (at < a - 1e-7) {
    const h = Math.min(1 / 240, a - at),
      [n, m] = run(q, w, h);
    if (n[1] < y0 && m[1] < 0) {
      if (chao === 'some') return { p: n, v: m, down: 0, dead: true };
      if (down < 0) down = at;
      if (chao === 'para') return { p: [n[0], y0, n[2]], v: [0, 0, 0], down: a - down, dead: false };
      n[1] = y0;
      const back = -m[1] * quique,
        slow = 0.5 + 0.4 * quique;
      if (back < 0.0064 * Math.max(1e-3, g)) {
        // parou de quicar: escorrega até parar
        const f = 7,
          r = a - at - h,
          z = (1 - Math.exp(-f * r)) / f;
        return { p: [n[0] + m[0] * slow * z, y0, n[2] + m[2] * slow * z], v: [0, 0, 0], down: a - down, dead: false };
      }
      m[1] = back;
      m[0] *= slow;
      m[2] *= slow;
    }
    q = n;
    w = m;
    at += h;
  }
  return { p: q, v: w, down: down < 0 ? -1 : a - down, dead: false };
}
/** curva de brilho no tempo; t em segundos desde o início, d = duração, u = volta do ciclo contínuo */
function envelope(curve: string, t: number, d: number, hz: number, seed: number, cycle: number): number {
  // no ciclo contínuo o ritmo vira um número inteiro de voltas, para a emenda não aparecer
  const f = cycle > 0 ? Math.max(1, Math.round(hz * cycle)) / cycle : hz,
    w = t * f,
    wob = (x: number, s: number) => {
      if (cycle <= 0) return noise3(x, s * 7.3, 0.5);
      const a = (t / cycle) * Math.PI * 2,
        r = (f * cycle) / (Math.PI * 2);
      return noise3(Math.cos(a) * r + s * 3.1, Math.sin(a) * r + s * 7.3, 0.5);
    };
  if (curve === 'constante') return cycle > 0 ? 1 : smoothstep(0, 0.12, t / d) * (1 - smoothstep(0.75, 1, t / d));
  if (curve === 'pulso') {
    const p = 0.5 - 0.5 * Math.cos(w * Math.PI * 2);
    return cycle > 0 ? p : p * (1 - smoothstep(0.7, 1, t / d));
  }
  if (curve === 'chama') {
    const v = 0.78 + 0.42 * wob(w * 3, seed) + 0.2 * wob(w * 7.7, seed + 5);
    return Math.max(0, v) * (cycle > 0 ? 1 : smoothstep(0, 0.1, t / d) * (1 - smoothstep(0.6, 1, t / d)));
  }
  if (curve === 'pisca') return (w % 1) + (w < 0 ? 1 : 0) < 0.35 ? 1 : 0;
  if (curve === 'carrega') {
    const u = cycle > 0 ? w % 1 : Math.min(1, t / d);
    return u ** 2.2 * (1 - smoothstep(0.96, 1, u));
  }
  // clarão: sobe na hora e apaga em curva
  const u = cycle > 0 ? (w % 1) * 1 : t / d;
  return smoothstep(0, 0.04, u) * Math.exp(-u * 4.2) * (1 - smoothstep(0.8, 1, u)) * 1.12;
}
const mixv = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

/** desenha no quadro o que o efeito mostra t segundos depois de disparado */
export function evaluate(e: Effect, t: number, C: FxPlace, out: Frame): void {
  if (!Number.isFinite(t) || (!e.continuo && t < 0)) return;
  const u = t * e.velocidade;
  if (e.continuo) {
    const T = duration(e) * e.velocidade;
    e.camadas.forEach((l, i) => !l.oculta && layer(e, l, i, ((u % T) + T) % T, T, 0, C, out));
    return;
  }
  for (let r = 0; r < e.vezes; r++) {
    const q = u - r * e.intervalo;
    if (q < 0) break;
    e.camadas.forEach((l, i) => {
      if (!l.oculta && q <= layerEnd(l)) layer(e, l, i, q, 0, r, C, out);
    });
  }
}
/** T > 0 = ciclo contínuo daquela duração */
function layer(e: Effect, l: FxLayer, li: number, t: number, T: number, rep: number, C: FxPlace, out: Frame): void {
  const p = fxReader(l),
    M = C.m,
    s = e.tamanho,
    X: V3 = [M[0], M[1], M[2]],
    Y: V3 = [M[4], M[5], M[6]],
    Z: V3 = [M[8], M[9], M[10]],
    dirOf = (v: V3): V3 => [0, 1, 2].map((i) => X[i] * v[0] + Y[i] * v[1] + Z[i] * v[2]) as V3,
    c0: V3 = l.em ? mad([M[12], M[13], M[14]], dirOf(l.em), s) : [M[12], M[13], M[14]],
    D: V3 = l.dir && len(l.dir) > 1e-9 ? norm(dirOf(l.dir)) : X,
    col = (k: string): V3 => tinted(linear(p.s(k) || '#ffffff'), e.tinta),
    seed = e.semente + 37 * li;
  if (l.tipo === 'luz') {
    const a = t - p.n('inicio');
    if (!T && (a < 0 || a > p.n('dura'))) return;
    const k = envelope(p.s('curva'), T ? t : a, p.n('dura'), p.n('ritmo'), seed, T) * p.n('brilho') * e.forca * s * s;
    if (k <= 1e-5) return;
    const c = col('cor');
    out.lights.push({ p: c0, c: [c[0] * k, c[1] * k, c[2] * k], r: p.n('raio') * s });
    return;
  }
  if (l.tipo === 'skin') {
    const a = t - p.n('inicio');
    if (!T && (a < 0 || a > p.n('dura'))) return;
    const vary = p.n('varia'),
      env = envelope(p.s('curva'), T ? t : a, p.n('dura'), p.n('ritmo'), seed, T),
      // o que não é contínuo acaba apagado, mesmo com a variação em zero
      gate = T ? 1 : 1 - smoothstep(0.7, 1, a / p.n('dura')),
      k = (1 - vary + vary * env) * gate * p.n('brilho') * e.forca,
      esc = p.n('escala') * s,
      path = p.n('velocidade') * s * (T ? t : a);
    if (k <= 1e-4) return;
    out.glows.push({
      pecas: l.pecas ?? (e.peca ? [e.peca] : undefined),
      padrao: PATTERNS[p.s('padrao')].id,
      onde: MASKS[p.s('onde')].id,
      cor: col('cor'),
      cor2: col('cor2'),
      alvo: linear(p.s('alvo')),
      forca: k,
      // no ciclo o caminho fecha num número inteiro de desenhos
      anda: T ? (Math.round((p.n('velocidade') * s * T) / esc) || Math.sign(p.n('velocidade'))) * (t / T) : path / esc,
      fase: T ? t / T : a / p.n('dura'),
      escala: esc,
      largura: p.n('largura'),
      fundo: p.n('fundo'),
      borda: p.n('borda'),
      fundura: p.n('fundura') * s,
      dir: D,
      semente: seed,
    });
    return;
  }
  if (l.tipo === 'aura') {
    const a = t - p.n('inicio');
    if (!T && (a < 0 || a > p.n('dura'))) return;
    const d = p.n('dura'),
      vary = p.n('varia'),
      gate = T ? 1 : smoothstep(0, 0.15, a / d) * (1 - smoothstep(0.6, 1, a / d)),
      k = (1 - vary + vary * envelope(p.s('curva'), T ? t : a, d, p.n('ritmo'), seed, T)) * gate;
    if (k <= 1e-4 || e.forca <= 0) return;
    // quatro ventos de tamanhos diferentes; no ciclo cada um fecha num número inteiro de voltas
    const esc = p.n('escala') * s,
      vel = p.n('velocidade') * s,
      turns = (k: number) => (0.25 / esc) * AURA_STRETCH * vel * k,
      go = (k: number) => (T ? (Math.round(turns(k) * T) || Math.sign(vel)) * (t / T) : turns(k) * a);
    out.auras.push({
      pecas: l.pecas ?? (e.peca ? [e.peca] : undefined),
      cor: col('cor'),
      cor2: col('cor2'),
      forca: p.n('brilho') * k * Math.min(1, e.forca),
      opacidade: p.n('opacidade') * Math.min(1, e.forca),
      tapa: p.n('tapa'),
      altura: p.n('altura') * s,
      escala: esc,
      fios: p.n('fios'),
      detalhe: p.n('detalhe'),
      colada: p.n('colada'),
      turbulencia: p.n('turbulencia') * s,
      vento: l.dir ? D : norm([0, 1, 2].map((i) => Y[i] - X[i] * p.n('inclina')) as V3),
      anda: [go(0.32), go(1), go(2.6), T ? t / T : a * 0.1],
      semente: seed,
    });
    return;
  }
  if (l.tipo === 'raio') return bolt(e, l, p, t, T, rep, C, out, { c0, D, seed, li, col, dirOf });
  if (l.tipo === 'objeto') return solids(e, l, p, t, T, rep, C, out, { c0, D, Y, seed, li });

  /* ---------- partículas ---------- */
  const sh = SHAPES[p.s('forma')],
    n = Math.round(p.n('quantos')),
    start = p.n('inicio'),
    emit = p.n('emissao'),
    life = p.n('vida'),
    vary = p.n('varia'),
    from = p.s('origem'),
    R = p.n('raio') * s,
    L = p.n('comprimento') * s,
    way = p.s('rumo'),
    open = p.n('abertura'),
    oco = p.n('oco'),
    speed = p.n('velocidade') * s,
    drag = p.n('arrasto'),
    g = p.n('gravidade') * GRAV * s,
    turb = p.n('turbulencia') * s,
    whirl = (p.n('redemoinho') * Math.PI) / 180,
    spin = (p.n('giro') * Math.PI) / 180,
    size = p.n('tamanho') * s,
    grow = p.n('cresce'),
    tall = p.n('comprido'),
    trail = p.n('rastro'),
    chao = p.s('chao'),
    quique = p.n('quique'),
    c1 = col('cor'),
    c2 = col('cor2'),
    cEnd = p.s('corfim') ? tinted(linear(p.s('corfim')), e.tinta) : null,
    bright = p.n('brilho') * e.forca,
    // formas que recebem a luz da cena não ficam mais claras com a força: ficam mais densas
    cover = Math.min(1, p.n('opacidade') * (sh.lit ? Math.min(1.6, e.forca) : 1)),
    own = p.n('soma'),
    soma = own < 0 ? sh.add : own,
    rise = p.n('surge'),
    fall = p.n('some'),
    det = p.n('detalhe'),
    face = p.s('vira'),
    surf = from === 'superficie' ? (C.surface?.(l.pecas ?? (e.peca ? [e.peca] : undefined)) ?? null) : null,
    S = new Float64Array(6),
    ax = perp(D),
    ay = cross(D, ax),
    lam = Math.max(4 * size, 2.2 * turb, 1e-4);
  if (from === 'superficie' && !surf?.n) return;
  for (let i = 0; i < n; i++) {
    const r = dice(seed, li, i, rep),
      rb = r(),
      rl = r(),
      r1 = r(),
      r2 = r(),
      r3 = r(),
      r4 = r(),
      r5 = r(),
      rv = r(),
      rs = r(),
      rg = r(),
      tone = r(),
      my = life * (1 + vary * (rl - 0.5));
    let a: number;
    if (T) {
      a = (((t - ((i + rb) / n) * T) % T) + T) % T;
    } else {
      a = t - start - emit * (n > 1 ? (i + rb) / n : 0);
      if (a < 0) continue;
    }
    for (; a < my; a += T || Infinity) {
      /* nascimento */
      let p0 = c0,
        out0: V3 = D;
      if (from === 'superficie') {
        surf!.at(Math.min(surf!.n - 1, Math.floor(r1 * surf!.n)), S);
        p0 = [S[0], S[1], S[2]];
        out0 = [S[3], S[4], S[5]];
        if (R) p0 = mad(p0, out0, R * r2);
      } else if (from !== 'ponto') {
        const w = r2 * Math.PI * 2;
        if (from === 'esfera' || from === 'casca') {
          const z = 2 * r1 - 1,
            q = Math.sqrt(Math.max(0, 1 - z * z));
          out0 = [q * Math.cos(w), z, q * Math.sin(w)];
          p0 = mad(c0, out0, R * (from === 'casca' ? 1 : Math.cbrt(r3)));
        } else if (from === 'linha') p0 = mad(c0, D, L * r1);
        else if (from === 'caixa') {
          // área deitada em volta do eixo do efeito, com altura
          p0 = mad(mad(mad(c0, ax, R * (2 * r1 - 1)), ay, R * (2 * r2 - 1)), D, L * (r3 - 0.5));
        } else {
          out0 = [0, 1, 2].map((q) => ax[q] * Math.cos(w) + ay[q] * Math.sin(w)) as V3;
          p0 = mad(mad(c0, out0, R * (from === 'anel' ? 1 : Math.sqrt(r1))), D, L * (r3 - 0.5));
        }
        if (from === 'linha' && R) p0 = mad(p0, cone(D, 180, r2, r3), R * Math.cbrt(r4));
      }
      const v0way: V3 =
        way === 'livre'
          ? cone([0, 1, 0], 180, r4, r5)
          : way === 'cima'
            ? cone([0, 1, 0], open, r4, r5, oco)
            : way === 'frente'
              ? cone(D, open, r4, r5, oco)
              : from === 'ponto' || from === 'linha'
                ? cone(D, 180, r4, r5)
                : cone(way === 'dentro' ? ([-out0[0], -out0[1], -out0[2]] as V3) : out0, open, r4, r5, oco);
      const sp = speed * (1 + vary * (2 * rv - 1)),
        u = a / my,
        sz = size * (1 + vary * 0.7 * (2 * rs - 1)) * (1 + (grow - 1) * ((1 - Math.exp(-3.2 * u)) / 0.95924)),
        half = sz / 2;
      if (half <= 1e-7) continue;
      const F = fly(
        p0,
        [v0way[0] * sp, v0way[1] * sp, v0way[2] * sp],
        drag,
        g,
        a,
        C.floor,
        chao,
        quique,
        chao === 'ignora' ? 0 : half * 0.2,
      );
      if (F.dead) continue;
      let q = F.p,
        v = F.v;
      if (
        way === 'dentro' &&
        len([q[0] - p0[0], q[1] - p0[1], q[2] - p0[2]]) >= len([p0[0] - c0[0], p0[1] - c0[1], p0[2] - c0[2]]) &&
        from !== 'superficie'
      )
        continue;
      if (whirl) {
        const w = whirl * a,
          rel: V3 = [q[0] - c0[0], q[1] - c0[1], q[2] - c0[2]],
          z = turn(rel, D, w),
          sw = cross(D, z);
        q = [c0[0] + z[0], c0[1] + z[1], c0[2] + z[2]];
        v = turn(v, D, w);
        v = [v[0] + sw[0] * whirl, v[1] + sw[1] * whirl, v[2] + sw[2] * whirl];
      }
      if (turb && F.down < 0) {
        const k = turb * Math.min(1, a / (0.35 * my)),
          x = q[0] / lam,
          y = q[1] / lam - (a * 0.5) / Math.max(0.05, my),
          z = q[2] / lam,
          o = seed * 1.7;
        q = [
          q[0] + k * (noise3(x + o, y, z) + 0.5 * noise3(2.1 * x, 2.1 * y + o, 2.1 * z)),
          q[1] + k * (noise3(x, y + o + 31.4, z) + 0.5 * noise3(2.1 * x + 9.2, 2.1 * y, 2.1 * z + o)) * 0.8,
          q[2] + k * (noise3(x, y, z + o + 71.7) + 0.5 * noise3(2.1 * x + o, 2.1 * y + 5.1, 2.1 * z)),
        ];
      }
      /* aparência */
      const up = rise > 0 ? smoothstep(0, rise, u) : 1,
        dn = fall > 0 ? 1 - smoothstep(1 - fall, 1, u) : 1,
        k = up * dn;
      if (k <= 0.002) continue;
      const mc = cEnd ? mixv(c1, cEnd, smoothstep(0.1, 0.95, u)) : c1,
        mm = cEnd ? mixv(c2, cEnd, smoothstep(0.25, 1, u)) : c2,
        // tudo que é luz perde brilho com a vida; o que tapa perde opacidade
        li2 = sh.lit ? 1 : bright * k,
        o = out.spot(),
        A = out.a;
      let axis: V3 = [0, 0, 0],
        cen = q;
      const sv = len(v),
        d: V3 = sv > 1e-6 ? [v[0] / sv, v[1] / sv, v[2] / sv] : v0way;
      let flat = 0;
      if (face !== 'camera') {
        // plana: o eixo é a normal
        const nn: V3 =
          face === 'chao'
            ? [0, 1, 0]
            : face === 'frente'
              ? D
              : turn(norm([r1 - 0.5, r3 - 0.5, r5 - 0.5]), norm([r2 - 0.5, r4 - 0.5, rv - 0.5]), spin * a * (0.6 + rg));
        axis = [nn[0] * half, nn[1] * half, nn[2] * half];
        flat = 100;
      } else if (sh.axis || tall > 1 || trail) {
        // o rastro não começa antes do lugar em que a partícula nasceu
        const h = Math.max(half * tall, half + (sv * Math.min(trail, a)) / 2);
        axis = [d[0] * h, d[1] * h, d[2] * h];
        // a chama nasce na origem dela; a faísca tem a cabeça onde está
        if (sh.id === 3) cen = mad(q, d, h * 0.94);
        else if (sh.id === 1) cen = mad(q, d, -h);
      }
      A[o] = cen[0];
      A[o + 1] = cen[1];
      A[o + 2] = cen[2];
      A[o + 3] = half;
      A[o + 4] = axis[0];
      A[o + 5] = axis[1];
      A[o + 6] = axis[2];
      A[o + 7] =
        rg * Math.PI * 2 * (sh.id === 13 || sh.id === 15 ? 0 : 1) +
        (face === 'solta' ? 0 : spin * a * (sh.id === 13 ? 1 : rg < 0.5 ? -1 : 1));
      A[o + 8] = mc[0] * li2;
      A[o + 9] = mc[1] * li2;
      A[o + 10] = mc[2] * li2;
      A[o + 11] = cover * k;
      A[o + 12] = mm[0] * (sh.lit ? bright * k : li2);
      A[o + 13] = mm[1] * (sh.lit ? bright * k : li2);
      A[o + 14] = mm[2] * (sh.lit ? bright * k : li2);
      A[o + 15] = soma;
      A[o + 16] = sh.id + flat;
      A[o + 17] = tone;
      A[o + 18] = u;
      A[o + 19] = det;
      if (!T) break;
    }
  }
}
interface Base {
  c0: V3;
  D: V3;
  seed: number;
  li: number;
}
/** descarga em zigue-zague, ou feixe reto, feita de trechos que se emendam */
function bolt(
  e: Effect,
  l: FxLayer,
  p: Reader,
  t: number,
  T: number,
  rep: number,
  C: FxPlace,
  out: Frame,
  B: Base & { col: (k: string) => V3; dirOf: (v: V3) => V3 },
): void {
  const a = t - (T ? 0 : p.n('inicio')),
    dura = p.n('dura');
  if (!T && (a < 0 || a > dura)) return;
  const s = e.tamanho,
    beam = p.s('forma') === 'feixe',
    N = Math.round(p.n('quantos')),
    swap = T ? T / Math.max(1, Math.round(T / p.n('troca'))) : p.n('troca'),
    w = (p.n('espessura') * s) / 2,
    zig = beam ? 0 : p.n('desvio'),
    seg = beam ? 1 : Math.round(p.n('trechos')),
    c1 = B.col('cor'),
    c2 = B.col('cor2'),
    from = p.s('origem'),
    surf = from === 'superficie' ? (C.surface?.(l.pecas ?? (e.peca ? [e.peca] : undefined)) ?? null) : null,
    S = new Float64Array(6),
    gate = T ? 1 : smoothstep(0, Math.min(0.15, 0.02 / dura), a / dura) * (1 - smoothstep(0.55, 1, a / dura)),
    k0 = p.n('brilho') * e.forca * gate;
  if (from === 'superficie' && !surf?.n) return;
  const put = (x: V3, y: V3, r: number, k: number, sd: number) => {
    const o = out.spot(),
      A = out.a,
      h: V3 = [(y[0] - x[0]) / 2, (y[1] - x[1]) / 2, (y[2] - x[2]) / 2];
    A.set([(x[0] + y[0]) / 2, (x[1] + y[1]) / 2, (x[2] + y[2]) / 2, r * 5, h[0], h[1], h[2], 0], o);
    A.set([c1[0] * k, c1[1] * k, c1[2] * k, 1, c2[0] * k, c2[1] * k, c2[2] * k, 1], o + 8);
    A.set([SHAPES.raio.id, sd, a / Math.max(1e-4, dura), beam ? 1 : 0], o + 16);
  };
  for (let i = 0; i < N; i++) {
    // cada raio troca de desenho fora de compasso com os outros
    const off = beam ? 0 : (i * 0.618) % 1,
      turnN = beam ? 0 : Math.floor(a / swap + off),
      wrap = T ? Math.round(T / swap) : 0,
      gen = wrap ? ((turnN % wrap) + wrap) % wrap : turnN,
      since = beam ? 0 : a / swap + off - turnN,
      r = dice(B.seed + gen * 131, B.li, i, rep);
    let x = B.c0,
      d = cone(B.D, p.s('rumo') === 'livre' ? 180 : p.n('abertura'), r(), r());
    let reach = p.n('alcance') * s * (beam ? 1 : 0.6 + 0.4 * r());
    if (surf) {
      surf.at(Math.min(surf.n - 1, Math.floor(r() * surf.n)), S);
      x = [S[0], S[1], S[2]];
      const nn: V3 = [S[3], S[4], S[5]];
      x = mad(x, nn, w * 1.5);
      // corre rente à pele: tira quase toda a parte que sobe
      const side = cone(nn, 180, r(), r());
      d = norm(mad(side, nn, 0.25 - dot(side, nn)));
    } else if (l.ate) {
      const y = mad([C.m[12], C.m[13], C.m[14]], B.dirOf(l.ate), s);
      d = [y[0] - x[0], y[1] - x[1], y[2] - x[2]];
      reach = len(d);
      if (reach < 1e-6) continue;
      d = norm(d);
    }
    const k = k0 * (beam ? 1 : (1 - 0.75 * since) * (0.7 + 0.6 * r()));
    path(x, d, reach, seg, w * (beam ? 1 : 0.7 + 0.6 * r()), k, Math.round(p.n('ramos')), !!l.ate, r, i);
  }
  /** caminho quebrado de A até A + d·reach; preso nas duas pontas quando tem destino */
  function path(x: V3, d: V3, reach: number, n: number, r: number, k: number, ramos: number, tied: boolean, rnd: Dice, i: number) {
    const u = perp(d),
      v = cross(d, u),
      o1 = rnd() * 90,
      o2 = rnd() * 90;
    let q = x;
    const branch = Array.from({ length: ramos }, () => 1 + Math.floor(rnd() * (n - 2 > 0 ? n - 2 : 1)));
    for (let j = 1; j <= n; j++) {
      const f = j / n,
        tie = tied ? Math.sin(Math.PI * f) ** 0.6 : f ** 0.8,
        amp = zig * reach * 0.35 * tie,
        z = (o: number) => noise3(f * 3.1, o, 0) + 0.6 * noise3(f * 8.3, o, 4) + 0.5 * (rnd() - 0.5) * Math.min(1, 12 / n),
        y = mad(mad(mad(x, d, reach * f), u, amp * z(o1)), v, amp * z(o2)),
        thin = tied || beam ? 1 : 1 - 0.7 * f;
      put(q, y, r * thin, k * (tied || beam ? 1 : 1 - 0.55 * f), (i * 0.37 + f * 0.1) % 1);
      if (branch.includes(j) && r > w * 0.2)
        path(
          y,
          cone(d, 55, 0.4 + 0.6 * rnd(), rnd()),
          reach * (1 - f) * (0.35 + 0.4 * rnd()),
          Math.max(3, Math.round(n * 0.4)),
          r * 0.5,
          k * 0.5,
          0,
          false,
          rnd,
          i + 7,
        );
      q = y;
    }
  }
}
/** cápsulas, balas, pedras, cristais: posição, giro e tamanho de cada um */
function solids(e: Effect, l: FxLayer, p: Reader, t: number, T: number, rep: number, C: FxPlace, out: Frame, B: Base & { Y: V3 }): void {
  const s = e.tamanho,
    kind = p.s('modelo'),
    K = SOLIDS[kind],
    n = Math.round(p.n('quantos')),
    vary = p.n('varia'),
    life = p.n('vida'),
    way = p.s('rumo'),
    cor = p.s('cor') ? tinted(linear(p.s('cor')), e.tinta) : e.tinta && K.glow ? tinted(linear(K.color), e.tinta) : null;
  for (let i = 0; i < n; i++) {
    const r = dice(B.seed, B.li, i, rep),
      rb = r(),
      my = life * (1 + vary * (r() - 0.5)),
      w0 = sphere(r),
      d0 = sphere(r),
      rx = r(),
      ry = r(),
      sp = p.n('velocidade') * s * (1 + vary * (2 * r() - 1)),
      sc = p.n('tamanho') * s * (1 + vary * 0.8 * (2 * r() - 1)),
      yaw = r() * Math.PI * 2;
    let a = T ? (((t - ((i + rb) / n) * T) % T) + T) % T : t - p.n('inicio') - p.n('emissao') * (n > 1 ? (i + rb) / n : 0);
    if (a < 0) continue;
    for (; a < my; a += T || Infinity) {
      const p0 = p.n('raio') ? mad(B.c0, d0, p.n('raio') * s) : B.c0,
        dir: V3 =
          way === 'livre'
            ? cone([0, 1, 0], 180, rx, ry)
            : way === 'fora'
              ? cone(d0, p.n('abertura'), rx, ry)
              : cone(way === 'cima' ? [0, 1, 0] : B.D, p.n('abertura'), rx, ry),
        F = fly(
          p0,
          [dir[0] * sp, dir[1] * sp, dir[2] * sp],
          p.n('arrasto'),
          p.n('gravidade') * GRAV * s,
          a,
          C.floor,
          p.s('chao'),
          p.n('quique'),
          K.half[1] * sc,
        );
      if (F.dead) break;
      const u = a / my,
        fade = 1 - smoothstep(0.86, 1, u),
        ang = ((p.n('giro') * Math.PI) / 180) * (F.down >= 0 ? a - F.down + (1 - Math.exp(-F.down * 5)) * 0.18 : a);
      // eixo comprido do objeto: voa girando e termina deitado
      let x: V3, y: V3;
      if (p.n('giro') === 0) {
        x = len(F.v) > 1e-6 ? norm(F.v) : dir;
        y = Math.abs(x[1]) > 0.98 ? perp(x) : norm(mad([0, 1, 0], x, -x[1]));
      } else {
        // sai alinhado com o disparo e tomba em volta de um eixo atravessado
        const spinAx = norm(mad(w0, B.D, -0.85 * dot(w0, B.D)));
        x = turn(B.D, spinAx, ang);
        y = turn(perp(B.D), spinAx, ang);
      }
      if (F.down >= 0) {
        const lie = smoothstep(0.02, 0.35, F.down),
          fx: V3 = [Math.cos(yaw), 0, Math.sin(yaw)];
        x = norm(mixv(x, dot(x, fx) < 0 ? [-fx[0], 0, -fx[2]] : fx, lie));
        y = norm(mad(mixv(y, [0, 1, 0], lie), x, -dot(mixv(y, [0, 1, 0], lie), x)));
        if (!Number.isFinite(y[0]) || len(y) < 0.5) y = perp(x);
      }
      const z = cross(x, y),
        q = sc * Math.max(0.001, fade);
      out.solids.push({
        modelo: kind,
        m: [x[0] * q, x[1] * q, x[2] * q, 0, y[0] * q, y[1] * q, y[2] * q, 0, z[0] * q, z[1] * q, z[2] * q, 0, F.p[0], F.p[1], F.p[2], 1],
        cor,
        brilho: p.n('brilho') * e.forca,
        opacidade: 1,
      });
      if (!T) break;
    }
  }
}
/** base do efeito na cena: x = frente, y = o mais perto possível de "para cima" */
export function frameOf(at: V3, dir: V3): M4 {
  const x = norm(len(dir) > 1e-9 ? dir : [1, 0, 0]),
    up: V3 = Math.abs(x[1]) > 0.999 ? [-Math.sign(x[1]), 0, 0] : [0, 1, 0],
    z = norm(cross(x, up)),
    y = cross(z, x);
  return [x[0], x[1], x[2], 0, y[0], y[1], y[2], 0, z[0], z[1], z[2], 0, at[0], at[1], at[2], 1];
}
/** resumo de uma linha: do que o efeito é feito */
export const fxLabel = (e: Effect): string =>
  e.camadas
    .filter((l) => !l.oculta)
    .map((l) => {
      const p = fxReader(l);
      return l.tipo === 'particulas'
        ? SHAPES[p.s('forma')].name.toLowerCase()
        : l.tipo === 'skin'
          ? PATTERNS[p.s('padrao')].name.toLowerCase()
          : l.tipo === 'objeto'
            ? SOLIDS[p.s('modelo')].name.toLowerCase()
            : FX_KINDS[l.tipo].name.toLowerCase();
    })
    .filter((x, i, a) => a.indexOf(x) === i)
    .join(', ');
