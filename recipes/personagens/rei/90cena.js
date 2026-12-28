/* ---------- cena ---------- */
const soMao = PELE.clip((v) => Math.min(vd(vs([Math.abs(v.x), v.y, v.z], AE), AT) / LA - 0.9, Math.abs(v.x) - 0.3)), soPe = PES.clip((v) => 0.13 - v.y);
const poe = (nome, o, m) => { for (const [k, x] of Object.entries(o)) add(nome + ' ' + k, x, m[k] ?? MR[k]); };
add('Rosto', ROSTO, MR.pele); add('Tronco', TRONCO, MR.pele); add('Mãos', soMao, MR.pele); add('Pés', join([soPe, espelha(soPe)]), MR.pele); add('Olhos', h.eyes.move(0, SOLA, 0), MR.olho);
add('Cabelo', JUBA, MR.cabelo); add('Barba', BARBA, MR.barba); add('Sobrancelhas', SOBR, MR.sobr); add('Couro cabeludo', COURO, MR.couroC);
poe('Coroa', COROA, { vidro: MR.vidroO }); poe('Colar', COLAR, {}); poe('Ombreiras', OMB, { gema: MR.gemaO, vidro: MR.vidroO }); poe('Cinto', CINTO, { corrente: MR.corrente });
poe('Braceletes', BRACELETE, {}); poe('Mangas', MANGA, { pano: MR.manga }); add('Luvas', LUVA, MR.luva); poe('Costas da mão', PLACAM, {}); poe('Braçadeiras', BRACAD, {});
poe('Saia', SAIA, { pano: MR.saia }); poe('Tabardo', TABARDO, { pano: MR.saia }); poe('Véu', VEU, { lados: MR.agua, meio: MR.agua }); add('Correntes', CORR, MR.corrente); add('Calça', CALCA, MR.calca);
poe('Xale', XALE, { pano: MR.xaleM, manga: MR.saia }); poe('Capa', CAPA, { pano: MR.capa, xale: MR.capaX });
poe('Greaves', GREVA, {}); poe('Tornozeleiras', ASA, {}); add('Botas', BOTA, MR.bota); poe('Sandálias', SANDALIA, {});
camera({ az: 14, el: 4, fov: 22, target: [0, 1.04, 0], dist: 6.4 }); scene({ light: 'duelo', exposure: 1.5, look: 'natural', bg: '#070a12', bloom: 0.08 });
