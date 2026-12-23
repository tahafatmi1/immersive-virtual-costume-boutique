import { create } from 'zustand';
import type { Station } from './layout';

export type Tier = 'high' | 'medium' | 'still';

interface ShowState {
  station: Station;
  /** On phones each room is walked figure by figure; this is the current one. */
  stop: number;
  moving: boolean;
  hover: string | null;
  tier: Tier;
  ready: boolean;
}

export const useShow = create<ShowState>()(() => ({
  station: 'entrance',
  stop: 0,
  moving: false,
  hover: null,
  tier: 'medium',
  ready: false,
}));

export const setHover = (hover: string | null) => {
  if (useShow.getState().hover !== hover) useShow.setState({ hover });
};

/** Values that change every frame live outside React. */
export const look = { dragX: 0, dragY: 0, dragging: false };

/** Label elements that the camera rig pins to objects in the room. */
export const pins = new Map<string, HTMLElement>();

export function detectTier(): Tier {
  const forced = new URLSearchParams(window.location.search).get('view');
  if (forced === 'still' || forced === 'medium' || forced === 'high') return forced;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return 'still';
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    // Software rendering cannot walk the store smoothly: use the photographed rooms instead
    if (/swiftshader|llvmpipe|software|basic render/i.test(renderer)) return 'still';
  } catch {
    return 'still';
  }
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  const cores = navigator.hardwareConcurrency ?? 4;
  return coarse || small || cores <= 4 ? 'medium' : 'high';
}
