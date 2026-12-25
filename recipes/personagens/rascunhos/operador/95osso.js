/* ---------- esqueleto: pano dobra com o corpo, equipamento acompanha o osso, joelheira e cotoveleira giram metade da junta ---------- */
function ossos() {
  // o corpo de referência desce pela mesma curva da roupa; a cabeça desceu um pouco menos, junto com o capacete
  const fixos = { head: [0, 1.6444, 0.0401], neck: [0, 1.539, 0.0076] }, corpo = { ...h.rig, at: h.rig.at.map((p, i) => fixos[h.rig.bones[i]] ?? baixa(p)), mesh: h.rig.mesh.warp((v) => baixa([v.x, v.y, v.z])) };
  const r = rig('Operador', { ...h, rig: corpo }), at = (n) => corpo.at[corpo.bones.indexOf(n)];
  for (const s of ['_L', '_R']) r.assist('Apoio do joelho' + s, 'shin' + s, 0.5).assist('Apoio do cotovelo' + s, 'forearm' + s, 0.5);
  return { r, at };
}
function veste({ r, at }) {
  // visão noturna: gira na base, corre no trilho e nivela os tubos
  joint('Eixo da ponte', NV.B, NVP.ponte); joint('Trilho do braço', NV.B, [...NVP.carro, 'Eixo da ponte']); joint('Eixo do braço', NV.A, [...NVP.braco, 'Trilho do braço']);
  const falta = new Set(PECAS), pega = (re) => { const l = [...falta].filter((n) => re.test(n)); l.forEach((n) => falta.delete(n)); return l; };
  const lados = [['_L', /esquerd/], ['_R', /direit/]], porLado = (re, f) => { const L = pega(re); for (const [s, q] of lados) { const l = L.filter((n) => q.test(n)); if (l.length) f(l, s); } };
  const pesos = (w, o) => { for (const k in w) delete w[k]; let t = 0; for (const k in o) t += o[k]; for (const k in o) if (o[k] > 0.004) w[k] = o[k] / t; };
  /* cabeça */
  for (const n of [...Object.values(NVP).flat()]) falta.delete(n);
  r.hold('head', [...NVP.sapata, 'Eixo do braço', ...pega(/^(Capacete|Borracha da borda|Forro do capacete|Velcro da frente|Costura do velcro|Trilho lateral do capacete|Caixas? d[oe]|Velcro de trás|Tira traseira do capacete|Alça e fitas do alto|Fita do cabo|Concha do fone|Lábio da concha|Cuba do fone|Friso do fone|Almofada do fone|Braço do fone|Aro dos óculos|Corpo dos óculos|Respiros dos óculos|Lente dos óculos|Presilhas e elástico|Rosto|Olhos|Jugular|Microfone|Bainha da balaclava)/)]);
  r.wear(pega(/^Balaclava/), { only: ['chest', 'neck', 'head'], smooth: 6 });
  r.wear(pega(/^Cabo do fone/), { smooth: 0, edit: (p, w) => { const t = S01(1.5, 1.63, p[1]); pesos(w, { head: t * t, neck: 2 * t * (1 - t), chest: (1 - t) ** 2 }); } });
  /* gola e lenço: presos ao peito, o alto acompanha um pouco o pescoço */
  r.wear(pega(/^(Gola|Pé da gola|Vivo da gola|Pesponto da gola|Viés da gola|Presilha da gola|Lenço)/), { smooth: 0, edit: (p, w) => { const t = S01(1.5, 1.6, p[1]); pesos(w, { neck: 0.4 * t, chest: 1 - 0.4 * t }); } });
  /* botas e barra */
  porLado(/^(Bota|Vivos da bota|Língua da bota|Aba da língua|Sola|Ilhoses|Abas das argolas|Cadarço|Meia) /, (l, s) => r.wear(l, { only: ['shin' + s, 'foot' + s, 'toes' + s], smooth: 3 }));
  porLado(/^Barra da calça/, (l, s) => r.wear(l, { only: ['shin' + s, 'thigh' + s], smooth: 6 }));
  /* joelheiras: casco no osso de apoio; a base acolchoada e as tiras cedem para a coxa e a canela */
  porLado(/joelheira/i, (l, s) => { const y0 = at('shin' + s)[1], duro = l.filter((n) => /^(Joelheira|Rasgos|Parafusos|Frisos|Fivela)/.test(n)), A = 'Apoio do joelho' + s;
    r.hold(A, duro); r.wear(l.filter((n) => !duro.includes(n)), { smooth: 0, edit: (p, w) => { const t = p[1] - y0, a = 0.75 * S01(0.045, 0.13, t), b = 0.75 * S01(-0.045, -0.14, t); pesos(w, { ['thigh' + s]: a, ['shin' + s]: b, [A]: 1 - a - b }); } }); });
  /* cinto e quadril */
  r.hold('hips', pega(/^(Cinturão|Fivela do cinturão|Bolso do cinto|Argolas do cinto|Bolso traseiro|Granada|Suporte da granada)/));
  const cai = (re, s) => r.wear(pega(re), { smooth: 0, edit: (p, w) => { const t = S01(0.985, 0.885, p[1]); pesos(w, { hips: 1 - t, ['thigh' + s]: t }); } });
  cai(/^(Tira do coldre ao cinto|Fivela do coldre|Regulador do coldre)/, '_R'); cai(/^(Tira da faca ao cinto|Regulador da faca|Tira da bolsa ao cinto|Regulador da bolsa)/, '_L');
  /* coxas */
  joint('Pistola', baixa([-0.27, 0.83, 0]), pega(/^Pistola /), { loose: true });
  r.hold('thigh_R', ['Pistola', ...pega(/^(Placa do coldre|Coldre|Porta-carregador de perna|Bolso de trás da coxa)|da coxa direita/)]);
  r.hold('thigh_L', pega(/^(Placa da perna|Bolso da perna|Porta-lanterna da perna|Faca na bainha)|da coxa esquerda/));
  /* braços: cotoveleira como a joelheira */
  porLado(/cotoveleira/, (l, s) => { const c = at('forearm' + s), u = V.norm(V.sub(at('hand' + s), at('upperarm' + s))), A = 'Apoio do cotovelo' + s, duro = l.filter((n) => /^(Calota|Vivo)/.test(n));
    r.hold(A, duro); r.wear(l.filter((n) => !duro.includes(n)), { smooth: 0, edit: (p, w) => { const t = V.dot(V.sub(p, c), u), a = 0.7 * S01(-0.03, -0.1, t), b = 0.7 * S01(0.03, 0.1, t); pesos(w, { ['upperarm' + s]: a, ['forearm' + s]: b, [A]: 1 - a - b }); } }); });
  const doBraco = pega(/^Emblema S\.W\.A\.T do braço|^Borda do emblema do braço/); if (doBraco.length) r.wear(doBraco, { only: ['chest', 'clavicle_L', 'upperarm_L'], smooth: 2 });
  porLado(/^(Manga|Costura do ombro)|do braço|^Bandeira|^Borda da bandeira|porta-canetas/i, (l, s) => r.wear(l, { only: ['chest', 'clavicle' + s, 'upperarm' + s, 'forearm' + s], smooth: 5 }));
  porLado(/^(Punho|Malha do punho|Aba do punho|Costura da aba)/, (l, s) => r.wear(l, { only: ['forearm' + s, 'hand' + s], smooth: 3 }));
  /* luvas: placa e barra dos nós na mão, o resto dobra com cada dedo */
  porLado(/^(Placa da luva|Aba da placa|Barra dos nós|Moldura dos nós)/, (l, s) => r.hold('hand' + s, l));
  porLado(/^(Luva|Painéis dos dedos|Reforços dos dedos|Anel do polegar|Painel do polegar|Friso da luva|Costuras da luva)/, (l, s) => r.wear(l, { only: ['forearm' + s, 'hand' + s, ...['thumb', 'index', 'middle', 'ring', 'pinky'].flatMap((d) => [d, d + 2, d + 3].map((x) => x + s))], smooth: 2 }));
  /* farda do tronco e calça */
  r.wear(pega(/^Calça$/), { only: ['hips', 'spine', 'thigh_L', 'thigh_R', 'shin_L', 'shin_R'], smooth: 6 });
  // debaixo do colete a blusa fica com o peito, e só a cava acompanha o braço
  r.wear(pega(/^Blusa$/), { smooth: 6, edit: (p, w) => { const f = S01(0.215, 0.15, Math.abs(p[0])) * S01(1.12, 1.2, p[1]); if (f > 0) for (const k in w) if (/clavicle|upperarm|spine/.test(k)) { w.chest = (w.chest ?? 0) + f * w[k]; w[k] *= 1 - f; } } });
  /* tudo o que sobra do tronco é colete, mochila e bandoleira */
  r.hold('chest', pega(/colete|S\.W\.A\.T|emblema|ombreira|carregador|bolso|fita|sinalizador|mochila|ferramenta|rádio|bastão|antena|alça|ombro|bandoleira|bloco|mosquetão|tira diagonal/i));
  if (falta.size) throw new Error('sem osso: ' + [...falta].filter((n) => !n.startsWith('Régua')).join(', '));
  return r;
}
