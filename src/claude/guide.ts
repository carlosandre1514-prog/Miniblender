/** Manual que o Claude lê para modelar na Forja. Todo bloco de código daqui é executado nos testes. */
import { LAYERS } from '../material/library.ts';
import { LIB_DOC } from '../material/glsl.ts';
import { FX_KINDS, FX_MASTER } from '../fx/engine.ts';
import { FX_PRESETS } from '../fx/presets.ts';
import { RETICLES, SIGHTS, SKINS } from '../doc/sight.ts';

const GERAL = `# Forja Game 3D: como modelar

Você modela escrevendo uma receita em JavaScript. Ela roda isolada (sem rede, sem import) e monta a cena chamando add(nome, forma, material, opções). Rodar de novo refaz tudo: a receita é o modelo.

Unidades: metros e graus. Y para cima, frente para +Z, chão em y = 0. Use medidas reais: textura, chanfro e luz dependem delas.

\`\`\`js
const h = param('altura', 0.45, { min: 0.35, max: 0.8, label: 'Altura' });
const madeira = mat('wood', { color: '#8a5a34', dark: '#4a2a14' }).layer('smudge', { amount: 0.3 });
const latao = mat('brass', { amount: 0.3 });
add('Assento', cylinder(0.17, 0.035, { segments: 96 }).bevel({ width: 0.008, segments: 4, angle: 40 }), madeira, { at: [0, h, 0] });
for (let i = 0; i < 3; i++) {
  const a = (i / 3) * TAU, pe = [Math.sin(a) * 0.15, 0.012, Math.cos(a) * 0.15], topo = [Math.sin(a) * 0.09, h - 0.012, Math.cos(a) * 0.09];
  add('Perna ' + (i + 1), tube([[...pe, 0.011], [...V.mix(pe, topo, 0.5), 0.016], [...topo, 0.013]], { segments: 32, caps: 'round' }), madeira);
  add('Ponteira ' + (i + 1), cylinder(0.0135, 0.02, { segments: 32, bevel: 0.002 }), latao, { at: [pe[0], 0.01, pe[2]] });
}
camera({ az: 30, el: 14, fov: 26 });
scene({ light: 'estudio' });
\`\`\`

## O que faz um modelo parecer real
1. Silhueta e proporção vêm primeiro. Monte os volumes grandes, renderize de frente, de lado e em 3/4, corrija, e só então detalhe.
2. Separe o que é separado no mundo real: cada peça física, um add(). Encaixes têm folga, tampa tem borda, parafuso tem cabeça.
3. Nada tem quina viva. Chanfre tudo: 0,3 a 1 mm em metal, 1 a 4 mm em madeira e plástico, mais em peças macias. É o que faz a luz desenhar a aresta.
4. Detalhe em três escalas: formas grandes, elementos médios (frisos, painéis, alças, costuras, parafusos) e finos (textura, letras, riscos). Se uma área grande ficou lisa e sem função, falta o nível médio.
5. Material nunca é uma cor só. Some camadas: base, variação, desgaste nas arestas, sujeira nas frestas, marcas de uso. Dose baixa costuma ser melhor.
6. Assimetria pequena: gire um pouco, varie tamanhos com rng(), nunca repita idêntico o que na vida real é feito à mão ou cresce.
7. Olhe o render com olhar de crítico e refaça o que estiver fraco. Três ou quatro rodadas de correção valem mais que uma receita longa.

## Peças
add(nome, forma, material?, { at:[x,y,z], rotate:[x,y,z], scale, parent, instances, inst, detail, res, hidden }) devolve a peça.
Peça: .place(x,y,z) .move(dx,dy,dz) .rotate(x,y,z) .size(s) .attach(pai) .hide() .copy(nome,{at}) .bounds() .world() .mesh .mat .remove()
group(nome,{at,rotate}) cria um pai vazio. get(nome), has(nome), all(), remove(nome).
A forma pode ser malha, sólido sdf (vira malha sozinho; detail controla a finura), Shape 2D ou uma lista deles.
Nome é o que aparece para a pessoa: use português claro ("Tampa", "Perna esquerda").
param(nome, valor, {min,max,step,label,options,section}) cria um controle na tela. Exponha de 3 a 8 que façam sentido: medidas, cores, quantidade, variações.

## Formas (detalhes em guia "formas")
box(l,a,p,{seg,round}) sphere(r,{seg}) cylinder(r,h,{r2,segments,bevel,hole}) cone capsule torus(R,r) plane disk · centradas na origem
lathe([[raio,y],…],{thickness}) gira um perfil: vasos, copos, rodas, pés torneados
tube(pontos,{radius}) sweep(curva,perfil) curva 3D com espessura: canos, alças, fios, molduras
loft([{p:[x,y,z],w,d,n},…]) corpo suave por seções: cascos, garrafas, carros, troncos
extrudeShape(forma2D,prof,{bevel}) placa recortada · text('ABC',{size,depth}) letras 3D
Forma 2D: rect(w,h,r) circle(r) ellipse ngon star gearShape svgPath(d) textShape · métodos union subtract intersect offset round outline
gear spring · thread({radius,pitch,height}) filete fechado: some a um cilindro (parafuso) ou subtraia de um furo · sdf.* formas orgânicas que se fundem (guia "sdf")

## Modificar malhas (guia "malha")
.move .rotate .scale .align(direção) .ground() .center() .fit(tamanho)
.bevel({width,segments,angle}) .inset(faces,larg,{depth}) .extrude(faces,dist) .loopCut .subdivide(n) .solidify(t) .mirror('x') .array(n,[x,y,z]) .radial(n)
.warp(v=>[x,y,z]) .displace(v=>altura) .soft({at,radius,move}) .bend .twist .taper .relax .carve(curva,{width,depth}) .emboss(forma,{at,normal})
.union(b) .subtract(b) .intersect(b) hull(...) minkowski(a,b) · booleanas pedem malha fechada
.group(faces,nome) dá nome a um conjunto de faces para receber outro material: add('Copo', m, { '*': mat('glass'), borda: mat('gold') })

## Materiais (guia "materiais", "camadas" e "glsl")
mat('nome',{…}) ou mat({color,rough,metal}) e depois .layer('efeito',{…},{mask,opacity}) .decal({text|shape|svg|image,at,normal,size}) .glsl('s.color=…') .phys({clearcoat,transmission…})
As texturas são calculadas em 3D na superfície da peça, sem emenda e sem precisar de UV.

## Espalhar (guia "espalhar")
scatter(malha, n, {dist, density}) devolve pontos; add(nome, folha, material, { instances: pontos, inst: { scale:[0.7,1.2], tilt: 20 } }) repete sem custo; strands(pontos,{length}) faz pelo, cabelo e grama.

## Pessoas e bichos
person(nome,{gender,age,height,pose,expression,skin,hair,clothes}) monta gente completa e vestida (guia "pessoas"). Pano que cai e dobra: malha.cloth({collide}) (guia "tecido").
creature(nome,{species,height,size,face,skin,horns,tail,wings,fur,clothes}) monta monstro humanoide com pele, esqueleto e movimentos: oni, orc, goblin, troll, demônio, lobisomem, minotauro, lagarto, zumbi, alien, golem, ou um inventado (guia "criaturas"). Bicho de quatro patas e outras formas: sdf (guia "sdf").

## Cena
scene({ light:'estudio|grafite|dia|dourado|nublado|janela|noite|neon', turn, power, exposure, bg, floor, look:'filme|natural|suave', bloom })
camera({ az, el, fov, fit, target, dist, blur }) az 0 = de frente, 90 = lado direito da cena; fit 1 = justo, 1.3 = com respiro.

## Vocabulário útil
PI, TAU, DEG, lerp, clamp, smoothstep(a,b,x), mapRange, V.add/sub/mul/mix/norm/cross/dot/dist/rotate(v,eixo,graus), mixColor(a,b,t), noise(x,y,z), fbm(x,y,z,oitavas), rng(semente) com .next() .range(a,b) .int(a,b) .pick(lista) .sign(), hsl(h,s,l), log(…), cache(chave, () => conta pesada).
Math.random é sempre igual entre execuções.`;

const FORMAS = `# Formas

Primitivas, sempre centradas na origem:
box(w,h,d,{seg:1|[x,y,z], round:raio, roundSeg}) · sphere(r,{seg:12}) quads regulares, boa para esculpir · uvSphere(r,{segments,rings}) · icosphere(r,sub)
cylinder(r,h,{r2,segments:48,hseg,caps,bevel,bevelSeg,hole}) r2 = raio de cima, hole = furo · cone(r,h) · capsule(r,h,{r2}) h é a altura total · torus(R,r,{segments,sides,arc})
plane(w,d,{seg,height:(x,z)=>y}) · disk(r,{hole,rings}) · mesh([[x,y,z]…],[[0,1,2,3]…]) malha crua, faces anti-horárias
gear({teeth,radius,depth,hole,thickness}) deitada em Y · spring({radius,wire,height,turns}) · thread({radius,pitch,height}) rosca para somar num cilindro

Forma 2D (Shape), plano XY, em metros:
rect(w,h,raioCanto) circle(r) ellipse(rx,ry,exp) ngon(n,r) star(pontas,r,interno) gearShape({teeth,radius}) svgPath('M…',{scale,center}) textShape('Oi',{font:'sans|display|serif|script|mono',size}) (arc:raio faz o texto seguir um círculo centrado na origem, negativo por baixo; uma lista com arc vira mostrador: textShape(['12',1,2…11],{arc:0.04,size})) shape([[x,y],…])
métodos: .union .subtract .intersect .offset(d) .round(r) .outline(t) .move .scale .rotate .mirror .radial(n) .smooth(n) .resample(n)
smooth2([[x,y]…], porTrecho, fechada) suaviza uma lista de pontos 2D

De 2D para 3D:
extrudeShape(forma, prof, {bevel, bevelSegments, axis:'z'|'y'|'x', twist, taper}) axis 'z' = de pé, profundidade em Z; 'y' = deitada no chão, subindo em Y
fillShape(forma) superfície plana · text('ABC',{font,size,depth,bevel}) já centrado, em pé, virado para +Z

\`\`\`js
// placa com furos, borda chanfrada e letras em relevo
const furo = circle(0.006, 40);
const placa = rect(0.24, 0.1, 0.014).subtract(furo.move(-0.105, 0), furo.move(0.105, 0));
add('Placa', extrudeShape(placa, 0.006, { bevel: 0.001, bevelSegments: 3 }), mat('brass'));
add('Letras', text('FORJA', { font: 'display', size: 0.04, depth: 0.004, bevel: 0.0006 }), mat('steel', { rough: 0.2 }), { at: [0, 0, 0.0045] });
\`\`\`

Torno: lathe([[raio,y],…],{segments:64, thickness, angle, smooth}) perfil de baixo para cima; começa ou termina em raio 0 para fechar. smooth:true arredonda (ponto repetido = quina). thickness cria parede. Perfil aberto fica virado para fora; inside:true vira para dentro (interior de cano, de lente).

\`\`\`js
const perfil = smooth2([[0, 0], [0.03, 0], [0.034, 0.004], [0.045, 0.03], [0.05, 0.06], [0.044, 0.095], [0.048, 0.11]], 8);
add('Xícara', lathe(perfil, { segments: 96, thickness: 0.003 }), mat('porcelain'));
add('Asa', tube([[0.045, 0.085, 0], [0.074, 0.088, 0], [0.08, 0.055, 0], [0.062, 0.03, 0], [0.044, 0.032, 0]], { radius: (t) => lerp(0.0052, 0.0038, Math.sin(t * Math.PI)), segments: 24, flat: 0.8 }), mat('porcelain'));
\`\`\`

Curvas: curve([[x,y,z] ou [x,y,z,raio],…],{closed,kind:'smooth'|'linear'|'bezier'|'bspline'}) · helix({radius,height,turns}) · arc({radius,from,to,plane})
métodos: .at(t) .tangent(t) .points(n) .length .mirror('x') .move(x,y,z) .closest(p)
tube(curva,{radius:n|t=>n, segments, steps, caps:'flat'|'round'|'none', closed, flat}) flat < 1 achata a seção
sweep(curva, forma2D | t=>pontos, {scale:t=>n, twist, up, closed, caps}) no perfil, X aponta para a normal (up) e Y para o lado

Loft: loft([{p:[x,y,z], w, d, n, rot, off:[x,y], shape}…],{segments:32, steps:6, caps:'round'|'flat'|'none', axis:'x'|'y'|'z'}) w = largura, d = altura ou profundidade da seção, n = 2 elipse, 4 caixa arredondada. Use axis quando as seções devem ficar paralelas.

\`\`\`js
// casco de barco: seções ao longo de Z, cortado em cima e esvaziado
const casco = loft([
  { p: [0, 0.3, -1.6], w: 0.9, d: 0.5, n: 3 }, { p: [0, 0.24, -0.9], w: 1.25, d: 0.72, n: 2.6 }, { p: [0, 0.22, 0], w: 1.35, d: 0.78, n: 2.4 },
  { p: [0, 0.28, 0.9], w: 1.05, d: 0.72, n: 2.2 }, { p: [0, 0.4, 1.6], w: 0.4, d: 0.56, n: 2 }, { p: [0, 0.5, 1.95], w: 0.05, d: 0.35, n: 2 },
], { axis: 'z', segments: 48, steps: 8 }).cut({ normal: [0, 1, 0], point: [0, 0.32, 0], keep: 'below', cap: false }).solidify(0.03);
add('Casco', casco, mat('wornpaint', { color: '#2f6b7a', amount: 0.3 }));
\`\`\`

Superfície livre: gridSurface(nu, nv, (i,j)=>[x,y,z], {wrapU,wrapV}) · hull(...malhas ou pontos) casca convexa · superLoop(rx,ry,exp,n) contorno
Relevo ornamental: relief({w,h,x,y,dx,dy,mask,height},{at:(x,y,h,borda)=>[x,y,z], back}) faz malha de contorno liso a partir de um mapa de altura com máscara (0–1). Assente-o na peça com bvhOf(malha).raycast(origem,direção): o ponto de borda fica 0,06 mm abaixo da superfície, o resto em superfície+h. Depois .shade(75) e decimate. reliefMaps('dragao') traz o dragão pronto; exemplo completo em ak47dragao.

Joia, lâmina, garra e placa facetada: gemcut(contorno, [arestas], {wall, sink, rise, top, step, back, holes, on}) em milímetros, deitada no plano xy e virada para +z; depois .scale(0.001). contorno = [[x,y],…]; cada aresta é uma linha [[x,y,altura],…] que vira quina viva e pode nascer num canto ou no meio de um lado. Sem a altura, sobe rise por milímetro até a borda, com o teto top. Arestas que se cruzam precisam de um ponto em comum.
wall = parede reta na borda (afina nas pontas agudas) · sink = quanto entra na peça de baixo · step = contorno e arestas curvos, um ponto a cada tantos milímetros · back:'twin' repete as facetas atrás, como lâmina de dois gumes · on:(x,y)=>z assenta num chão torto.

\`\`\`js
// esmeralda em gota no engaste de metal, e um espinho de dois gumes
const gota = [[0, -14], [9, 1], [6, 9], [-6, 9], [-9, 1]], alto = [0, 1, 6];
const pedra = gemcut(gota, gota.map((p) => [p, alto]), { wall: 0.8, sink: 1 }).scale(0.001);
const engaste = gemcut(gota.map(([x, y]) => [x * 1.3, y * 1.25]), [], { wall: 1.6, holes: [gota.map(([x, y]) => [x * 0.96, y * 0.96])] }).scale(0.001);
add('Engaste', engaste, mat('steel'), { at: [0, 0.0175, 0] });
add('Esmeralda', pedra, mat('jewel', { color: '#0fc92a', size: 0.005 }), { at: [0, 0.0175, 0.0008] });
add('Espinho', gemcut([[-4, 0], [-3, 14], [6, 34], [4, 12], [3, 0]], [[[0, 0, 2.4], [1, 14, 2], [6, 34]]], { wall: 0.5, back: 'twin', step: 1.5 }).scale(0.001), mat('steel', { color: '#c9ced6' }), { at: [0.03, 0, 0] });
\`\`\``;

const MALHA = `# Modificar malhas

Tudo devolve uma malha nova; encadeie. Seleção de faces: função (f)=>bool com f.x f.y f.z (centro) f.nx f.ny f.nz (normal) f.area f.group, nome de grupo, ou a última seleção: 'top' (extrude, inset), 'side' (extrude), 'inner' e 'ring' (inset).
Arestas: (e)=>bool com e.x e.y e.z e.dx e.dy e.dz (direção) e.angle e.length e.convex. Vértices: (v)=>bool com v.x v.y v.z v.nx v.ny v.nz.

.bevel({width, segments:3, angle:30, edges, profile, clamp, convexOnly}) arestas acima do ângulo. Faça antes de subdividir e depois das booleanas.
.extrude(faces, dist, {scale, steps, twist, individual, dir, group}) · .inset(faces, larg, {depth, individual, group}) · .delete(faces) · .keep(faces)
.loopCut(arestas, {cuts, at}) · .cut({normal, point, keep:'above'|'below'|'both', cap}) · .poke(faces,h) · .bridge(a,b) · .fillHoles()
.subdivide(n,{simple}) Catmull-Clark; segure formas com .sharpen(arestas) ou laços de apoio · .solidify(espessura,{offset}) offset 1 cresce para fora, -1 para dentro, 0 centrado
.mirror('x') completa a metade positiva; {keep:false} devolve só a cópia refletida · .array(n,[dx,dy,dz]) · .radial(n,{axis:'y',angle}) · .join(b)
.mirror('z').twins() em peça igual dos dois lados: um lado usa a mesma área de textura do outro e tudo sai cerca de 35% mais nítido na exportação. Não use onde há texto, marca ou um lado diferente
.warp((v)=>[x,y,z]) livre · .displace((v)=>altura, verts) pela normal · .soft({at,radius,move,scale,rotate,inflate,falloff,mirror}) puxão suave tipo escultura
.bend(graus,{along,toward}) .twist(graus) .taper((t)=>escala) .spherify(t) .lattice([a,b,c],fn) .relax(iterações,{strength,sel})
.carve(curva,{width,depth,profile:'round'|'v'|'flat'|'ridge',mirror}) sulco que segue a curva; depth negativo levanta. Precisa de malha densa
.emboss(forma2D,{at,normal,up,scale,depth}) carimbo em relevo · .remesh({detail}) refaz em quads iguais e funde partes · .decimate(0.5) · .weld() · .shade(graus) quinas acima do ângulo ficam vivas
.group(faces,nome) marca faces para material · .color(cor | v=>cor) · .mask(nome, v=>0..1) lida no material como attr(nome)
.clip(v=>valor) recorta deixando só onde o valor é positivo, com a borda exata na curva · .region(v=>valor,'nome') separa essa área como grupo de material, com aresta na divisa
.extend({to:(v,t)=>[x,y,z], steps}) prolonga bordas abertas (aba, gola, cano) · .cloth({collide, pin, stiff}) solta como pano (guia "tecido")
Em qualquer função de vértice, v.attr('nome') lê uma máscara guardada na malha.
.bounds() → {min,max,size,center} · .shrinkwrap(alvo,{offset}) cola na superfície de outra malha
.refine({edge: metros, sel}) deixa os pontos por igual sem mudar a forma: use antes de sculpt, displace, bend e cloth, com edge de 1/5 do menor detalhe
.sculpt([{brush, path:[[x,y,z],…] ou at, radius, strength:0..1, times, invert, mirror}]) pincéis de escultura presos à superfície; os pontos podem estar só perto dela
  brush: 'clay' soma massa · 'inflate' estufa · 'smooth' alisa · 'crease' vinca · 'flatten' achata · 'pinch' afia · 'grab' puxa, com move:[dx,dy,dz]. invert cava. mirror repete em −x

Booleanas (malhas fechadas): .union(b,…) .subtract(b,…) .intersect(b). As faces do corte herdam o grupo da ferramenta: dê nome a ela para pintar o corte.

\`\`\`js
// carcaça de aparelho: painel rebaixado, tela, grade de som e parafusos
const corpo = box(0.18, 0.11, 0.045, { round: 0.012 });
const tela = box(0.1, 0.066, 0.02, { round: 0.004 }).move(-0.03, 0.008, 0.0235).group('rebaixo');
const furos = join(Array.from({ length: 35 }, (_, i) => cylinder(0.0021, 0.03, { segments: 20 }).rotate(90, 0, 0).move(0.045 + (i % 5) * 0.0075, 0.03 - Math.floor(i / 5) * 0.0075, 0.02))).group('furo');
add('Carcaça', corpo.subtract(tela, furos).bevel({ width: 0.0007, segments: 2, angle: 50 }), { '*': mat('plastic', { color: '#d9d2c3', rough: 0.45 }).layer('dirt', { amount: 0.25 }), rebaixo: mat('plastic', { color: '#2b2d2e' }), furo: mat('plastic', { color: '#191a1b' }) });
add('Tela', box(0.097, 0.063, 0.002, { round: 0.003 }).move(-0.03, 0.008, 0.0155), mat({ color: '#0c1512', rough: 0.08, clearcoat: 1 }));
const cabeca = cylinder(0.0032, 0.0016, { segments: 32, bevel: 0.0004 }).subtract(box(0.0009, 0.002, 0.007).move(0, 0.0008, 0));
add('Parafusos', cabeca, mat('steel'), { instances: [[-0.08, 0.046, 0.0226], [0.08, 0.046, 0.0226], [-0.08, -0.046, 0.0226], [0.08, -0.046, 0.0226]].map((p, i) => ({ p, n: [0, 0, 1], t: [Math.cos(i), Math.sin(i), 0], i, r: 0.5, face: 0 })) });
\`\`\`

Modelagem por caixa: comece de box(…,{seg}), extrude e inset nas faces, dê .bevel ou .sharpen nas quinas que devem ficar firmes e termine com .subdivide(2).

\`\`\`js
// almofada: caixa densa inflada, vinco na costura e rugas nos cantos
let a = box(0.45, 0.14, 0.45, { seg: [24, 6, 24], round: 0.03 }).warp((v) => {
  const u = Math.abs(v.x) / 0.225, w = Math.abs(v.z) / 0.225, borda = Math.max(u, w);
  const k = (1 - u ** 4 * 0.85) * (1 - w ** 4 * 0.85);
  return [v.x * (1 - 0.05 * w * w), v.y * (0.3 + 1.1 * k), v.z * (1 - 0.05 * u * u)];
}).subdivide(1).displace((v) => fbm(v.x * 9, v.y * 9, v.z * 9, 3) * 0.004);
add('Almofada', a, mat('fabric', { color: '#b8623f', color2: '#9c4d2e' }), { at: [0, 0.09, 0] });
\`\`\`

Esculpir: refine primeiro, traços do maior para o menor, smooth entre eles. Booleanas simplificam áreas planas, então recorte depois de esculpir.

\`\`\`js
// máscara de barro esculpida com pincéis; mirror repete o traço do outro lado
const traco = (n, f) => Array.from({ length: n }, (_, i) => f(i / (n - 1)));
const casca = sphere(0.1, { seg: 32 }).scale(1, 1.28, 0.8).cut({ normal: [0, 0, 1], point: [0, 0, 0.012], keep: 'above', cap: false }).refine({ edge: 0.0021 });
const rosto = casca.sculpt([
  { brush: 'grab', at: [0, -0.115, 0.03], move: [0, -0.012, 0.014], radius: 0.05 },
  { brush: 'inflate', at: [0.04, 0.026, 0.07], radius: 0.034, strength: 1, invert: true, mirror: true, times: 5 },
  { brush: 'clay', path: traco(9, (t) => [0, 0.036 - t * 0.05, 0.08 + t * 0.012]), radius: 0.013, strength: 1, times: 5 },
  { brush: 'clay', path: traco(9, (t) => [lerp(0.012, 0.064, t), 0.043 + Math.sin(t * 2.6) * 0.011, 0.078 - t * 0.02]), radius: 0.012, strength: 1, mirror: true, times: 4 },
  { brush: 'inflate', at: [0.013, -0.016, 0.092], radius: 0.013, strength: 1, mirror: true, times: 5 },
  { brush: 'clay', path: traco(9, (t) => [Math.sin(t * 1.5) * 0.05, -0.006 - t * 0.055, 0.078 - t * 0.016]), radius: 0.011, strength: 0.7, mirror: true, times: 3 },
  { brush: 'smooth', at: [0.05, -0.02, 0.06], radius: 0.035, strength: 0.6, mirror: true, times: 3 },
  { brush: 'crease', path: traco(13, (t) => [lerp(-0.036, 0.036, t), -0.053 - Math.sin(t * PI) * 0.01, 0.07]), radius: 0.012, strength: 0.8, times: 3 },
  { brush: 'crease', path: traco(9, (t) => [lerp(0.014, 0.05, t), 0.078 + t * 0.008, 0.055]), radius: 0.01, strength: 0.6, mirror: true, times: 2 },
]);
const olho = (s) => cylinder(0.0115, 0.1, { segments: 40 }).rotate(90, 0, 0).scale(1.25, 0.72, 1).move(0.04 * s, 0.024, 0.06);
add('Máscara', rosto.solidify(0.006, { offset: -1 }).subtract(olho(1), olho(-1)), mat('clay', { color: '#a9583a' }).layer('dirt', { amount: 0.4 }), { at: [0, 0.13, 0], rotate: [-12, 0, 0] });
\`\`\``;

const SDF = `# Formas orgânicas com sdf

Sólidos que se fundem com raio de transição. Ideais para bichos, mãos, raízes, personagens, conchas, móveis fluidos e qualquer junção macia.
sdf.sphere(r) .ellipsoid(a,b,c) .box(w,h,d,raio) .superbox(w,h,d,exp) .cylinder(r,h,arred) .cone(r1,r2,h) .torus(R,r) .capsule([a],[b],r,r2)
sdf.limb([[x,y,z,raio],…]) membro por pontos com raio, interpolado em curva: patas, caudas, pescoços, dedos, galhos
sdf.revolve(forma2D) .extrude(forma2D,prof,arred) .gyroid(cél,esp) .planes([[nx,ny,nz,d]…],k) .mesh(malhaFechada) .fn((x,y,z)=>dist,[[min],[max]])
Transformar: .at(x,y,z) .rotate(x,y,z) .scale .mirror('x',k) .twist .elongate
Combinar: a.add(b, k) funde com raio k · a.sub(b, k) recorta · a.and(b, k) · k pode ser {round:r} ou {chamfer:r} · .groove(b,prof,larg) sulco onde b cruza · .shell(t) casca · .offset(r) engorda
Cor e grupo: .color('#…') ou .color((x,y,z)=>cor) mistura nas fusões (use mat('vertexcolor') ou a camada vertexcolor) · .tag('nome') vira grupo de faces
Relevo: .displace((x,y,z)=>altura) ou .displace({amp,scale,oct})
Malha: add aceita direto, com { detail: 160 } células no maior lado (padrão 96; 200 a 300 para formas finais) ou .mesh({detail, res}).

Proporção é tudo: escreva os pontos do esqueleto primeiro, use raio de fusão perto de 0,3 a 0,6 do raio menor, e some volumes de músculo e gordura antes de pensar em pele. Depois da malha, use .carve() para vincos (boca, pálpebra, unhas) e .displace() para textura fina.

\`\`\`js
// filhote de raposa sentado: corpo, cabeça, orelhas e cauda fundidos
const corpo = sdf.limb([[0, 0.05, -0.05, 0.062], [0, 0.11, -0.03, 0.066], [0, 0.18, 0.015, 0.048], [0, 0.235, 0.04, 0.036]]);
const cabeca = sdf.ellipsoid(0.056, 0.05, 0.052).at(0, 0.285, 0.055)
  .add(sdf.limb([[0, 0.275, 0.09, 0.03], [0, 0.266, 0.128, 0.0135], [0, 0.265, 0.145, 0.008]]), 0.022)
  .add(sdf.limb([[0.03, 0.315, 0.05, 0.022], [0.046, 0.36, 0.045, 0.013], [0.052, 0.39, 0.043, 0.004]]).mirror('x'), 0.012)
  .sub(sdf.limb([[0.037, 0.33, 0.071, 0.011], [0.05, 0.375, 0.058, 0.004]]).mirror('x'), 0.006);
const pata = sdf.limb([[0.036, 0.17, 0.045, 0.024], [0.04, 0.09, 0.062, 0.016], [0.04, 0.02, 0.066, 0.0145], [0.041, 0.012, 0.085, 0.0145]]).mirror('x');
const coxa = sdf.ellipsoid(0.034, 0.052, 0.055).at(0.045, 0.06, -0.02).add(sdf.limb([[0.052, 0.018, -0.01, 0.018], [0.056, 0.013, 0.045, 0.014]]), 0.02).mirror('x');
const cauda = sdf.limb([[0, 0.04, -0.1, 0.016], [0.05, 0.035, -0.16, 0.03], [0.12, 0.045, -0.14, 0.04], [0.15, 0.05, -0.06, 0.03], [0.145, 0.05, 0, 0.006]]);
const pelo = (x, y, z) => {
  const focinho = smoothstep(0.085, 0.1, z) * smoothstep(0.282, 0.27, y) * smoothstep(0.235, 0.25, y);
  const ponta = smoothstep(0.128, 0.14, x) * smoothstep(-0.075, -0.05, z);
  const meia = smoothstep(0.075, 0.055, y) * smoothstep(0.02, 0.04, z) * smoothstep(0.012, 0.02, Math.abs(x));
  return mixColor(mixColor('#c8622a', '#33211a', meia), '#f4ead9', Math.max(focinho, ponta));
};
const bicho = corpo.add([cabeca, coxa], 0.03).add(pata, 0.02).add(cauda, 0.02).color(pelo).mesh({ detail: 190 })
  .displace((v) => fbm(v.x * 60, v.y * 28, v.z * 60, 3) * 0.0016);
add('Raposa', bicho, mat({ color: '#ffffff', rough: 0.75, sheen: 0.5 }).layer('vertexcolor').layer('bump', { size: 0.0025, depth: 0.0004 }));
add('Olhos', sphere(0.0085, { seg: 16 }), mat({ color: '#130c08', rough: 0.04, clearcoat: 1 }), { instances: [[0.026, 0.295, 0.0975], [-0.026, 0.295, 0.0975]] });
add('Focinho', sdf.ellipsoid(0.0085, 0.006, 0.006).at(0, 0.268, 0.152), mat({ color: '#17110f', rough: 0.25 }));
camera({ az: 28, el: 8 });
\`\`\``;

const MATERIAIS = () => `# Materiais e texturas

Um material é uma pilha de camadas assadas em texturas PBR (cor, relevo, rugosidade, metal, oclusão, brilho próprio). Tudo é calculado em 3D, em metros, na superfície já pronta: sem emenda e na escala certa.

mat('wood',{color:'#…'}) base pronta · mat({color,rough,metal,emit,power,alpha}) base lisa · mat('#aabbcc')
.layer(id, params, {mask, opacity, coords}) soma uma camada · .glsl(código, params, {mask, opacity}) camada escrita por você (guia "glsl")
.decal({text|shape|svg|image, at, normal, up, size, color, back, rough, metal, height, wrap:'cyl', radius, facing}) projeta letras, logos, rótulos e imagens; height em metros dá relevo. at é um ponto na superfície e normal o lado de fora, nas coordenadas da peça; shape sem size entra nas próprias medidas, com a origem dela em at; com wrap:'cyl' o rótulo dá a volta num cilindro de raio radius; com flat:['fu','fv'] (dois atributos com as medidas do molde plano) a estampa acompanha o pano dobrado e at vira [u,v,0]
.phys({clearcoat, clearcoatRoughness, transmission, ior, thickness, attenuationColor, attenuationDistance, sheen, sheenColor, iridescence, anisotropy, subsurface, subsurfaceColor, double, alpha:'cutout'|'blend'})
.res(k) nitidez da textura (0.25 a 4) · .seed(n) muda o desenho do acaso
Um material por peça ou por grupo de faces: add('Taça', m, { '*': vidro, borda: ouro })

Máscara (mask) é uma expressão GLSL de 0 a 1: 'EDGE' arestas · 'CAV' frestas · 'AO' exposição (1 aberto, 0 fechado) · 'N.y' virado para cima · 'P.y' altura em metros · 'attr(lip)' máscara da malha · 'fbm(P*20.0)' ruído · 'smoothstep(0.1,0.2,P.y)' · 'sat(N.y)*fbm(P*8.0)'

Bases: ${bases()}
Efeitos (sempre por cima): ${Object.values(LAYERS).filter((l) => l.cat === 'Efeito').map((l) => l.id).join(', ')}
Parâmetros de cada um: guia "camadas".

Combinações que funcionam:
\`\`\`js
const metalUsado = mat('paint', { color: '#c6502c', rough: 0.42 }).layer('edgewear', { amount: 0.45, color: '#b9bcc0' }).layer('scratch', { amount: 0.25 }).layer('dirt', { amount: 0.4, bottom: 0.5 }).layer('dust', { amount: 0.2 });
const madeiraVelha = mat('planks', { color: '#7d6147', wear: 0.7 }).layer('cavitycolor', { amount: 0.5 }).layer('moss', { amount: 0.25 }, { mask: 'smoothstep(0.35,0.0,P.y)' });
const bronzeAntigo = mat('brass', { color: '#a9773f', amount: 0.55 }).layer('edgewear', { color: '#f0cd8b', amount: 0.35, metal: 1, rough: 0.2 });
const rotulo = mat('glass', { color: '#e9f3ef' });
add('Tanque', cylinder(0.2, 0.5, { bevel: 0.02, segments: 96 }), metalUsado.decal({ text: '07', font: 'display', at: [0, 0.05, 0.2], normal: [0, 0, 1], size: 0.16, color: '#f3ead6', wrap: 'cyl', radius: 0.2 }), { at: [0, 0.25, 0] });
add('Caixote', box(0.4, 0.4, 0.4).bevel(0.006), madeiraVelha, { at: [0.45, 0.2, 0] });
add('Sino', lathe(smooth2([[0.13, 0], [0.12, 0.01], [0.095, 0.06], [0.08, 0.13], [0.05, 0.17], [0, 0.18]], 8), { thickness: 0.006, segments: 96 }), bronzeAntigo, { at: [-0.42, 0, 0] });
add('Vidro', sphere(0.08, { seg: 20 }), rotulo, { at: [-0.42, 0.08, 0.28] });
\`\`\`
Pedra preciosa: jewel com color no tom da pedra (esmeralda '#0fc92a', rubi '#d0102a', safira '#1238d8', ametista '#7a22d0') e size = tamanho das facetas de dentro. Ela já traz os rebates espelhados; modele-a com gemcut ou chisel, que as arestas ganham o fio claro. Pedra que vai de uma cor a outra: mat('jewel', { mesh: 1 }) e pinte a malha com .color(v => mixColor('#a01cff', '#18b4ff', smoothstep(a, b, v.x))). Cristal aceso por dentro, com a cor enchendo a faceta: some fill de 1 a 1.3. Em faceta grande a cor da malha só existe nos cantos; para um tom exato em cada ponto, calcule VC numa camada antes: mat({ color: '#fff' }).glsl('VC=mix(vec3(0.35,0.01,1.0),vec3(0.0,0.45,1.0),smoothstep(-0.1,0.1,P.x));').layer('jewel', { mesh: 1, fill: 1.2 }).phys({ gem: 0.35, ior: 1.58 }).
Dicas: rugosidade varia mais o realismo que a cor. Vidro fica melhor com parede (thickness no lathe) e com algo atrás. Metal precisa de forma e de contraste no ambiente. Pele, cera, folha, leite e mármore pedem subsurface. Cores reais quase nunca são puras: baixe a saturação.`;

const bases = () => { const by: Record<string, string[]> = {}; for (const l of Object.values(LAYERS)) if (l.cat !== 'Efeito') (by[l.cat] ??= []).push(l.id); return Object.entries(by).map(([k, v]) => `${k}: ${v.join(' ')}`).join(' · '); };

const CAMADAS = () => {
  const by: Record<string, string[]> = {};
  for (const l of Object.values(LAYERS)) (by[l.cat] ??= []).push(`${l.id} (${l.l}): ${Object.entries(l.p).map(([k, d]) => `${k}=${d.v}${d.min !== undefined ? `[${d.min}..${d.max}]` : ''}`).join(' ')}`);
  return `# Camadas prontas e seus parâmetros\nvalor padrão e [mínimo..máximo]; medidas em metros\n\n${Object.entries(by).map(([k, v]) => `## ${k}\n${v.join('\n')}`).join('\n\n')}`;
};

const GLSL = `# Textura escrita por você (GLSL)

.glsl(código, {param: valor}, {mask, opacity}) roda para cada ponto da superfície e altera s:
s.color (vec3 linear) s.rough s.metal s.height (metros, vira relevo) s.emit (vec3) s.alpha s.coat
Curvas de detalhe: fine(tamanho em metros) vale 1 quando o detalhe cabe na textura e 0 quando viraria chuvisco; line(distância, meiaLargura) desenha uma linha lisa.
Entradas: P posição em metros · N normal · S coordenada 2D em metros (coords: 'box' padrão, 'cyl', 'sph', 'uv', 'st') · ST coordenada natural da forma (tubos, torno, folhas) · BB 0..1 dentro da caixa da peça · SZ tamanho da peça · EDGE CAV AO CURV 0..1 · VC cor de vértice · SEED · attr(nome) máscara da malha · $param valor passado (cores chegam lineares)
Funções: ${LIB_DOC}
Números sempre com ponto (1.0). Não declare funções dentro; use só expressões e variáveis.

\`\`\`js
// casca de ovo de dragão: placas com nervura, veios incandescentes nas frestas
const casca = mat({ color: '#2a2f36', rough: 0.5 }).glsl(\`
  vec4 c = cells(P * 38.0);
  float placa = smoothstep(0.0, 0.16, c.z);
  float grao = fbm(P * 220.0);
  s.color = mix($fundo, mix($a, $b, c.w), placa) * (0.85 + 0.3 * grao);
  s.height = placa * 0.0022 + (1.0 - c.x) * 0.0016 + grao * 0.0002;
  s.rough = mix(0.8, 0.34 + 0.2 * grao, placa);
  float brasa = (1.0 - placa) * smoothstep(-0.2, 0.5, noise(P * 9.0 + 3.0));
  s.emit = $quente * brasa * $forca;
\`, { fundo: '#120b0a', a: '#26343d', b: '#3d5560', quente: '#ff5a1c', forca: 3 });
add('Ovo', lathe(smooth2([[0, 0], [0.05, 0.012], [0.08, 0.07], [0.072, 0.13], [0.04, 0.185], [0, 0.2]], 10), { segments: 128 }), casca);
scene({ light: 'grafite' });
\`\`\`
Padrões úteis: anéis 'sin(length(P.xz)*400.0)', listras 'smoothstep(0.45,0.5,abs(fract(S.x*20.0)-0.5))', fibras 'fbm(vec3(S.x*8.0,S.y*300.0,0.0))', manchas 'smoothstep(0.1,0.3,fbm(P*12.0))', desgaste onde toca a mão 'EDGE*(0.5+fbm(P*30.0))'.`;

const ESPALHAR = `# Espalhar, repetir, pelo e plantas

scatter(malha, n, {dist, density:(v)=>0..1, sel:faces, group, seed}) pontos na superfície com normal. dist = distância mínima entre eles.
Na densidade, v traz x y z nx ny nz e v.attr(nome) lê uma máscara da malha.
add(nome, malha, material, { instances: pontos, inst: {scale:[mín,máx]|fn, align:0..1, tilt:graus, spin, offset, seed} }) copia na placa de vídeo: use para folhas, pedras, parafusos, telhas, grama. align 1 segue a normal, 0 fica em pé. A peça copiada cresce em +Y a partir da origem.
instance([m1,m2,m3], pontos, opções) junta tudo numa malha só, sorteando entre variações.
strands(pontos, {length, width, tip, segments, gravity, curl, curlFreq, frizz, clump, clumpSize, comb:[x,y,z]|(p,n)=>dir, lift, flat, sides, vary, collide}) fios: cabelo, pelo, barba, grama, cerdas. Material 'hair' lê a raiz e a ponta sozinho.
blade({length, width, shape:(t)=>larg, bend, cup, wave, segments, across}) folha ou pétala com nervura; combina com mat('leaf') e mat('petal'). Cresce em +Y.

\`\`\`js
// vaso com planta: folhas em espiral, curvadas pelo peso
const r = rng(4), terra = plane(0.2, 0.2, { seg: 60, height: (x, z) => fbm(x * 40, 0, z * 40, 4) * 0.008 }).keep((f) => Math.hypot(f.x, f.z) < 0.082);
add('Vaso', lathe([[0, 0], [0.062, 0], [0.066, 0.004], [0.088, 0.135], [0.095, 0.135], [0.097, 0.15], [0.09, 0.152]], { segments: 96, thickness: 0.006 }), mat('terracotta'));
add('Terra', terra, mat('ground'), { at: [0, 0.132, 0] });
const folhas = [];
for (let i = 0; i < 26; i++) {
  const k = i / 26, comp = lerp(0.3, 0.14, k), a = i * 137.5, arco = lerp(75, 14, k ** 0.8);
  folhas.push(blade({ length: comp, width: comp * 0.24, shape: (t) => Math.sin(Math.PI * t ** 0.75) ** 0.8, bend: 55, cup: 0.35, wave: 0.02, segments: 24, across: 6, seed: i }).rotate(arco + r.range(-6, 6), 0, 0).rotate(0, a, 0).move(0, lerp(0.14, 0.2, k), 0));
}
add('Folhas', join(folhas), mat('leaf', { color: '#3f7a35', vein: '#8fbf6a' }));
add('Pedrinhas', icosphere(0.006, 2).displace((v) => noise(v.x * 300, v.y * 300, v.z * 300) * 0.001), mat('rock'), { instances: scatter(terra, 40, { dist: 0.009, seed: 3 }).map((s) => ({ ...s, p: [s.p[0], s.p[1] + 0.133, s.p[2]] })), inst: { scale: [0.5, 1.4], tilt: 40 } });
\`\`\``;

const CENA = `# Luz, câmera e acabamento

scene({ light, turn, power, exposure, look, bloom, vignette, bg, floor, grid, gloss })
light: 'estudio' claro e neutro · 'vitrine' mesa de produto com rebatedores, a melhor para metal escuro e armas · 'grafite' escuro com recortes de luz, bom para metal e joia · 'dia' sol e céu · 'dourado' fim de tarde · 'nublado' suave · 'janela' luz lateral de interior · 'noite' azulado · 'neon' duas cores fortes
turn gira a luz (graus) · power força · exposure exposição · bg cor de fundo ('#…') · floor:false tira o chão · look 'filme' (padrão), 'natural' ou 'suave' · bloom 0 a 0.3 para brilho de luz · gloss 0..1 chão espelhado
camera({ az, el, fov, fit, target, dist, blur, focus }) fov 20 a 30 = fotografia de produto, 35 a 50 = ambiente. blur 0.3 a 1.5 desfoca o fundo. Sem dist e target ela enquadra tudo sozinha.
Peça que emite luz: mat('glow',{color,power}) ou s.emit; some bloom 0.12.
Escolha o ângulo que conta a história do objeto: normalmente az 25 a 40, el 8 a 20. Objetos deitados pedem el 25 a 40.`;

const CRITICA = `# Como revisar um render

Olhe as quatro vistas e responda, uma a uma. O que falhar, corrija e renderize de novo.
1. De longe, só pela silhueta, dá para reconhecer o objeto? A proporção bate com medidas reais?
2. Alguma peça flutua, atravessa outra sem motivo ou não encosta onde deveria? O relatório acusa peça solta.
3. Há quina viva, faceta visível em curva, ou malha enrugada? Suba segments, chanfre, ajuste o raio.
4. Existe detalhe médio? Emendas, frisos, puxadores, bordas, parafusos, costura, espessura das paredes.
5. A escala da textura está certa para o tamanho do objeto? Veio de madeira, trama e poro grandes demais denunciam miniatura.
6. Os materiais se distinguem pela forma como brilham, não só pela cor? Há variação de rugosidade?
7. O desgaste está onde faria sentido: arestas, lugares de contato, frestas, parte de baixo?
8. O enquadramento e a luz valorizam? Dá para ler as formas nas sombras?
9. O que um especialista nesse objeto diria que está errado ou faltando?
Use ver com foco nas áreas suspeitas (foco:['Peça']) e modo 'argila' para julgar só a forma, 'normais' para o relevo.`;

const EFEITOS = () => `# Efeitos e sons

efeito(nome, 'modelo pronto') · efeito(nome, { modelo, ...mudanças }) · efeito(nome, { camadas: [{ tipo, … }], … }) cria do zero. som(nome, 'modelo' | {modelo, …}) e kitArma('ak47' | 'm4a1' | …) põem tiro, cápsula, sons e recarga de uma arma de uma vez.
Onde: peca:'Nome' acompanha a peça · em:[x,y,z] ou '+y' · dir:[x,y,z]. Quando: continuo:true não para nunca (segundos = ciclo sem emenda) · quando:['tiro'] espera um sinal das animações (tiro, capsula, carregador_trava, carregador_cai…) ou o nome de outro efeito.
No efeito inteiro: ${FX_MASTER.map((c) => c.k).join(', ')}.

Modelos: ${FX_PRESETS.map((p) => p.id).join(' ')}

Camadas (tipo: controles):
${Object.values(FX_KINDS).map((k) => `- ${k.id} (${k.note}): ${k.ctl.map((c) => c.k).join(', ')}`).join('\n')}

Aura é vapor em volume: pecas = de onde sai; altura = até onde vai; fios 0 névoa, 1 só fiapos; velocidade baixa (0,03 a 0,06) parece ar frio; opacidade é a densidade, comece em 0,4. Uma aura por modelo basta: é a camada mais cara.

\`\`\`js
add('Gema', gemcut([[0, -20], [14, 0], [0, 26], [-14, 0]], [[[0, -20], [0, 0, 9], [0, 26]], [[-14, 0], [0, 0, 9], [14, 0]]], { wall: 1, back: 'twin' }).scale(0.001), mat('jewel', { color: '#0fc92a' }), { at: [0, 0.02, 0] });
efeito('Vapor frio', { continuo: true, segundos: 8, camadas: [
  { tipo: 'aura', pecas: ['Gema'], altura: 0.06, escala: 0.02, fios: 0.85, detalhe: 0.8, velocidade: 0.04, inclina: 0, cor: '#08c81c', cor2: '#8dff72', opacidade: 0.4 },
  { tipo: 'luz', cor: '#18e02e', brilho: 0.02, raio: 0.05, curva: 'pulso' },
] });
efeito('Estalo', { modelo: 'impacto_cristal', tinta: '#19e83a', quando: ['tiro'] });
\`\`\``;

const ARMAS = () => `# Armas

gun(nome, { finish, stock, wear }) abre a bancada. Nela tudo é milímetro: x segue o cano (boca para +X), y sobe a partir do eixo do cano, z vai para a direita de quem atira. As medidas saem de desenho ou ficha real.
Formas: g.plate(contorno[x,y], espessura, { r, b, z }) · g.box(x0, x1, y0, y1, largura, { z, r }) · g.bar(seção[z,y], x0, x1) · g.turn([[x, raio], …], { bore, y }) · g.body / g.post corpo esculpido em X e em Y · g.strip fita · g.wire arame · g.spring · g.rail trilho · g.mag carregador · g.barrel cano com raias · g.trigger · g.pin · g.fix parafusos e pinos · g.scope e g.redDot prontos. g.part(nome, malha ou lista, material) põe na arma.

Partes móveis: g.joint(nome, x, y, z, [peças]) cria o eixo com o pivô no ponto. O carregador é um eixo à parte: a boca do poço fica na caixa, nunca junto dele. g.socket(nome, x, y, z) marca boca, mãos e mira.
g.clips({ mag: { joint, out: [{ y }, …], seat }, bolt: { joint, travel }, trigger: { joint, pull: { rz } }, latch, select, shell, rate, kick }) monta tirar e pôr o carregador, recargas, puxar o ferrolho, tiro, rajada e seletor. g.anim(nome, { seconds, cues }, { eixo: [[t, { x, y, z, rx, ry, rz, show, ease }], …] }) faz uma à mão.

Mira: g.optic(tipo, { … }) diz como se olha pela arma, e o estande e o jogo mostram o efeito certo.
${Object.entries(SIGHTS).map(([k, v]) => `- '${k}' ${v}`).join('\n')}
y, z = eixo por onde o olho passa · eye = distância do olho ao vidro · glass e front = { x, edge: [[lado, altura], …] }, o contorno do vidro de trás e do da frente · reticle = { draw: ${Object.keys(RETICLES).join('|')}, open (graus vistos pelo olho), size (raio no vidro), color, rim, power } · film = as duas cores da película · skin = ${SKINS.join('|')}, o relevo que acende no tiro · zoom = aumento da luneta · rear, post = onde ficam alça e massa · dots = [[x, y, z, raio, cor], …], pontos que brilham · hide = peças paradas (vidro e retículo pintados) que a mira viva substitui.
Nada passa na frente do eixo da mira: chifre, espinho e trilho ficam abaixo ou ao lado da janela.

\`\`\`js
const g = gun('Fuzil de teste', { finish: 'Anodizado' });
g.part('Caixa', g.plate([[-180, -30], [0, -30], [0, 30], [-180, 30]], 34, { b: 1.5 }).subtract(g.box(-90, -30, -40, 20, 24)));
g.part('Cano', g.barrel([[0, 11], [60, 9], [360, 8]], 5.6));
g.part('Trilho', g.rail(-150, -10, 30));
g.part('Carregador cheio', g.mag({ x: -60, y: 16, len: 150, d: 56, w: 22, radius: 420 }).body, mat('steel', { color: '#2b2d31' }));
g.joint('Carregador', -60, 0, 0, ['Carregador cheio']);
// armação aberta, com o vidro no meio
const janela = [[-14, 46], [14, 46], [14, 66], [-14, 66]];
g.part('Armação da mira', g.bar(rect(36, 32, 4).move(0, 54).subtract(rect(28, 20, 1).move(0, 56)), -110, -70));
g.part('Vidro', g.box(-108.4, -107.6, 46, 66, 28), mat('glass', {}));
g.optic('holo', { y: 56, eye: 100, glass: { x: -108, edge: janela }, reticle: { draw: 'anel', open: 1.8, size: 5, color: '#ff3b20' }, film: ['#ff9a3a', '#5a7bff'], hide: ['Vidro'] });
g.clips({ mag: { joint: 'Carregador', out: [{ y: -40 }, { y: -180 }, { y: -360, x: -20 }] } });
camera({ az: 25, el: 12, fov: 26 });
scene({ light: 'vitrine' });
\`\`\``;

const EDITAR = `# Mexer no que já existe

A receita é a fonte. Para mudar o modelo, troque trechos com receita_trocar (texto exato, uma ocorrência) ou reescreva com receita_escrever.
executar roda um trecho sobre a cena atual, como o console do Blender: serve para ajustes finos, conferir medidas e editar modelos importados. O resultado fica como edição manual por cima da receita.

\`\`\`js
add('Caneca', lathe([[0, 0], [0.038, 0], [0.04, 0.003], [0.04, 0.095]], { thickness: 0.004, segments: 96 }), mat('glaze', { color: '#3d6f8e' }));
add('Alça', tube([[0.038, 0.08, 0], [0.068, 0.078, 0], [0.07, 0.03, 0], [0.038, 0.022, 0]], { radius: 0.0055, segments: 24 }), 'glaze');
// a partir daqui, o tipo de coisa que se faz com executar:
const c = get('Caneca');
log(c.bounds().size);
c.mesh = c.mesh.bevel({ width: 0.001, segments: 2, angle: 40 });
c.mat = mat('glaze', { color: '#7a3b2e' });
get('Alça').attach('Caneca').mat = c.mat;
\`\`\``;

import { CRIATURAS } from './creatures.ts';
import { PESSOAS, TECIDO } from './people.ts';

/** exemplos completos da galeria, preenchidos por quem carrega o guia */
export const EXAMPLES: Record<string, { name: string; load: () => Promise<string> }> = {};
const T: Record<string, [string, () => string]> = {
  geral: ['visão geral, unidades, processo e resumo de tudo', () => GERAL],
  formas: ['primitivas, 2D, torno, tubos, loft, texto', () => FORMAS],
  malha: ['editar malhas, seleção, booleanas, subdivisão', () => MALHA],
  sdf: ['formas orgânicas fundidas: bichos, junções macias', () => SDF],
  materiais: ['camadas, máscaras, decalques, combinações', MATERIAIS],
  camadas: ['lista dos materiais e efeitos com todos os parâmetros', CAMADAS],
  glsl: ['escrever texturas do zero', () => GLSL],
  espalhar: ['repetição, pelo, cabelo, grama, folhas', () => ESPALHAR],
  tecido: ['simular pano: toalha, cortina, almofada, roupa sob medida', () => TECIDO],
  pessoas: ['corpo humano, rosto, poses, cabelo, roupa', () => PESSOAS],
  criaturas: ['monstros humanoides: espécies, corpo, peças, pele, esqueleto e movimentos', () => CRIATURAS],
  cena: ['luz, câmera, acabamento', () => CENA],
  efeitos: ['fogo, fumaça, brilho, aura de vapor, sons e o sinal que dispara cada um', EFEITOS],
  armas: ['bancada de armas: peças em milímetros, partes móveis, recarga e efeito de cada tipo de mira', ARMAS],
  editar: ['mudar modelos prontos e usar executar', () => EDITAR],
  critica: ['lista para revisar o render', () => CRITICA],
};
export const TOPICS = Object.fromEntries(Object.entries(T).map(([k, v]) => [k, v[0]]));
export const overview = () => GERAL;
export async function guide(topic = 'geral'): Promise<string> {
  const k = topic.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), ex = Object.keys(EXAMPLES);
  if (T[k]) return `${T[k][1]()}${k === 'geral' ? `\n\n## Mais no guia\n${Object.entries(TOPICS).filter(([n]) => n !== 'geral').map(([n, d]) => `- ${n}: ${d}`).join('\n')}${ex.length ? `\n- exemplo:<nome>: receita completa de um modelo pronto (${ex.join(', ')})` : ''}` : ''}`;
  const id = k.replace(/^exemplo:/, ''); if (EXAMPLES[id]) return `# ${EXAMPLES[id].name}\n\n${await EXAMPLES[id].load()}`;
  throw new Error(`O guia não tem o tema "${topic}". Temas: ${Object.keys(T).join(', ')}${ex.length ? `, ${ex.map((e) => 'exemplo:' + e).join(', ')}` : ''}.`);
}
