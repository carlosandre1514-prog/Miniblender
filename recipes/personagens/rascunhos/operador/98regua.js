// quadros de comparação: cubinhos nos cantos fazem o enquadramento sair sempre igual (escala conhecida)
const QUADROS = { corpo: [0, 0.945, 0, 2.45], pernas: [0, 0.78, 0, 1.35], peito: [0, 1.3, 0, 1.15], cabeca: [0, 1.66, 0.02, 0.62] };
for (const [n, [x, y, z, s]] of Object.entries(QUADROS)) addFixa('Régua ' + n, join([-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [-1, 1].map((c) => box(0.002 * s, 0.002 * s, 0.002 * s).move(x + a * 0.16 * s, y + b * 0.39 * s, z + c * 0.16 * s))))), mat({ color: '#3a3b42' }));
