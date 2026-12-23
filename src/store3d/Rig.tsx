import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { pinsFor, poseFor, ROOMS, type Pose, type Station } from './layout';
import { look, pins, useShow } from './show';

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const depthOf = (s: Station) => (s === 'entrance' ? 7 : s === 'hall' ? 3.8 : ROOMS[s].side === 0 ? -13 : ROOMS[s].z);

interface Walk {
  from: Pose;
  to: Pose;
  path: THREE.CatmullRomCurve3;
  mid: THREE.Quaternion | null;
  t: number;
  duration: number;
}

/** Walks the visitor between stations: turn, stroll down the hall, turn in. */
export function Rig({ reduced }: { reduced: boolean }) {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  const invalidate = useThree((s) => s.invalidate);
  const station = useShow((s) => s.station);
  const stop = useShow((s) => s.stop);
  const aspect = size.width / Math.max(1, size.height);

  const pose = useRef<Pose | null>(null);
  const walk = useRef<Walk | null>(null);
  const previous = useRef<Station>(station);
  const lean = useRef({ x: 0, y: 0, dx: 0, dy: 0 });
  const marks = useMemo(() => pinsFor(station), [station]);

  useEffect(() => {
    const to = poseFor(station, aspect, stop);
    if (!pose.current || reduced) {
      const first = !pose.current;
      pose.current = { pos: to.pos.clone(), quat: to.quat.clone(), fov: to.fov };
      previous.current = station;
      if (first && !reduced && station === 'entrance') {
        // Opening move: a slow step towards the curtain
        const from: Pose = { pos: to.pos.clone().add(new THREE.Vector3(0.15, 0.08, 1.5)), quat: to.quat.clone(), fov: to.fov + 3 };
        pose.current = from;
        walk.current = { from: { ...from, pos: from.pos.clone(), quat: from.quat.clone() }, to, path: new THREE.CatmullRomCurve3([from.pos.clone(), to.pos.clone()]), mid: null, t: 0, duration: 4.2 };
      }
      invalidate();
      return;
    }
    const from: Pose = { pos: pose.current.pos.clone(), quat: pose.current.quat.clone(), fov: pose.current.fov };
    const changedRoom = previous.current !== station;
    const points = [from.pos.clone()];
    let mid: THREE.Quaternion | null = null;
    if (changedRoom) {
      const z0 = Math.min(from.pos.z, 5);
      const z1 = depthOf(station);
      const far = Math.abs(z0 - z1);
      if (far > 2.5) {
        points.push(new THREE.Vector3(from.pos.x * 0.35, 1.58, THREE.MathUtils.lerp(z0, z1, 0.3)));
        points.push(new THREE.Vector3(to.pos.x * 0.35, 1.56, THREE.MathUtils.lerp(z0, z1, 0.72)));
        const ahead = new THREE.Vector3(0, 1.5, z1 + Math.sign(z1 - z0) * 4);
        const spot = points[1];
        mid = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(spot, ahead, new THREE.Vector3(0, 1, 0)));
      }
    }
    points.push(to.pos.clone());
    const path = new THREE.CatmullRomCurve3(points, false, 'centripetal');
    const length = path.getLength();
    const angle = from.quat.angleTo(to.quat);
    walk.current = {
      from,
      to,
      path,
      mid,
      t: 0,
      duration: changedRoom ? THREE.MathUtils.clamp(1 + length * 0.17 + angle * 0.35, 1.5, 4.2) : 0.75,
    };
    previous.current = station;
    look.dragX = 0;
    look.dragY = 0;
    useShow.setState({ moving: changedRoom });
    invalidate();
  }, [station, stop, aspect, reduced, invalidate]);

  const v = useMemo(() => new THREE.Vector3(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const e = useMemo(() => new THREE.Euler(0, 0, 0, 'YXZ'), []);

  useFrame((state, raw) => {
    const dt = Math.min(raw, 0.25);
    const p = pose.current;
    if (!p) return;
    const w = walk.current;
    let bob = 0;
    if (w) {
      w.t = Math.min(1, w.t + dt / w.duration);
      const k = ease(w.t);
      w.path.getPointAt(k, p.pos);
      if (w.mid) {
        if (k < 0.42) p.quat.slerpQuaternions(w.from.quat, w.mid, ease(k / 0.42));
        else p.quat.slerpQuaternions(w.mid, w.to.quat, ease((k - 0.42) / 0.58));
        bob = Math.sin(w.t * w.duration * 6.2) * 0.012 * Math.sin(Math.PI * w.t);
      } else p.quat.slerpQuaternions(w.from.quat, w.to.quat, k);
      p.fov = THREE.MathUtils.lerp(w.from.fov, w.to.fov, k);
      if (w.t >= 1) {
        walk.current = null;
        useShow.setState({ moving: false });
      }
    }

    // Leaning with the pointer, and looking round by dragging
    const l = lean.current;
    const s = 1 - Math.exp(-dt * 4);
    const px = reduced ? 0 : state.pointer.x;
    const py = reduced ? 0 : state.pointer.y;
    l.x += (px - l.x) * s;
    l.y += (py - l.y) * s;
    l.dx += (look.dragX - l.dx) * (1 - Math.exp(-dt * 9));
    l.dy += (look.dragY - l.dy) * (1 - Math.exp(-dt * 9));
    const breathe = reduced ? 0 : Math.sin(state.clock.elapsedTime * 0.5) * 0.012;

    camera.quaternion.copy(p.quat);
    v.set(l.x * 0.16, l.y * 0.07 + breathe + bob, 0).applyQuaternion(p.quat);
    camera.position.copy(p.pos).add(v);
    e.set(l.y * 0.018 + l.dy, -l.x * 0.03 + l.dx, 0);
    camera.quaternion.multiply(q.setFromEuler(e));
    if (Math.abs(camera.fov - p.fov) > 0.001) {
      camera.fov = p.fov;
      camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld();

    for (const mark of marks) {
      const el = pins.get(mark.key);
      if (!el) continue;
      v.copy(mark.at).project(camera);
      const visible = v.z < 1 && Math.abs(v.x) < 1.02 && Math.abs(v.y) < 1.02 && !walk.current?.mid;
      el.style.transform = `translate3d(${((v.x + 1) / 2) * size.width}px, ${((1 - v.y) / 2) * size.height}px, 0)`;
      el.style.visibility = visible ? 'visible' : 'hidden';
    }
  });

  return null;
}
