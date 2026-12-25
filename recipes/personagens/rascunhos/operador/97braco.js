add('Blusa', mangaV, blusaMat()); bracos(); luvas();
// cubinhos nos cantos da área fotografada: o enquadramento fica sempre igual e a escala é conhecida
for (const [n, x] of [['Régua D', -0.27], ['Régua E', 0.27]]) add(n, join([-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [-1, 1].map((c) => box(0.002, 0.002, 0.002).move(x + a * 0.16, 1.165 + b * 0.39, c * 0.16))))));
camera({ az: 0, el: 2, fov: 24 }); scene({ light: 'grafite', exposure: 2.2, bg: ['#1a1a20', '#3b3e48', '#5d6270'] });
