import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import CODIGOS from '../marca/codigos.json';
import REGISTRO from '../marca/registro.json';
import { nameImages } from '../src/io/export.ts';
import { assina, codigoDe, leCodigo, seloDe, serieDe } from '../src/io/assinatura.ts';
import { AVISO } from '../src/runtime/marca.ts';

/** um cano com furo, girado em torno do X, do jeito que sai do exportador */
const cano = (R: number, furo: number, L: number, lados = 24) => {
  const g = new THREE.LatheGeometry(
    [
      [furo, 0],
      [R, 0],
      [R, L],
      [furo, L],
      [furo, 0],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
    lados,
  );
  g.rotateZ(-Math.PI / 2).translate(-L, 0, 0);
  return g;
};
const cena = (R: number, furo: number, L: number) => {
  const s = new THREE.Scene(),
    a = new THREE.Group(),
    m = new THREE.Mesh(cano(R, furo, L)),
    boca = new THREE.Group();
  a.name = 'Cano';
  boca.name = 'soquete_boca';
  boca.position.x = 0.04;
  a.add(m);
  s.add(a, boca);
  return { s, m };
};
const ler = (g: THREE.BufferGeometry) => leCodigo(g.getAttribute('position').array, g.index!.array);

describe('assinatura escondida', () => {
  it('cada série tem o seu código, sem repetir', () => {
    expect(new Set(CODIGOS).size).toBe(999);
    expect(CODIGOS.every((c) => /^[0-9a-f]{16}$/.test(c))).toBe(true);
    expect(serieDe(codigoDe('FB-26-012')!)).toBe('012');
    expect(serieDe('0123456789abcdef')).toBeNull();
  });
  it('entra na parede do cano e volta igual', () => {
    for (const [serie, R, furo, L] of [
      ['FB-26-012', 0.0085, 0.0028, 0.5],
      ['FB-26-003', 0.0075, 0.0045, 0.114],
      ['FB-26-006', 0.0115, 0.0093, 0.47],
    ] as const) {
      const { s, m } = cena(R, furo, L),
        antes = m.geometry.index!.count,
        n0 = m.geometry.getAttribute('position').count;
      expect(ler(m.geometry)).toBeNull();
      expect(assina(s, { modelo: 'X', serie })).toBe(true);
      expect(m.geometry.index!.count - antes).toBe(18 * 12);
      expect(ler(m.geometry)).toBe(codigoDe(serie));
      // tudo entre o furo e o lado de fora
      const p = m.geometry.getAttribute('position');
      for (let i = n0; i < p.count; i++) {
        const r = Math.hypot(p.getY(i), p.getZ(i));
        expect(r).toBeGreaterThan(furo);
        expect(r).toBeLessThan(R);
      }
    }
  });
  it('entra também no cano da versão leve, que só tem o lado de fora', () => {
    const { s, m } = cena(0.0085, 0.0028, 0.5),
      p = m.geometry.getAttribute('position'),
      I = m.geometry.index!.array,
      fora: number[] = [];
    for (let t = 0; t < I.length; t += 3)
      if ([0, 1, 2].every((k) => Math.hypot(p.getY(I[t + k]), p.getZ(I[t + k])) > 0.008)) fora.push(I[t], I[t + 1], I[t + 2]);
    expect(fora.length).toBeGreaterThan(100);
    m.geometry.setIndex(fora);
    expect(assina(s, { modelo: 'X', serie: 'FB-26-025' })).toBe(true);
    expect(ler(m.geometry)).toBe(codigoDe('FB-26-025'));
  });
  it('na malha de jogo com vidro, fica no material do cano e não mexe nas outras peças', () => {
    const { s, m } = cena(0.0085, 0.0028, 0.5),
      g = m.geometry,
      n = g.index!.count;
    // quatro peças, dois materiais: o cano fica no meio do primeiro grupo
    g.setIndex([...Array.from({ length: 6 }, (_, i) => i), ...g.index!.array, 7, 8, 9, ...Array.from({ length: 9 }, (_, i) => i)]);
    g.addGroup(0, 9 + n, 0);
    g.addGroup(9 + n, 9, 1);
    m.userData.pecas = [
      ['Caixa', 0, 0, 6],
      ['Cano', 0, 6, n],
      ['Mola', 0, 6 + n, 3],
      ['Carregador', 1, 0, 9],
    ];
    m.parent!.name = 'corpo';
    expect(assina(s, { modelo: 'X', serie: 'FB-26-017' })).toBe(true);
    const G = m.geometry.groups,
      I = [...m.geometry.index!.array];
    expect(G.map((q) => [q.start, q.count, q.materialIndex])).toEqual([
      [0, 9 + n + 216, 0],
      [9 + n + 216, 9, 1],
    ]);
    expect(m.userData.pecas).toEqual([
      ['Caixa', 0, 0, 6],
      ['Cano', 0, 6, n + 216],
      ['Mola', 0, 6 + n + 216, 3],
      ['Carregador', 1, 0, 9],
    ]);
    expect(I.slice(6 + n + 216, 9 + n + 216)).toEqual([7, 8, 9]);
    expect(I.slice(G[1].start)).toEqual(Array.from({ length: 9 }, (_, i) => i));
    expect(leCodigo(m.geometry.getAttribute('position').array, I.slice(6, 6 + n + 216))).toBe(codigoDe('FB-26-017'));
  });
  it('sobrevive a girar, aumentar, juntar com outra malha e arredondar os vértices', () => {
    const { s, m } = cena(0.0085, 0.0028, 0.5);
    assina(s, { modelo: 'X', serie: 'FB-26-020' });
    const g = m.geometry
        .clone()
        .applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.4, -1.1, 2.2)))
        .applyMatrix4(new THREE.Matrix4().makeScale(100, 100, 100)),
      caixa = new THREE.BoxGeometry(30, 20, 5),
      n = caixa.getAttribute('position').count,
      P = [...caixa.getAttribute('position').array, ...g.getAttribute('position').array].map((x) => Math.round(x * 160) / 160),
      I = [...caixa.index!.array, ...[...g.index!.array].map((i) => i + n)];
    expect(leCodigo(P, I)).toBe(codigoDe('FB-26-020'));
    // virou sopa de triângulos, como num STL
    const S = I.flatMap((i) => [P[3 * i], P[3 * i + 1], P[3 * i + 2]]);
    expect(
      leCodigo(
        S,
        Array.from({ length: S.length / 3 }, (_, i) => i),
      ),
    ).toBe(codigoDe('FB-26-020'));
  });
  it('acha a série na gravação do material e não assina modelo sem marca', () => {
    expect(seloDe([{ mats: { '*': { layers: [{ label: 'Marca ONÇA-PRETA FB-26-014' }] } as any } }])).toEqual({
      modelo: 'ONÇA-PRETA',
      serie: 'FB-26-014',
    });
    expect(seloDe([{ mats: { '*': { layers: [{ label: 'Marca' }, { label: 'Risco' }] } as any } }])).toBeNull();
    expect(assina(new THREE.Scene(), { modelo: 'X', serie: 'FB-26-001' })).toBe(false);
  });
  it('o arquivo leva o aviso de direitos e a série', () => {
    const J = new TextEncoder().encode(JSON.stringify({ asset: { version: '2.0' } }).padEnd(28)),
      b = new Uint8Array(20 + J.length + 12),
      d = new DataView(b.buffer);
    d.setUint32(0, 0x46546c67, true);
    d.setUint32(12, J.length, true);
    b.set(J, 20);
    const read = (u: Uint8Array) =>
      JSON.parse(new TextDecoder().decode(u.subarray(20, 20 + new DataView(u.buffer).getUint32(12, true)))).asset;
    expect(read(nameImages(b.buffer.slice(0), { modelo: 'GAVIÃO', serie: 'FB-26-012' }))).toMatchObject({
      version: '2.0',
      copyright: AVISO,
      extras: { marca: 'FERRABRÁS', modelo: 'GAVIÃO', serie: 'FB-26-012' },
    });
    expect(read(nameImages(b.buffer.slice(0)))).toEqual({ version: '2.0' });
  });
  it('o registro tem uma linha por arma, com data e impressão digital', () => {
    expect(REGISTRO.segredo_sha256).toMatch(/^[0-9a-f]{64}$/);
    const S = (REGISTRO.armas as { serie: string; registrada: string; receita_sha256: string }[]).map((a) => a.serie);
    expect(new Set(S).size).toBe(S.length);
    expect(REGISTRO.armas.every((a: any) => /^\d{4}-\d\d-\d\d$/.test(a.registrada) && /^[0-9a-f]{64}$/.test(a.receita_sha256))).toBe(true);
  });
});
