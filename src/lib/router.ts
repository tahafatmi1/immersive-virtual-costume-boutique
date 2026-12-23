import { useSyncExternalStore } from 'react';

/** Small hash router: works on any static host and every view has a shareable link. */
export type RouteName =
  | 'home'
  | 'store'
  | 'collections'
  | 'collection'
  | 'costume'
  | 'eras'
  | 'try-on'
  | 'character'
  | 'wardrobe'
  | 'lookbook'
  | 'about'
  | 'contact';

export interface Route {
  name: RouteName;
  id?: string;
}

const NAMES: RouteName[] = [
  'home',
  'store',
  'collections',
  'collection',
  'costume',
  'eras',
  'try-on',
  'character',
  'wardrobe',
  'lookbook',
  'about',
  'contact',
];

function parse(hash: string): Route {
  const [first = '', id] = hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  const name = NAMES.find((n) => n === first);
  return name ? { name, id: id || undefined } : { name: 'home' };
}

let current = typeof window === 'undefined' ? ({ name: 'home' } as Route) : parse(window.location.hash);
let currentHash = typeof window === 'undefined' ? '' : window.location.hash;
const listeners = new Set<() => void>();

/** Which full view sits underneath the overlays. */
let base: Route = current.name === 'store' ? current : { name: 'home' };

function sync() {
  if (window.location.hash === currentHash) return;
  currentHash = window.location.hash;
  current = parse(currentHash);
  if (!isOverlay(current)) base = current;
  listeners.forEach((l) => l());
}

export function isOverlay(r: Route) {
  return r.name === 'collection' || r.name === 'costume' || r.name === 'lookbook';
}

if (typeof window !== 'undefined') {
  window.addEventListener('hashchange', sync);
  window.addEventListener('popstate', sync);
}

export const href = (name: RouteName, id?: string) =>
  name === 'home' ? '#/' : `#/${name}${id ? `/${encodeURIComponent(id)}` : ''}`;

export function navigate(name: RouteName, id?: string, opts?: { replace?: boolean }) {
  const target = href(name, id);
  const depth = (window.history.state?.depth as number | undefined) ?? 0;
  if (window.location.hash === target) {
    // Same address: let sections scroll into view again
    listeners.forEach((l) => l());
    window.dispatchEvent(new CustomEvent('route:again', { detail: current }));
    return;
  }
  if (opts?.replace) window.history.replaceState({ depth }, '', target);
  else window.history.pushState({ depth: depth + 1 }, '', target);
  sync();
}

/** Close whatever is on top and return to the view underneath. */
export function closeOverlay() {
  const depth = (window.history.state?.depth as number | undefined) ?? 0;
  if (depth > 0) window.history.back();
  else navigate(base.name, base.id, { replace: true });
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const useRoute = () =>
  useSyncExternalStore(
    subscribe,
    () => current,
    () => current,
  );

export const useBase = () =>
  useSyncExternalStore(
    subscribe,
    () => base,
    () => base,
  );

export const absoluteUrl = (hash: string) => `${window.location.origin}${window.location.pathname}${hash}`;
