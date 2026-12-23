import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { costumeById, cutUrl } from '../data/costumes';
import { navigate } from '../lib/router';
import type { Figure as FigureSpec, RackSpec } from './layout';
import { setHover, useShow } from './show';
import { beam, lightPool, loadCutout, softShadow } from './textures';

/** Materials and geometry shared by every figure in the building. */
export function makeKit() {
  const brass = new THREE.MeshStandardMaterial({ color: '#c79d58', metalness: 1, roughness: 0.27 });
  const walnut = new THREE.MeshStandardMaterial({ color: '#3a2316', metalness: 0.05, roughness: 0.42 });
  const shadow = new THREE.MeshBasicMaterial({ map: softShadow(), transparent: true, depthWrite: false, toneMapped: false });
  const pool = new THREE.MeshBasicMaterial({
    map: lightPool(),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    opacity: 0.34,
    toneMapped: false,
  });
  const beamMat = new THREE.MeshBasicMaterial({
    map: beam(),
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    opacity: 0.5,
  });
  return {
    brass,
    walnut,
    shadow,
    pool,
    beam: beamMat,
    plinth: new THREE.CylinderGeometry(0.4, 0.43, 0.13, 40),
    plinthRing: new THREE.TorusGeometry(0.405, 0.012, 8, 48),
    pole: new THREE.CylinderGeometry(0.014, 0.014, 1, 10),
    foot: new THREE.CylinderGeometry(0.15, 0.17, 0.025, 28),
    plane: new THREE.PlaneGeometry(1, 1),
  };
}
export type Kit = ReturnType<typeof makeKit>;

const vertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const fragment = /* glsl */ `
  uniform sampler2D map;
  uniform vec2 uTexel;
  uniform float uHover;
  uniform float uFade;
  uniform float uLight;
  uniform vec3 uTint;
  varying vec2 vUv;
  void main() {
    vec4 t = texture2D(map, vUv);
    float fall = mix(0.58, 1.04, smoothstep(-0.05, 0.62, vUv.y));
    vec3 c = t.rgb * uTint * fall * uLight * (1.0 + 0.3 * uHover);
    float halo = 0.0;
    if (uHover > 0.01) {
      for (int i = 0; i < 12; i++) {
        float a = float(i) * 0.5236;
        vec2 d = vec2(cos(a), sin(a));
        halo += texture2D(map, vUv + d * uTexel * 4.0).a * 0.06 + texture2D(map, vUv + d * uTexel * 9.0).a * 0.03;
      }
      halo = clamp(halo, 0.0, 1.0) * (1.0 - t.a) * uHover;
    }
    vec3 gold = vec3(1.0, 0.66, 0.26);
    float alpha = max(t.a, halo * 0.85) * uFade;
    if (alpha < 0.004) discard;
    gl_FragColor = vec4((c + gold * halo) * uFade, alpha);
    #include <colorspace_fragment>
  }
`;

const TINT = new THREE.Color('#ffe9cf');

export function Cutout({ url, h, aspect, hoverKey, maxHeight, light = 1 }: { url: string; h: number; aspect: number; hoverKey: string; maxHeight: number; light?: number }) {
  const [tex, setTex] = useState<THREE.CanvasTexture | null>(null);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    let live = true;
    let made: THREE.CanvasTexture | null = null;
    loadCutout(url, maxHeight).then(
      (t) => {
        made = t;
        if (live) setTex(t);
        else t.dispose();
        invalidate();
      },
      () => undefined,
    );
    return () => {
      live = false;
      made?.dispose();
    };
  }, [url, maxHeight, invalidate]);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        transparent: true,
        depthWrite: false,
        premultipliedAlpha: true,
        side: THREE.DoubleSide,
        uniforms: {
          map: { value: null },
          uTexel: { value: new THREE.Vector2(0.002, 0.001) },
          uHover: { value: 0 },
          uFade: { value: 0 },
          uLight: { value: light },
          uTint: { value: TINT },
        },
      }),
    [light],
  );
  useEffect(() => () => material.dispose(), [material]);

  useEffect(() => {
    if (!tex) return;
    material.uniforms.map.value = tex;
    material.uniforms.uTexel.value.set(1 / tex.image.width, 1 / tex.image.height);
  }, [tex, material]);

  useFrame((_, dt) => {
    if (!tex) return;
    const k = 1 - Math.exp(-dt * 9);
    const on = useShow.getState().hover === hoverKey ? 1 : 0;
    material.uniforms.uHover.value += (on - material.uniforms.uHover.value) * k;
    material.uniforms.uFade.value += (1 - material.uniforms.uFade.value) * (1 - Math.exp(-dt * 5));
  });

  if (!tex) return null;
  const { sx, sy } = tex.userData as { sx: number; sy: number };
  // Drawn after the floor shadows and light pools, so nothing on the floor can paint over a hem
  return (
    <mesh material={material} renderOrder={10}>
      <planeGeometry args={[h * aspect * sx, h * sy]} />
    </mesh>
  );
}

const point = {
  enter: (key: string) => (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (e.pointerType === 'touch') return;
    setHover(key);
    document.body.style.cursor = 'pointer';
  },
  leave: () => {
    setHover(null);
    document.body.style.cursor = '';
  },
};

const tapped = (e: ThreeEvent<MouseEvent>) => {
  e.stopPropagation();
  return e.delta < 7 && !useShow.getState().moving && useShow.getState().station !== 'entrance';
};

/** A costume on a plinth. Turns gently to face whoever is looking. */
export function Figure({ spec, kit, maxHeight, showBeam }: { spec: FigureSpec; kit: Kit; maxHeight: number; showBeam: boolean }) {
  const turn = useRef<THREE.Group>(null);
  const beamRef = useRef<THREE.Group>(null);
  const world = useMemo(() => new THREE.Vector3(), []);
  const costume = costumeById[spec.costume];
  const base = spec.table ? 0 : 0.13;
  const lift = base + (spec.lift ?? 0);

  useFrame(({ camera }, dt) => {
    const g = turn.current;
    if (!g?.parent) return;
    g.parent.getWorldPosition(world);
    const angle = Math.atan2(camera.position.x - world.x, camera.position.z - world.z);
    const parentRy = new THREE.Euler().setFromQuaternion(g.parent.getWorldQuaternion(new THREE.Quaternion()), 'YXZ').y;
    let local = angle - parentRy;
    local = Math.atan2(Math.sin(local), Math.cos(local));
    g.rotation.y += (local - g.rotation.y) * (1 - Math.exp(-dt * 6));
    if (beamRef.current) beamRef.current.rotation.y = g.rotation.y;
    const hovered = useShow.getState().hover === spec.key;
    const s = g.scale.x + ((hovered ? 1.025 : 1) - g.scale.x) * (1 - Math.exp(-dt * 8));
    g.scale.setScalar(s);
  });

  if (!costume) return null;
  return (
    <group position={[spec.x, 0, spec.z]}>
      {!spec.table && (
        <>
          <mesh geometry={kit.plane} material={kit.shadow} rotation-x={-Math.PI / 2} position-y={0.006} scale={[1.75, 1.45, 1]} renderOrder={1} />
          <mesh geometry={kit.plinth} material={kit.walnut} position-y={0.065} />
          <mesh geometry={kit.plinthRing} material={kit.brass} rotation-x={Math.PI / 2} position-y={0.128} />
          <mesh geometry={kit.plane} material={kit.shadow} rotation-x={-Math.PI / 2} position-y={0.134} scale={[0.78, 0.62, 1]} renderOrder={2} />
          {showBeam && <mesh geometry={kit.plane} material={kit.pool} rotation-x={-Math.PI / 2} position-y={0.012} scale={[2.5, 2.1, 1]} renderOrder={3} />}
        </>
      )}
      {spec.lift && !spec.table ? (
        <>
          <mesh geometry={kit.pole} material={kit.brass} position-y={base + (spec.lift + 0.06) / 2} position-z={-0.03} scale-y={spec.lift + 0.06} />
          <mesh geometry={kit.foot} material={kit.brass} position-y={base + 0.012} />
        </>
      ) : null}
      {showBeam && !spec.table && (
        <group ref={beamRef} position-y={1.75}>
          <mesh geometry={kit.plane} material={kit.beam} scale={[1.7, 3.3, 1]} position-z={-0.12} renderOrder={4} />
        </group>
      )}
      <group ref={turn} position-y={lift}>
        <group
          position-y={spec.h / 2}
          onPointerOver={point.enter(spec.key)}
          onPointerOut={point.leave}
          onClick={(e) => tapped(e) && navigate('costume', spec.costume)}
        >
          <Cutout url={cutUrl(costume)} h={spec.h} aspect={costume.aspect} hoverKey={spec.key} maxHeight={maxHeight} light={spec.light ?? 1.02} />
        </group>
      </group>
    </group>
  );
}

/** A brass rail of real costumes. The whole rack opens its collection. */
export function Rack({ spec, kit, maxHeight }: { spec: RackSpec; kit: Kit; maxHeight: number }) {
  const items = spec.costumes.map((id) => costumeById[id]).filter(Boolean);
  const railY = 1.98;
  const swing = useRef<(THREE.Group | null)[]>([]);
  const phase = useRef(0);

  useFrame((_, dt) => {
    const hovered = useShow.getState().hover === spec.key;
    phase.current += dt * (hovered ? 2.6 : 0.55);
    swing.current.forEach((g, i) => {
      if (g) g.rotation.z = Math.sin(phase.current + i * 0.8) * (hovered ? 0.022 : 0.005);
    });
  });

  const step = (spec.width - 0.34) / Math.max(1, items.length - 1);
  return (
    <group
      position={[spec.x, 0, spec.z]}
      rotation-y={spec.ry ?? 0}
      onPointerOver={point.enter(spec.key)}
      onPointerOut={point.leave}
      onClick={(e) => tapped(e) && navigate('collection', spec.collection)}
    >
      <mesh geometry={kit.plane} material={kit.shadow} rotation-x={-Math.PI / 2} position-y={0.007} scale={[spec.width + 0.7, 1.05, 1]} renderOrder={1} />
      <mesh geometry={kit.pole} material={kit.brass} rotation-z={Math.PI / 2} position-y={railY} scale={[1.4, spec.width + 0.3, 1.4]} />
      {[-1, 1].map((s) => (
        <group key={s} position-x={(s * spec.width) / 2}>
          <mesh geometry={kit.pole} material={kit.brass} position-y={railY / 2} scale={[1.5, railY, 1.5]} />
          <mesh geometry={kit.pole} material={kit.brass} position-y={0.05} rotation-x={Math.PI / 2} scale={[1.6, 0.66, 1.6]} />
          <mesh material={kit.brass} position-y={railY + 0.05}>
            <sphereGeometry args={[0.042, 16, 12]} />
          </mesh>
        </group>
      ))}
      <mesh geometry={kit.pole} material={kit.brass} rotation-z={Math.PI / 2} position-y={0.14} scale={[1, spec.width, 1]} />
      {/* Generous touch area for the rack as a whole */}
      <mesh position-y={1.05} position-z={-0.12} visible={false}>
        <boxGeometry args={[spec.width + 0.3, 2.1, 0.3]} />
      </mesh>
      {items.map((c, i) => {
        const h = spec.h ?? 1.62;
        return (
          <group key={c.id} position={[-spec.width / 2 + 0.17 + i * step, railY, 0.03 + (i % 2) * 0.11]} rotation-y={(spec.fan ?? 0.1) * (i % 2 ? 1 : -1) + (spec.face ?? 0)}>
            <group ref={(g) => void (swing.current[i] = g)}>
              <mesh material={kit.brass} position-y={-0.045}>
                <torusGeometry args={[0.022, 0.0045, 6, 18, Math.PI * 1.45]} />
              </mesh>
              <mesh geometry={kit.pole} material={kit.brass} position-y={-0.1} scale={[0.35, 0.09, 0.35]} />
              <group position-y={-h / 2 - 0.12}>
                <Cutout url={cutUrl(c)} h={h} aspect={c.aspect} hoverKey={spec.key} maxHeight={maxHeight} light={0.96} />
              </group>
            </group>
          </group>
        );
      })}
    </group>
  );
}
