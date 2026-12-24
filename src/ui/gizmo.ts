import * as THREE from 'three';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import { effect } from '@preact/signals';
import type { V3 } from '../kernel/math.ts';
import type { Obj } from '../doc/types.ts';
import type { Studio } from '../doc/studio.ts';
import type { View } from '../render/view.ts';

/** Alças de mover, girar e escalar. Trabalham num ponto auxiliar e repassam a diferença às peças. */
export class Gizmo {
  tc: any;
  private view: View;
  private s: Studio;
  private proxy = new THREE.Object3D();
  private scene = new THREE.Scene();
  private from: { o: Obj; W: THREE.Matrix4; P: THREE.Matrix4 }[] = [];
  private P0 = new THREE.Matrix4();
  private last = new Map<string, Partial<Obj>>();
  on = true;
  constructor(view: View, s: Studio) {
    this.view = view;
    this.s = s;
    const tc: any = (this.tc = new TransformControls(view.cam.cam, view.canvas));
    tc.size = matchMedia('(pointer: coarse)').matches ? 1.25 : 0.9;
    tc.setColors('#e4604f', '#5fae7a', '#4c8fdc', '#ffd27a');
    this.scene.add(this.proxy, tc.getHelper());
    view.onOverlay = (cam) => {
      if (!tc.object || !this.on) return;
      view.r.clearDepth();
      tc.camera = cam;
      view.r.render(this.scene, cam);
    };
    const g0 = view.cam.grab;
    view.cam.grab = (e) => {
      if (g0(e)) return true;
      if (!tc.object || !this.on) return false;
      if (!tc.dragging) {
        tc.pointerHover(tc._getPointer(e));
      }
      return tc.axis !== null;
    };
    tc.addEventListener('change', () => view.invalidate());
    tc.addEventListener('mouseDown', () => this.begin());
    tc.addEventListener('objectChange', () => this.drag());
    tc.addEventListener('mouseUp', () => this.end());
    effect(() => {
      s.sel.value;
      s.objs.value;
      s.status.value.cooking;
      if (!tc.dragging) this.follow();
    });
  }
  setMode(m: 'mover' | 'girar' | 'escalar') {
    this.tc.setMode(m === 'mover' ? 'translate' : m === 'girar' ? 'rotate' : 'scale');
    this.follow();
    this.view.invalidate();
  }
  /** peças selecionadas sem as que já vão junto com um pai selecionado */
  private tops() {
    const all = this.s.objs.value,
      set = new Set(this.s.sel.value),
      by = new Map(all.map((o) => [o.id, o]));
    return all.filter((o) => {
      if (!set.has(o.id) || o.locked) return false;
      let p = o.parent;
      while (p) {
        if (set.has(p)) return false;
        p = by.get(p)?.parent ?? null;
      }
      return true;
    });
  }
  follow() {
    const L = this.on ? this.tops() : [];
    if (!L.length) {
      this.tc.detach();
      this.view.invalidate();
      return;
    }
    const p = this.view.points(L.map((o) => o.id)),
      b = new THREE.Box3(),
      v = new THREE.Vector3();
    for (let i = 0; i < p.length; i += 3) b.expandByPoint(v.fromArray(p, i));
    const n = this.view.nodes.get(L[0].id);
    if (!n) return;
    n.g.updateWorldMatrix(true, false);
    if (b.isEmpty()) this.proxy.position.setFromMatrixPosition(n.g.matrixWorld);
    else b.getCenter(this.proxy.position);
    if (this.tc.mode === 'scale' && L.length === 1)
      n.g.matrixWorld.decompose(new THREE.Vector3(), this.proxy.quaternion, new THREE.Vector3());
    else this.proxy.quaternion.identity();
    this.proxy.scale.set(1, 1, 1);
    this.proxy.updateMatrixWorld(true);
    this.tc.attach(this.proxy);
    this.view.invalidate();
  }
  private begin() {
    this.proxy.updateMatrixWorld(true);
    this.P0.copy(this.proxy.matrixWorld).invert();
    this.last.clear();
    this.from = this.tops().map((o) => {
      const g = this.view.nodes.get(o.id)!.g;
      g.updateWorldMatrix(true, false);
      return { o, W: g.matrixWorld.clone(), P: g.parent!.matrixWorld.clone().invert() };
    });
  }
  private drag() {
    this.proxy.updateMatrixWorld(true);
    const D = this.proxy.matrixWorld.clone().multiply(this.P0),
      p = new THREE.Vector3(),
      q = new THREE.Quaternion(),
      k = new THREE.Vector3(),
      e = new THREE.Euler();
    for (const f of this.from) {
      f.P.clone().multiply(D).multiply(f.W).decompose(p, q, k);
      e.setFromQuaternion(q, 'ZYX');
      const r = 180 / Math.PI,
        n = {
          at: p.toArray() as V3,
          rot: [e.x * r, e.y * r, e.z * r].map((x) => +x.toFixed(4)) as V3,
          scale: k.toArray().map((x) => +x.toFixed(6)) as V3,
        };
      this.last.set(f.o.id, n);
      this.view.nudge(f.o.id, n.at, n.rot, n.scale);
    }
  }
  private end() {
    if (!this.last.size) return;
    let first = true;
    const t = 'giz' + Date.now();
    for (const [id, n] of this.last) {
      this.s.patch(id, n, first ? '' : t);
      first = false;
    }
    this.last.clear();
    this.view.refit();
    this.follow();
  }
}
