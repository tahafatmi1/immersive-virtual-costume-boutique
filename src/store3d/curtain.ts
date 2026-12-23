import * as THREE from 'three';

const U = 110;
const V = 34;

export interface CurtainShape {
  /** x of the fixed outer edge */
  outer: number;
  /** x of the hem nearest the centre */
  inner: number;
  height: number;
  /** 0 hangs straight, 1 is fully caught back by the tie */
  tie: number;
}

export function curtainGeometry() {
  const g = new THREE.PlaneGeometry(1, 1, U, V);
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
  return g;
}

/** Re-drapes the velvet for the given opening. Cheap enough to run while the curtain moves. */
export function drape(g: THREE.BufferGeometry, { outer, inner, height, tie }: CurtainShape, time = 0) {
  const p = g.attributes.position as THREE.BufferAttribute;
  const col = g.attributes.color as THREE.BufferAttribute;
  const span = Math.abs(inner - outer);
  const folds = 10;
  const gather = THREE.MathUtils.clamp(1.9 - span / 1.7, 0.75, 1.7);
  const tieY = height * 0.34;
  for (let i = 0; i <= V; i++) {
    const v = i / V;
    const y = height * (1 - v);
    const pinch = tie * Math.exp(-(((y - tieY) / (height * 0.17)) ** 2)) * span * 0.46;
    const flare = tie * Math.max(0, 1 - y / tieY) * span * -0.2;
    const edge = inner + Math.sign(outer - inner) * (pinch - flare * -1);
    for (let j = 0; j <= U; j++) {
      const u = j / U;
      const k = i * (U + 1) + j;
      const x = THREE.MathUtils.lerp(outer, edge, u ** 0.94);
      const a = u * folds * Math.PI * 2 + Math.sin(v * 2.1 + u * 5) * 0.55;
      const wave = Math.sin(a) * 0.72 + Math.sin(a * 0.5 + 1.3) * 0.28;
      const amp = 0.075 * gather * (0.72 + 0.28 * v);
      const sway = Math.sin(time * 0.6 + u * 4) * 0.012 * v;
      p.setXYZ(k, x + Math.cos(a) * 0.018, y, wave * amp + sway);
      const shade = 0.3 + 0.7 * THREE.MathUtils.smoothstep(wave, -0.95, 0.85);
      const lamp = 0.72 + 0.28 * THREE.MathUtils.smoothstep(y / height, 0, 0.7);
      col.setXYZ(k, shade * lamp, shade * lamp, shade * lamp);
    }
  }
  p.needsUpdate = true;
  col.needsUpdate = true;
  g.computeVertexNormals();
  g.computeBoundingSphere();
}

export const velvetMaterial = () =>
  new THREE.MeshPhysicalMaterial({
    color: '#5e1730',
    roughness: 0.82,
    metalness: 0,
    sheen: 1,
    sheenRoughness: 0.38,
    sheenColor: new THREE.Color('#a4465c'),
    vertexColors: true,
    side: THREE.DoubleSide,
    envMapIntensity: 0.35,
  });
