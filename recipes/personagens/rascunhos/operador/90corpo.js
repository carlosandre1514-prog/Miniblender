/* ---------- montagem ---------- */
function operador() {
  add('Calça', calcaP, calcaMat()); for (const s of [1, -1]) add('Barra da calça' + (s > 0 ? ' esquerda' : ' direita'), barraV(s), barraMat()); add('Blusa', cache('op-blusa-presa', [ops, OMBRO_CHEIO, OMBRO_ALTO, ALVO, vincosOmbro, 3], () => naCinta(mangaV)), blusaMat()); gola(); colete(); frentePorta(); mochila(); pernas(); botas(); bracos(); luvas(); capacete(); fones(); oculos(); balaclava(); rosto(); jugular(); extras();
}
