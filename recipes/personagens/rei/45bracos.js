/* ---------- braços: braceletes, mangas, luvas e braçadeiras. Lado esquerdo (+X), depois espelha ---------- */
const AE = J.forearm_L, AP = J.hand_L, AT = vn(vs(AP, AE)), AO = vn(vs([1, 0, 0], vm(AT, AT[0]))), AF = vx(AT, AO), LA = vdist(AE, AP), bPele = bvhOf(PELE);
// curva lisa por uma tabela [x, valores…]
const liso = (T) => (x) => { let i = 0; while (i < T.length - 2 && T[i + 1][0] < x) i++; const a = T[Math.max(0, i - 1)], b = T[i], c = T[i + 1], d = T[Math.min(T.length - 1, i + 2)], L = c[0] - b[0], t = clamp((x - b[0]) / L, 0, 1), t2 = t * t, t3 = t2 * t; return b.slice(1).map((_, k) => { k++; const m1 = (c[k] - a[k]) / (c[0] - a[0]) * L, m2 = (d[k] - b[k]) / (d[0] - b[0]) * L; return (2 * t3 - 3 * t2 + 1) * b[k] + (t3 - 2 * t2 + t) * m1 + (3 * t2 - 2 * t3) * c[k] + (t3 - t2) * m2; }); };
const volta_ = (a) => Math.atan2(Math.sin(a), Math.cos(a)), bico = (a, c, w, p = 1.4) => Math.max(0, 1 - Math.abs(volta_(a - c)) / w) ** p;
const cBr = (t) => va(AE, vm(AT, t * LA)), dirBr = (a) => va(vm(AO, Math.sin(a)), vm(AF, Math.cos(a)));
const rBr = liso([[-0.2, 0.089], [0, 0.0865], [0.2, 0.084], [0.4, 0.081], [0.6, 0.0725], [0.78, 0.0615], [0.9, 0.0565], [1, 0.057], [1.2, 0.063]]);
const noBr = (a, t, h = 0) => va(cBr(t), vm(dirBr(a), rBr(t)[0] + h));
// quadro BRACELETES da folha (primeiro desenho): a = volta no braço (0 = frente, 90 = fora), t = do cotovelo ao punho
const BRA = (x, y) => { const cx = 824 + (y - 640) * 0.09, hw = lerp(37, 33, S01(640, 745, y)), u = (x - cx) / hw, k = Math.abs(u); return [35 * DEG + Math.sign(u) * (k < 0.94 ? Math.asin(k) : Math.asin(0.94) + (k - 0.94) * 2.2), 0.06 + (y - 605) * 0.00593]; };
const BRM = mapa(0.0019, (x, y, h = 0) => { const [a, t] = BRA(x, y); return noBr(a, t, h + 0.016 * S01(652, 604, y) ** 1.6); }, true);
const NBR = dirBr(195 * DEG), outraBanda = (m) => m.warp((v) => { const p = [v.x, v.y, v.z]; return vs(p, vm(NBR, 2 * vd(vs(p, AE), NBR))); }).flip();
const raioBr = (a, t) => { const d = dirBr(a), c = cBr(t); let r = 0; for (const b of [bPele, bCorpo]) { const k = b.raycast(va(c, vm(d, 0.105)), vm(d, -1), 0.105); if (k) r = Math.max(r, vd(vs(k.p, c), d)); } return r || 0.042; };
const BRACELETE = cache('rei-bracelete2', [], () => {
  const O = [], G = [], V_ = [], K = [], f = (P, o) => O.push(tira(P, BRM, { a: 0.5, ...o }));
  const FORA = [[843.8, 604.7], [830.9, 616, 1], [814.9, 627, 1], [801, 641], [794, 648, 1], [791.6, 656, 1], [792.6, 666, 1], [796.6, 677, 1], [802.5, 687.5, 1], [811, 698, 1], [818, 709, 1], [821.6, 719, 1], [822, 737], [864, 737], [860.5, 700, 1], [860, 670, 1], [857.4, 647, 1], [848.8, 622, 1]], sulco = distL([[838, 690], [830, 660], [842, 640], [846, 616]]);
  K.push(chapa(FORA, BRM, { alto: 0.003, bisel: 7, aresta: 2.6, passo: 2, esp: 0.006, friso: false, rel: (x, y) => 0.0016 * Math.sin(sulco(x, y) * 0.9) * S01(740, 700, y) }).placa);
  // aro grosso de ouro, do espinho do cotovelo até o punho, com o filete de dentro
  f([[843.8, 604.7, 1], [831, 616.6, 5.4], [815.4, 628, 7], [802, 642, 8], [795.6, 651.6, 8.6], [795, 664, 8], [799.4, 677, 7.4], [805.6, 688, 6.8], [814, 699.4, 6], [820.4, 711, 5], [823.4, 724, 2.4]], { alto: 0.002, a: 0.56 });
  f([[842.6, 614, 1], [829, 626.4, 3.4], [814.6, 637, 4], [804.6, 647, 4.4], [802.4, 657, 4.2], [804.6, 669, 3.8], [809.6, 681.4, 3.4], [817.4, 692.4, 3.2], [823.6, 703, 2.8], [825.6, 716, 1]], { alto: 0.002, perfil: 'gume', a: 0.7 });
  // costela de fora, dupla
  f([[843.8, 604.7, 1.2], [847.6, 618, 4.6], [852.6, 636, 5], [857.6, 650, 5.4], [859.6, 666, 5], [859.2, 684, 5], [858.4, 700, 4.6], [859.8, 713, 4], [861.4, 724, 2]], { alto: 0.002 }); f([[845.6, 616, 1], [849.4, 638, 3], [853.4, 655, 3.2], [854.4, 676, 3.2], [853.4, 698, 2.8], [854.4, 711, 1]], { alto: 0.002, perfil: 'gume', a: 0.7 });
  // costela em S que abraça a cúpula e desce até o nó do punho
  f([[845.4, 620, 1.4], [845, 629, 5], [838, 640, 5.6], [826.4, 645.8, 6], [817.6, 653.4, 6.4], [814.6, 664.6, 6.4], [816.8, 676, 6.4], [823.6, 685.4, 6.4], [831, 694.4, 6.4], [834.6, 705, 6.4], [833.8, 715, 6.4], [829.6, 724, 5.8], [826.4, 733, 3]], { alto: 0.0045, a: 0.6 });
  O.push(tira([[824.4, 722], [830, 727.6], [827, 736], [820.6, 735.4], [819, 728.4]].map((p) => [...p, 3.6]), sobe(BRM, 0.006), { fechada: true, a: 0.6 }));
  // cúpula de vidro escuro com o fio por cima, cristais e folhas
  V_.push(chapa([[819, 664, 1], [823, 653.6, 1], [832, 651, 1], [838.6, 658, 1], [840.6, 670, 1], [837, 681, 1], [830, 684, 1], [822.6, 676, 1]], sobe(BRM, 0.002), { alto: 0.0135, bisel: 13, aresta: 1.8, passo: 1.4, esp: 0.004, friso: false }).placa); f([[822.6, 652.6, 1], [832.4, 652.4, 3], [839.4, 660.6, 3.4], [842.2, 672, 3], [840.6, 684, 1]], { alto: 0.007, perfil: 'cana' });
  G.push(gema([[838.6, 644], [845, 650], [851.6, 664], [852, 684], [846.6, 688], [844, 674], [842.6, 661]], sobe(BRM, 0.003), { alto: 0.42, mesa: 0.42 }), gema([[816, 642.6], [823, 633.6], [835, 628], [839.6, 630.6], [833, 637.4], [822, 642.4]], sobe(BRM, 0.003), { alto: 0.24, mesa: 0.5 }));
  V_.push(gema([[838.6, 712.6], [846, 707.6], [853, 712.4], [853.6, 721], [844.6, 725.4], [838, 721.6]], sobe(BRM, 0.002), { alto: 0.3, mesa: 0.5 }), gema([[822.4, 697], [827.6, 700], [829.6, 708.6], [825.6, 713.6]], sobe(BRM, 0.002), { alto: 0.4, mesa: 0.5 }));
  O.push(moldura([[839.6, 701], [851, 688], [855, 707.6]], sobe(BRM, 0.003), { w: 3, a: 0.005, e: 0.006, passo: 0.9 })); K.push(enche(contorno([[841, 700.6], [850.4, 690], [853.8, 705.6]], 1), 1.4).warp((v) => BRM(v.x, v.y, 0.005)).flip());
  f([[830.6, 686, 1], [836.4, 688.4, 3.6], [840.4, 695, 1]], { alto: 0.005, perfil: 'gume' }); f([[799.6, 657.4, 1], [806.4, 656, 4.6], [815, 649.6, 1]], { alto: 0.006, perfil: 'gume', a: 0.7 }); f([[806.6, 655, 3.4], [804.6, 664.6, 3.4], [808, 674.6, 1]], { alto: 0.005, perfil: 'gume', a: 0.7 }); f([[810, 684.6, 1], [817.6, 685.6, 3.4], [825.4, 692.6, 1]], { alto: 0.005, perfil: 'gume' }); f([[832.6, 722.6, 1.2], [838.4, 728, 4.6], [847, 729.6, 5], [855.6, 725.4, 4.6], [861, 716.6, 1.6]], { alto: 0.004 });
  G.push(gema([[861, 721.6], [865.4, 731], [861.4, 740], [857.6, 731]], sobe(BRM, 0.007), { alto: 0.6, mesa: 0.45 })); O.push(moldura([[861, 718.4], [867, 731], [861.4, 743], [856, 731]], sobe(BRM, 0.004), { w: 2.2, a: 0.0062, e: 0.008, passo: 0.8, perfil: FILETE }));
  const meia = (L) => { const m = join(L); return [m, outraBanda(m)]; };
  // punho: aro duplo, faixa escura e aro largo que termina num espinho para baixo, do lado de fora
  const A0 = 112 * DEG, alto = (a) => 0.842 - 0.03 * bico(a, 96 * DEG, 30 * DEG, 1.2) - 0.03 * bico(a, 276 * DEG, 34 * DEG, 1.2) + 0.012 * Math.cos(a - A0), baixo = (a) => 0.972 + 0.016 * Math.cos(a - A0), desce = (a) => 0.15 * bico(a, A0, 30 * DEG, 1.5) + 0.06 * bico(a, 292 * DEG, 28 * DEG, 1.5), n = 144;
  const PUN = [[0, -0.006, 0], [0, 0.003, 0.7], [0.03, 0.0068, 1], [0.09, 0.0066, 0.7], [0.14, 0.0034, 0.12], [0.2, 0.0034, 0.12], [0.24, 0.0064, 0.7], [0.29, 0.0064, 1], [0.33, 0.002, 0.2], [0.35, -0.001, 0], [0.5, -0.001, 0], [0.52, 0.003, 0.3], [0.56, 0.0092, 1], [0.62, 0.0096, 0.7], [0.68, 0.0068, 0.16], [0.78, 0.0062, 0.12], [0.87, 0.0084, 0.4], [0.94, 0.0112, 1], [0.99, 0.0096, 1], [1, 0.004, 0.5], [1, -0.005, 0]], pn = (i, v, h) => { const a = i / n * TAU; return noBr(a, lerp(alto(a), baixo(a), v) + desce(a) * S01(0.5, 1, v), h + 0.008 * bico(a, A0, 30 * DEG, 1.5) * v); };
  const punho = gridSurface(n, PUN.length - 1, (i, j) => pn(i, PUN[j][0], PUN[j][1]), { wrapU: true, flip: true }).mask('fio', (v) => PUN[Math.min(PUN.length - 1, Math.floor(v.i / n))][2]).shade(40);
  K.push(gridSurface(n, 3, (i, j) => pn(i, lerp(0.33, 0.54, j / 3), 0.0022 + 0.0012 * Math.sin(i * 1.4)), { wrapU: true, flip: true }));
  const L = { ouro: join([...meia(O), punho]), gema: join(meia(G)), vidro: join(meia(V_)), escuro: join(meia(K)).shade(48) }; return Object.fromEntries(Object.entries(L).map(([k, m]) => [k, join([m, espelha(m)])]));
});
/* manga azul-noite por baixo do bracelete, com a boca em V na dobra do braço */
const MANGA = cache('rei-manga1', [], () => {
  const n = 96, m = 64, topo = (a) => { const q = Math.abs(volta_(a)) / DEG; return 0.05 - 0.17 * S01(4, 74, q) + 0.03 * S01(90, 180, q); }, r = (a, t) => { let s = 0, w = 0; for (const [i, j, k] of [[0, 0, 2], [0.16, 0, 1], [-0.16, 0, 1], [0, 0.03, 1], [0, -0.03, 1]]) { s += raioBr(a + i, t + j) * k; w += k; } return s / w; };
  const P = (a, t, h) => va(cBr(t), vm(dirBr(a), r(a, t) + h)), dob = (a, t) => 0.0055 + 0.0028 * Math.sin(t * 46 + 2.4 * Math.sin(a * 2 + 1)) * S01(0.6, 0.2, t) + 0.0012 * noise(a * 3, t * 30, 4);
  const p = gridSurface(n, m, (i, j) => { const a = i / n * TAU, t = lerp(topo(a), 1.03, (j / m) ** 1.1); return P(a, t, dob(a, t) + 0.004 * S01(0.05, 0, j / m)); }, { wrapU: true, flip: true });
  const vivo = tube(Array.from({ length: 72 }, (_, i) => { const a = i / 72 * TAU; return P(a, topo(a), 0.0095); }), { radius: 0.0026, closed: true, segments: 8, steps: 144 }), v2 = tube(Array.from({ length: 72 }, (_, i) => { const a = i / 72 * TAU; return P(a, topo(a) + 0.055, 0.0085); }), { radius: 0.0016, closed: true, segments: 6, steps: 144 });
  return { pano: join([p, espelha(p)]), vivo: join([vivo, v2, espelha(join([vivo, v2]))]) };
});
/* mão: luva de couro em gomos, com as pontas dos dedos e a raiz do polegar de fora */
const CAD = ['thumb', 'index', 'middle', 'ring', 'pinky'].map((n) => { const a = J[n + '_L'], b = J[n + '2_L'], c = J[n + '3_L']; return [a, b, c, va(c, vm(vs(c, b), n === 'thumb' ? 0.8 : 0.95))]; });
const noDedo = (p) => { let q = null; CAD.forEach((C, f) => { let s = 0; const T = vdist(C[0], C[1]) + vdist(C[1], C[2]) + vdist(C[2], C[3]); for (let k = 0; k < 3; k++) { const a = C[k], u = vs(C[k + 1], a), l = vl(u), t = clamp(vd(vs(p, a), u) / (l * l), 0, 1), o = va(a, vm(u, t)), d = vdist(p, o); if (!q || d < q.d) q = { f, s: (s + t * l) / T, d, L: T, o, u: vm(u, 1 / l), raw: k === 0 ? vd(vs(p, a), u) / l : 1 }; s += l; } }); return q; };
const LUVA = cache('rei-luva1', [], () => {
  const sel = PELE.clip((v) => Math.min(v.x - 0.3, vd(vs([v.x, v.y, v.z], AE), AT) / LA - 0.93, v.y - 0.8)).refine({ edge: 0.0026, limit: 90000 });
  const luva = sel.clip((v) => { const p = [v.x, v.y, v.z], q = noDedo(p); if (q.raw <= 0 && q.f) return 1; if (!q.f) { const fr = vd(vs(p, q.o), vn([-0.25, 0.75, 0.62])) / q.d, jan = Math.max(0.16 - q.s, q.s - 0.44, 0.02 - fr * 0.6); return Math.min(0.72 - q.s, jan) * q.L; } return (0.69 - q.s) * q.L; });
  const dente = (x) => { const f = x - Math.floor(x); return f < 0.82 ? 0.35 + 0.65 * (f / 0.82) ** 1.4 : 1 - (f - 0.82) / 0.18 * 0.65; }, gomo = (v) => { const q = noDedo([v.x, v.y, v.z]); return q.raw > 0.002 ? [dente(q.s * q.L / 0.0125), S01(0, 0.012, q.raw)] : [0, 0]; };
  const g = luva.mask('fio', (v) => { const [d, w] = gomo(v); return S01(0.8, 0.98, d) * w; }).displace((v) => { const [d, w] = gomo(v); return 0.0014 + 0.0021 * d * w + 0.0007 * noise(v.x * 90, v.y * 90, v.z * 90) * (1 - w); });
  return join([g, espelha(g)]).shade(46);
});
/* chapa das costas da mão: azul com moldura de ouro e o V sobre os nós dos dedos */
const bLuva = bvhOf(LUVA), maoX = (z, y) => { const zc = lerp(0.066, 0.088, clamp((1.156 - y) / 0.13, 0, 1)); for (let k = 0; k < 24; k++) { const q = lerp(z, zc, k / 24), r = bLuva.raycast([0.62, y, q], [-1, 0, 0], 0.32); if (r) return r.p[0] - 1.1 * Math.abs(z - q); } return 0.44; };
const maoL = (z, y) => { let s = 0, w = 0; for (const [i, j, k] of [[0, 0, 2], [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 0.6], [-1, 1, 0.6], [1, -1, 0.6], [-1, -1, 0.6]]) { s += maoX(z + i * 0.007, y + j * 0.007) * k; w += k; } return s / w; };
const HM = mapa(0.0019, (x, y, h = 0) => { const Y = 1.158 - (y - 757) * 0.00188, z = lerp(0.066, 0.086, (y - 757) / 68) - (x - 909 - (y - 757) * 0.04) * 0.0019, e = 0.004, X = maoL(z, Y), n = vn([1, -(maoL(z, Y + e) - maoL(z, Y - e)) / (2 * e), -(maoL(z + e, Y) - maoL(z - e, Y)) / (2 * e)]); return va([X, Y, z], vm(n, h)); }, true);
const PLACAM = cache('rei-placa-mao1', [], () => {
  const O = [], G = [], f = (P, o) => O.push(tira(P, HM, { a: 0.5, fundo: 0.004, ...o }));
  const az = chapa([[896, 752], [889, 768, 1], [886, 784, 1], [887, 799], [899, 808, 1], [912, 822], [928, 807, 1], [940, 796], [936, 778, 1], [927, 752]], HM, { alto: 0.0022, bisel: 4, aresta: 2.2, passo: 1.8, esp: 0.003, friso: false, rel: (x, y) => 0.0012 * Math.cos((x - 911) * 0.55) }).placa;
  f([[884, 796.4, 2], [890, 800.4, 5.6], [900, 808, 7], [912, 819.6, 8.6], [924, 809.6, 7.4], [934, 800, 6], [942, 793, 2]], { alto: 0.003, a: 0.55 }); f([[884, 797, 1], [884.4, 804, 3.6], [889, 812, 1]], { alto: 0.002 }); f([[941.6, 794, 1], [942, 802, 3.8], [936, 812, 1]], { alto: 0.002 }); O.push(lamina([[907, 812], [909.6, 821], [911.8, 830]], [[917, 812], [914.4, 821], [912.2, 830]], sobe(HM, 0.004), { e: 0.36, n: 10 }));
  f([[905, 750, 1.4], [902.4, 766, 4], [906, 782, 4.4], [910.4, 796, 4], [912, 810, 2]], { alto: 0.003 }); f([[906, 750, 1.4], [913, 766, 3.8], [920.6, 779, 4], [917, 794, 3.8], [913, 809, 1.6]], { alto: 0.003 }); f([[894, 752, 1.4], [887.4, 768, 3.4], [885.4, 784, 3.4], [886.6, 797, 1.4]], { alto: 0.002 }); f([[928, 752, 1.4], [936, 769, 3.4], [939.4, 783, 3.2], [941, 795, 1.4]], { alto: 0.002 });
  f([[892, 773, 0.8], [894.6, 785, 2.6], [899.4, 797, 0.8]], { alto: 0.0025, perfil: 'gume' }); f([[930.6, 771, 0.8], [929.6, 785, 2.6], [924.6, 797, 0.8]], { alto: 0.0025, perfil: 'gume' });
  G.push(gema([[911, 768], [915.6, 779], [912, 795], [908, 781]], sobe(HM, 0.002), { alto: 0.5, mesa: 0.4 }));
  const dois = (m) => join([m, espelha(m)]); return { azul: dois(az), ouro: dois(join(O)), gema: dois(join(G)) };
});
/* braçadeira do braço: couro escuro com cercadura e volutas de prata, em ponta do lado de fora */
const UE = J.upperarm_L, UT = vn(vs(AE, UE)), UO = vn(vs([1, 0, 0], vm(UT, UT[0]))), UF = vx(UT, UO), LU = vdist(UE, AE);
const noUm = (() => { const M = {}; const r = (i, j) => { const k = i + ',' + j; if (M[k] === undefined) { const a = i / 48 * TAU, c = va(UE, vm(UT, j / 60 * LU)), d = va(vm(UO, Math.sin(a)), vm(UF, Math.cos(a))), q = bCorpo.raycast(va(c, vm(d, 0.105)), vm(d, -1), 0.105); M[k] = q ? vd(vs(q.p, c), d) : 0.06; } return M[k]; }; const s = (i, j) => { i = ((i % 48) + 48) % 48; return (r(i, j) * 2 + r((i + 1) % 48, j) + r((i + 47) % 48, j) + r(i, j + 1) + r(i, j - 1)) / 6; }; return (a, t, h = 0) => { const u = ((a / TAU * 48) % 48 + 48) % 48, w = t * 60, i = Math.floor(u), j = Math.floor(w), f = u - i, g = w - j, R0 = lerp(lerp(s(i, j), s(i + 1, j), f), lerp(s(i, j + 1), s(i + 1, j + 1), f), g) + h; return va(va(UE, vm(UT, t * LU)), va(vm(UO, Math.sin(a) * R0), vm(UF, Math.cos(a) * R0))); }; })();
const UM_ = mapa(1, (x, y, h = 0) => noUm(x / 0.066, y / LU, h), true);
const BRACAD = cache('rei-bracadeira1', [], () => {
  const c = 0.47 * LU, meia = 0.021, sup_ = (a) => c - meia - 0.004 * bico(a, 90 * DEG, 50 * DEG, 1), inf = (a) => c + meia + 0.026 * bico(a, 90 * DEG, 40 * DEG, 1.1), n = 120, P = [], K = gridSurface(n, 10, (i, j) => { const a = i / n * TAU, v = j / 10; return UM_(a * 0.066, lerp(sup_(a), inf(a), v), 0.0045 - (j === 0 || j === 10 ? 0.006 : 0)); }, { wrapU: true, flip: true });
  const anel_ = (f, w, d) => { const q = Array.from({ length: 60 }, (_, i) => { const a = i / 60 * TAU; return [a * 0.066, f(a) + d, w]; }), M = 60; return gridSurface(120, 8, (i, j) => { const a = i / 120 * TAU, b = [[0, -1], [0, 0.3], [0.12, 0.85], [0.3, 1], [0.5, 0.82], [0.7, 1], [0.88, 0.85], [1, 0.3], [1, -1]][j]; return UM_(a * 0.066, f(a) + d + (b[0] - 0.5) * w, 0.0045 + (b[1] < 0 ? -0.004 : b[1] * w * 0.5)); }, { wrapU: true, flip: true }).mask('fio', (v) => [0, 0.5, 1, 1, 0.5, 1, 1, 0.5, 0][Math.min(8, Math.floor(v.i / 120))]); };
  P.push(anel_(sup_, 0.006, 0.003), anel_(inf, 0.006, -0.003));
  // volutas em S encadeadas e uma fileira de contas na ponta de fora
  for (let k = 0; k < 18; k++) { const x = (k + 0.5) / 18 * TAU * 0.066, s = 0.0098, q = [[-0.5, 0.5], [0.3, 0.62], [0.62, 0.1], [0.1, -0.12], [-0.1, 0.12], [-0.62, -0.1], [-0.3, -0.62], [0.5, -0.5]]; P.push(tira(q.map(([u, v], i) => [x + u * s, c + v * s * 1.2, i === 0 || i === 7 ? 0.0009 : 0.0024]), sobe(UM_, 0.0045), { a: 0.6, perfil: 'cana', passo: 0.0016 }), bola(0.0022, 2).move(...UM_(x + 0.0115, c, 0.0055))); }
  for (const [u, v] of [[0, 0.036], [-0.011, 0.03], [0.011, 0.03], [0, 0.026], [-0.02, 0.0245], [0.02, 0.0245]]) P.push(bola(0.0034, 2).move(...UM_(90 * DEG * 0.066 + u, c + v, 0.0055)));
  const dois = (m) => join([m, espelha(m)]); return { couro: dois(K), prata: dois(join(P)) };
});
