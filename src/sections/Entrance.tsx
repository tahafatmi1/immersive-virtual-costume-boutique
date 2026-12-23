import { AnimatePresence, motion } from 'motion/react';
import { Component, lazy, Suspense, useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { costumeById, resolveCollection } from '../data/costumes';
import { isOverlay, navigate, useBase, useRoute } from '../lib/router';
import { cn } from '../utils/cn';
import { Go, Icon, priceLine, SaveButton, useMedia } from '../components/ui';
import { isRoom, pinsFor, ROOMS, stopsFor, TOUR, type Pin, type RoomId, type Station } from '../store3d/layout';
import { detectTier, look, pins, setHover, useShow } from '../store3d/show';
import StillStore, { stillUrl } from '../store3d/StillStore';

const Boutique = lazy(() => import('../store3d/Boutique'));

/** If the 3D store ever fails, the photographed one takes over. */
class Safety extends Component<{ children: ReactNode; onFail: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onFail();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

const nameOf = (s: Station) => (s === 'hall' || s === 'entrance' ? 'The Grand Hall' : ROOMS[s].name);

function PinLabel({ pin, floating }: { pin: Pin; floating: boolean }) {
  const hover = useShow((s) => s.hover === pin.key);
  const costume = pin.kind === 'costume' ? costumeById[pin.id] : undefined;
  if (pin.kind === 'costume' && !costume) return null;
  const go = () =>
    pin.kind === 'room' ? navigate('store', pin.id) : pin.kind === 'collection' ? navigate('collection', pin.id) : navigate('costume', pin.id);
  const events = { onMouseEnter: () => setHover(pin.key), onMouseLeave: () => setHover(null), onFocus: () => setHover(pin.key), onBlur: () => setHover(null) };

  return (
    <div
      ref={
        floating
          ? (el) => {
              if (el) pins.set(pin.key, el);
              else pins.delete(pin.key);
            }
          : undefined
      }
      className={floating ? 'absolute top-0 left-0 will-change-transform' : ''}
      style={floating ? { visibility: 'hidden' } : undefined}
    >
      {costume ? (
        <button type="button" onClick={go} {...events} className="group pointer-events-auto absolute grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full" aria-label={`${costume.name}, ${priceLine(costume)}. View costume`}>
          <span className={cn('grid h-6 w-6 place-items-center rounded-full border border-gold-light/90 bg-ink/45 shadow-[0_0_14px_rgb(230_207_159/.55)] transition-transform duration-300', hover && 'scale-125 bg-gold')}>
            <span className={cn('h-1.5 w-1.5 rounded-full bg-gold-light transition-colors', hover && 'bg-ink')} />
          </span>
          <span
            className={cn(
              'pointer-events-none absolute bottom-[2.9rem] left-1/2 w-max max-w-52 -translate-x-1/2 rounded-[3px] bg-cream px-3.5 py-2 text-left text-walnut shadow-xl transition-all duration-300',
              hover ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0',
            )}
          >
            <span className="block font-display text-[1.06rem] leading-tight">{costume.name}</span>
            <span className="mt-0.5 block text-[0.88rem] text-rose-deep">{priceLine(costume)}</span>
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={go}
          {...events}
          className={cn(
            'pointer-events-auto absolute flex min-h-11 -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-[3px] border px-3.5 text-[0.95rem] whitespace-nowrap transition-colors duration-300',
            pin.kind === 'room' ? 'border-gold/70 bg-burgundy-deep/85 text-gold-light hover:bg-gold hover:text-ink' : 'border-cream/35 bg-ink/65 text-cream hover:border-gold hover:bg-ink',
            hover && pin.kind !== 'room' && 'border-gold bg-ink',
          )}
        >
          <Icon name={pin.kind === 'room' ? 'door' : 'hanger'} className="h-[1.15rem] w-[1.15rem]" />
          {pin.kind === 'room' ? (
            <>
              <span className="md:hidden">{ROOMS[pin.id as RoomId].short}</span>
              <span className="max-md:hidden">{pin.label}</span>
            </>
          ) : (
            pin.label
          )}
        </button>
      )}
    </div>
  );
}

/** A small plan of the shop. Click a room to walk there. */
function FloorPlan({ station }: { station: Station }) {
  const cells: { id: Station; x: number; y: number; w: number; h: number; label: string }[] = [
    { id: 'themed', x: 34, y: 2, w: 52, h: 24, label: 'Themed' },
    { id: 'victorian', x: 2, y: 30, w: 34, h: 40, label: 'Victorian' },
    { id: 'medieval', x: 84, y: 30, w: 34, h: 40, label: 'Medieval' },
    { id: 'historical', x: 2, y: 74, w: 34, h: 40, label: 'Historical' },
    { id: 'vintage', x: 84, y: 74, w: 34, h: 40, label: 'Vintage' },
    { id: 'hall', x: 40, y: 30, w: 40, h: 100, label: 'Hall' },
  ];
  return (
    <svg viewBox="0 0 120 134" className="h-44 w-40" role="group" aria-label="Floor plan">
      {cells.map((c) => {
        const here = station === c.id;
        return (
          <g
            key={c.id}
            role="link"
            tabIndex={0}
            aria-label={`${nameOf(c.id)}${here ? ', you are here' : ''}`}
            className="group cursor-pointer outline-none"
            onClick={() => navigate('store', c.id === 'hall' ? undefined : c.id)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                navigate('store', c.id === 'hall' ? undefined : c.id);
              }
            }}
          >
            <rect x={c.x} y={c.y} width={c.w} height={c.h} rx="1.5" className={cn('stroke-gold transition-colors duration-300 group-focus-visible:stroke-cream', here ? 'fill-gold' : 'fill-ink/70 group-hover:fill-burgundy')} strokeWidth={0.9} />
            <text x={c.x + c.w / 2} y={c.y + c.h / 2 + 2.2} textAnchor="middle" fontSize="7" className={cn('pointer-events-none', here ? 'fill-ink' : 'fill-cream')}>
              {c.label}
            </text>
          </g>
        );
      })}
      <path d="M52 130.500h16" stroke="#e6cf9f" strokeWidth="2.400" />
    </svg>
  );
}

function Controls({ station, portrait, still }: { station: Station; portrait: boolean; still: boolean }) {
  const stop = useShow((s) => s.stop);
  const i = TOUR.indexOf(station);
  const prev = TOUR[(i - 1 + TOUR.length) % TOUR.length];
  const next = TOUR[(i + 1) % TOUR.length];
  const go = (s: Station) => navigate('store', s === 'hall' ? undefined : s);
  const room = station !== 'hall' && station !== 'entrance' ? ROOMS[station] : null;

  if (portrait) {
    const stops = room ? stopsFor(room.id) : [];
    const current = room && !still ? stops[Math.min(stop, stops.length - 1)] : undefined;
    const costume = current?.kind === 'figure' ? costumeById[current.id] : undefined;
    const collection = current?.kind === 'rack' ? resolveCollection(current.id) : room ? resolveCollection(room.id) : null;
    const step = (d: number) => useShow.setState({ stop: Math.max(0, Math.min(stops.length - 1, stop + d)) });
    return (
      <>
        <div className="no-scrollbar pointer-events-auto absolute inset-x-0 top-[4.7rem] flex gap-2 overflow-x-auto px-4 pb-2">
          {TOUR.map((s) => (
            <button key={s} type="button" onClick={() => go(s)} aria-current={s === station ? 'location' : undefined} className={cn('min-h-11 shrink-0 rounded-[3px] border px-4 text-[0.97rem]', s === station ? 'border-gold bg-gold text-ink' : 'border-cream/30 bg-ink/65 text-cream')}>
              {s === 'hall' ? 'Hall' : ROOMS[s as RoomId].short}
            </button>
          ))}
        </div>
        <div className="safe-b pointer-events-auto absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink via-ink/92 to-transparent px-4 pt-14">
          <AnimatePresence mode="wait">
            <motion.div key={`${station}-${current?.key ?? ''}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
              {costume ? (
                <>
                  <p className="font-display text-[1.7rem] leading-tight">{costume.name}</p>
                  <p className="mt-1 text-gold-light">
                    {priceLine(costume)}
                    {costume.size && !costume.shop ? `, size ${costume.size}` : ''}
                  </p>
                  <div className="mt-3 flex gap-2">
                    <Go to="costume" id={costume.id} className="plate flex-1">
                      Explore costume
                    </Go>
                    <SaveButton id={costume.id} label={false} className="stitch w-14 px-0" />
                  </div>
                </>
              ) : (
                <>
                  <p className="font-display text-[1.7rem] leading-tight">{room ? (current ? `The ${room.short} rail` : room.name) : 'The Grand Hall'}</p>
                  <p className="mt-1 text-cream/80">{room ? room.intro : 'Five departments lead off this hall. Tap a name above or a door sign to walk in.'}</p>
                  <div className="mt-3">
                    {collection ? (
                      <Go to="collection" id={collection.group?.id ?? collection.dept.id} className="plate w-full">
                        Open this collection
                      </Go>
                    ) : (
                      <button type="button" onClick={() => go(next)} className="plate w-full">
                        Start with {ROOMS[next as RoomId].name}
                      </button>
                    )}
                  </div>
                </>
              )}
            </motion.div>
          </AnimatePresence>
          {room && !still ? (
            <div className="mt-3 flex items-center justify-between">
              <button type="button" onClick={() => step(-1)} disabled={stop === 0} className="grid h-12 w-12 place-items-center disabled:opacity-30" aria-label="Previous costume in this room">
                <Icon name="left" />
              </button>
              <div className="flex gap-2.5" aria-hidden="true">
                {stops.map((s, n) => (
                  <span key={s.key} className={cn('h-1.5 rounded-full transition-all duration-300', n === stop ? 'w-6 bg-gold' : 'w-1.5 bg-cream/40')} />
                ))}
              </div>
              <button type="button" onClick={() => step(1)} disabled={stop === stops.length - 1} className="grid h-12 w-12 place-items-center disabled:opacity-30" aria-label="Next costume in this room">
                <Icon name="right" />
              </button>
            </div>
          ) : (
            <Go to="home" className="mt-3 flex min-h-11 items-center justify-center gap-2 text-cream/80">
              Leave the store
            </Go>
          )}
        </div>
      </>
    );
  }

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-[radial-gradient(56%_125%_at_0%_100%,rgb(26_15_18/.95)_20%,rgb(26_15_18/.6)_55%,transparent_80%),radial-gradient(44%_110%_at_100%_100%,rgb(26_15_18/.9)_15%,transparent_78%)] pt-24">
      <div className="mx-auto flex max-w-[88rem] items-end justify-between gap-8 px-8 pb-7">
        <AnimatePresence mode="wait">
          <motion.div key={station} className="pointer-events-auto max-w-md" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>
            <h2 className="display-md">{nameOf(station)}</h2>
            <p className="mt-1.5 text-cream/85">{room ? room.intro : 'Five departments lead off this hall. Follow a door sign, or open a rail right here.'}</p>
            <div className="mt-4 flex flex-wrap gap-3">
              {room ? (
                <>
                  <Go to="collection" id={room.id} className="plate">
                    Open this collection
                  </Go>
                  <button type="button" onClick={() => go('hall')} className="stitch">
                    Return to the hall
                  </button>
                </>
              ) : (
                <>
                  <button type="button" onClick={() => go(next)} className="plate">
                    Start the tour
                  </button>
                  <Go to="home" className="stitch">
                    Leave the store
                  </Go>
                </>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
        <div className="pointer-events-auto flex items-end gap-5">
          <div className="flex gap-2">
            {[
              { s: prev, icon: 'left' as const, word: 'Back to' },
              { s: next, icon: 'right' as const, word: 'On to' },
            ].map(({ s, icon, word }) => (
              <button key={icon} type="button" onClick={() => go(s)} className={cn('flex min-h-14 items-center gap-3 rounded-[3px] border border-gold/45 bg-ink/65 px-4 text-left transition-colors hover:border-gold hover:bg-burgundy', icon === 'right' && 'flex-row-reverse text-right')}>
                <Icon name={icon} className="text-gold" />
                <span className="leading-tight">
                  <span className="block text-[0.85rem] text-cream/70">{word}</span>
                  <span className="block whitespace-nowrap">{s === 'hall' ? 'The hall' : ROOMS[s as RoomId].short}</span>
                </span>
              </button>
            ))}
          </div>
          <div className="hidden xl:block">
            <FloorPlan station={station} />
          </div>
        </div>
      </div>
    </div>
  );
}

export function Entrance() {
  const route = useRoute();
  const base = useBase();
  const inStore = base.name === 'store';
  const station: Station = inStore ? (isRoom(base.id) ? base.id : 'hall') : 'entrance';
  const portrait = useMedia('(max-aspect-ratio: 17/20)');
  const reduced = useMedia('(prefers-reduced-motion: reduce)');
  const [tier, setTier] = useState(() => detectTier());
  const ready = useShow((s) => s.ready);
  const moving = useShow((s) => s.moving);
  const [seen, setSeen] = useState(true);
  const section = useRef<HTMLElement>(null);
  const still = tier === 'still';

  useEffect(() => {
    useShow.setState({ station, stop: 0, hover: null, tier });
    if (station !== 'entrance' && portrait) {
      // On phones open on the first mannequin rather than the rail
      const first = isRoom(station) ? stopsFor(station).findIndex((s) => s.kind === 'figure') : 0;
      useShow.setState({ stop: Math.max(0, first) });
    }
  }, [station, tier, portrait]);

  useEffect(() => {
    const el = section.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.02 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Arrow keys walk the tour
  useEffect(() => {
    if (!inStore || isOverlay(route)) return;
    const on = (e: KeyboardEvent) => {
      const i = TOUR.indexOf(station);
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const s = TOUR[(i + (e.key === 'ArrowRight' ? 1 : -1) + TOUR.length) % TOUR.length];
        navigate('store', s === 'hall' ? undefined : s);
      }
      if (e.key === 'Escape') navigate(station === 'hall' ? 'home' : 'store');
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [inStore, route, station]);

  // Drag to look round on wide screens; swipe between mannequins on phones
  const drag = useRef<{ x: number; y: number; lx: number; ly: number } | null>(null);
  const onDown = (e: ReactPointerEvent) => {
    if (!inStore || still) return;
    drag.current = { x: e.clientX, y: e.clientY, lx: look.dragX, ly: look.dragY };
  };
  const onMove = (e: ReactPointerEvent) => {
    const d = drag.current;
    if (!d || portrait) return;
    look.dragX = Math.max(-0.42, Math.min(0.42, d.lx + (e.clientX - d.x) * 0.0016));
    look.dragY = Math.max(-0.12, Math.min(0.16, d.ly + (e.clientY - d.y) * 0.001));
  };
  const onUp = (e: ReactPointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d || !portrait || !isRoom(station)) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(e.clientY - d.y)) return;
    const n = stopsFor(station).length;
    const s = useShow.getState().stop;
    useShow.setState({ stop: Math.max(0, Math.min(n - 1, s + (dx < 0 ? 1 : -1))) });
  };

  const showStill = still || !ready;
  const pinList = <Pins station={station} hidden={moving || station === 'entrance' || still} />;

  return (
    <section ref={section} id="entrance" aria-label="The store" className="relative h-[100svh] min-h-[34rem] bg-ink">
      <div
        className={cn('overflow-hidden bg-ink', inStore ? 'fixed inset-0 z-40 touch-none' : 'absolute inset-0')}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={() => (drag.current = null)}
      >
        {!still && (
          <Safety onFail={() => setTier('still')}>
            <Suspense fallback={null}>
              <div className="absolute inset-0" aria-hidden="true">
                <Boutique tier={tier} reduced={reduced} active={(inStore || seen) && !isOverlay(route)} />
              </div>
            </Suspense>
          </Safety>
        )}

        {still ? (
          <StillStore station={station} portrait={portrait} renderPin={(p) => <PinLabel pin={p} floating={false} />} />
        ) : (
          <AnimatePresence>
            {showStill && (
              <motion.img
                key="poster"
                src={stillUrl(station, portrait)}
                alt=""
                className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                initial={false}
                exit={{ opacity: 0 }}
                transition={{ duration: 1.2 }}
                fetchPriority="high"
              />
            )}
          </AnimatePresence>
        )}

        {!still && pinList}

        {/* Lens falloff */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_95%_at_55%_45%,transparent_52%,rgb(20_9_10/.62)_100%)]" />

        <AnimatePresence>
          {!inStore && (
            <motion.div key="welcome" className="pointer-events-none absolute inset-0" exit={{ opacity: 0, x: -40 }} transition={{ duration: 0.7, ease: [0.7, 0, 0.2, 1] }}>
              <div aria-hidden="true" className="absolute inset-0 max-md:bg-[linear-gradient(to_top,rgb(26_15_18/.97)_18%,rgb(26_15_18/.72)_42%,transparent_64%)] md:bg-[linear-gradient(90deg,rgb(26_10_16/.82)_0%,rgb(26_10_16/.5)_30%,transparent_54%)]" />
              <div className="relative mx-auto flex h-full max-w-[88rem] flex-col justify-end px-5 pb-28 md:justify-center md:px-10 md:pb-0">
                <h1 className="display-xl max-w-[11ch] text-cream [text-shadow:0_2px_30px_rgb(26_15_18/.65)]">
                  Step Into A <em className="text-gold-light">World</em> Of Costumes.
                </h1>
                <p className="mt-5 max-w-[34ch] text-[1.15rem] leading-relaxed text-cream/90 md:mt-7 md:text-xl">
                  Discover timeless styles, extraordinary characters, and unforgettable looks at Costume Annex.
                </p>
                <div className="pointer-events-auto mt-7 flex flex-col gap-3 sm:flex-row sm:items-center md:mt-9">
                  <button type="button" onClick={() => navigate('store')} className="plate min-h-14 px-9 text-base">
                    EXPLORE THE STORE
                  </button>
                  <Go to="collections" className="stitch max-sm:hidden">
                    Browse the rails instead
                  </Go>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {inStore && (
            <motion.div key="controls" className="pointer-events-none absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6, delay: 0.3 }}>
              <Controls station={station} portrait={portrait} still={still} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}

function Pins({ station, hidden }: { station: Station; hidden: boolean }) {
  const list = useMemo(() => pinsFor(station), [station]);
  return (
    <div className={cn('pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-500', hidden ? 'invisible opacity-0' : 'opacity-100')}>
      {list.map((p) => (
        <PinLabel key={p.key} pin={p} floating />
      ))}
    </div>
  );
}
