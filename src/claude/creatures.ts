/** Tema "criaturas" do guia: monstros humanoides. */
export const CRIATURAS = `# Criaturas humanoides

creature(nome, opções) monta um monstro de duas pernas inteiro: corpo, pele pintada, olhos, dentes, língua, chifres, presas, garras, asas, cauda, pelo, roupa e, com rig(), esqueleto e movimentos. Frente para +Z, pés no chão, medidas reais em metros.

species é o ponto de partida: oni orc goblin troll demon werewolf minotaur lizardman zombie alien golem. Tudo o que você escrever muda em cima da ficha da espécie, campo a campo; sem species, parte de um corpo humano adulto.

\`\`\`js
const c = creature('Oni de gelo', {
  species: 'oni', height: 2.4, hunch: 0.25,
  skin: { color: '#4f7f9c', veins: 0.6 },
  eyes: { color: '#bff2ff', glow: 3, pupil: 'none' },
  horns: { kind: 'demon', size: 1.3, broken: 0.45, color: '#2b3540', tip: '#9fd6e8' },
  spikes: { where: ['shoulders', 'back'], size: 0.8, color: '#2b3540', tip: '#9fd6e8' },
  clothes: [{ kind: 'loincloth', color: '#23303a', length: 1.2 }],
});
c.rig('Esqueleto', { motions: BEAST_MOVES });
camera({ az: 24, el: 4, fov: 28, target: [0, c.height * 0.55, 0], dist: c.height * 2.2 });
scene({ light: 'grafite' });
\`\`\`

## Corpo
height (m) · muscle, weight 0..1 · age (18 para cima) · gender · hunch 0 ereto a 1 corcunda · arms 0..1 quanto os braços abrem · legs 'human' | 'beast' (na ponta do pé) | 'hoof' (casco)
size: tamanho de cada parte, 1 = humano; número ou { long, thick }: head neck shoulders chest belly hips upperarm forearm hand fingers thigh shin foot, e os atalhos arms legs torso
pose, shape, expression e look são os de person() (guia "pessoas"); clothes: loincloth (tanga: { length, color, color2 }) e as roupas de person(); [] = sem roupa. O corpo é sempre liso, sem anatomia íntima.

## Rosto (face)
snout 0 humano, 1 macaco, 2 a 3 lobo e lagarto · snoutWide, snoutTall, snoutDrop · mouth 0..1 boca rasgada · brow, cheek, jaw 0..1 · underbite 0..1 queixo para a frente · ears 0 humana, 1 elfo, 3 goblin (earUp, earBack em graus) · eyes tamanho até 1.45 · tilt graus · apart 0..1 olhos para os lados · skull -1 baixo como bicho a 1 enorme · crest, slope 0..1 · wrinkles 0..2 (fora de face)

## Peças
horns oni demon bull ram goat spear (um no meio) stub antler, ou { kind, size, thick, curl, rings, at:[x,y,z], tilt, broken 0..1, color, tip }
tusks tamanho ou { size, thick, upper, out, color } · teeth 'sharp' | 'human' · claws tamanho ou { size, hands, feet, color, tip }
ears wolf cat bat bull goat, ou { kind, size, droop } · tail demon lizard wolf ox stub, ou { kind, size, thick, lift }
wings true, tamanho ou { size, open, ragged, color, dark } · spikes tamanho ou { where: ['back','shoulders','arms','head','tail'], size, color, tip }
fur { zones: { mane: 0.09, back: 0.05 }, color, tip, density, width }: comprimento em metros por região (mane scalp face cheeks chest back shoulders arms loin legs tail) · hair penteado de person() ou { style, color }
rocks true ou { color, glow, power, rough, moss }: corpo de pedras encaixadas com luz nas juntas (golem). false tira qualquer peça da espécie.

## Pele e olhos
skin '#cor' ou { kind, color, belly, dark, … }: kind hide (couro) scales fur (pelo curto) human stone, ou uma camada de material. Trocando só color, a barriga e as manchas acompanham. Os outros controles são os da camada: monster (warts wrinkle veins spots wet), reptile (size), fur.
muzzle cor do focinho · nose ponta molhada · ear dentro da orelha · cracks '#cor' ou { glow, power, amount, size } rachaduras acesas · rot 0..1 carne podre · paint claw mask jaw half stripes, ou { pattern, color }
eyes '#cor' ou { color, glow 0..6, pupil round|slit|goat|none, white, iris, extra: quantos olhos a mais, ou o lugar de cada um [[x, y]] no rosto }

## O que devolve
{ group, parts, joints, height, human, solid, place, rig }. parts tem skin eyes teeth tongue horns tusks claws ears wings fur loincloth belt… (só as que existem): parts.horns.mat = mat('gold') troca a pintura. joints.hand_R, .head… são pontos na pose.
place([x, y, z]) leva um ponto do rosto de referência para a cabeça pronta, em distâncias de olho a partir do meio dos olhos: [1,0,0] é o olho esquerdo, y -2 a ponta do nariz, -3.4 a boca, 3 o alto da testa, z para a frente. É assim que brinco, máscara e coroa acertam o lugar em qualquer cabeça.
rig(nome, { motions }) cria os ossos (com mandíbula, cauda e asas quando existem), prende tudo e grava os movimentos: Respirar pesado, Andar pesado, Investida, Rugir, Golpe de garra, Pancada no chão, Morder, Levar golpe, Cair e, com asas, Bater asas. BEAST_MOVES é a lista sem o voo; os de gente (Parado, Andar, Correr…) também servem. Cauda e asas balançam sozinhas em todos.

\`\`\`js
const c = creature('Guardião do pântano', {
  height: 2.1, muscle: 0.9, weight: 0.55, hunch: 0.35,
  size: { head: 1.1, neck: { long: 0.7, thick: 1.3 }, shoulders: { long: 1.15, thick: 1.1 }, arms: { long: 1.15, thick: 1.2 }, hand: 1.3, legs: { long: 0.92 } },
  face: { snout: 1.1, mouth: 0.5, brow: 0.8, jaw: 0.6, underbite: 0.4, ears: 1.2, tilt: 6, skull: -0.3 },
  skin: { kind: 'scales', color: '#3f5a52', belly: '#b3a888', dark: '#14211f', size: 0.012, paint: { pattern: 'mask', color: '#d9d0b8' } },
  eyes: { color: '#e8c02a', pupil: 'slit', extra: 2 },
  tusks: 0.7, teeth: 'sharp', claws: 0.8, tail: { kind: 'lizard', size: 0.8 },
  clothes: [{ kind: 'loincloth', color: '#3a2c20' }],
});
// peça feita à mão, no lugar certo desta cabeça e presa ao osso dela
add('Argola do nariz', torus(0.026, 0.0035), mat('gold'), { at: c.place([0, -2.5, 1.5]) });
const r = c.rig('Esqueleto', { motions: ['Respirar pesado', 'Andar pesado', 'Rugir'] });
r.hold('head', 'Argola do nariz');
scene({ light: 'nublado' });
\`\`\`

## Controles na tela
creature('Monstro', creatureControls('oni')) põe na aba Receita todos os controles (espécie, corpo, rosto, peças, pele, olhos, roupa) para a pessoa montar o dela sem pedir. creatureControls('orc', { pick: false, height: 2.3 }) trava a espécie e muda o ponto de partida. As receitas prontas estão em Modelos, categoria Criaturas.

## Peças soltas
beast.horn({ kind, size }) tusk claw hoof spike ear wing fan spade membrane taper grow fazem a malha de cada peça com a raiz na origem, para bicho de outro corpo (sdf, quatro patas) ou armadura. Pinte com mat('keratin') (chifre, garra), 'monster', 'reptile', 'wingskin', 'cracks', 'rot'. facet(pontos, { cuts, rough }) lasca uma pedra em volta dos pontos.

\`\`\`js
add('Troféu', beast.horn({ kind: 'ram', size: 1.6 }), mat('keratin', { color: '#8a7355', tip: '#1d1611' }), { at: [0, 0.27, 0] });
add('Pedra', facet([[-0.2, 0, -0.2], [0.2, 0, -0.2], [0.2, 0, 0.2], [-0.2, 0, 0.2], [0, 0.3, 0]], { cuts: 24, rough: 0.5 }), mat('rock'));
\`\`\`

## Para ficar com cara de monstro de verdade
Silhueta primeiro: exagere uma ou duas partes (ombros, mãos, cabeça baixa entre os ombros) e deixe o resto quieto. Dê um motivo ao corpo: quem bate tem antebraço e mão grandes, quem corre tem perna de bicho, quem se arrasta é corcunda. Cores com uma família só e um ponto de contraste (olho, chifre, rachadura). Quebre a simetria: um chifre partido, pintura de um lado, cicatriz. Dragão, aranha e bicho de quatro patas: sdf (guia "sdf") com as peças de beast.`;
