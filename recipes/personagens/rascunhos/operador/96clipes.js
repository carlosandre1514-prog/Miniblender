/* ---------- animações: biblioteca de movimentos do estúdio + visão noturna e pistola deste operador ---------- */
function movimentos({ r }) {
  // encaixe de arma longa na mão direita; medidas da M4A1 com a coronha recolhida, por causa do colete
  r.gunSocket('Encaixe da arma', M4A1); const E = 'Encaixe da arma';
  // peças que se mexem na arma, com o nome e o lugar que têm no modelo da M4A1; a malha dela entra aqui
  for (const [n, at] of Object.entries({ eixo_carregador: [0.1298, 0.06, 0], eixo_carregador_novo: [0.1298, 0.06, 0], eixo_ferrolho: [0.14, 0.08, 0], eixo_gatilho: [0.057, 0.0422, 0], eixo_retem: [0.0913, 0.0452, 0.013], eixo_retem_ferrolho: [0.0962, 0.053, -0.013], eixo_alavanca: [-0.02, 0.096, 0], eixo_capsula: [0.18, 0.08, 0] })) joint(n, at, [], { parent: E, loose: true });
  const fuzil = { ...M4A1, parts: { mag: 'eixo_carregador', spare: 'eixo_carregador_novo', bolt: ['eixo_ferrolho', 0.09], trigger: ['eixo_gatilho', 14], release: ['eixo_retem', 0.0026], catch: ['eixo_retem_ferrolho', 9], handle: ['eixo_alavanca', 0.09], shell: 'eixo_capsula' },
    // o carregador do lado esquerdo do peito, guardado de cabeça para baixo
    pouch: { at: [0.0781, 1.3575, 0.1893], up: [-0.102, 0.993, 0.052], front: [0.193, -0.031, 0.981], piece: 'Carregador 3' } };
  r.bulk = { side: 0.225, front: 0.235, back: 0.22, top: 1.38 };
  r.motion(['Parado', 'Andar', 'Correr', 'Pular', 'Agachado', 'Acenar', 'Sinal de parar', 'Sinal de avançar']);
  r.motion(['Arma baixa', 'Andar com arma', 'Correr com arma', 'Mirar', 'Andar mirando', 'Agachado mirando', 'Atirar', 'Recarregar', 'Recarga vazia'], fuzil);
  // pistola no coldre da coxa direita: cano para o chão, alto do ferrolho para a frente
  const pistola = { sidearm: { piece: 'Pistola', hold: PISTOLA, holster: { at: [-0.2405, 0.9649, -0.0523], barrel: [0.0008, -0.9996, -0.0282], up: [-0.03, -0.0282, 0.9992] },
    parts: { mag: 'Carregador da pistola', bolt: ['Ferrolho da pistola', 0.039], trigger: ['Gatilho da pistola', 16], release: ['Retém da pistola', 0.0018], shell: 'Cápsula da pistola' } } };
  r.motion(['Sacar pistola', 'Mirar pistola', 'Atirar pistola', 'Guardar pistola'], pistola);
  /* visão noturna: a mão pega os tubos, baixa o braço 120°, o carrinho avança e a ponte nivela os tubos na frente dos olhos */
  const rx = (v, g) => { const c = Math.cos(g * DEG), s = Math.sin(g * DEG); return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c]; };
  const giro = (q) => ({ a: NV.giroA * q, s: NV.sai * S01(0.55, 1, q), b: NV.giroB * S01(0.45, 1, q) });
  const noTubo = (v, q) => { const g = giro(q); return va(NV.A, rx(va(va(vs(NV.B, NV.A), vm(NV.u, g.s)), rx(v, g.b)), g.a)); }, rumo = (v, q) => { const g = giro(q); return rx(rx(v, g.b), g.a); };
  const trilhas = (f, T, n = 24) => { const K = Array.from({ length: n + 1 }, (_, i) => (T * i) / n), t = (g) => K.map((x) => [x, { ...g(giro(f(x))), ease: 'linear' }]); return { 'Eixo do braço': t((g) => ({ rot: [g.a, 0, 0] })), 'Trilho do braço': t((g) => ({ at: vm(NV.u, g.s) })), 'Eixo da ponte': t((g) => ({ rot: [g.b, 0, 0] })) }; };
  const T = 1.75, desce = (t) => S01(0.52, 0.98, t);
  const pegaTubo = (p, t, q) => {
    const w = S01(0, 0.44, t) * (1 - S01(1.14, T, t)), m = S01(0.05, 0.42, t) * (1 - S01(0.95, 1.4, t)), solta = S01(1.0, 1.14, t), mao = S01(0.3, 0.5, t) * (1 - S01(0.98, 1.12, t));
    p.turn('spine', [1.5 * m, 0, 0]).turn('chest', [1 * m, -3 * m, 0]).turn('clavicle_R', [0, 8 * m, -16 * m]).turn('neck', [7 * m, 0, 0]).turn('head', [9 * m, 0, 0]).plant();
    const H = (v) => p.point('head', v), D = (v) => vs(H(va(NV.A, v)), H(NV.A)), folga = 0.035 * (1 - S01(0.3, 0.48, t)) + 0.03 * solta;
    p.goal('R', w, { at: H(noTubo([-0.112, -0.036, 0.107 + folga], q)), fingers: D(rumo([1, 0.12, -0.05], q)), palm: D(rumo([0, 0, -1], q)), pole: [-0.8, -1, 0.1] }, [-0.04, 0, 0.12]);
    p.curl('R', { thumb: 0.35 * mao, index: 0.55 * mao, middle: 0.55 * mao, ring: 0.55 * mao, pinky: 0.55 * mao });
  };
  r.clip('Ativar visão noturna', { seconds: T, cues: [[0.5, 'Pega a visão noturna'], [0.98, 'Trava na frente dos olhos']], extra: trilhas(desce, T) }, (p, t) => pegaTubo(p, t, desce(t)));
  r.clip('Desativar visão noturna', { seconds: T, cues: [[0.5, 'Pega a visão noturna'], [0.98, 'Trava no alto do capacete']], extra: trilhas((t) => 1 - desce(t), T) }, (p, t) => pegaTubo(p, t, 1 - desce(t)));
  anim('Visão noturna ligada', { seconds: 1, loop: true }, trilhas(() => 1, 1, 1));
}
