/** Conjuntos prontos: clarão, bala, luz e todos os sons de manuseio de uma arma, já ligados aos sinais das animações dela. */
import { type Effect } from '../fx/engine.ts';
import { effectOf } from '../fx/presets.ts';
import { type Sound } from '../sound/engine.ts';
import { soundOf } from '../sound/presets.ts';
import type { Clip } from './anim.ts';
import { nearest, plain } from './ctl.ts';

export interface Kit {
  id: string;
  nome: string;
  nota: string;
  /** efeitos do disparo: nome e modelo */ fx: [string, any][];
  /** som do disparo */ som: any;
  /** jeito da mecânica, para os sons de manuseio */ arma: string;
  /** estojo que cai: comprimento em mm e material */ estojo: [number, string];
}
const K = (
  id: string,
  nome: string,
  nota: string,
  tiro: any,
  bala: any,
  som: any,
  arma: string,
  estojo: [number, string],
  more: [string, any][] = [],
): Kit => ({
  id,
  nome,
  nota,
  fx: [['Clarão do tiro', tiro], ...(bala ? ([['Bala', bala]] as [string, any][]) : []), ...more],
  som,
  arma,
  estojo,
});
export const KITS: Kit[] = [
  K('ak47', 'Fuzil 7,62×39', 'sem quebra-chamas', 'tiro_ak47', 'bala', 'ak47', 'ak', [39, 'aco']),
  K('m4a1', 'Carabina 5,56×45', 'quebra-chamas de fendas', 'tiro_m4', 'bala', 'm4a1', 'ar', [45, 'latao']),
  K('scarl', 'Fuzil 5,56×45', 'cadência baixa', 'tiro_m4', 'bala', 'scarl', 'ar', [45, 'latao']),
  K('parafal', 'Fuzil 7,62×51', 'pancada pesada', { modelo: 'tiro_m4', tamanho: 1.25 }, 'bala', 'parafal', 'ar', [51, 'latao']),
  K(
    'm249',
    'Metralhadora 5,56×45',
    'cinta, cadência alta',
    { modelo: 'tiro_m4', tamanho: 1.15 },
    'bala',
    { modelo: 'm4a1', cano: 465, acao: 'metralhadora' },
    'ak',
    [45, 'latao'],
  ),
  K(
    'm60',
    'Metralhadora 7,62×51',
    'cinta, pancada pesada',
    { modelo: 'tiro_m4', tamanho: 1.4 },
    'bala',
    { modelo: 'parafal', cano: 560, acao: 'metralhadora', cadencia: 550 },
    'ak',
    [51, 'latao'],
  ),
  K('pkm', 'Metralhadora 7,62×54', 'cinta, cano longo', { modelo: 'tiro_ak47', tamanho: 1.15 }, 'bala', { modelo: 'pkm', tiros: 1 }, 'ak', [
    54,
    'aco',
  ]),
  K('awm', 'Fuzil de precisão .338', 'ferrolho', 'tiro_sniper', 'bala', 'awm', 'ferrolho', [70, 'latao']),
  K('mp5', 'Submetralhadora 9 mm', 'automática, seca', { modelo: 'tiro_pistola', tamanho: 0.9 }, 'bala', 'mp5', 'submetralhadora', [
    19,
    'latao',
  ]),
  K('ump45', 'Submetralhadora .45', 'automática, grave', { modelo: 'tiro_pistola', tamanho: 1.1 }, 'bala', 'ump45', 'submetralhadora', [
    23,
    'latao',
  ]),
  K('glock17', 'Pistola 9 mm', 'estalo curto', 'tiro_pistola', 'bala', 'glock17', 'pistola', [19, 'latao']),
  K('deagle', 'Pistola pesada', '.50 AE', { modelo: 'tiro_pistola', tamanho: 1.6 }, 'bala', 'deagle', 'pistola', [33, 'latao']),
  K('escopeta', 'Escopeta calibre 12', 'chumbo e muita fumaça', 'tiro_escopeta', '', 'calibre12', 'escopeta', [70, 'plastico']),
  K('puma', 'Rifle de alavanca', '.357 em cano longo', { modelo: 'tiro_pistola', tamanho: 1.3 }, 'bala', 'puma', 'escopeta', [33, 'latao']),
  K('supressor', 'Com supressor', 'quase sem clarão, só gás e mecânica', 'tiro_supressor', '', 'm4a1sup', 'ar', [45, 'latao']),
  K(
    'cristal',
    'Cristal',
    'skin de cristal: clarão violeta, lascas e energia',
    'tiro_cristal',
    'bala_cristal',
    'tiro_cristal',
    'ak',
    [39, 'latao'],
    [['Cristais acendem', 'disparo_na_skin']],
  ),
  K('dragao', 'Dragão', 'cospe fogo a cada tiro', 'tiro_dragao', '', { modelo: 'ak47', graves: 3 }, 'ak', [39, 'latao']),
  K('plasma', 'Plasma', 'arma de ficção, sem cápsula', 'tiro_plasma', { modelo: 'bala_cristal', tinta: '#2f95ff' }, 'tiro_plasma', 'ar', [
    0,
    'latao',
  ]),
];
/** sinal da animação → movimento da mecânica */
const MOVES: [string, string, number, string[]][] = [
  ['Retém', 'trava', 0.3, ['retem', 'aperta o retem', 'trava_solta', 'coronha_solta', 'bipe_trava', 'clique']],
  ['Carregador sai', 'sai', 0.42, ['carregador_solta', 'carregador sai', 'carregador cai', 'peca_solta', 'caixa_abre', 'tampa_abre']],
  [
    'Carregador encaixa',
    'encaixa',
    0.5,
    ['carregador_trava', 'carregador_encaixa', 'carregador entra', 'coronha_trava', 'peca_encaixa', 'caixa_fecha', 'tampa_fecha'],
  ],
  ['Ferrolho abre', 'abre', 0.45, ['ferrolho_abre']],
  ['Ferrolho fecha', 'fecha', 0.6, ['ferrolho_fecha']],
  ['Cartucho entra', 'cartucho', 0.42, ['cartucho_entra']],
  ['Abre a ação', 'bomba_tras', 0.55, ['bomba_tras', 'alavanca_abre']],
  ['Fecha a ação', 'bomba_frente', 0.6, ['bomba_frente', 'alavanca_fecha']],
  ['Cão', 'martelo', 0.35, ['cao']],
  ['Seletor', 'seletor', 0.32, ['seletor']],
];
export const kitOf = (id: string): Kit => {
  const k = KITS.find((q) => q.id === id) ?? KITS.find((q) => plain(q.nome) === plain(id) || plain(q.id) === plain(id));
  if (!k)
    throw new Error(
      `O conjunto "${id}" não existe.${nearest(
        id,
        KITS.map((q) => q.id),
      )}`,
    );
  return k;
};
/** monta o conjunto para este modelo: só entram os sons dos sinais que as animações dele têm */
export function castKit(id: string, o: { clips: Clip[]; has: (name: string) => boolean }): { efeitos: Effect[]; sons: Sound[] } {
  const k = kitOf(id),
    cues = [...new Set(o.clips.flatMap((c) => (c.cues ?? []).map((q) => q[1])))],
    // o modelo que já joga a própria cápsula na animação não ganha outra
    own = o.clips.some((c) =>
      Object.entries(c.tracks).some(([n, L]) => /capsula|estojo|cartucho/.test(plain(n)) && L.some((q) => q.show === false)),
    ),
    efeitos = k.fx.map(([nome, m]) => effectOf(nome, m, undefined, o.has)),
    sons: Sound[] = [{ ...soundOf('Disparo', k.som), quando: ['tiro'] }];
  if (k.estojo[0]) {
    if (!own)
      efeitos.push(
        effectOf(
          'Cápsula',
          k.arma === 'escopeta' && k.estojo[1] === 'plastico' ? 'cartucho' : k.estojo[0] < 34 ? 'capsula_pistola' : 'capsula',
          undefined,
          o.has,
        ),
      );
    sons.push(
      soundOf('Cápsula no chão', {
        fonte: 'capsula',
        comprimento: k.estojo[0],
        material: k.estojo[1],
        atraso: 0.52,
        volume: 0.2,
        variacoes: 4,
        quando: ['capsula'],
      }),
    );
  }
  for (const [nome, acao, volume, L] of MOVES) {
    const mine = cues.filter((c) => L.some((q) => plain(q) === plain(c)));
    if (mine.length) sons.push(soundOf(nome, { fonte: 'recarga', arma: k.arma, acao, distancia: 0.7, volume, variacoes: 3, quando: mine }));
  }
  return { efeitos, sons };
}
