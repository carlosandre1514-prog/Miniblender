/**
 * Painel de montar monstro: põe na tela os controles de espécie, corpo, rosto, peças e pele, e devolve a ficha para creature().
 * Os controles começam na ficha da espécie, então trocar de espécie muda o ponto de partida e guarda o que a pessoa já mexeu.
 */
import type { Size, Sizes } from '../kernel/creature.ts';
import type { Run } from './api.ts';
import { type CreatureOpts, kin, over } from './creature.ts';
import { SPECIES } from './species.ts';

/** nome na tela de cada escolha */
export const SPECIES_NAMES: Record<string, string> = {
  oni: 'Oni',
  orc: 'Orc',
  goblin: 'Goblin',
  troll: 'Troll',
  demon: 'Demônio',
  werewolf: 'Lobisomem',
  minotaur: 'Minotauro',
  lizardman: 'Homem-lagarto',
  zombie: 'Zumbi',
  alien: 'Alien',
  golem: 'Golem de pedra',
};
const HORNS: Record<string, string> = {
    '': 'Sem chifre',
    oni: 'De oni',
    demon: 'De demônio',
    bull: 'De touro',
    ram: 'De carneiro',
    goat: 'De bode',
    spear: 'Um só, no meio',
    stub: 'Curtos',
    antler: 'Galhada',
  },
  TAILS: Record<string, string> = {
    '': 'Sem cauda',
    demon: 'De demônio',
    lizard: 'De lagarto',
    wolf: 'De lobo',
    ox: 'De touro',
    stub: 'Curta',
  },
  LEGS: Record<string, string> = { human: 'De gente', beast: 'De bicho', hoof: 'Com casco' },
  EARS: Record<string, string> = {
    '': 'As do rosto',
    wolf: 'De lobo',
    cat: 'De gato',
    bat: 'De morcego',
    bull: 'De touro',
    goat: 'De bode',
  },
  SKINS: Record<string, string> = { hide: 'Couro', scales: 'Escamas', fur: 'Pelo curto', human: 'Humana', stone: 'Pedra' },
  PAINTS: Record<string, string> = {
    '': 'Sem pintura',
    claw: 'Garra',
    mask: 'Máscara',
    jaw: 'Queixo',
    half: 'Metade do rosto',
    stripes: 'Listras',
  },
  PUPILS: Record<string, string> = { round: 'Redonda', slit: 'Fenda', goat: 'Deitada', none: 'Sem pupila' },
  CLOTHES: Record<string, string> = { '': 'Sem roupa', loincloth: 'Tanga', jeans: 'Calça jeans', trousers: 'Calça', shorts: 'Bermuda' };

/** multiplica o tamanho de uma parte; long = só o comprimento */
const times = (s: Size | undefined, k: number, long = false): Size | undefined => {
    if (k === 1) return s;
    if (long) {
      const o = typeof s === 'number' ? { long: s, thick: s } : { ...s };
      return { ...o, long: (o.long ?? 1) * k };
    }
    if (s === undefined || typeof s === 'number') return (s ?? 1) * k;
    // número por eixo: os que faltam valem 1
    const o: any = { long: 1, thick: 1, ...s };
    for (const a in o) o[a] *= k;
    return o;
  },
  kindOf = (v: any): string => (typeof v === 'string' ? v : (v?.kind ?? ''));

/** monta os controles; pick: deixa trocar de espécie. more = o que muda na ficha antes de virar controle */
export function controls(run: Run, species = 'oni', o: { pick?: boolean } & CreatureOpts = {}): CreatureOpts {
  const { pick = true, ...more } = o;
  let sec = 'Monstro';
  const num = (n: string, v: number, min: number, max: number, label: string): number =>
      run.param(n, +v.toFixed(3), { min, max, step: 0.01, label, section: sec }),
    hex = (n: string, v: string, label: string): string => run.param(n, v, { label, section: sec }),
    one = (n: string, v: string, T: Record<string, string>, label: string): string => {
      const s = run.param(n, T[v] ?? Object.values(T)[0], { options: Object.values(T), label, section: sec });
      return Object.keys(T).find((k) => T[k] === s) ?? v;
    };
  if (!SPECIES[species]) throw new Error(`controles: a espécie "${species}" não existe. Use: ${Object.keys(SPECIES).join(', ')}.`);
  const sp = pick ? one('especie', species, SPECIES_NAMES, 'Espécie') : species,
    q: CreatureOpts = over(SPECIES[sp], more),
    face = q.face ?? {},
    size: Sizes = { ...q.size },
    look: Record<string, any> = typeof q.skin === 'string' ? { color: q.skin } : { ...q.skin },
    eye: Record<string, any> = typeof q.eyes === 'string' ? { color: q.eyes } : { ...q.eyes },
    stone = !!q.rocks,
    amount = (v: any, key = 'size'): number =>
      v === undefined || v === false ? 0 : v === true ? 1 : typeof v === 'number' ? v : typeof v === 'string' ? 1 : (v[key] ?? 1),
    asCard = (v: any): Record<string, any> => (v && typeof v === 'object' ? v : {});

  sec = 'Corpo';
  const r: CreatureOpts = {
    ...q,
    height: num('altura', q.height ?? 1.8, 0.8, 3.6, 'Altura (m)'),
    muscle: num('musculos', q.muscle ?? 0.7, 0, 1, 'Músculos'),
    weight: num('peso', q.weight ?? 0.5, 0, 1, 'Peso'),
    hunch: num('corcunda', q.hunch ?? 0, 0, 1, 'Corcunda'),
  };
  size.head = times(size.head, num('cabeca', 1, 0.6, 1.7, 'Cabeça'));
  size.neck = times(size.neck, num('pescoco', 1, 0.6, 1.8, 'Pescoço'), true);
  size.shoulders = times(size.shoulders, num('ombros', 1, 0.8, 1.35, 'Ombros'), true);
  const arm = num('bracos', 1, 0.75, 1.45, 'Comprimento dos braços');
  size.upperarm = times(size.upperarm, arm, true);
  size.forearm = times(size.forearm, arm, true);
  size.hand = times(size.hand, num('maos', 1, 0.7, 1.7, 'Mãos'));
  size.belly = times(size.belly, num('barriga', 1, 0.75, 1.5, 'Barriga'));
  const leg = num('pernas_tam', 1, 0.75, 1.35, 'Comprimento das pernas');
  size.thigh = times(size.thigh, leg, true);
  size.shin = times(size.shin, leg, true);
  r.legs = one('pernas', q.legs ?? 'human', LEGS, 'Pernas') as CreatureOpts['legs'];
  r.size = size;

  sec = 'Rosto';
  r.face = { ...face };
  if (!stone) {
    r.face.snout = num('focinho', face.snout ?? 0, 0, 3.6, 'Focinho');
    r.face.snoutWide = num('focinho_largo', face.snoutWide ?? 1, 0.6, 1.6, 'Largura do focinho');
    r.face.mouth = num('boca', face.mouth ?? 0, 0, 1, 'Boca rasgada');
    r.face.jaw = num('mandibula', face.jaw ?? 0, 0, 1, 'Mandíbula');
    r.face.underbite = num('queixo', face.underbite ?? 0, 0, 1, 'Queixo para a frente');
    r.face.brow = num('testa', face.brow ?? 0, 0, 1.2, 'Sobrancelha saltada');
    r.face.cheek = num('macas', face.cheek ?? 0, 0, 1, 'Maçãs do rosto');
    r.face.eyes = num('olho_tam', face.eyes ?? 1, 0.6, 1.45, 'Tamanho dos olhos');
    r.face.tilt = num('olho_inclina', face.tilt ?? 0, -15, 25, 'Inclinação dos olhos');
    r.face.skull = num('cranio', face.skull ?? 0, -1, 1, 'Crânio');
    r.wrinkles = num('rugas', q.wrinkles ?? 1, 0, 2, 'Rugas');
    const ear = one('orelhas', kindOf(q.ears), EARS, 'Orelhas'),
      z = num('orelha_tam', ear ? (asCard(q.ears).size ?? 1) : (face.ears ?? 0), 0, 3.4, 'Tamanho das orelhas');
    r.ears = ear ? { ...asCard(q.ears), kind: ear as any, size: Math.max(0.4, z) } : false;
    r.face.ears = ear ? 0 : z;
  }

  sec = 'Peças';
  const hk = one('chifres', kindOf(q.horns), HORNS, 'Chifres'),
    hs = num('chifre_tam', amount(q.horns) || 1, 0.4, 2.4, 'Tamanho dos chifres'),
    hc = hex('chifre_cor', asCard(q.horns).color ?? '#4b3d31', 'Cor dos chifres');
  r.horns = hk ? { ...asCard(q.horns), kind: hk as any, size: hs, color: hc } : false;
  if (!stone) {
    const tk = num('presas', amount(q.tusks), 0, 2, 'Presas');
    r.tusks = tk ? { ...asCard(q.tusks), size: tk } : false;
    r.teeth = run.param('dentes', q.teeth === 'sharp', { label: 'Dentes afiados', section: sec }) ? 'sharp' : 'human';
    const ck = num('garras', amount(q.claws), 0, 2, 'Garras');
    r.claws = ck ? { ...asCard(q.claws), size: ck } : false;
    const tl = one('cauda', kindOf(q.tail), TAILS, 'Cauda');
    r.tail = tl ? { ...asCard(q.tail), kind: tl as any, size: num('cauda_tam', amount(q.tail) || 1, 0.4, 1.7, 'Tamanho da cauda') } : false;
    const wk = num('asas', amount(q.wings), 0, 1.7, 'Asas');
    r.wings = wk > 0.05 ? { ...asCard(q.wings), size: Math.max(0.35, wk) } : false;
    const pk = num('espinhos', amount(q.spikes), 0, 1.8, 'Espinhos');
    r.spikes = pk ? { where: ['back', 'shoulders'], ...asCard(q.spikes), size: pk } : false;
    const f = q.fur || null,
      fk = num('pelo', f ? 1 : 0, 0, 2, 'Pelo comprido'),
      zones = f?.zones ?? { mane: 0.09, back: 0.06, shoulders: 0.045, arms: 0.04, loin: 0.045, legs: 0.045 };
    r.fur = fk
      ? {
          ...f,
          color: hex('pelo_cor', f?.color ?? '#2c241d', 'Cor do pelo'),
          zones: Object.fromEntries(Object.entries(zones).map(([k, v]) => [k, v * fk])),
        }
      : false;
    if (fk && f?.tip) (r.fur as any).tip = f.tip;
  }

  sec = 'Pele e cores';
  if (stone) {
    const k = asCard(q.rocks);
    r.rocks = {
      ...k,
      color: hex('cor', k.color ?? '#6e675c', 'Cor da pedra'),
      glow: hex('luz', k.glow || '#ff7a1e', 'Cor da luz'),
      power: num('luz_forca', k.power ?? 2.4, 0, 8, 'Força da luz'),
      rough: num('lascas', k.rough ?? 0.5, 0, 1, 'Lascas'),
      moss: num('musgo', k.moss ?? 0.25, 0, 1, 'Musgo'),
    };
    r.eyes = {
      ...eye,
      color: hex('olho_cor', eye.color ?? '#6fe0ff', 'Cor dos olhos'),
      glow: num('olho_luz', eye.glow ?? 4, 0, 8, 'Brilho dos olhos'),
    };
    return r;
  }
  const kind = one('pele', look.kind ?? 'hide', SKINS, 'Tipo de pele'),
    same = kind === (look.kind ?? 'hide'),
    base: Record<string, any> = same ? look : { nose: look.nose, muzzle: look.muzzle, ear: look.ear, cracks: look.cracks, rot: look.rot },
    skin: Record<string, any> = { ...base, kind, color: hex('cor', look.color ?? '#7d7466', 'Cor') };
  // enquanto a pessoa não mexe nelas, a barriga e as manchas acompanham a cor
  const c0 = look.color ?? '#7d7466',
    near = (c: string) => (skin.color === c0 ? c : kin(c0, skin.color, c));
  if (kind === 'hide' || kind === 'scales') skin.belly = hex('barriga_cor', near(look.belly ?? look.muzzle ?? '#a39a86'), 'Cor da barriga');
  if (kind !== 'human' && kind !== 'stone') skin.dark = hex('escuro', near(look.dark ?? '#2a251f'), 'Cor das manchas');
  if (skin.muzzle) skin.muzzle = near(skin.muzzle);
  const crack = asCard(look.cracks),
    ca = num('rachaduras', look.cracks ? (crack.amount ?? 0.6) : 0, 0, 1, 'Rachaduras acesas'),
    rot = num('podre', look.rot ?? 0, 0, 1, 'Carne podre'),
    pt = one('pintura', kindOf(typeof look.paint === 'string' ? look.paint : { kind: look.paint?.pattern }), PAINTS, 'Pintura');
  skin.cracks = ca
    ? { size: 0.15, power: 5, ...crack, amount: ca, glow: hex('rachadura_cor', crack.glow ?? '#ff5313', 'Cor das rachaduras') }
    : undefined;
  skin.rot = rot || undefined;
  skin.paint = pt ? { pattern: pt, color: hex('pintura_cor', look.paint?.color ?? '#e8e2d2', 'Cor da pintura') } : undefined;
  r.skin = skin;
  const pu = one('pupila', eye.pupil ?? 'round', PUPILS, 'Pupila');
  r.eyes = {
    ...eye,
    color: hex('olho_cor', eye.color ?? '#c98a1e', 'Cor dos olhos'),
    glow: num('olho_luz', eye.glow ?? 0, 0, 6, 'Brilho dos olhos'),
    pupil: pu as any,
    extra: Math.round(num('olhos_mais', typeof eye.extra === 'number' ? eye.extra : 0, 0, 5, 'Olhos a mais')),
  };
  if (pu === 'none') (r.eyes as any).white = r.eyes.color;
  const w0 = (q.clothes ?? ['loincloth'])[0],
    wear = one('roupa', kindOf(w0), CLOTHES, 'Roupa');
  r.clothes = wear
    ? [
        {
          ...asCard(w0),
          kind: wear as any,
          color: hex('roupa_cor', asCard(w0).color ?? (wear === 'jeans' ? '#39414a' : '#4a3324'), 'Cor da roupa'),
        },
      ]
    : [];
  return r;
}
/** movimentos que combinam com monstro; quem tem asas ganha o voo */
export const BEAST_MOVES = [
  'Respirar pesado',
  'Andar pesado',
  'Investida',
  'Rugir',
  'Golpe de garra',
  'Pancada no chão',
  'Morder',
  'Levar golpe',
  'Cair',
];
