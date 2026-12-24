// Bule de porcelana
const h = param('altura', 0.15, { min: 0.08, max: 0.3, label: 'Altura' });
const cor = param('cor', '#2f6f8f', { label: 'Esmalte' });
const corpo = lathe(smooth2([[0, 0], [0.045, 0], [0.05, 0.004], [0.075, 0.03], [0.085, 0.065], [0.072, 0.1], [0.045, 0.122], [0.042, 0.128]], 6), { segments: 96 }).scale(h / 0.15);
const k = h / 0.15;
const casca = corpo.solidify(0.004 * k, { offset: 1 });
const bico = tube([[0.06 * k, 0.045 * k, 0, 0.02 * k], [0.1 * k, 0.06 * k, 0, 0.014 * k], [0.115 * k, 0.1 * k, 0, 0.009 * k], [0.135 * k, 0.125 * k, 0, 0.007 * k]], {});
const alca = tube([[-0.07 * k, 0.095 * k, 0], [-0.115 * k, 0.1 * k, 0], [-0.13 * k, 0.065 * k, 0], [-0.1 * k, 0.03 * k, 0], [-0.075 * k, 0.035 * k, 0]], { radius: 0.007 * k });
const bule = sdf.mesh(casca).add([sdf.mesh(bico), sdf.mesh(alca)], 0.008 * k).mesh({ detail: 110 });
const esm = mat('glaze', { color: cor });
add('Bule', bule, esm);
const tampa = lathe(smooth2([[0, 0.022], [0.006, 0.022], [0.009, 0.017], [0.005, 0.011], [0.02, 0.008], [0.043, 0.0], [0.043, -0.004], [0, -0.004]], 5), { segments: 64 }).scale(k);
add('Tampa', tampa, esm, { at: [0, 0.129 * k, 0] });
add('Bandeja', box(0.42, 0.018, 0.28).bevel({ width: 0.006, segments: 3 }), mat('wood', { color: '#a06a3c' }), { at: [0.0, -0.009, 0] });
log('altura', h);
camera({ az: 28, el: 20, fov: 28 });
