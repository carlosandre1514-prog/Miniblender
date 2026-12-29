// O jogo é sempre deitado. Com o celular em pé, ou com a rotação da tela travada, a página inteira gira um quarto de volta:
// é só virar o aparelho. Tudo que mede a tela ou lê o dedo pergunta aqui, já na posição do jogo.
// Roda antes da página aparecer (não é módulo), para ela nunca surgir em pé.
(() => {
  const raiz = document.documentElement,
    toque = matchMedia('(pointer:coarse)').matches || /[?&]dedo\b/.test(location.search),
    escreve = () => toque && document.activeElement?.type === 'text' && !document.activeElement.readOnly;
  const G = (window.Giro = {
    toque,
    gira: false,
    w: 0,
    h: 0,
    mede() {
      if (G.w && escreve()) return; // com o teclado aberto a janela encolhe, mas o jogo não muda de lugar
      const W = innerWidth,
        H = innerHeight;
      G.gira = toque && H > W;
      G.w = G.gira ? H : W;
      G.h = G.gira ? W : H;
      const deitado = G.w > G.h,
        c = {
          gira: G.gira,
          deitado,
          grande: deitado && G.h >= 700,
          baixa: G.h <= 480,
          justa: deitado && G.h <= 372,
          estreita: !deitado && G.w <= 600,
          minima: G.w < 360,
          rasa: deitado && G.h < 356,
          curta: G.h <= 700,
          folgada: G.w >= 640,
        };
      for (const n in c) raiz.classList.toggle(n, c[n]);
      raiz.style.setProperty('--W', G.w + 'px');
      raiz.style.setProperty('--H', G.h + 'px');
    },
    /** lugar de um toque na tela do jogo */
    x: (e) => (G.gira ? e.clientY : e.clientX),
    y: (e) => (G.gira ? innerWidth - e.clientX : e.clientY),
    /** caixa de um elemento na tela do jogo */
    caixa(el) {
      const r = el.getBoundingClientRect();
      return G.gira ? { x: r.top, y: innerWidth - r.right, w: r.height, h: r.width } : { x: r.left, y: r.top, w: r.width, h: r.height };
    },
  });
  G.mede();
  addEventListener('resize', G.mede);
  // terminou de escrever: o teclado some e a tela volta ao tamanho dela
  addEventListener('focusout', () => setTimeout(() => dispatchEvent(new Event('resize')), 350));
})();
