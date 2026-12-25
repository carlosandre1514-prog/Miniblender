/* teste: só a pistola, deitada, com o cano para a frente */
poePistola([0, 0.07, 0], [1, 0, 0], [0, 1, 0]);
const sai = (n, d) => { const q = get(n); q.at = [q.at[0] + d[0], q.at[1] + d[1], q.at[2] + d[2]]; };
if (param('aberta', false, { label: 'Aberta' })) { sai('Ferrolho da pistola', [-0.036, 0, 0]); sai('Carregador da pistola', [-0.022, -0.056, 0]); sai('Cápsula da pistola', [0.02, 0.05, 0.05]); }
scene({ light: 'ficha', exposure: 2.0 });
