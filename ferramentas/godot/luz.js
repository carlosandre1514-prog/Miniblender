// Roda dentro do jogo aberto no navegador, depois de pagina.js: escolhe pontos do mapa que enxergam tudo e guarda, em cada um, o reflexo do
// lugar já desfocado para cada aspereza, nas três horas do dia. Guarda também a sombra do sol. Quem usa é godot/ferramentas/monta.gd.
window.luz = (async () => {
  const { manda } = await expo,
    { T, render, cena, mundo, fis } = doca,
    gl = render.getContext(),
    S = mundo.J.sondas,
    B = mundo.sondas,
    casa = (k, x, z) => (k * S.nz + z) * S.nx + x,
    olho = (k, x, z) => [S.x0 + x, S.ys[k], S.z0 + z],
    HORAS = ['dia', 'tarde', 'noite'],
    estado = { feito: 0, total: 0, fim: false };

  /** pontos em que alguém pode estar: fora de parede e com chão logo abaixo */
  function lugares() {
    const L = [];
    for (let k = 0; k < 2; k++)
      for (let z = 0; z < S.nz; z++)
        for (let x = 0; x < S.nx; x++) {
          const o = 24 * casa(k, x, z);
          if (!B[o + 3] && !B[o + 11]) continue;
          const [px, py, pz] = olho(k, x, z),
            r = fis.raio(px, py, pz, 0, -1, 0, 3);
          if (r && r.t < 1.7) L.push({ k, x, z, p: [px, py, pz] });
        }
    return L;
  }
  const ve = (a, b, longe) => {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      n = Math.hypot(...d);
    if (n > longe) return false;
    if (n < 0.01) return true;
    const r = fis.raio(...a, d[0] / n, d[1] / n, d[2] / n, n);
    return !r || r.t > n - 0.1;
  };
  /** escolhe, um a um, o ponto que mais enxerga lugares ainda sem reflexo */
  function escolhe(L, quantos, longe = 9) {
    const C = L.filter((c) => c.x % 2 === 0 && c.z % 2 === 0).map((c) => ({
        c,
        v: L.map((l, i) => (ve(c.p, l.p, longe) ? i : -1)).filter((i) => i >= 0),
      })),
      falta = new Set(L.keys()),
      E = [];
    while (E.length < quantos && falta.size > L.length * 0.02) {
      let m = null,
        q = 0;
      for (const c of C) {
        let n = 0;
        for (const i of c.v) if (falta.has(i)) n++;
        if (n > q) ((q = n), (m = c));
      }
      if (!m) break;
      E.push(m.c);
      for (const i of m.v) falta.delete(i);
    }
    return { E, cobre: 1 - falta.size / L.length };
  }
  const e5 = (r, g, b) => {
    const t = (v) => Math.min(65408, Math.max(0, v || 0));
    ((r = t(r)), (g = t(g)), (b = t(b)));
    const m = Math.max(r, g, b);
    let e = Math.max(-16, Math.floor(Math.log2(m || 1e-9))) + 16,
      d = 2 ** (e - 24);
    if (Math.floor(m / d + 0.5) === 512) ((d *= 2), e++);
    return (Math.floor(r / d + 0.5) | (Math.floor(g / d + 0.5) << 9) | (Math.floor(b / d + 0.5) << 18) | (e << 27)) >>> 0;
  };
  /** reflexo visto de um ponto: seis lados por tamanho, do mais nítido para o mais borrado */
  function reflexo(p, desde) {
    const P = new T.PMREMGenerator(render),
      e = cena.environment;
    cena.environment = null;
    const rt = P.fromScene(cena, 0, 0.1, 400, { size: 256, position: new T.Vector3(...p) });
    cena.environment = e;
    const tex = render.properties.get(rt.texture).__webglTexture,
      fb = gl.createFramebuffer(),
      partes = [];
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    // cada lado com todos os seus tamanhos em sequência, como o Godot guarda uma imagem
    for (let f = 0; f < 6; f++)
      for (let l = desde; l <= 5; l++) {
        const s = 256 >> l,
          F = new Float32Array(4 * s * s),
          U = new Uint32Array(s * s);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + f, tex, l);
        gl.readPixels(0, 0, s, s, gl.RGBA, gl.FLOAT, F);
        for (let i = 0; i < U.length; i++) U[i] = e5(F[4 * i], F[4 * i + 1], F[4 * i + 2]);
        partes.push(U);
      }
    gl.deleteFramebuffer(fb);
    render.resetState();
    rt.dispose();
    P.dispose();
    return partes;
  }
  /** a sombra do sol como o jogo a desenha, com a distância em dois bytes */
  async function sombra() {
    const L = mundo.luzSol,
      s = L.shadow.mapSize.x;
    L.shadow.needsUpdate = true;
    render.shadowMap.needsUpdate = true;
    render.render(cena, doca.cam);
    const D = L.shadow.map.depthTexture ?? L.shadow.map.texture,
      id = render.properties.get(D).__webglTexture;
    gl.bindTexture(gl.TEXTURE_2D, id);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.NONE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    render.resetState();
    const compara = D.compareFunction;
    D.compareFunction = null;
    const rt = new T.WebGLRenderTarget(s, s, { depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter }),
      q = new T.Mesh(
        new T.PlaneGeometry(2, 2),
        new T.RawShaderMaterial({
          glslVersion: T.GLSL3,
          uniforms: { t: { value: D } },
          depthTest: false,
          depthWrite: false,
          vertexShader: 'in vec3 position; void main() { gl_Position = vec4(position.xy, 0., 1.); }',
          fragmentShader:
            'precision highp float; precision highp sampler2D; uniform sampler2D t; out vec4 c; void main() { float d = floor(clamp(texelFetch(t, ivec2(gl_FragCoord.xy), 0).r, 0., 1.) * 65535. + .5), h = floor(d / 256.); c = vec4(h / 255., (d - h * 256.) / 255., 0., 1.); }',
        }),
      ),
      c = new T.Scene();
    q.frustumCulled = false;
    c.add(q);
    render.setRenderTarget(rt);
    render.render(c, new T.OrthographicCamera(-1, 1, 1, -1, 0, 1));
    const R = new Uint8Array(4 * s * s),
      O = new Uint8Array(2 * s * s);
    render.readRenderTargetPixels(rt, 0, 0, s, s, R);
    render.setRenderTarget(null);
    for (let i = 0; i < s * s; i++) ((O[2 * i] = R[4 * i]), (O[2 * i + 1] = R[4 * i + 1]));
    // devolve o mapa de sombra como estava: sem isto o cenário deixa de ser desenhado
    D.compareFunction = compara;
    gl.bindTexture(gl.TEXTURE_2D, id);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    render.resetState();
    rt.dispose();
    await manda('sombra.bin', [O]);
    await manda('sombra.json', [JSON.stringify({ lado: s, m: L.shadow.matrix.elements, viés: [L.shadow.bias, L.shadow.normalBias] })]);
    return s;
  }
  async function reflexos(quantos = 36) {
    const L = lugares(),
      { E, cobre } = escolhe(L, quantos),
      N = S.nx * S.nz * 2,
      mapa = new Uint8Array(N).fill(255);
    for (const l of L) {
      const d = E.map((e, i) => ({ i, d: Math.hypot(e.p[0] - l.p[0], 2.5 * (e.p[1] - l.p[1]), e.p[2] - l.p[2]) })).sort(
        (a, b) => a.d - b.d,
      );
      mapa[casa(l.k, l.x, l.z)] = (d.slice(0, 12).find((q) => ve(E[q.i].p, l.p, 30)) ?? d[0]).i;
    }
    // casas vazias ficam com o vizinho mais perto
    for (let v = 0; v < 6; v++) {
      const a = mapa.slice();
      for (let k = 0; k < 2; k++)
        for (let z = 0; z < S.nz; z++)
          for (let x = 0; x < S.nx; x++) {
            if (a[casa(k, x, z)] !== 255) continue;
            for (const [i, j] of [
              [1, 0],
              [-1, 0],
              [0, 1],
              [0, -1],
            ]) {
              const X = x + i,
                Z = z + j;
              if (X >= 0 && Z >= 0 && X < S.nx && Z < S.nz && a[casa(k, X, Z)] !== 255) mapa[casa(k, x, z)] = a[casa(k, X, Z)];
            }
          }
    }
    for (let i = 0; i < N; i++) if (mapa[i] === 255) mapa[i] = i >= N / 2 && mapa[i - N / 2] !== 255 ? mapa[i - N / 2] : 0;
    await manda('reflexos.json', [JSON.stringify({ pontos: E.map((e) => e.p), cobre, horas: HORAS })]);
    await manda('reflexos_mapa.bin', [mapa]);
    estado.total = 3 * (E.length + 1);
    const esconde = [doca.op.raiz, doca.op.arma, ...(doca.alvos ?? []).map((a) => a.o)].filter(Boolean),
      eram = esconde.map((o) => o.visible);
    esconde.forEach((o) => (o.visible = false));
    for (const h of HORAS) {
      mundo.hora(h, 1);
      mundo.acende(new T.Vector3(4.5, 2.4, 1));
      await manda(`reflexo_${h}_meio.bin`, reflexo([4.5, 2.4, 1], 1));
      estado.feito++;
      for (const [i, e] of E.entries()) {
        mundo.acende(new T.Vector3(...e.p));
        // um pouco abaixo dos olhos, na altura da arma
        await manda(`reflexo_${h}_${i}.bin`, reflexo([e.p[0], e.p[1] + 0.25, e.p[2]], h === 'dia' ? 2 : 3)); // de dia, com mais detalhe
        estado.feito++;
        await new Promise((r) => setTimeout(r, 5));
      }
    }
    mundo.hora('dia', 1);
    esconde.forEach((o, i) => (o.visible = eram[i]));
    estado.fim = true;
    return { quantos: E.length, cobre, lugares: L.length };
  }
  return { estado, sombra, reflexos, lugares, escolhe, reflexo };
})();
