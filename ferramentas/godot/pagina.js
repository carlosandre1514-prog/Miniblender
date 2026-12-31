// Roda dentro do jogo aberto no navegador: tira dele o operador, os braços, as armas e o manejo já calculado, quadro a quadro, para o
// motor Godot (godot/ferramentas/monta.gd). Como usar: godot/LEIAME.md.
window.expo = (async () => {
  const Maos = await import('./acoes.js'),
    { NOVAS } = await import('./arsenal.js'),
    { T } = doca,
    lados = ['L', 'R'],
    LADO = { L: 'Left', R: 'Right' },
    dedos = (l) =>
      ['Thumb', 'Index', 'Middle', 'Ring', 'Little'].flatMap((d) => ['Proximal', 'Intermediate', 'Distal'].map((j) => LADO[l] + d + j)),
    /** ossos de cima, na ordem do arquivo de movimentos */
    CIMA = [
      'neck',
      'head',
      ...lados.flatMap((l) => [
        `clavicle_${l}`,
        `upperarm_${l}`,
        `forearm_${l}`,
        `hand_${l}`,
        ...dedos(l),
        LADO[l] + 'UpperArmTwist',
        LADO[l] + 'UpperArmTwist2',
        LADO[l] + 'LowerArmTwist',
        LADO[l] + 'LowerArmTwist2',
        `Apoio_do_cotovelo_${l}`,
      ]),
      'Eixo_do_braço',
      'Trilho_do_braço',
      'Eixo_da_ponte',
    ],
    BAIXO = ['hips', ...lados.flatMap((l) => [`thigh_${l}`, `shin_${l}`, `foot_${l}`, `toes_${l}`, `Apoio_do_joelho_${l}`])],
    manda = (nome, partes) =>
      fetch('http://127.0.0.1:5601/' + encodeURIComponent(nome), { method: 'POST', mode: 'no-cors', body: new Blob(partes) }),
    M4 = () => new T.Matrix4(),
    op = () => doca.op;

  for (const x of NOVAS) if (!doca.ARMAS.some((y) => y.id === x.id)) doca.ARMAS.push(x);

  /** junta listas num arquivo só; devolve onde cada uma começa */
  const caixa = () => {
    const partes = [];
    let onde = 0;
    return {
      partes,
      poe(a) {
        const o = onde;
        partes.push(a);
        onde += a.byteLength;
        const f = (4 - (onde % 4)) % 4;
        if (f) (partes.push(new Uint8Array(f)), (onde += f));
        return o;
      },
    };
  };
  /** malha em metros: M leva da malha para o lugar em que ela vai ser guardada */
  function malha(cx, g, M, indice) {
    // peça sem relevo de suavização: cada triângulo com a sua face
    if (!g.attributes.normal) ((g = g.index ? g.toNonIndexed() : g.clone()), g.computeVertexNormals());
    const A = g.attributes,
      n = A.position.count,
      P = new Float32Array(3 * n),
      N = new Float32Array(3 * n),
      U = new Float32Array(2 * n),
      v = new T.Vector3(),
      mn = new T.Matrix3().getNormalMatrix(M),
      m3 = new T.Matrix3().setFromMatrix4(M),
      X = indice ?? g.index,
      I = new Int32Array(X ? (X.count ?? X.length) : n),
      pega = (i) => (!X ? i : X.getX ? X.getX(i) : X[i]);
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(A.position, i)
        .applyMatrix4(M)
        .toArray(P, 3 * i);
      v.fromBufferAttribute(A.normal, i)
        .applyMatrix3(mn)
        .normalize()
        .toArray(N, 3 * i);
      if (A.uv) ((U[2 * i] = A.uv.getX(i)), (U[2 * i + 1] = A.uv.getY(i)));
    }
    for (let i = 0; i < I.length; i += 3) ((I[i] = pega(i)), (I[i + 1] = pega(i + 2)), (I[i + 2] = pega(i + 1)));
    const s = { n, i: I.length, p: cx.poe(P), nm: cx.poe(N), uv: cx.poe(U), ix: cx.poe(I) };
    if (A.tangent) {
      const G = new Float32Array(4 * n);
      for (let i = 0; i < n; i++) {
        v.fromBufferAttribute(A.tangent, i)
          .applyMatrix3(m3)
          .normalize()
          .toArray(G, 4 * i);
        G[4 * i + 3] = A.tangent.getW(i);
      }
      s.tg = cx.poe(G);
    }
    if (A.parte) s.parte = cx.poe(new Uint8Array(A.parte.array.buffer.slice(A.parte.array.byteOffset, A.parte.array.byteOffset + n)));
    if (A.skinIndex) {
      const J = new Int32Array(4 * n),
        W = new Float32Array(4 * n);
      for (let i = 0; i < n; i++) {
        let q = 0;
        for (let c = 0; c < 4; c++) q += A.skinWeight.getComponent(i, c);
        for (let c = 0; c < 4; c++)
          ((J[4 * i + c] = A.skinIndex.getComponent(i, c)), (W[4 * i + c] = A.skinWeight.getComponent(i, c) / (q || 1)));
      }
      s.jo = cx.poe(J);
      s.pe = cx.poe(W);
    }
    return s;
  }
  /** da malha com esqueleto para o corpo em repouso, em metros (as mesmas contas do Manejo) */
  function espaco(S) {
    const h = S.bones.findIndex((b) => b.name === 'hips'),
      G = S.boneInverses[h].clone().invert(),
      p = new T.Vector3(),
      q = new T.Quaternion(),
      e = new T.Vector3();
    G.decompose(p, q, e);
    const k = 1 / e.x,
      em = new T.Vector3().fromArray(op().manejo.corpo.em.hips);
    return M4()
      .makeTranslation(em.x, em.y, em.z)
      .multiply(M4().makeScale(k, k, k))
      .multiply(M4().makeTranslation(-p.x, -p.y, -p.z));
  }

  async function corpo() {
    const o = op(),
      S = o.malhas.find((m) => m.isSkinnedMesh).skeleton,
      E = espaco(S),
      p = new T.Vector3(),
      q = new T.Quaternion(),
      e = new T.Vector3(),
      cx = caixa(),
      global = S.boneInverses.map((b) => E.clone().multiply(b.clone().invert())),
      ossos = S.bones.map((b, i) => {
        global[i].decompose(p, q, e);
        let pai = b.parent;
        while (pai && !S.bones.includes(pai)) pai = pai.parent;
        return { nome: b.name, pai: pai ? S.bones.indexOf(pai) : -1, p: p.toArray(), q: q.toArray(), e: e.x, local: b.position.toArray() };
      }),
      malhas = [];
    for (const m of o.malhas) {
      if (m.isSkinnedMesh) {
        if (m.skeleton.bones.length !== S.bones.length || m.skeleton.bones.some((b, i) => b !== S.bones[i]))
          throw new Error('esqueletos diferentes');
        malhas.push({ nome: m.name, mat: m.material.name, tipo: 'corpo', ...malha(cx, m.geometry, espaco(m.skeleton)) });
      } else {
        // peça presa a um osso: guarda nos eixos dele
        let pai = m.parent;
        while (!S.bones.includes(pai)) pai = pai.parent;
        pai.updateWorldMatrix(true, false);
        m.updateWorldMatrix(true, false);
        malhas.push({
          nome: m.name,
          mat: m.material.name,
          tipo: 'presa',
          osso: S.bones.indexOf(pai),
          pistola: !!m.userData.pistola,
          ...malha(cx, m.geometry, pai.matrixWorld.clone().invert().multiply(m.matrixWorld)),
        });
      }
    }
    for (const m of o.perto) {
      const ordem = m.skeleton.bones.map((b) => S.bones.indexOf(b));
      if (ordem.some((x) => x < 0)) throw new Error('osso que falta nos braços');
      const k = malha(cx, m.geometry, espaco({ bones: m.skeleton.bones, boneInverses: m.skeleton.boneInverses }));
      const Em = espaco({ bones: m.skeleton.bones, boneInverses: m.skeleton.boneInverses }),
        presa = m.skeleton.boneInverses.map((b) => {
          Em.clone().multiply(b.clone().invert()).decompose(p, q, e);
          return [...p.toArray(), ...q.toArray(), e.x];
        });
      malhas.push({ nome: m.name || 'manga', mat: m.material.name, tipo: 'perto', ordem, presa, ...k });
    }
    await manda('operador.bin', cx.partes);
    await manda('operador.json', [JSON.stringify({ ossos, malhas, CIMA, BAIXO, olho: [-0.034, 0.058, 0.065] })]);
    return { ossos: ossos.length, malhas: malhas.map((m) => [m.nome, m.mat, m.tipo, m.n, m.i / 3]) };
  }

  /** pernas: os clipes do esqueleto, a 30 quadros por segundo */
  async function pernas() {
    const nomes = [
        'Parado',
        'Arma baixa',
        'Andar com arma',
        'Correr com arma',
        'Mirar',
        'Andar mirando',
        'Agachado mirando',
        'Mirar pistola',
        'Pular',
      ],
      cx = caixa(),
      L = {},
      o = op();
    for (const n of nomes) {
      const c = o.clipes.find((x) => x.name === n),
        q = Math.max(2, Math.round(c.duration * 30) + 1),
        F = new Float32Array(q * (3 + 4 * BAIXO.length));
      const I = BAIXO.map((b) => c.tracks.find((t) => t.name === b + '.quaternion')?.createInterpolant()),
        H = c.tracks.find((t) => t.name === 'hips.position')?.createInterpolant();
      for (let f = 0; f < q; f++) {
        const t = (f / (q - 1)) * c.duration;
        F.set(H ? H.evaluate(t) : o.o.hips.position.toArray(), f * (3 + 4 * BAIXO.length));
        BAIXO.forEach((b, i) => F.set(I[i] ? I[i].evaluate(t) : o.o[b].quaternion.toArray(), f * (3 + 4 * BAIXO.length) + 3 + 4 * i));
      }
      L[n] = { n: q, dur: c.duration, em: cx.poe(F) };
    }
    // agachado andando para a frente: a passada é calculada pelo jogo
    const q = 25,
      F = new Float32Array(q * (3 + 4 * BAIXO.length));
    prepara();
    o.baixo.toca('Agachado mirando', { some: 0 });
    o.passada = 0;
    for (let i = 0; i < 40; i++) o.quadro(1 / 60, { estado: 'mira', yaw: 0, pitch: 0, fase: 0, passo: 0, giroPernas: 0 });
    for (let f = 0; f < q; f++) {
      o.passada = f / (q - 1);
      o.quadro(0, { estado: 'mira', yaw: 0, pitch: 0, fase: 0, passo: 0, giroPernas: 0, passoAgachado: 1, rumo: 0 });
      F.set(o.o.hips.position.toArray(), f * (3 + 4 * BAIXO.length));
      BAIXO.forEach((b, i) => F.set(o.o[b].quaternion.toArray(), f * (3 + 4 * BAIXO.length) + 3 + 4 * i));
    }
    L['Agachado andando'] = { n: q, dur: 0.8, em: cx.poe(F) };
    await manda('pernas.bin', cx.partes);
    await manda('pernas.json', [JSON.stringify(L)]);
    return Object.fromEntries(Object.entries(L).map(([k, v]) => [k, [v.n, +v.dur.toFixed(2)]]));
  }

  /** deixa o operador de pé na origem, virado para a frente */
  function prepara() {
    const o = op();
    o.raiz.position.set(0, 0, 0);
    o.raiz.rotation.set(0, 0, 0);
    o.raiz.updateMatrixWorld(true);
    o.giroPernas = 0;
    o.manejo.para();
    doca.J.acao = null;
  }
  /** um movimento em gravação: cada quadro guarda peito, ossos de cima, arma na mão, peças e tranco */
  function fita(w) {
    const Q = [],
      partes = Object.keys(w.rep).filter((k) => w.n[k]);
    if (w.n.eixo_cartucho && !partes.includes('eixo_cartucho')) partes.push('eixo_cartucho');
    const a = M4(),
      p = new T.Vector3(),
      q = new T.Quaternion(),
      e = new T.Vector3();
    return {
      Q,
      partes,
      grava() {
        const o = op(),
          M = o.manejo;
        o.corpo.updateWorldMatrix(true, true);
        const r = o.raiz.matrixWorld.clone().invert(),
          peito = o.o.chest.matrixWorld.clone().premultiply(r);
        peito.decompose(p, q, e);
        const f = {
          peito: q.toArray(),
          K: Array.from(M.tranco.slice(0, 3)),
          ossos: CIMA.map((b) => o.o[b].quaternion.toArray()),
          cot: lados.map((l) => o.o['Apoio_do_cotovelo_' + l].position.toArray()),
          bolso: M.bolso ? 1 : 0,
        };
        const mao = o.o.hand_R.matrixWorld.clone();
        mao.decompose(p, q, e);
        a.copy(M4().compose(p, q, new T.Vector3(1, 1, 1)))
          .invert()
          .multiply(o.arma.matrix);
        a.decompose(p, q, e);
        f.arma = [...p.toArray(), ...q.toArray()];
        f.pecas = partes.map((k) => [...w.n[k].position.toArray(), ...w.n[k].quaternion.toArray(), w.n[k].visible ? 1 : 0]);
        Q.push(f);
      },
    };
  }

  /** todos os movimentos de uma arma */
  async function arma(id) {
    const info = doca.ARMAS.find((x) => x.id === id),
      mm = Maos.MANEJO[id],
      { tipo } = mm;
    if (op().info?.id !== id) await doca.troca(info);
    prepara();
    const o = op(),
      w = o.w,
      M = o.manejo,
      pist = !!info.pistola,
      Pm = pist || tipo === 'branca' || tipo === 'granada' ? 'Mirar pistola' : 'Mirar',
      // a luneta que não veio na ficha vem medida da receita
      { lente, ocular } = M.d;
    Object.assign(info, { lente: info.lente ?? lente, ocular: info.ocular ?? ocular });
    const
      E = (estado, x = {}) => ({ estado, yaw: 0, pitch: 0, fase: 0, passo: 0, giroPernas: 0, passoAgachado: 0, ...x }),
      anda = (e, s, passo = 1 / 60) => {
        for (let i = Math.round(s / passo); i > 0; i--) o.quadro(passo, e);
      },
      R = fita(w),
      clipes = {},
      marca = (nome, de, x = {}) => (clipes[nome] = { de, n: R.Q.length - de, ...x });
    M.vazia = false;
    M.bolso = 1;
    // poses paradas, e a volta inteira da passada
    for (const [nome, estado, perna, ciclo] of [
      ['doca', 'doca', pist ? Pm : 'Arma baixa'],
      ['pronta', 'pronta', pist ? Pm : 'Arma baixa', 'Andar com arma'],
      ['corre', 'corre', 'Correr com arma', 'Correr com arma'],
      ['mira', 'mira', Pm, 'Andar mirando'],
    ]) {
      o.baixo.toca(perna, { some: 0 });
      anda(E(estado), 2.2);
      M.t = 0;
      let de = R.Q.length;
      o.quadro(0, E(estado));
      R.grava();
      marca(nome, de);
      if (ciclo) {
        o.baixo.toca(ciclo, { some: 0 });
        de = R.Q.length;
        for (let f = 0; f <= 16; f++) {
          const e = E(estado, { passo: 1, fase: f / 16 });
          for (let i = 0; i < 20; i++) ((M.t = 0), o.quadro(1 / 60, e));
          M.t = 0;
          R.grava();
        }
        marca(nome + '_anda', de);
      }
    }
    // mirando para cima e para baixo
    o.baixo.toca(Pm, { some: 0 });
    {
      const de = R.Q.length;
      for (const pitch of [-55, -27.5, 0, 27.5, 55]) {
        for (let i = 0; i < 90; i++) ((M.t = 0), o.quadro(1 / 60, E('mira', { pitch })));
        R.grava();
      }
      marca('alturas', de);
    }
    /** uma ação inteira, a partir da arma no ombro, com o que ela avisa */
    const acao = (nome, faz, { logo, vazia = false, estado = 'mira', depois = 0.12, limite = 14 } = {}) => {
      M.para();
      M.pecas = {};
      M.vazia = vazia;
      M.bolso = 1;
      M.velho.modo = M.d.P ? 'arma' : 'fora';
      M.velho.u = 0;
      M.novo.modo = 'fora';
      o.w.mix.stopAllAction();
      o.propria = 0;
      o.para = null;
      o.solta();
      anda(E(estado), 1.6);
      M.tranco.fill(0);
      M.avisos.length = 0;
      if (logo) (logo(), o.quadro(0, E(estado)));
      const de = R.Q.length,
        avisos = [];
      M.t = 0;
      R.grava();
      let t = 0,
        cai = M.velho.modo,
        acabou = false;
      faz(() => (acabou = true));
      for (let resto = depois; resto > 0 && t < limite;) {
        o.quadro(1 / 60, E(estado));
        t += 1 / 60;
        for (const a of M.avisos) avisos.push([+(t - 1 / 60).toFixed(4), ...a.map((x) => (x === Infinity ? 99 : x))]);
        M.avisos.length = 0;
        if (M.velho.modo !== cai) avisos.push([+t.toFixed(4), 'pente', (cai = M.velho.modo)]);
        R.grava();
        if (acabou && !(o.propria > 0)) resto -= 1 / 60;
      }
      return marca(nome, de, { avisos, dur: t });
    };
    const faz = (fila) => (fim) => M.faz('gravando', fila(), fim),
      cart = !!info.cartucho,
      grava = (nome, r, x) => acao(nome, (fim) => M.faz('gravando', r, fim), x);
    if (tipo === 'branca') for (const k in Maos.GOLPES) grava(k, Maos.golpe(id, k), { depois: 0.2 });
    else if (tipo === 'granada') {
      grava('pino', Maos.pino(id), { depois: 0.02 });
      grava('lanca', Maos.lanca(id), { depois: 0.02 });
      grava('recarga', Maos.recarga(id, {}), { logo: () => M.poe('baixa') });
    } else if (tipo === 'arco') {
      grava('puxa', Maos.estica(id), { depois: 0.05 });
      // solta a partir da corda já puxada
      grava('solta', Maos.dispara(), {
        depois: 0.2,
        logo: () => {
          o.clipeArma('Atirar', mm.tensa - 0.004, mm.tensa);
          M.vai('R', 'p:flecha:R', 0.005);
          anda(E('mira'), 0.8);
          M.avisos.length = 0;
        },
      });
      grava('recarga', Maos.recarga(id, {}));
    } else if (cart) {
      acao(
        'recarga',
        faz(() => Maos.recarga(id, { vazia: false, faltam: 3 })),
      );
      acao(
        'recarga_vazia',
        faz(() => Maos.recarga(id, { vazia: true, faltam: 3 })),
        { vazia: true },
      );
    } else {
      acao(
        'recarga',
        faz(() => Maos.recarga(id, { vazia: false })),
      );
      acao(
        'recarga_vazia',
        faz(() => Maos.recarga(id, { vazia: true })),
        { vazia: true },
      );
    }
    if (pist) {
      acao(
        'guarda',
        faz(() => Maos.guarda()),
      );
      acao(
        'saca',
        faz(() => Maos.saca()),
        { logo: () => (M.poe('baixa'), (M.coldre.k = 1)) },
      );
      M.coldre.k = 0;
    } else {
      acao(
        'abaixa',
        faz(() => Maos.abaixa()),
        { depois: 0.02 },
      );
      acao(
        'levanta',
        faz(() => Maos.levanta()),
        { logo: () => M.poe('baixa') },
      );
    }
    // visão noturna: o braço do capacete vem de um clipe do esqueleto
    o.nvg.toca('', {});
    for (const [nome, liga] of [
      ['visor_liga', true],
      ['visor_desliga', false],
    ])
      acao(nome, (fim) => {
        o.nvg.toca(liga ? 'Ativar visão noturna' : 'Desativar visão noturna', { laco: false, do0: true, some: 0.01 });
        M.faz('gravando', Maos.visor(liga), fim);
      });
    o.nvg.toca('', {});
    // tiro: as peças da arma, e as mãos quando são elas que ciclam
    if (!['branca', 'granada', 'arco'].includes(tipo)) acao(
      'tiro',
      (fim) => {
        M.dispara();
        o.clipeArma(info.tiro ?? 'Atirar') || o.clipeArma('Atirar');
        const a = M.acao;
        if (a) a.fim = fim;
        else fim();
      },
      { depois: 0.25 },
    );
    M.vazia = false;
    M.bolso = 1;
    prepara();
    // arquivo: um osso de cada vez, para caber em menos espaço
    const n = R.Q.length,
      a14 = (x) => Math.round(x * 16384) / 16384,
      cx = caixa(),
      vira = (pega) => {
        // o mesmo giro tem dois sinais: segue o do quadro anterior
        const F = new Float32Array(4 * n);
        let u = null;
        R.Q.forEach((f, i) => {
          let q = pega(f);
          if (u && q[0] * u[0] + q[1] * u[1] + q[2] * u[2] + q[3] * u[3] < 0) q = q.map((x) => -x);
          else if (!u && q[3] < 0) q = q.map((x) => -x);
          F.set((u = q).map(a14), 4 * i);
        });
        return cx.poe(F);
      },
      muda = R.partes.filter((k, i) => R.Q.some((f) => f.pecas[i].some((x, c) => Math.abs(x - R.Q[0].pecas[i][c]) > 1e-4))),
      pos = (pega, k) => {
        const F = new Float32Array(k * n);
        R.Q.forEach((f, i) =>
          F.set(
            pega(f).map((x) => Math.round(x * 65536) / 65536),
            k * i,
          ),
        );
        return cx.poe(F);
      },
      J = {
        id,
        n,
        fps: 60,
        clipes,
        peito: vira((f) => f.peito),
        ossos: CIMA.map((_, i) => vira((f) => f.ossos[i])),
        cot: [0, 1].map((l) => pos((f) => f.cot[l], 3)),
        K: pos((f) => f.K, 3),
        armaP: pos((f) => f.arma.slice(0, 3), 3),
        armaQ: vira((f) => f.arma.slice(3)),
        bolso: pos((f) => [f.bolso], 1),
        pecas: {},
      };
    for (const k of muda) {
      const i = R.partes.indexOf(k);
      J.pecas[k] = { p: pos((f) => f.pecas[i].slice(0, 3), 3), q: vira((f) => f.pecas[i].slice(3, 7)), v: pos((f) => [f.pecas[i][7]], 1) };
    }
    await manda(`mov_${id}.bin`, cx.partes);
    await manda(`mov_${id}.json`, [JSON.stringify(J)]);
    // malha: peças que nunca andam entram na de baixo delas
    const cm = caixa(),
      nos = [],
      vivas = new Set([...muda, 'eixo_carregador', 'eixo_carregador_novo']);
    o.solta();
    const visita = (no, pai, M0) => {
      const r = w.rep[no.name],
        L = M4().compose(r?.p ?? no.position, r?.q ?? no.quaternion, r ? new T.Vector3(1, 1, 1) : no.scale),
        propria = no === w.g || vivas.has(no.name) || /^soquete_/.test(no.name);
      let eu = pai,
        m = M0.clone().multiply(no === w.g ? M4() : L);
      if (propria) {
        const p = new T.Vector3(),
          q = new T.Quaternion(),
          e = new T.Vector3();
        m.decompose(p, q, e);
        eu = nos.push({ nome: no === w.g ? 'arma' : no.name, pai, p: p.toArray(), q: q.toArray(), malhas: [] }) - 1;
        m = M4();
        // a escala do arquivo fica na malha
        if (Math.abs(e.x - 1) > 1e-4) m.makeScale(e.x, e.y, e.z);
      }
      if (no.isMesh && no.name !== 'eixo_carregador_novo_malha' && !/novo/.test(nos[eu].nome))
        nos[eu].malhas.push({ mat: no.material.name, ...malha(cm, no.geometry, m) });
      for (const f of no.children) visita(f, eu, m);
    };
    visita(w.g, -1, M4());
    await manda(`arma_${id}.bin`, cm.partes);
    await manda(`arma_${id}.json`, [
      JSON.stringify({ info: { ...info }, cabo: w.d.toArray(), nos, vivas: muda, olho: o.olhoMira(0), M: mm, lunetaRecuo: null }),
    ]);
    return {
      n,
      clipes: Object.fromEntries(Object.entries(clipes).map(([k, v]) => [k, v.n])),
      muda,
      malhas: nos.filter((x) => x.malhas.length).map((x) => [x.nome, x.malhas.reduce((s, m) => s + m.i / 3, 0)]),
    };
  }
  return { corpo, pernas, arma, manda, caixa, malha, prepara, CIMA, BAIXO };
})();
