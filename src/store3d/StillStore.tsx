import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import * as THREE from 'three';
import { pinsFor, poseFor, type Pin, type Station } from './layout';

export const stillUrl = (s: Station, tall = false) => `./images/scene/still-${s}${tall && s === 'entrance' ? '-tall' : ''}.webp`;
const RATIO = 16 / 9;

/** Projects the 3D pins on to the rendered still, using the same camera. */
function placed(station: Station): (Pin & { x: number; y: number })[] {
  const pose = poseFor(station, RATIO);
  const cam = new THREE.PerspectiveCamera(pose.fov, RATIO, 0.1, 60);
  cam.position.copy(pose.pos);
  cam.quaternion.copy(pose.quat);
  cam.updateMatrixWorld();
  return pinsFor(station)
    .map((p) => {
      const v = p.at.clone().project(cam);
      return { ...p, x: ((v.x + 1) / 2) * 100, y: ((1 - v.y) / 2) * 100, z: v.z };
    })
    .filter((p) => p.z < 1 && p.x > 1 && p.x < 99 && p.y > 1 && p.y < 99);
}

/**
 * The same store, photographed. Used when a device cannot run the 3D version:
 * rendered views with working hotspots, and a swipeable panorama on phones.
 */
export default function StillStore({ station, portrait, renderPin }: { station: Station; portrait: boolean; renderPin: (p: Pin) => ReactNode }) {
  const scroller = useRef<HTMLDivElement>(null);
  const pins = useMemo(() => placed(station), [station]);
  const entrance = station === 'entrance';

  useEffect(() => {
    const el = scroller.current;
    if (el && portrait && !entrance) el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
  }, [station, portrait, entrance]);

  return (
    <div ref={scroller} className={portrait && !entrance ? 'no-scrollbar absolute inset-0 overflow-x-auto overflow-y-hidden overscroll-x-contain' : 'absolute inset-0 overflow-hidden'}>
      <AnimatePresence initial={false}>
        <motion.div
          key={station}
          className="absolute"
          style={
            portrait && !entrance
              ? { top: 0, left: 0, height: '100%', aspectRatio: '16 / 9' }
              : portrait
                ? { inset: 0 }
                : { top: '50%', left: '50%', x: '-50%', y: '-50%', width: 'max(100vw, 177.78svh)', aspectRatio: '16 / 9' }
          }
          initial={{ opacity: 0, scale: 1.12 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.3 }}
          transition={{ duration: 1.1, ease: [0.45, 0, 0.2, 1] }}
        >
          <img
            src={stillUrl(station, portrait)}
            alt=""
            className="h-full w-full object-cover"
            draggable={false}
            fetchPriority={entrance ? 'high' : 'auto'}
          />
          {pins.map((p) => (
            <div key={p.key} className="absolute" style={{ left: `${p.x}%`, top: `${p.y}%` }}>
              {renderPin(p)}
            </div>
          ))}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
