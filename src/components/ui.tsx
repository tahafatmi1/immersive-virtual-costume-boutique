import { motion } from 'motion/react';
import { useCallback, useEffect, useRef, useState, type AnchorHTMLAttributes, type MouseEvent, type ReactNode, type RefObject } from 'react';
import { money, type Costume } from '../data/costumes';
import { href, navigate, type RouteName } from '../lib/router';
import { useBoutique } from '../lib/store';
import { cn } from '../utils/cn';

/* ------------------------------------------------------------------ icons */

const PATHS = {
  hanger: 'M12 8.2V7.4c1.300-.3 2.200-1.200 2.200-2.500A2.200 2.200 0 0 0 9.800 4.900M12 8.200 3.200 15.400c-1.100.9-.5 2.600.9 2.600h15.800c1.400 0 2-1.700.9-2.600z',
  heart: 'M12 20s-7.500-4.600-9.200-9.300C1.700 7.500 3.700 4.500 7 4.500c2.100 0 3.900 1.200 5 3 1.100-1.800 2.900-3 5-3 3.300 0 5.300 3 4.200 6.200C19.500 15.400 12 20 12 20z',
  left: 'M14.500 5 7.500 12l7 7',
  right: 'M9.500 5l7 7-7 7',
  close: 'M5.500 5.500l13 13M18.500 5.500l-13 13',
  phone: 'M6.200 3.500h3l1.500 4.300-2 1.500a12.500 12.500 0 0 0 6 6l1.500-2 4.300 1.500v3c0 1.200-1 2.200-2.200 2.100C10.800 19.400 4.600 13.200 4.100 5.700 4 4.500 5 3.500 6.200 3.500z',
  menu: 'M4 8h16M4 16h16',
  door: 'M6 21V4.500L15 3v18M15 5.500h3.500V21M3.500 21h17M12 12v.6',
  mirror: 'M12 2.800c3.600 0 6 3.200 6 7.700s-2.400 7.700-6 7.700-6-3.200-6-7.700 2.400-7.700 6-7.700zM12 18.200V21M8.500 21h7M9.300 9.500l3-3.200M10.500 12.500l4-4.300',
  share: 'M12 15V3.500M12 3.500 8 7.500M12 3.500l4 4M5 12v7.500h14V12',
  download: 'M12 4v11.500M12 15.500l-4.200-4.200M12 15.500l4.200-4.200M5 20h14',
  link: 'M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1',
  again: 'M19.500 12a7.500 7.500 0 1 1-2.300-5.400M19.500 4v4h-4',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  pin: 'M12 21s-6.500-5.700-6.500-11a6.500 6.500 0 0 1 13 0c0 5.300-6.500 11-6.500 11zM12 12.300a2.300 2.300 0 1 0 0-4.600 2.300 2.300 0 0 0 0 4.600z',
  camera: 'M4 8h3.500L9 5.500h6L16.500 8H20v11H4zM12 16.500a3.300 3.300 0 1 0 0-6.600 3.300 3.300 0 0 0 0 6.600z',
  trash: 'M5 7h14M9.500 7V4.500h5V7M7 7l1 13h8l1-13',
  facebook: 'M13.500 21v-7.500h2.600l.4-3h-3V8.600c0-.9.300-1.500 1.600-1.500h1.500V4.300c-.3 0-1.200-.1-2.200-.1-2.300 0-3.900 1.400-3.900 3.900v2.400H7.900v3h2.600V21z',
} as const;
export type IconName = keyof typeof PATHS;

export function Icon({ name, className, filled }: { name: IconName; className?: string; filled?: boolean }) {
  const solid = filled || name === 'facebook';
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={cn('h-5 w-5 shrink-0', className)}
      fill={solid ? 'currentColor' : 'none'}
      stroke={name === 'facebook' ? 'none' : 'currentColor'}
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

/** Comedy and tragedy, after the masks in the store's own logo. */
export function Masks({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 46" aria-hidden="true" className={className}>
      <path d="M4 4c9 4.500 19 4.500 28 0v18c0 12-6 20-14 23C10 42 4 34 4 22z" fill="#c5a46d" transform="rotate(-7 18 24)" />
      <path d="M11 15q4-3 7 .5M21 15q4-3 7 .5M11 25c2.500 8 13 8 16 0" stroke="#2e111b" strokeWidth="2.600" fill="none" strokeLinecap="round" transform="rotate(-7 18 24)" />
      <path d="M32 6c9 4.500 19 4.500 28 0v17c0 11-6 19-14 22-8-3-14-11-14-22z" fill="#f3ebdd" transform="rotate(8 46 25)" />
      <path d="M39 18q3.500 3 7-.5M49 18q3.500 3 7-.5M39.500 34c3-7.500 11-7.500 14 0" stroke="#2e111b" strokeWidth="2.600" fill="none" strokeLinecap="round" transform="rotate(8 46 25)" />
    </svg>
  );
}

/* ------------------------------------------------------------------ links */

export function Go({ to, id, className, children, onClick, ...rest }: { to: RouteName; id?: string } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a
      href={href(to, id)}
      className={className}
      onClick={(e: MouseEvent<HTMLAnchorElement>) => {
        onClick?.(e);
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault();
        navigate(to, id);
      }}
      {...rest}
    >
      {children}
    </a>
  );
}

export function SaveButton({ id, className, label = true }: { id: string; className?: string; label?: boolean }) {
  const saved = useBoutique((s) => s.wardrobe.includes(id));
  const toggle = useBoutique((s) => s.toggleWardrobe);
  return (
    <button type="button" onClick={() => toggle(id)} aria-pressed={saved} aria-label={label ? undefined : saved ? 'Remove from my rail' : 'Save to my rail'} className={className}>
      <Icon name="heart" filled={saved} className={saved ? 'text-rose' : undefined} />
      {label && (saved ? 'On your rail' : 'Save to my rail')}
    </button>
  );
}

/* ---------------------------------------------------------------- reveals */

/** Lifts content into place. It never starts invisible, so nothing is lost without scripting or scroll. */
export function Settle({ children, className, delay = 0, y = 34 }: { children: ReactNode; className?: string; delay?: number; y?: number }) {
  return (
    <motion.div className={className} initial={{ y }} whileInView={{ y: 0 }} viewport={{ once: true, margin: '0px 0px -12% 0px' }} transition={{ duration: 1.1, delay, ease: [0.2, 0.75, 0.2, 1] }}>
      {children}
    </motion.div>
  );
}

/** A photograph uncovered like a drawn curtain. */
export function Unveil({ children, className, from = 'bottom' }: { children: ReactNode; className?: string; from?: 'bottom' | 'left' | 'right' }) {
  const start = { bottom: 'inset(0% 0% 14% 0%)', left: 'inset(0% 14% 0% 0%)', right: 'inset(0% 0% 0% 14%)' }[from];
  return (
    <motion.div className={cn('overflow-hidden', className)} initial={{ clipPath: start }} whileInView={{ clipPath: 'inset(0% 0% 0% 0%)' }} viewport={{ once: true, margin: '0px 0px -12% 0px' }} transition={{ duration: 1.5, ease: [0.7, 0, 0.2, 1] }}>
      <motion.div className="h-full w-full" initial={{ scale: 1.1 }} whileInView={{ scale: 1 }} viewport={{ once: true, margin: '0px 0px -12% 0px' }} transition={{ duration: 1.9, ease: [0.2, 0.75, 0.2, 1] }}>
        {children}
      </motion.div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ hooks */

export function useMedia(query: string) {
  const [match, setMatch] = useState(() => (typeof window === 'undefined' ? false : window.matchMedia(query).matches));
  useEffect(() => {
    const m = window.matchMedia(query);
    const on = () => setMatch(m.matches);
    on();
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, [query]);
  return match;
}

/** Lets a mouse push a rail along the way a finger would, without swallowing clicks. */
export function useDragRail(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let startX = 0;
    let startScroll = 0;
    let down = false;
    let moved = false;
    let v = 0;
    let lastX = 0;
    let raf = 0;
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      down = true;
      moved = false;
      startX = lastX = e.clientX;
      startScroll = el.scrollLeft;
      v = 0;
      cancelAnimationFrame(raf);
    };
    const onMove = (e: PointerEvent) => {
      if (!down) return;
      if (!moved && Math.abs(e.clientX - startX) > 6) {
        moved = true;
        el.style.scrollSnapType = 'none';
        el.style.cursor = 'grabbing';
      }
      if (moved) {
        v = v * 0.6 + (lastX - e.clientX) * 0.4;
        lastX = e.clientX;
        el.scrollLeft = startScroll - (e.clientX - startX);
      }
    };
    const onUp = () => {
      if (!down) return;
      down = false;
      el.style.cursor = '';
      if (!moved) return;
      const glide = () => {
        v *= 0.94;
        el.scrollLeft += v;
        if (Math.abs(v) > 0.5) raf = requestAnimationFrame(glide);
        else el.style.scrollSnapType = '';
      };
      glide();
    };
    const onClick = (e: Event) => {
      if (moved) {
        e.preventDefault();
        e.stopPropagation();
        moved = false;
      }
    };
    const noDrag = (e: Event) => e.preventDefault();
    el.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    el.addEventListener('click', onClick, true);
    el.addEventListener('dragstart', noDrag);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      el.removeEventListener('click', onClick, true);
      el.removeEventListener('dragstart', noDrag);
    };
  }, [ref]);
  return useCallback(
    (dir: 1 | -1) => {
      const el = ref.current;
      if (el) el.scrollBy({ left: dir * el.clientWidth * 0.72, behavior: 'smooth' });
    },
    [ref],
  );
}

export function RailArrows({ move, className, what = 'costumes' }: { move: (d: 1 | -1) => void; className?: string; what?: string }) {
  return (
    <div className={cn('flex gap-2', className)}>
      <button type="button" onClick={() => move(-1)} aria-label={`Earlier ${what}`} className="grid h-12 w-12 place-items-center rounded-full border border-current/40 transition-colors hover:border-current hover:bg-current/10">
        <Icon name="left" />
      </button>
      <button type="button" onClick={() => move(1)} aria-label={`More ${what}`} className="grid h-12 w-12 place-items-center rounded-full border border-current/40 transition-colors hover:border-current hover:bg-current/10">
        <Icon name="right" />
      </button>
    </div>
  );
}

/** Keeps focus inside an open panel and returns it afterwards. */
export function useFocusTrap(ref: RefObject<HTMLElement | null>, active: boolean, onClose: () => void) {
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    if (!active) return;
    const el = ref.current;
    const before = document.activeElement as HTMLElement | null;
    const items = () =>
      [...(el?.querySelectorAll<HTMLElement>('a[href],button:not(:disabled),input:not(:disabled),select,textarea,[tabindex="0"]') ?? [])].filter((n) => n.offsetParent !== null || n === document.activeElement);
    const t = window.setTimeout(() => (el?.querySelector<HTMLElement>('[data-autofocus]') ?? el)?.focus({ preventScroll: true }), 30);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        close.current();
      }
      if (e.key !== 'Tab' || !el) return;
      const list = items();
      if (!list.length) return;
      const first = list[0];
      const last = list[list.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === el)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    el?.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      el?.removeEventListener('keydown', onKey);
      before?.focus?.({ preventScroll: true });
    };
  }, [active, ref]);
}

/* ----------------------------------------------------------------- labels */

/** One honest line about cost. Nothing is shown as a price unless the store publishes it. */
export function priceLine(c: Costume) {
  if (c.r) return `Rent for ${money(c.r[0])}`;
  if (c.shop) return `Buy for ${money(c.shop[1])}`;
  return 'Ask for price';
}

export const whoLabel = { w: 'Womenswear', m: 'Menswear', p: 'For a pair', h: 'Hat' } as const;
