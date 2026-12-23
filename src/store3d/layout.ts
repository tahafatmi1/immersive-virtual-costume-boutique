import * as THREE from 'three';

/**
 * The floor plan. A long hall runs from the front door (z = 5.2) to a small
 * stage (z = -17.6), with two departments on each side.
 */
export type RoomId = 'historical' | 'vintage' | 'victorian' | 'medieval' | 'themed';
export type Station = 'entrance' | 'hall' | RoomId;

export const HALL = { half: 3.1, height: 4.3, front: 5.2, back: -17.6 };
export const ROOM = { half: 3, depth: 3.4, height: 3.75, opening: 3.3 };
export const PROSCENIUM_Z = 4;

export interface Room {
  id: RoomId;
  name: string;
  /** Short name for tight spaces */
  short: string;
  intro: string;
  z: number;
  side: -1 | 0 | 1;
}

export const ROOMS: Record<RoomId, Room> = {
  historical: {
    id: 'historical',
    name: 'Historical Costumes',
    short: 'Historical',
    intro: 'Court gowns, Regency muslins and frock coats, from the 1700s to the 1860s.',
    z: -4.6,
    side: -1,
  },
  vintage: {
    id: 'vintage',
    name: 'Vintage Fashion',
    short: 'Vintage',
    intro: 'Gatsby fringe, circle skirts and true vintage you can take home.',
    z: -4.6,
    side: 1,
  },
  victorian: {
    id: 'victorian',
    name: 'Victorian & Edwardian',
    short: 'Victorian',
    intro: 'Bustles, walking suits and lace tea gowns ready to board the Titanic.',
    z: -12.4,
    side: -1,
  },
  medieval: {
    id: 'medieval',
    name: 'Medieval & Fantasy',
    short: 'Medieval',
    intro: 'Hooded velvet, laced bodices and doublets for the faire or the high seas.',
    z: -12.4,
    side: 1,
  },
  themed: {
    id: 'themed',
    name: 'Themed & Special Occasion',
    short: 'Themed',
    intro: 'Circus, saloon, safari and Mardi Gras. If there is a theme, there is a rail for it.',
    z: -17.6,
    side: 0,
  },
};

/** The order in which the arrows walk you round. */
export const TOUR: Station[] = ['hall', 'historical', 'vintage', 'victorian', 'medieval', 'themed'];

export const isRoom = (s: string | undefined): s is RoomId => !!s && s in ROOMS;

export function roomMatrix(room: Room) {
  const m = new THREE.Matrix4();
  if (room.side === 0) return m.makeTranslation(0, 0, room.z);
  return m
    .makeRotationY(room.side === -1 ? Math.PI / 2 : -Math.PI / 2)
    .setPosition(room.side * HALL.half, 0, room.z);
}

export interface Figure {
  key: string;
  costume: string;
  x: number;
  z: number;
  /** Height of the cut-out in metres */
  h: number;
  /** Raises shorter garments on a brass stand */
  lift?: number;
  /** Stands on a table instead of a plinth */
  table?: boolean;
  light?: number;
}

export interface RackSpec {
  key: string;
  collection: string;
  label: string;
  x: number;
  z: number;
  width: number;
  ry?: number;
  /** Turns every garment towards the visitor */
  face?: number;
  fan?: number;
  h?: number;
  costumes: string[];
}

export interface RoomSet {
  figures: Figure[];
  rack: RackSpec;
  hatTable?: { x: number; z: number };
}

/** Room contents, in room coordinates: x across the opening, z from the opening (0) to the back wall (-3.4). */
export const SETS: Record<RoomId, RoomSet> = {
  historical: {
    rack: {
      key: 'rack-historical',
      collection: 'historical',
      label: 'Historical rail',
      x: -1.78,
      z: -1.75,
      width: 2.05,
      costumes: ['champagne-empire-gown', 'rose-tiered-gown', 'aqua-empire-gown', 'gilt-lace-empire-gown', 'dove-crimson-empire-gown'],
    },
    figures: [
      { key: 'h1', costume: 'plum-rose-empire-gown', x: -0.18, z: -1.75, h: 1.66 },
      { key: 'h2', costume: 'royal-blue-court-gown', x: 0.68, z: -0.62, h: 1.68 },
      { key: 'h3', costume: 'emerald-court-gown', x: 1.62, z: -1.5, h: 1.68 },
      { key: 'h4', costume: 'gilded-court-gown', x: 2.32, z: -0.6, h: 1.66 },
    ],
  },
  vintage: {
    rack: {
      key: 'rack-vintage',
      collection: 'vintage',
      label: 'Vintage rail',
      x: 1.75,
      z: -1.8,
      width: 2.05,
      h: 1.42,
      costumes: ['turquoise-day-dress', 'rose-chiffon-flapper', 'psychedelic-maxi', 'lemon-chiffon-flapper', 'magenta-day-dress'],
    },
    figures: [
      { key: 'v1', costume: 'red-party-dress', x: -2.3, z: -0.62, h: 1.2, lift: 0.42 },
      { key: 'v2', costume: 'green-chiffon-gatsby', x: -1.36, z: -1.45, h: 1.66 },
      { key: 'v3', costume: 'burgundy-fringe-flapper', x: -0.52, z: -0.6, h: 1.62 },
      { key: 'v4', costume: 'teal-pinstripe-suit', x: 0.42, z: -1.35, h: 1.72 },
    ],
  },
  victorian: {
    rack: {
      key: 'rack-victorian',
      collection: 'victorian',
      label: 'Victorian and Edwardian rail',
      x: -1.78,
      z: -1.8,
      width: 2.05,
      costumes: ['cotton-lawn-dress', 'black-pintuck-gown', 'white-lace-tea-gown', 'navy-day-dress', 'blue-lace-lawn-dress'],
    },
    figures: [
      { key: 'e1', costume: 'black-lace-titanic-gown', x: -0.2, z: -1.7, h: 1.74 },
      { key: 'e2', costume: 'white-cotton-ballgown', x: 0.66, z: -0.6, h: 1.74 },
      { key: 'e3', costume: 'mint-brocade-walking-suit', x: 1.6, z: -1.45, h: 1.62 },
      { key: 'e4', costume: 'brown-corduroy-walking-suit', x: 2.36, z: -0.6, h: 1.76 },
    ],
  },
  medieval: {
    rack: {
      key: 'rack-medieval',
      collection: 'medieval',
      label: 'Medieval and Renaissance rail',
      x: 1.75,
      z: -1.8,
      width: 2.05,
      costumes: ['violet-bodice-gown', 'forest-bodice-gown', 'burgundy-bodice-gown', 'green-bodice-gown', 'tavern-bodice-gown'],
    },
    figures: [
      { key: 'm1', costume: 'tudor-pair', x: -2.12, z: -0.7, h: 1.66 },
      { key: 'm2', costume: 'crimson-hooded-gown', x: -0.98, z: -1.5, h: 1.84 },
      { key: 'm3', costume: 'sapphire-renaissance-gown', x: -0.1, z: -0.62, h: 1.62 },
      { key: 'm4', costume: 'magenta-medieval-gown', x: 0.72, z: -1.6, h: 1.72 },
    ],
  },
  themed: {
    rack: {
      key: 'rack-themed',
      collection: 'themed',
      label: 'Show rail',
      x: -1.72,
      z: -1.85,
      width: 1.95,
      h: 1.5,
      costumes: ['ringside-waistcoat', 'mardi-gras-waistcoat', 'saloon-girl', 'gamblers-waistcoat', 'harlequin-waistcoat'],
    },
    figures: [
      { key: 't1', costume: 'mardi-gras-gown', x: -0.32, z: -0.85, h: 1.78 },
      { key: 't2', costume: 'ringmaster-jacket', x: 0.56, z: -1.55, h: 1.34, lift: 0.4 },
      { key: 't3', costume: 'tan-tailcoat', x: 1.38, z: -0.7, h: 1.8 },
      { key: 't4', costume: 'violet-circus-corset', x: 2.16, z: -1.4, h: 1.32, lift: 0.38 },
    ],
  },
};

/** The hall itself, in world coordinates. */
export const HALL_RACKS: RackSpec[] = [
  {
    key: 'rack-hall-left',
    collection: 'historical',
    label: 'Historical rail',
    x: -2.42,
    z: 1.3,
    width: 2.7,
    ry: Math.PI / 2,
    face: -0.86,
    fan: 0.05,
    costumes: ['garden-floral-gown', 'midnight-lace-empire-gown', 'peach-polonaise-gown', 'rose-empire-gown', 'plum-brocade-gown', 'primrose-gown'],
  },
  {
    key: 'rack-hall-right',
    collection: 'gatsby',
    label: '1920s rail',
    x: 2.42,
    z: -0.1,
    width: 2.3,
    ry: -Math.PI / 2,
    face: 0.86,
    fan: 0.05,
    h: 1.5,
    costumes: ['green-day-dress', 'sapphire-beaded-gown', 'red-fringe-flapper', 'olive-day-dress', 'violet-fringe-flapper'],
  },
];

export const HALL_FIGURES: Figure[] = [
  { key: 'g1', costume: 'brocade-robe-gown', x: 1.78, z: 1.95, h: 1.68 },
  { key: 'g2', costume: 'lavender-lace-ensemble', x: -1.72, z: -1.15, h: 1.76 },
  { key: 'g3', costume: 'sky-blue-tea-gown', x: 2.3, z: -8.5, h: 1.74 },
  { key: 'g4', costume: 'striped-doublet', x: -2.3, z: -8.5, h: 1.7 },
  { key: 'g5', costume: 'evergreen-ballgown', x: -2.25, z: -16.3, h: 1.6 },
  { key: 'g6', costume: 'copper-corset-gown', x: 2.25, z: -16.3, h: 1.7 },
];

export interface Pose {
  pos: THREE.Vector3;
  quat: THREE.Quaternion;
  fov: number;
}

const up = new THREE.Vector3(0, 1, 0);
function poseFrom(pos: THREE.Vector3, target: THREE.Vector3, fov: number): Pose {
  return { pos, quat: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(pos, target, up)), fov };
}

/** Everything you can stop at in a room, from left to right. */
export interface Stop {
  key: string;
  kind: 'rack' | 'figure';
  x: number;
  z: number;
  id: string;
}
export function stopsFor(room: RoomId): Stop[] {
  const { rack, figures } = SETS[room];
  return [
    { key: rack.key, kind: 'rack' as const, x: rack.x, z: rack.z, id: rack.collection },
    ...figures.map((f) => ({ key: f.key, kind: 'figure' as const, x: f.x, z: f.z, id: f.costume })),
  ].sort((a, b) => a.x - b.x);
}

/** Where the visitor stands, for any station and screen shape. */
export function poseFor(station: Station, aspect: number, stop = 0): Pose {
  const portrait = aspect < 0.85;
  if (station === 'entrance') {
    return portrait
      ? poseFrom(new THREE.Vector3(0, 1.62, 7.1), new THREE.Vector3(0, 0.72, -5), 56)
      : poseFrom(new THREE.Vector3(0, 1.6, 7.3), new THREE.Vector3(-1.5, 1.62, -6), 42);
  }
  if (station === 'hall') {
    return portrait
      ? poseFrom(new THREE.Vector3(0, 1.62, 4.1), new THREE.Vector3(0, 1.1, -8), 62)
      : poseFrom(new THREE.Vector3(0, 1.62, 3.9), new THREE.Vector3(0, 1.42, -9), aspect > 1.5 ? 48 : 56);
  }
  const room = ROOMS[station];
  const m = roomMatrix(room);
  const place = (v: THREE.Vector3) => v.applyMatrix4(m);
  if (portrait) {
    const stops = stopsFor(station);
    const s = stops[Math.max(0, Math.min(stops.length - 1, stop))];
    const d = s.kind === 'rack' ? 5.1 : 3.9;
    return poseFrom(place(new THREE.Vector3(s.x * 0.9, 1.4, s.z + d)), place(new THREE.Vector3(s.x, 0.74, s.z)), 48);
  }
  const fov = 38;
  const need = 5.85 / (2 * Math.tan(THREE.MathUtils.degToRad(fov / 2)) * aspect);
  const z = THREE.MathUtils.clamp(need - 0.8, 3.1, room.side === 0 ? 6.4 : 5.2);
  return poseFrom(place(new THREE.Vector3(0, 1.5, z)), place(new THREE.Vector3(0, 1.36, -2)), fov);
}

/** Labels pinned over the scene for the current station. */
export interface Pin {
  key: string;
  kind: 'costume' | 'collection' | 'room';
  id: string;
  label?: string;
  at: THREE.Vector3;
}
export function pinsFor(station: Station): Pin[] {
  if (station === 'entrance') return [];
  if (station === 'hall') {
    return [
      ...Object.values(ROOMS).map((r) => ({
        key: `door-${r.id}`,
        kind: 'room' as const,
        id: r.id,
        label: r.name,
        // Nearer doors hang lower so the signs never cover each other
        at: new THREE.Vector3(0, r.side === 0 ? 4 : r.z < -10 ? 1.62 : 0.72, r.side === 0 ? 0 : 0.15).applyMatrix4(roomMatrix(r)),
      })),
      ...HALL_RACKS.map((r) => ({ key: r.key, kind: 'collection' as const, id: r.collection, label: r.label, at: new THREE.Vector3(r.x, 2.16, r.z) })),
      ...HALL_FIGURES.slice(0, 2).map((f) => ({ key: f.key, kind: 'costume' as const, id: f.costume, at: new THREE.Vector3(f.x, 1.2, f.z) })),
    ];
  }
  const m = roomMatrix(ROOMS[station]);
  const { rack, figures } = SETS[station];
  return [
    { key: rack.key, kind: 'collection' as const, id: rack.collection, label: rack.label, x: rack.x, at: new THREE.Vector3(rack.x, 2.2, rack.z).applyMatrix4(m) },
    ...figures.map((f) => ({
      key: f.key,
      kind: 'costume' as const,
      id: f.costume,
      x: f.x,
      at: new THREE.Vector3(f.x, 0.13 + (f.lift ?? 0) + f.h * 0.6, f.z).applyMatrix4(m),
    })),
  ].sort((a, b) => a.x - b.x);
}
