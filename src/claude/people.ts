/** Temas "pessoas" e "tecido" do guia. */
export const PESSOAS = `# Pessoas

person(nome, opções) monta gente completa: corpo com esqueleto, pele, olhos, dentes, cílios, sobrancelha, cabelo fio a fio, barba e roupas simuladas sobre o corpo. Frente para +Z, pés no chão, medidas reais.

Corpo: gender 'female'|'male'|0..1 · age (anos) · height (m) · muscle, weight 0..1 (0.5 = médio) · proportions 0..1 · race 'caucasian'|'asian'|'african' ou mistura {caucasian:0.5, african:0.5} · shape {nome: valor} ajusta traços (lista em humanShapes())
Rosto: expression smile grin frown open pout blink wide squint browsUp browsDown angry sad surprise disgust wink, ou mistura { smile: 0.6, browsUp: 0.3 } · look [graus para a direita, graus para cima] é o olhar
Pose: pose 'stand' 'contrapposto' 'sit' 'walk' 'hero' 'wave' 'a' 't', ou {dir:{osso:[x,y,z]}, rot:{osso:[x,y,z]}, twist:{osso:graus}, curl}. dir aponta o osso para uma direção; rot soma graus; twist gira o osso no próprio eixo (positivo vira o dorso da mão para a frente, igual nos dois lados); curl 0..1 fecha os dedos (número, ou {L,R}). Parta de uma pronta: pose: { ...POSES.stand, dir: { ...POSES.stand.dir, forearm_R: [-0.1, 0.4, 1] } }
Ossos: hips spine chest neck head · clavicle upperarm forearm hand thigh shin foot, cada um com _L (lado esquerdo da pessoa, +X) e _R
skin '#cor' ou {color, freckles, flush, oil, pores} · eyes nome ou cor · lips cor do batom · brows false ou cor · beard 'stubble'|'short'|'full'|{length,color}
hair nome ou {style, color, tip, length, density, part, volume, wave, fringe}: buzz short side bob long wavy curly afro ponytail bun bald · cores black darkbrown brown lightbrown blond platinum auburn red gray white ou hex
clothes lista de nomes ou {kind, color, color2, mat, length, fit, sleeve, neck}: tshirt tank longsleeve sweater turtleneck polo shirt dress · trousers jeans shorts leggings joggers · skirt longskirt · sneakers boots shoes. fit 0 justa, 0.5 reta, 1 larga; neck crew v scoop turtle collar; sleeve 0 regata, 0.5 curta, 1.95 longa; mat troca o tecido
at, rotate posicionam a pessoa inteira.

Devolve { group, parts, joints, height, human, solid }. parts.skin, .hair, .tshirt, .jeans… são as peças. joints.hand_R, .head, .foot_L… são pontos [x,y,z] já na pose: use para pôr algo na mão ou sentar no lugar certo. solid é o corpo vestido como malha única, para apoiar outro pano ou chapéu.

\`\`\`js
const p = person('Rui', {
  gender: 'male', age: 41, height: 1.79, muscle: 0.55, race: { caucasian: 0.6, african: 0.4 },
  skin: { color: '#a9765a', flush: 0.4 }, eyes: 'hazel', hair: { style: 'short', color: 'darkbrown' }, beard: 'short',
  expression: { smile: 0.45 }, look: [6, 0],
  pose: { ...POSES.stand, dir: { ...POSES.stand.dir, upperarm_R: [-0.18, -0.95, 0.2], forearm_R: [0.12, 0.25, 1], hand_R: [0.1, 0.1, 1] }, curl: { L: 0.35, R: 0.75 } },
  clothes: [{ kind: 'sweater', color: '#4b5a3c' }, { kind: 'jeans', color: '#27354a' }, { kind: 'boots', color: '#5b3a22' }],
});
// caneca na mão: a posição vem da articulação do punho
const m = p.joints.hand_R;
add('Caneca', lathe([[0, 0], [0.037, 0], [0.039, 0.003], [0.039, 0.09]], { thickness: 0.004, segments: 72 }), mat('enamel', { color: '#d8d3c4' }), { at: [m[0] + 0.02, m[1] - 0.02, m[2] + 0.1] });
camera({ az: 18, el: 4, fov: 26, target: [0, 1.32, 0], dist: 2.6 });
scene({ light: 'janela' });
\`\`\`

O que dá vida: idade e traços próprios (nunca tudo em 0.5), peso numa perna só, cabeça girada para um lado e olhar para outro, expressão leve, roupa com cor e caimento de gente de verdade. Confira rosto e mãos de perto com ver antes de terminar.

## Só as malhas
human(opções) devolve { skin, eyes, teeth, tongue, joints, height, tights, skirt(…) } para vestir por conta própria. O corpo vem com um macacão liso (grupo 'suit'); em menores de 18 ele é sempre mantido. skin traz as máscaras scalp, brow, beard, lip, cheek, nail e as medidas arm (0 ombro, 1 cotovelo, 2 punho), leg (0 virilha, 1 joelho, 2 tornozelo), torso, e rx ry rz, a posição de antes da pose: recorte roupa por elas com .clip((v) => …v.attr('arm')…).
groom(pontos, { collide, lock: (s) => ({ len, comb:[x,y,z], lift, fall }), segments, width, wave, waveLen, curl, curlLen, clump, frizz, volume, seed }) penteia fios sobre qualquer corpo: comb é a direção na raiz, lift 0 deitado e 1 em pé, fall o peso. eyeball(centro, raio, direção) faz um olho com córnea para personagens de sdf; pinte com mat('eye').`;

export const TECIDO = `# Tecido

malha.cloth({...}) solta a malha como um pano: cai, dobra, apoia nos objetos e para. Vale para toalha, cortina, coberta, roupa, bandeira, almofada, saco. Devolve a malha já parada.

collide malha fechada ou lista delas · pin (v) => bool prende pontos · time segundos (1 a 2.5) · stiff 0 seda, 0.3 algodão, 0.7 lona, 1 couro · ease 1.08 sobra pano e franze, 0.96 estica (número ou (v) => número) · pressure infla (almofada 40 a 90) · friction 0..1 · gap folga até o corpo · floor altura do chão, ou false · gravity · self não atravessa a si mesmo · subdiv divisões no fim

Receita: 1. grade com quadrados iguais de 6 a 12 mm: plane(l, a, { seg }) ou uma forma aberta. 2. comece logo acima do apoio, sem encostar. 3. cloth. 4. .solidify(0.001) no fim, nunca antes. O que colide precisa ser fechado e sem peças soltas por dentro.

\`\`\`js
// toalha de linho numa mesa redonda, com bainha e estampa que segue o pano
const mesa = lathe([[0, 0], [0.17, 0.004], [0.18, 0.012], [0.05, 0.03], [0.028, 0.08], [0.024, 0.6], [0.03, 0.66], [0.12, 0.7], [0.36, 0.705], [0.362, 0.712], [0.36, 0.72], [0, 0.72]], { segments: 96 });
const pano = plane(1.1, 1.1, { seg: 110 }).rotate(0, 20, 0).move(0, 0.735, 0).cloth({ collide: mesa, stiff: 0.25, time: 1.8 }).solidify(0.0011);
add('Mesa', mesa, mat('wood', { color: '#6f4a2e' }));
add('Toalha', pano, mat('fabric', { color: '#d9d2bf', color2: '#cbc2aa', size: 0.0016, coords: 'st' }).glsl(\`
  vec2 q = abs(ST) ; float d = 0.55 - max(q.x, q.y);
  s.color = mix(s.color, $fio, line(d - 0.05, 0.004) + line(d - 0.062, 0.0015));
  s.height += 0.0006 * smoothstep(0.013, 0.012, d) - 0.0004 * line(d - 0.0125, 0.0007);
\`, { fio: '#7d2b25' }, { coords: 'st' }));
// almofada: caixa fina inflada por pressão
const alm = box(0.42, 0.05, 0.42, { seg: [42, 3, 42], round: 0.012 }).cloth({ pressure: 60, gravity: 0, floor: false, stiff: 0.4, time: 1 });
add('Almofada', alm, mat('knit', { color: '#8d9a78' }), { at: [0.72, 0.09, 0.1] });
camera({ az: 25, el: 16 });
\`\`\`

## Costurar sobre um corpo
.clip((v) => valor) fica com a parte onde o valor é positivo, com a borda exata na curva: decote, barra, cava.
.region((v) => valor, 'nome') separa a mesma área como grupo de material, com aresta na divisa.
.extend({ to: (v, t) => [x,y,z], steps }) prolonga a borda aberta: gola, punho, aba, babado.
.displace((v) => folga) afasta do corpo antes de simular; a máscara vem de v.attr(nome).
Roupa pronta: person(nome, { clothes }) (guia "pessoas"). Para uma capa ou cachecol, simule contra p.solid.

## Textura de pano
fabric (trama), denim, knit, canvas, leather. size é o passo do fio em metros. Em pano que dobrou, use coords:'st' para a trama acompanhar o tecido em vez do espaço. Em .glsl, fine(tamanho) vale 1 quando o detalhe cabe na textura e 0 quando viraria chuvisco, e line(distância, meiaLargura) desenha linha lisa: use os dois em costuras e listras finas.`;
