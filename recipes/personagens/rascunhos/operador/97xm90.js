luvas(); for (const s of [1, -1]) { add('Malha do punho' + ladoN(s), malhaV(s), mat('knit', { color: '#303136', size: 0.0026 })); add('Punho' + ladoN(s), punhoV(s), mat({ color: '#555' })); }
for (const [n, x] of [['Régua D', -0.345], ['Régua E', 0.345]]) add(n, join([-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [-1, 1].map((c) => box(0.0006, 0.0006, 0.0006).move(x + a * 0.06, 0.905 + b * 0.1, 0.045 + c * 0.06))))));
log(JSON.stringify(Object.fromEntries(Object.entries(J).filter(([k]) => /_L$/.test(k) && /hand|thumb|index|middle|ring|pinky/.test(k)).map(([k, v]) => [k, v.map((x) => +x.toFixed(4))]))));
camera({ az: 0, el: 2, fov: 24 }); scene({ light: 'grafite', turn: 90, exposure: 2.2, bg: ['#1a1a20', '#3b3e48', '#5d6270'] });
