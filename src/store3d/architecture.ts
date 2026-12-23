import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { HALL, ROOM, ROOMS, roomMatrix } from './layout';

/**
 * Builds the whole shop shell once and merges it by material, so the building
 * costs about a dozen draw calls instead of several hundred.
 */
type Key =
  | 'wainscot'
  | 'oak'
  | 'wood'
  | 'gold'
  | 'ceiling'
  | 'paper-hall'
  | 'paper-historical'
  | 'paper-vintage'
  | 'paper-victorian'
  | 'paper-medieval'
  | 'paper-themed';

const M = () => new THREE.Matrix4();
const at = (x: number, y: number, z: number, ry = 0, rx = 0) =>
  M()
    .makeTranslation(x, y, z)
    .multiply(M().makeRotationY(ry))
    .multiply(M().makeRotationX(rx));

function tiled(w: number, h: number, tw: number, th: number) {
  const g = new THREE.PlaneGeometry(w, h);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / tw, (uv.getY(i) * h) / th);
  return g;
}

class Bucket {
  parts = new Map<Key, THREE.BufferGeometry[]>();
  add(key: Key, geo: THREE.BufferGeometry, ...m: THREE.Matrix4[]) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    for (const mat of m.slice().reverse()) g.applyMatrix4(mat);
    for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
    const list = this.parts.get(key) ?? [];
    list.push(g);
    this.parts.set(key, list);
  }
  build() {
    const out = new Map<Key, THREE.BufferGeometry>();
    this.parts.forEach((list, key) => out.set(key, mergeGeometries(list, false)));
    return out;
  }
}

/** A papered wall with panelling, dado, picture rail and cornice. Faces +z, centred on x. */
function wall(b: Bucket, m: THREE.Matrix4, length: number, height: number, paper: Key, panel: Key = 'wainscot') {
  const dado = 1.02;
  b.add(paper, tiled(length, height - dado, 0.74, 1.11), m, at(0, dado + (height - dado) / 2, 0));
  b.add(panel, tiled(length, dado, length / Math.max(1, Math.round(length / 0.95)), dado), m, at(0, dado / 2, 0.02));
  b.add('wood', new THREE.BoxGeometry(length, 0.16, 0.07), m, at(0, 0.08, 0.04));
  b.add('wood', new THREE.BoxGeometry(length, 0.07, 0.09), m, at(0, dado, 0.045));
  b.add('gold', new THREE.BoxGeometry(length, 0.018, 0.1), m, at(0, dado + 0.044, 0.05));
  b.add('gold', new THREE.BoxGeometry(length, 0.03, 0.045), m, at(0, height - 0.42, 0.025));
  b.add('wood', new THREE.BoxGeometry(length, 0.2, 0.14), m, at(0, height - 0.1, 0.07));
  b.add('gold', new THREE.BoxGeometry(length, 0.035, 0.18), m, at(0, height - 0.22, 0.08));
}

function pilaster(b: Bucket, m: THREE.Matrix4, x: number, z: number, height: number, width = 0.34) {
  b.add('wood', new THREE.BoxGeometry(width, height, 0.24), m, at(x, height / 2, z));
  b.add('wood', new THREE.BoxGeometry(width + 0.1, 0.36, 0.34), m, at(x, 0.18, z));
  b.add('gold', new THREE.BoxGeometry(width + 0.12, 0.03, 0.36), m, at(x, 0.37, z));
  for (let i = -1; i <= 1; i++) {
    b.add('gold', new THREE.CylinderGeometry(0.018, 0.018, height - 1.05, 8), m, at(x + i * width * 0.27, height / 2 + 0.02, z + 0.125));
  }
  b.add('gold', new THREE.BoxGeometry(width + 0.06, 0.05, 0.3), m, at(x, height - 0.4, z));
  b.add('wood', new THREE.BoxGeometry(width + 0.12, 0.3, 0.32), m, at(x, height - 0.2, z));
  b.add('gold', new THREE.SphereGeometry(0.07, 14, 10), m, at(x, height - 0.2, z + 0.16));
  b.add('gold', new THREE.BoxGeometry(width + 0.2, 0.05, 0.4), m, at(x, height - 0.03, z));
}

export function buildArchitecture() {
  const b = new Bucket();
  const { half, height, front, back } = HALL;
  const length = front - back;

  // Hall ceiling with beams
  b.add('ceiling', tiled(half * 2, length, 1.55, 1.55), at(0, height, (front + back) / 2, 0, Math.PI / 2));
  for (let z = front - 1.2; z > back; z -= 3.1) {
    b.add('wood', new THREE.BoxGeometry(half * 2, 0.26, 0.3), at(0, height - 0.12, z));
    b.add('gold', new THREE.BoxGeometry(half * 2, 0.025, 0.34), at(0, height - 0.26, z));
  }

  // Walls between the openings
  const piers = [
    [front, ROOMS.historical.z + ROOM.half],
    [ROOMS.historical.z - ROOM.half, ROOMS.victorian.z + ROOM.half],
    [ROOMS.victorian.z - ROOM.half, back],
  ];
  for (const [z0, z1] of piers) {
    const len = z0 - z1;
    const c = (z0 + z1) / 2;
    wall(b, at(-half, 0, c, Math.PI / 2), len, height, 'paper-hall');
    wall(b, at(half, 0, c, -Math.PI / 2), len, height, 'paper-hall');
  }

  // Departments
  for (const room of Object.values(ROOMS)) {
    const m = roomMatrix(room);
    const paper = `paper-${room.id}` as Key;
    const panel: Key = room.id === 'medieval' ? 'oak' : 'wainscot';
    const h = ROOM.height;
    wall(b, m.clone().multiply(at(-ROOM.half, 0, -ROOM.depth / 2, Math.PI / 2)), ROOM.depth, h, paper, panel);
    wall(b, m.clone().multiply(at(ROOM.half, 0, -ROOM.depth / 2, -Math.PI / 2)), ROOM.depth, h, paper, panel);
    b.add('ceiling', tiled(ROOM.half * 2, ROOM.depth, 1.45, 1.1), m, at(0, h, -ROOM.depth / 2, 0, Math.PI / 2));
    b.add('wood', new THREE.PlaneGeometry(ROOM.half * 2, h), m, at(0, h / 2, -ROOM.depth - 0.05));
    pilaster(b, m, -ROOM.half + 0.12, -ROOM.depth + 0.16, h, 0.24);
    pilaster(b, m, ROOM.half - 0.12, -ROOM.depth + 0.16, h, 0.24);

    // Opening on to the hall
    const open = room.id === 'themed' ? ROOM.half - 0.15 : ROOM.half;
    pilaster(b, m, -open, 0.05, ROOM.opening);
    pilaster(b, m, open, 0.05, ROOM.opening);
    b.add('wood', new THREE.BoxGeometry(open * 2 + 0.5, 0.3, 0.3), m, at(0, ROOM.opening + 0.15, 0.02));
    b.add('gold', new THREE.BoxGeometry(open * 2 + 0.6, 0.045, 0.38), m, at(0, ROOM.opening + 0.02, 0.04));
    b.add('gold', new THREE.BoxGeometry(open * 2 + 0.6, 0.06, 0.4), m, at(0, ROOM.opening + 0.31, 0.04));
    const top = height - ROOM.opening - 0.3;
    b.add('paper-hall', tiled(ROOM.half * 2 + 0.4, top, 0.74, 1.11), m, at(0, ROOM.opening + 0.3 + top / 2, 0));
    b.add('wood', new THREE.BoxGeometry(ROOM.half * 2 + 0.4, 0.2, 0.14), m, at(0, height - 0.1, 0.07));
    b.add('gold', new THREE.BoxGeometry(ROOM.half * 2 + 0.4, 0.035, 0.18), m, at(0, height - 0.22, 0.08));
  }

  return b.build();
}

/** Chandelier: brass frame, wax candles and glass drops share three geometries. */
export function buildChandelier() {
  const brass: THREE.BufferGeometry[] = [];
  const wax: THREE.BufferGeometry[] = [];
  const flames: THREE.Vector3[] = [];
  const drops: THREE.Matrix4[] = [];
  const push = (list: THREE.BufferGeometry[], g: THREE.BufferGeometry, m?: THREE.Matrix4) => {
    const n = g.index ? g.toNonIndexed() : g;
    if (m) n.applyMatrix4(m);
    list.push(n);
  };

  const profile = [
    [0, -0.62], [0.05, -0.6], [0.085, -0.54], [0.05, -0.47], [0.03, -0.42], [0.11, -0.34], [0.15, -0.26],
    [0.1, -0.18], [0.04, -0.12], [0.035, 0.02], [0.09, 0.08], [0.06, 0.15], [0.03, 0.22], [0.03, 0.42], [0.06, 0.46], [0, 0.5],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  push(brass, new THREE.LatheGeometry(profile, 20));

  const drop = (x: number, y: number, z: number, s: number) => {
    drops.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, x * 9, 0)), new THREE.Vector3(s, s * 1.9, s)));
  };

  const tiers = [
    { n: 8, r: 0.66, y: -0.1, dip: -0.36 },
    { n: 5, r: 0.36, y: 0.24, dip: 0.02 },
  ];
  for (const { n, r, y, dip } of tiers) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(c * 0.05, y - 0.02, s * 0.05),
        new THREE.Vector3(c * r * 0.4, dip, s * r * 0.4),
        new THREE.Vector3(c * r * 0.82, dip + 0.03, s * r * 0.82),
        new THREE.Vector3(c * r, y, s * r),
      ]);
      push(brass, new THREE.TubeGeometry(curve, 14, 0.013, 6));
      push(brass, new THREE.CylinderGeometry(0.055, 0.025, 0.035, 12), new THREE.Matrix4().makeTranslation(c * r, y + 0.01, s * r));
      push(wax, new THREE.CylinderGeometry(0.017, 0.019, 0.13, 8), new THREE.Matrix4().makeTranslation(c * r, y + 0.09, s * r));
      flames.push(new THREE.Vector3(c * r, y + 0.185, s * r));
      for (let k = 0; k < 3; k++) drop(c * r, y - 0.05 - k * 0.052, s * r, 0.02 - k * 0.002);
      // Glass swag to the next arm
      const a2 = ((i + 1) / n) * Math.PI * 2;
      for (let k = 1; k < 7; k++) {
        const t = k / 7;
        const x = THREE.MathUtils.lerp(c, Math.cos(a2), t) * r;
        const z = THREE.MathUtils.lerp(s, Math.sin(a2), t) * r;
        drop(x, y - 0.02 - Math.sin(t * Math.PI) * 0.12, z, 0.014);
      }
    }
  }
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    drop(Math.cos(a) * 0.12, -0.42, Math.sin(a) * 0.12, 0.018);
  }
  drop(0, -0.7, 0, 0.036);
  return { brass: mergeGeometries(brass, false), wax: mergeGeometries(wax, false), flames, drops };
}

/** Gilded wall mirror, built around an oval. */
export function buildMirrorFrame(w = 0.62, h = 0.92) {
  const parts: THREE.BufferGeometry[] = [];
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * w, Math.sin(a) * h, 0));
  }
  const oval = new THREE.CatmullRomCurve3(pts, true);
  parts.push(new THREE.TubeGeometry(oval, 90, 0.052, 8, true).toNonIndexed());
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    const g = new THREE.SphereGeometry(i % 5 === 0 ? 0.062 : 0.036, 8, 6).toNonIndexed();
    g.applyMatrix4(new THREE.Matrix4().makeTranslation(Math.cos(a) * (w + 0.06), Math.sin(a) * (h + 0.06), 0.01));
    parts.push(g);
  }
  for (const [x, y, r] of [[0, h + 0.2, 0.12], [-0.14, h + 0.14, 0.08], [0.14, h + 0.14, 0.08], [0, -h - 0.16, 0.1]]) {
    const g = new THREE.SphereGeometry(r, 12, 8).toNonIndexed();
    g.applyMatrix4(new THREE.Matrix4().makeScale(1, 1.25, 0.4).setPosition(x, y, 0));
    parts.push(g);
  }
  return mergeGeometries(parts, false);
}

/** Draped pelmet: a row of swags with curved folds, plus a strip for the gold fringe. */
export function buildSwags(width: number, count: number, drop: number) {
  const cloth: THREE.BufferGeometry[] = [];
  const trim: THREE.BufferGeometry[] = [];
  const w = width / count;
  const U = 26;
  const V = 18;
  for (let s = 0; s < count; s++) {
    const x0 = -width / 2 + s * w;
    const g = new THREE.PlaneGeometry(1, 1, U, V);
    const p = g.attributes.position as THREE.BufferAttribute;
    const edge: THREE.Vector3[] = [];
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) + 0.5;
      const v = 0.5 - p.getY(i);
      const sag = 4 * u * (1 - u);
      const y = -v * (0.14 + sag * drop) - (1 - sag) * 0.05 * v;
      const z = 0.05 + Math.sin(v * Math.PI * 5.2 + 0.4) * 0.028 * (0.4 + sag) + sag * 0.1 * v;
      p.setXYZ(i, x0 + u * w, y, z);
      if (Math.abs(v - 1) < 1e-4) edge.push(new THREE.Vector3(x0 + u * w, y, z));
    }
    g.computeVertexNormals();
    cloth.push(g.toNonIndexed());
    for (let i = 0; i < edge.length - 1; i++) {
      const [a, c] = [edge[i], edge[i + 1]];
      const f = new THREE.BufferGeometry();
      const d = 0.13;
      f.setAttribute('position', new THREE.Float32BufferAttribute([a.x, a.y + 0.01, a.z + 0.01, a.x, a.y - d, a.z + 0.01, c.x, c.y + 0.01, c.z + 0.01, c.x, c.y + 0.01, c.z + 0.01, a.x, a.y - d, a.z + 0.01, c.x, c.y - d, c.z + 0.01], 3));
      const u0 = i / 9;
      const u1 = (i + 1) / 9;
      f.setAttribute('uv', new THREE.Float32BufferAttribute([u0, 1, u0, 0, u1, 1, u1, 1, u0, 0, u1, 0], 2));
      f.computeVertexNormals();
      trim.push(f);
    }
  }
  return { cloth: mergeGeometries(cloth, false), trim: mergeGeometries(trim, false) };
}
