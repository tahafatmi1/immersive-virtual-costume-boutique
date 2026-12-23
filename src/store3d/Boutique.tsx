import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { buildArchitecture, buildChandelier, buildMirrorFrame, buildSwags } from './architecture';
import { curtainGeometry, drape, velvetMaterial } from './curtain';
import { Figure, makeKit, Rack, type Kit } from './figures';
import { HALL, HALL_FIGURES, HALL_RACKS, PROSCENIUM_Z, ROOM, ROOMS, roomMatrix, SETS, TOUR, type Room, type RoomId } from './layout';
import { Rig } from './Rig';
import { useShow, type Tier } from './show';
import { carpet, coffer, damask, fringe, glow, plaster, signboard, wainscot, wood } from './textures';

const SCENE = './images/scene';

/** A dim, warm room for the brass and glass to reflect. No download needed. */
function Surroundings() {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  useEffect(() => {
    const env = new THREE.Scene();
    env.background = new THREE.Color('#1c0f0c');
    const box = new THREE.BoxGeometry(1, 1, 1);
    const lamp = (color: string, power: number, x: number, y: number, z: number, sx: number, sy: number, sz: number) => {
      const m = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power) }));
      m.position.set(x, y, z);
      m.scale.set(sx, sy, sz);
      env.add(m);
    };
    lamp('#ffc987', 13, 0, 6, 0, 2.4, 0.2, 2.4);
    lamp('#ffd9a8', 7, -6, 3, 2, 0.2, 3, 1.3);
    lamp('#ffb978', 6, 6, 2.5, -2, 0.2, 2.4, 1.6);
    lamp('#ffe9cd', 4, 0, 3, 7, 4, 1.6, 0.2);
    lamp('#6b4a2c', 1.3, 0, 1, -7, 6, 5, 0.2);
    lamp('#3a2114', 1.4, 0, -5, 0, 14, 0.2, 14);
    const pmrem = new THREE.PMREMGenerator(gl);
    const target = pmrem.fromScene(env, 0.05);
    scene.environment = target.texture;
    return () => {
      scene.environment = null;
      target.dispose();
      pmrem.dispose();
      box.dispose();
    };
  }, [gl, scene]);
  return null;
}

function Shell() {
  const parts = useMemo(() => {
    const geos = buildArchitecture();
    const std = (map: THREE.Texture, roughness: number, color = '#ffffff') =>
      new THREE.MeshStandardMaterial({ map, roughness, color, envMapIntensity: 0.55 });
    const mats: Record<string, THREE.Material> = {
      wainscot: std(wainscot(), 0.42),
      oak: std(wainscot('#33231a'), 0.6, '#c9b9a8'),
      wood: std(wood(), 0.4),
      gold: new THREE.MeshStandardMaterial({ color: '#bf9550', metalness: 1, roughness: 0.32 }),
      ceiling: std(coffer(), 0.7),
      'paper-hall': std(damask('#3f1220', '#a67b43', 0.36), 0.78),
      'paper-victorian': std(damask('#3a0f1a', '#a67b43', 0.36), 0.78),
      'paper-historical': std(damask('#7a6a4c', '#564120', 0.36), 0.82),
      'paper-vintage': std(damask('#673e45', '#a87b63', 0.26), 0.82),
      'paper-medieval': std(plaster(), 0.95),
      'paper-themed': std(damask('#350d19', '#8c6434', 0.34), 0.8),
    };
    return [...geos].map(([key, geometry]) => ({ key, geometry, material: mats[key] }));
  }, []);
  return (
    <>
      {parts.map((p) => (
        <mesh key={p.key} geometry={p.geometry} material={p.material} />
      ))}
    </>
  );
}

const reflectorShader = {
  name: 'PolishedFloor',
  uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix;
    varying vec4 vUv;
    varying vec3 vWorld;
    void main() {
      vUv = textureMatrix * vec4(position, 1.0);
      vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    varying vec4 vUv;
    varying vec3 vWorld;
    void main() {
      vec2 uv = vUv.xy / vUv.w;
      vec3 sum = vec3(0.0);
      float total = 0.0;
      for (int i = -4; i <= 4; i++) {
        for (int j = -1; j <= 1; j++) {
          float k = 1.0 - abs(float(i)) / 5.0;
          sum += texture2D(tDiffuse, uv + vec2(float(j) * 0.0022, float(i) * 0.0048)).rgb * k;
          total += k;
        }
      }
      sum /= total;
      vec3 v = normalize(cameraPosition - vWorld);
      float f = 0.1 + 0.46 * pow(1.0 - max(v.y, 0.0), 3.0);
      float runner = smoothstep(0.86, 0.98, abs(vWorld.x));
      if (vWorld.z < -17.4 || abs(vWorld.x) > 3.1) runner = 1.0;
      gl_FragColor = vec4(sum * f * runner, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
};

function Floor({ polished }: { polished: boolean }) {
  const map = useMemo(() => {
    const t = new THREE.TextureLoader().load(`${SCENE}/floor.webp`);
    t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping;
    t.repeat.set(14 / 2.3, 28 / 2.3);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, []);
  const runner = useMemo(() => {
    const t = carpet();
    t.repeat.set(1, 12);
    return t;
  }, []);
  const mirror = useMemo(() => {
    if (!polished) return null;
    const r = new Reflector(new THREE.PlaneGeometry(14, 27), {
      clipBias: 0.002,
      textureWidth: 1024,
      textureHeight: 640,
      shader: reflectorShader,
      multisample: 0,
    });
    const m = r.material as THREE.ShaderMaterial;
    m.transparent = true;
    m.blending = THREE.AdditiveBlending;
    m.depthWrite = false;
    r.renderOrder = 0;
    r.rotation.x = -Math.PI / 2;
    r.position.set(0, 0.004, -7.6);
    return r;
  }, [polished]);
  useEffect(() => () => mirror?.dispose(), [mirror]);

  return (
    <>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, -7.6]}>
        <planeGeometry args={[14, 28]} />
        <meshStandardMaterial map={map} roughness={0.38} metalness={0.02} color="#9c8877" envMapIntensity={0.45} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.003, -6.2]}>
        <planeGeometry args={[1.85, 22.4]} />
        <meshStandardMaterial map={runner} roughness={0.95} envMapIntensity={0.15} />
      </mesh>
      {mirror && <primitive object={mirror} />}
    </>
  );
}

function Chandeliers() {
  const { brass, wax, drops, flames, spark } = useMemo(() => {
    const built = buildChandelier();
    return { ...built, spark: glow() };
  }, []);
  const spots = useMemo(() => {
    const list: { pos: [number, number, number]; s: number; drop: number }[] = [
      { pos: [0, 3.35, 0.6], s: 1.05, drop: 0.5 },
      { pos: [0, 3.35, -4.6], s: 1.05, drop: 0.5 },
      { pos: [0, 3.35, -8.5], s: 1.05, drop: 0.5 },
      { pos: [0, 3.35, -12.4], s: 1.05, drop: 0.5 },
    ];
    for (const r of Object.values(ROOMS)) {
      const p = new THREE.Vector3(0, 2.98, -1.5).applyMatrix4(roomMatrix(r));
      list.push({ pos: [p.x, p.y, p.z], s: 0.78, drop: 0.42 });
    }
    return list;
  }, []);
  const mats = useMemo(
    () => ({
      brass: new THREE.MeshStandardMaterial({ color: '#d0a45a', metalness: 1, roughness: 0.24 }),
      wax: new THREE.MeshStandardMaterial({ color: '#fff1d6', emissive: '#ffb661', emissiveIntensity: 0.55, roughness: 0.6 }),
      glass: new THREE.MeshStandardMaterial({ color: '#fff4df', metalness: 0.35, roughness: 0.06, transparent: true, opacity: 0.72, envMapIntensity: 2.4 }),
      flame: new THREE.PointsMaterial({ map: spark, size: 0.36, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true, toneMapped: false }),
      halo: new THREE.SpriteMaterial({ map: spark, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.32, toneMapped: false }),
    }),
    [spark],
  );
  const glass = useMemo(() => {
    const geo = new THREE.OctahedronGeometry(1, 0);
    const mesh = new THREE.InstancedMesh(geo, mats.glass, drops.length * spots.length);
    const m = new THREE.Matrix4();
    spots.forEach((s, i) => {
      const base = new THREE.Matrix4().compose(new THREE.Vector3(...s.pos), new THREE.Quaternion(), new THREE.Vector3(s.s, s.s, s.s));
      drops.forEach((d, j) => mesh.setMatrixAt(i * drops.length + j, m.multiplyMatrices(base, d)));
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.frustumCulled = false;
    return mesh;
  }, [drops, mats, spots]);
  const flameGeo = useMemo(() => new THREE.BufferGeometry().setFromPoints(flames), [flames]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    mats.flame.size = 0.35 + Math.sin(t * 7.3) * 0.008 + Math.sin(t * 3.1) * 0.012;
    mats.halo.opacity = 0.3 + Math.sin(t * 1.7) * 0.025;
  });

  return (
    <>
      <primitive object={glass} />
      {spots.map((s, i) => (
        <group key={i} position={s.pos} scale={s.s}>
          <mesh geometry={brass} material={mats.brass} />
          <mesh geometry={wax} material={mats.wax} />
          <points geometry={flameGeo} material={mats.flame} />
          <mesh material={mats.brass} position-y={0.5 + s.drop / 2}>
            <cylinderGeometry args={[0.009, 0.009, s.drop, 6]} />
          </mesh>
          <sprite material={mats.halo} scale={3.4} />
        </group>
      ))}
    </>
  );
}

/** Backdrop photograph pushed into relief with its depth map, so it shifts as you move. */
function BackWall({ room }: { room: Room }) {
  const [geo, setGeo] = useState<THREE.BufferGeometry | null>(null);
  const invalidate = useThree((s) => s.invalidate);
  const map = useMemo(() => {
    const t = new THREE.TextureLoader().load(`${SCENE}/${room.id}.webp`, () => invalidate());
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [room.id, invalidate]);

  useEffect(() => {
    let live = true;
    const img = new Image();
    img.src = `${SCENE}/${room.id}-depth.png`;
    const flat = () => new THREE.PlaneGeometry(5.5, 3.67);
    img.decode().then(
      () => {
        if (!live) return;
        const c = document.createElement('canvas');
        c.width = 192;
        c.height = 128;
        const ctx = c.getContext('2d', { willReadFrequently: true })!;
        ctx.drawImage(img, 0, 0, 192, 128);
        const px = ctx.getImageData(0, 0, 192, 128).data;
        const g = new THREE.PlaneGeometry(5.5, 3.67, 191, 127);
        const p = g.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < p.count; i++) p.setZ(i, (px[i * 4] / 255) * 0.5);
        p.needsUpdate = true;
        setGeo(g);
        invalidate();
      },
      () => live && setGeo(flat()),
    );
    return () => {
      live = false;
    };
  }, [room.id, invalidate]);

  if (!geo) return null;
  return (
    <mesh geometry={geo} position={[0, 1.835, -ROOM.depth + 0.04]}>
      <meshBasicMaterial map={map} toneMapped={false} fog={false} color="#f4e8da" />
    </mesh>
  );
}

function Department({ room, kit, furnished, maxHeight, tier }: { room: Room; kit: Kit; furnished: boolean; maxHeight: number; tier: Tier }) {
  const matrix = useMemo(() => roomMatrix(room), [room]);
  const sign = useMemo(() => signboard(room.name), [room.name]);
  const set = SETS[room.id];
  const rug = useMemo(() => {
    const t = carpet();
    t.repeat.set(1, 1.6);
    return t;
  }, []);
  return (
    <group matrixAutoUpdate={false} matrix={matrix}>
      <mesh position={[0, ROOM.opening + 0.66, 0.1]}>
        <planeGeometry args={[2.7, 0.45]} />
        <meshBasicMaterial map={sign} toneMapped={false} fog={false} color="#efe0cc" />
      </mesh>
      <BackWall room={room} />
      <mesh rotation-x={-Math.PI / 2} rotation-z={Math.PI / 2} position={[0.1, 0.008, -1.35]}>
        <planeGeometry args={[2.1, 5]} />
        <meshStandardMaterial map={rug} roughness={0.95} envMapIntensity={0.1} color="#c9b3a6" />
      </mesh>
      {furnished && (
        <>
          <Rack spec={set.rack} kit={kit} maxHeight={maxHeight} />
          {set.figures.map((f) => (
            <Figure key={f.key} spec={f} kit={kit} maxHeight={maxHeight} showBeam={tier === 'high'} />
          ))}
        </>
      )}
    </group>
  );
}

/** The house curtain. Sweeps aside when the visitor steps in. */
function HouseCurtain({ kit }: { kit: Kit }) {
  const size = useThree((s) => s.size);
  const open = useShow((s) => s.station !== 'entrance');
  const { left, right, velvet, swags, trimMat } = useMemo(() => {
    const swagSet = buildSwags(6.4, 5, 0.52);
    const v = velvetMaterial();
    const swagMat = v.clone();
    swagMat.vertexColors = false;
    swagMat.color = new THREE.Color('#471022');
    return {
      left: curtainGeometry(),
      right: curtainGeometry(),
      velvet: v,
      swags: { ...swagSet, material: swagMat },
      trimMat: new THREE.MeshStandardMaterial({ map: fringe(), transparent: true, alphaTest: 0.2, roughness: 0.6, side: THREE.DoubleSide, color: '#f0d9ab' }),
    };
  }, []);
  const state = useRef({ k: open ? 1 : 0, drawn: '' });

  useFrame(({ clock }, raw) => {
    const s = state.current;
    const dt = Math.min(raw, 0.25);
    const target = open ? 1 : 0;
    s.k = THREE.MathUtils.damp(s.k, target, open ? 2.6 : 2.2, dt);
    if (Math.abs(s.k - target) < 0.002) s.k = target;
    const aspect = size.width / Math.max(1, size.height);
    const portrait = aspect < 0.85;
    const half = (7.2 - PROSCENIUM_Z) * Math.tan(THREE.MathUtils.degToRad(portrait ? 28 : 21)) * aspect;
    const key = `${s.k.toFixed(3)}|${half.toFixed(2)}`;
    if (key === s.drawn) return;
    s.drawn = key;
    const l = THREE.MathUtils.lerp(portrait ? -half * 0.7 : -half * 0.46, -2.62, s.k);
    const r = THREE.MathUtils.lerp(portrait ? half * 0.7 : half * 0.8, 2.62, s.k);
    drape(left, { outer: -3.3, inner: l, height: 3.7, tie: 0.55 * (1 - s.k * 0.5) }, clock.elapsedTime);
    drape(right, { outer: 3.3, inner: r, height: 3.7, tie: 0.55 * (1 - s.k * 0.5) }, clock.elapsedTime);
  });

  return (
    <group position-z={PROSCENIUM_Z}>
      <mesh geometry={left} material={velvet} />
      <mesh geometry={right} material={velvet} />
      <mesh geometry={swags.cloth} material={swags.material} position={[0, 3.42, 0.2]} />
      <mesh geometry={swags.trim} material={trimMat} position={[0, 3.42, 0.2]} />
      <mesh material={kit.walnut} position={[0, 3.62, 0.1]}>
        <boxGeometry args={[6.4, 0.42, 0.24]} />
      </mesh>
      <mesh material={kit.brass} position={[0, 3.43, 0.2]}>
        <boxGeometry args={[6.4, 0.04, 0.08]} />
      </mesh>
    </group>
  );
}

function StageCurtain() {
  const { left, right, velvet } = useMemo(() => {
    const l = curtainGeometry();
    const r = curtainGeometry();
    drape(l, { outer: -2.95, inner: -2.2, height: 3.25, tie: 0.4 });
    drape(r, { outer: 2.95, inner: 2.2, height: 3.25, tie: 0.4 });
    return { left: l, right: r, velvet: velvetMaterial() };
  }, []);
  return (
    <group position={[0, 0, ROOMS.themed.z + 0.28]}>
      <mesh geometry={left} material={velvet} />
      <mesh geometry={right} material={velvet} />
    </group>
  );
}

function Mirrors() {
  const frame = useMemo(() => buildMirrorFrame(), []);
  const gold = useMemo(() => new THREE.MeshStandardMaterial({ color: '#c99d55', metalness: 1, roughness: 0.3 }), []);
  const silver = useMemo(() => new THREE.MeshStandardMaterial({ color: '#8d7a69', metalness: 1, roughness: 0.12, envMapIntensity: 0.9 }), []);
  const lamp = useMemo(() => new THREE.SpriteMaterial({ map: glow(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), []);
  const spots: [number, number, number, number][] = [
    [-HALL.half + 0.07, 2.35, -8.5, Math.PI / 2],
    [HALL.half - 0.07, 2.35, -8.5, -Math.PI / 2],
    [-HALL.half + 0.07, 2.35, 3.1, Math.PI / 2],
    [HALL.half - 0.07, 2.35, 3.1, -Math.PI / 2],
  ];
  return (
    <>
      {spots.map(([x, y, z, ry], i) => (
        <group key={i} position={[x, y, z]} rotation-y={ry}>
          <mesh geometry={frame} material={gold} />
          <mesh material={silver} scale={[0.6, 0.9, 1]}>
            <circleGeometry args={[1, 48]} />
          </mesh>
          {[-0.95, 0.95].map((sx) => (
            <group key={sx} position={[sx, 0.1, 0.1]}>
              <mesh material={gold}>
                <cylinderGeometry args={[0.035, 0.015, 0.16, 10]} />
              </mesh>
              <sprite material={lamp} scale={0.85} position-y={0.16} />
            </group>
          ))}
        </group>
      ))}
    </>
  );
}

const dustVertex = /* glsl */ `
  uniform float uTime;
  uniform float uScale;
  attribute float seed;
  varying float vA;
  void main() {
    vec3 p = position;
    p.y = mod(p.y + uTime * (0.012 + seed * 0.02), 3.6);
    p.x += sin(uTime * 0.16 + seed * 40.0) * 0.22;
    p.z += cos(uTime * 0.12 + seed * 27.0) * 0.22;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vA = (0.25 + 0.75 * abs(sin(uTime * 0.5 + seed * 60.0))) * smoothstep(0.4, 1.4, -mv.z) * smoothstep(14.0, 5.0, -mv.z);
    gl_PointSize = uScale * (0.6 + seed) / -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;
const dustFragment = /* glsl */ `
  varying float vA;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    gl_FragColor = vec4(vec3(1.0, 0.82, 0.55), smoothstep(0.5, 0.0, d) * vA * 0.5);
  }
`;

function Dust({ count }: { count: number }) {
  const size = useThree((s) => s.size);
  const { geometry, material } = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const seed = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      pos.set([(Math.random() - 0.5) * 11, Math.random() * 3.6, 5 - Math.random() * 25], i * 3);
      seed[i] = Math.random();
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
    const m = new THREE.ShaderMaterial({
      vertexShader: dustVertex,
      fragmentShader: dustFragment,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uScale: { value: 20 } },
    });
    return { geometry: g, material: m };
  }, [count]);
  useFrame(({ clock, gl }) => {
    material.uniforms.uTime.value = clock.elapsedTime;
    material.uniforms.uScale.value = size.height * 0.021 * gl.getPixelRatio();
  });
  return <points geometry={geometry} material={material} frustumCulled={false} renderOrder={20} />;
}

function Lights({ tier }: { tier: Tier }) {
  const follow = useRef<THREE.PointLight>(null);
  const station = useShow((s) => s.station);
  const goal = useMemo(() => {
    if (station === 'entrance' || station === 'hall') return new THREE.Vector3(0, 2.9, 1.6);
    return new THREE.Vector3(0, 2.9, 0.4).applyMatrix4(roomMatrix(ROOMS[station]));
  }, [station]);
  useFrame((_, dt) => {
    follow.current?.position.lerp(goal, 1 - Math.exp(-Math.min(dt, 0.25) * 2.4));
  });
  return (
    <>
      <hemisphereLight args={['#ffe2bd', '#2a1712', 0.52]} />
      <pointLight ref={follow} position={[0, 2.9, 1.6]} color="#ffd09a" intensity={10.5} distance={9} decay={1.8} />
      <pointLight position={[0, 2.6, -4.6]} color="#ffc98f" intensity={11} distance={9} decay={1.8} />
      <pointLight position={[0, 2.6, -12.4]} color="#ffc98f" intensity={12} distance={9} decay={1.8} />
      <pointLight position={[1.4, 2.6, 6.2]} color="#ffbf8c" intensity={6} distance={6} decay={1.7} />
      {tier === 'high' && (
        <>
          {(Object.keys(ROOMS) as RoomId[]).map((id) => {
            const p = new THREE.Vector3(0, 2.7, -1.2).applyMatrix4(roomMatrix(ROOMS[id]));
            return <pointLight key={id} position={p} color="#ffcf9c" intensity={6} distance={5} decay={1.7} />;
          })}
        </>
      )}
    </>
  );
}

function Contents({ tier, reduced }: { tier: Tier; reduced: boolean }) {
  const kit = useMemo(() => makeKit(), []);
  const station = useShow((s) => s.station);
  const [furnished, setFurnished] = useState<RoomId[]>([]);
  const invalidate = useThree((s) => s.invalidate);
  const maxHeight = tier === 'high' ? 820 : 520;

  // Dress the rooms a few at a time: nearest first, everything on desktop, neighbours only on phones
  useEffect(() => {
    const i = Math.max(0, TOUR.indexOf(station));
    const rooms = TOUR.filter((s): s is RoomId => s !== 'hall' && s !== 'entrance');
    const order = rooms
      .map((r) => ({ r, d: Math.abs(TOUR.indexOf(r) - i) }))
      .sort((a, b) => a.d - b.d)
      .map((x) => x.r);
    const wanted = tier === 'high' ? order : order.slice(0, station === 'entrance' ? 1 : 3);
    const timers: number[] = [];
    setFurnished((now) => {
      const keep = now.filter((r) => wanted.includes(r));
      wanted.forEach((r, n) => {
        if (keep.includes(r)) return;
        timers.push(
          window.setTimeout(
            () => {
              setFurnished((c) => (c.includes(r) ? c : [...c, r]));
              invalidate();
            },
            n === 0 && station !== 'entrance' ? 0 : 500 + n * 350,
          ),
        );
      });
      return keep.length === now.length ? now : keep;
    });
    return () => timers.forEach(window.clearTimeout);
  }, [station, tier, invalidate]);

  return (
    <>
      <Surroundings />
      <fog attach="fog" args={['#1d0e0d', 9, 34]} />
      <Lights tier={tier} />
      <Shell />
      <Floor polished={tier === 'high'} />
      <Chandeliers />
      <Mirrors />
      <HouseCurtain kit={kit} />
      <StageCurtain />
      {HALL_RACKS.map((r) => (
        <Rack key={r.key} spec={r} kit={kit} maxHeight={maxHeight} />
      ))}
      {HALL_FIGURES.map((f) => (
        <Figure key={f.key} spec={f} kit={kit} maxHeight={maxHeight} showBeam={tier === 'high'} />
      ))}
      {Object.values(ROOMS).map((r) => (
        <Department key={r.id} room={r} kit={kit} furnished={furnished.includes(r.id)} maxHeight={maxHeight} tier={tier} />
      ))}
      {!reduced && <Dust count={tier === 'high' ? 320 : 120} />}
      <Rig reduced={reduced} />
    </>
  );
}

/** Flags the first frames so the poster can fade away once the store is standing. */
function Announce() {
  const frames = useRef(0);
  useFrame(() => {
    frames.current += 1;
    if (frames.current === 4) useShow.setState({ ready: true });
  });
  return null;
}

export default function Boutique({ tier, active, reduced }: { tier: Tier; active: boolean; reduced: boolean }) {
  return (
    <Canvas
      frameloop={active ? 'always' : 'never'}
      dpr={tier === 'high' ? [1, 1.75] : [1, 1.5]}
      camera={{ fov: 42, near: 0.1, far: 60, position: [0, 1.6, 8] }}
      gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.18 }}
      style={{ touchAction: 'pan-y' }}
      onPointerMissed={() => undefined}
    >
      <color attach="background" args={['#160b0c']} />
      <Contents tier={tier} reduced={reduced} />
      <Announce />
    </Canvas>
  );
}
