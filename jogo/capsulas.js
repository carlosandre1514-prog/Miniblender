// Cápsulas que pulam da janela da arma a cada tiro: voam para a direita, quicam no chão e somem depois de um tempo.
import * as T from './lib/tres.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z),
  QUANTAS = 18,
  VIDA = 3.2;
/** [raio, comprimento] em metros, um pouco maiores que as de verdade para aparecerem na tela do celular */
const TAMANHO = {
    '5,56 mm': [0.006, 0.052],
    '7,62 mm': [0.0068, 0.05],
    '9 mm': [0.0062, 0.026],
    '.45': [0.0075, 0.03],
    'calibre 12': [0.0125, 0.07],
    '.38': [0.006, 0.04],
    '.338': [0.009, 0.085],
  },
  LATAO = new T.Color('#d9a544'),
  PLASTICO = new T.Color('#a8221a');

export class Capsulas {
  /** prepara(malha) põe nela a luz do lugar */
  constructor(cena, prepara) {
    this.m = new T.InstancedMesh(
      new T.CylinderGeometry(1, 1, 1, 8),
      new T.MeshStandardMaterial({ color: '#fff', metalness: 0.75, roughness: 0.34 }),
      QUANTAS,
    );
    prepara(this.m);
    this.m.castShadow = this.m.receiveShadow = false;
    this.L = Array.from({ length: QUANTAS }, () => ({
      t: VIDA,
      p: V(),
      v: V(),
      q: new T.Quaternion(),
      eixo: V(1),
      gira: 0,
      s: V(),
      chao: 0,
      de: null,
    }));
    this.i = 0;
    this.o = new T.Object3D();
    for (let i = 0; i < QUANTAS; i++) this.m.setColorAt(i, LATAO);
    this.apaga();
    cena.add(this.m);
  }
  apaga() {
    this.o.scale.setScalar(0);
    this.o.updateMatrix();
    this.L.forEach((c, i) => {
      c.t = VIDA;
      this.m.setMatrixAt(i, this.o.matrix);
    });
    this.m.instanceMatrix.needsUpdate = true;
    this.m.visible = false;
  }
  /** de(p): põe em p a janela da arma na hora em que a cápsula sai; direita: para onde ela pula; chao(): altura do piso */
  solta(arma, de, direita, frente, chao, espera = 0) {
    const i = this.i++ % QUANTAS,
      c = this.L[i],
      [r, l] = TAMANHO[arma.calibre] ?? TAMANHO['5,56 mm'],
      k = arma.pistola ? 0.8 : 1;
    c.t = -espera;
    c.de = de;
    c.s.set(r, l, r);
    c.chao = chao() + r;
    c.v
      .copy(direita)
      .multiplyScalar((1.5 + Math.random() * 0.9) * k)
      .addScaledVector(frente, -0.25 + Math.random() * 0.5);
    c.v.y += 1.2 + Math.random() * 0.8;
    c.q.setFromUnitVectors(V(0, 1), frente);
    c.eixo.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
    c.gira = 14 + Math.random() * 16;
    this.m.setColorAt(i, arma.chumbos ? PLASTICO : LATAO);
    this.m.instanceColor.needsUpdate = true;
    this.m.visible = true;
  }
  anda(dt) {
    if (!this.m.visible) return;
    let vivas = 0;
    this.L.forEach((c, i) => {
      if (c.t >= VIDA) return;
      vivas++;
      c.t += dt;
      if (c.t < 0) return;
      if (c.de) {
        c.de(c.p);
        c.de = null;
      }
      if (c.gira > 0) {
        c.v.y -= 9.8 * dt;
        c.p.addScaledVector(c.v, dt);
        c.q.premultiply(this.o.quaternion.setFromAxisAngle(c.eixo, c.gira * dt));
        if (c.p.y < c.chao) {
          c.p.y = c.chao;
          c.v.set(c.v.x * 0.5, Math.abs(c.v.y) * 0.34, c.v.z * 0.5);
          c.gira = c.v.y < 0.35 ? 0 : c.gira * 0.6;
          // parada, ela fica deitada
          if (!c.gira) c.q.setFromUnitVectors(V(0, 1), V(c.v.x || 1, 0, c.v.z).normalize());
        }
      }
      this.o.position.copy(c.p);
      this.o.quaternion.copy(c.q);
      this.o.scale.copy(c.s).multiplyScalar(c.t >= VIDA ? 0 : Math.min(1, (VIDA - c.t) * 3));
      this.o.updateMatrix();
      this.m.setMatrixAt(i, this.o.matrix);
    });
    this.m.instanceMatrix.needsUpdate = true;
    if (!vivas) this.m.visible = false;
  }
}
