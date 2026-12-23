import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { InquiryForm } from '../components/InquiryForm';
import { Go, Icon, SaveButton, useFocusTrap, whoLabel } from '../components/ui';
import { BUSINESS } from '../config/business';
import { costumeById, cutUrl, deptOf, groupById, inGroup, money, related, shotUrl, vintageUrl, type Costume } from '../data/costumes';
import { absoluteUrl, closeOverlay, href, navigate } from '../lib/router';
import { closeInquiry, copyLink, facebookShareUrl, openInquiry, useBoutique, useUi } from '../lib/store';
import { cn } from '../utils/cn';

/** Asks the store's own online shop whether a vintage piece is still there. */
function useLiveStock(c: Costume | undefined) {
  const [stock, setStock] = useState<{ available: boolean; price: number } | null>(null);
  useEffect(() => {
    setStock(null);
    if (!c?.shop) return;
    const ctrl = new AbortController();
    fetch(`${vintageUrl(c)}.js`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: { available: boolean; price: number }) => setStock({ available: d.available, price: d.price / 100 }))
      .catch(() => undefined);
    return () => ctrl.abort();
  }, [c]);
  return stock;
}

/** Photograph with pointer-follow zoom, tap zoom and buttons. */
function Zoomable({ src, alt, cut }: { src: string; alt: string; cut: boolean }) {
  const [zoom, setZoom] = useState(1);
  const [at, setAt] = useState({ x: 50, y: 30 });
  useEffect(() => setZoom(1), [src]);
  const track = (e: MouseEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    setAt({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
  };
  return (
    <>
      <button
        type="button"
        onMouseMove={zoom > 1 ? track : undefined}
        onClick={(e) => {
          track(e);
          setZoom((z) => (z > 1 ? 1 : 2.4));
        }}
        aria-label={zoom > 1 ? 'Zoom out' : 'Zoom in'}
        className={cn('absolute inset-0 flex items-center justify-center overflow-hidden outline-offset-[-6px]', zoom > 1 ? 'cursor-zoom-out' : 'cursor-zoom-in')}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={src} className="flex h-full w-full items-center justify-center p-5 pt-16 pb-28 md:p-10 md:pt-14 md:pb-32" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }}>
            <img src={src} alt={alt} draggable={false} className={cn('max-h-full max-w-full object-contain transition-transform duration-300 ease-out', cut ? 'cut-shadow h-full' : 'border-8 border-[#f8f2e6] shadow-[0_40px_70px_-30px_rgb(0_0_0/.9)]')} style={{ transform: `scale(${zoom})`, transformOrigin: `${at.x}% ${at.y}%` }} />
          </motion.span>
        </AnimatePresence>
      </button>
      <div className="absolute right-4 bottom-28 flex flex-col gap-2 md:right-6 md:bottom-32">
        <button type="button" onClick={() => setZoom((z) => Math.min(4, z + 0.8))} disabled={zoom >= 4} className="grid h-11 w-11 place-items-center rounded-full bg-ink/70 hover:text-gold-light disabled:opacity-40" aria-label="Zoom in">
          <Icon name="plus" />
        </button>
        <button type="button" onClick={() => setZoom((z) => Math.max(1, z - 0.8))} disabled={zoom <= 1} className="grid h-11 w-11 place-items-center rounded-full bg-ink/70 hover:text-gold-light disabled:opacity-40" aria-label="Zoom out">
          <Icon name="minus" />
        </button>
      </div>
    </>
  );
}

export function CostumeView({ id }: { id?: string }) {
  const c = costumeById[id ?? ''];
  const panel = useRef<HTMLDivElement>(null);
  const [view, setView] = useState(0);
  const stock = useLiveStock(c);
  useFocusTrap(panel, true, closeOverlay);
  useEffect(() => {
    setView(0);
    panel.current?.scrollTo({ top: 0 });
  }, [id]);

  const siblings = useMemo(() => (c ? inGroup(c.group) : []), [c]);
  if (!c) {
    return (
      <div ref={panel} role="dialog" aria-modal="true" aria-label="Costume not found" tabIndex={-1} className="velvet fixed inset-0 z-[62] grid place-items-center px-6 text-center outline-none">
        <div>
          <p className="display-md">That hanger is empty.</p>
          <p className="mt-3">The costume in this link is no longer in the virtual store.</p>
          <Go to="collections" className="plate mt-6">
            Browse the rails
          </Go>
        </div>
      </div>
    );
  }
  const i = siblings.findIndex((s) => s.id === c.id);
  const prev = siblings[(i - 1 + siblings.length) % siblings.length];
  const next = siblings[(i + 1) % siblings.length];
  const frames = [{ src: cutUrl(c), cut: true, label: 'Cut-out' }, ...c.shots.map((_, n) => ({ src: shotUrl(c, n), cut: false, label: `Photograph ${n + 1}` }))];
  const frame = frames[Math.min(view, frames.length - 1)];
  const link = absoluteUrl(href('costume', c.id));
  const rows: [string, string][] = [];
  if (c.r) {
    rows.push(['Rental', money(c.r[0])], ['Deposit', money(c.r[1])]);
    if (c.r[2]) rows.push(['Purchase', money(c.r[2])]);
  } else if (c.shop) rows.push(['Purchase', money(stock?.price ?? c.shop[1])]);
  else rows.push(['Price', `Ask. Rentals run $${BUSINESS.rentalFrom} to $${BUSINESS.rentalTo}`]);
  rows.push(['Size', c.size ?? 'Ask the store']);
  rows.push(['Availability', c.shop ? (stock ? (stock.available ? 'In stock online now' : 'Sold online. Ask for similar') : 'One piece, sold in the vintage shop') : 'Confirmed by the store for your date']);

  return (
    <motion.div
      ref={panel}
      role="dialog"
      aria-modal="true"
      aria-label={c.name}
      tabIndex={-1}
      className="fixed inset-0 z-[62] overflow-y-auto bg-ink outline-none lg:overflow-hidden"
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 30, transition: { duration: 0.3 } }}
      transition={{ duration: 0.55, ease: [0.2, 0.75, 0.2, 1] }}
    >
      <div className="lg:grid lg:h-full lg:grid-cols-[1.25fr_1fr]">
        {/* Stage */}
        <div className="relative h-[72svh] overflow-hidden bg-burgundy lg:h-full">
          <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(60%_72%_at_50%_30%,#8b4052_0%,#5a2435_42%,#2e111b_80%,#1f0b12_100%)]" />
          <div aria-hidden="true" className="absolute inset-x-[18%] bottom-[12%] h-16 rounded-[50%] bg-ink/60 blur-2xl" />
          <Zoomable src={frame.src} alt={`${c.name}, ${frame.label.toLowerCase()}`} cut={frame.cut} />
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-ink/85 to-transparent px-4 pt-10 pb-4 md:px-6">
            <div role="group" aria-label="Pictures" className="no-scrollbar flex gap-2 overflow-x-auto">
              {frames.map((f, n) => (
                <button key={f.src} type="button" onClick={() => setView(n)} aria-label={f.label} aria-pressed={n === view} className={cn('h-20 w-15 shrink-0 overflow-hidden rounded-[3px] border-2 bg-burgundy-deep transition-colors', n === view ? 'border-gold' : 'border-cream/25 hover:border-gold/70')}>
                  <img src={f.src} alt="" className={cn('h-full w-full', f.cut ? 'object-contain p-1' : 'object-cover')} />
                </button>
              ))}
            </div>
            {siblings.length > 1 && (
              <div className="flex shrink-0 gap-2">
                <button type="button" onClick={() => navigate('costume', prev.id, { replace: true })} aria-label={`Previous: ${prev.name}`} className="grid h-12 w-12 place-items-center rounded-full border border-cream/40 bg-ink/50 hover:border-gold">
                  <Icon name="left" />
                </button>
                <button type="button" onClick={() => navigate('costume', next.id, { replace: true })} aria-label={`Next: ${next.name}`} className="grid h-12 w-12 place-items-center rounded-full border border-cream/40 bg-ink/50 hover:border-gold">
                  <Icon name="right" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Label */}
        <div className="paper on-paper relative px-5 pt-9 pb-16 md:px-12 lg:h-full lg:overflow-y-auto lg:pt-20">
          <p className="text-lg text-rose-deep">
            {c.period}, {whoLabel[c.who].toLowerCase()}
          </p>
          <h2 className="display-lg mt-1">{c.name}</h2>
          <p className="mt-5 max-w-[50ch] text-lg">{c.look}</p>
          {c.note && <p className="mt-4 max-w-[50ch] border-l-2 border-gold-dark pl-4 font-display text-[1.25rem] leading-snug italic">{c.note}</p>}

          <dl className="mt-8 max-w-xl">
            {rows.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-6 border-b border-walnut/20 py-3">
                <dt className="text-walnut/85">{k}</dt>
                <dd className="text-right font-medium">{v}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-8 grid max-w-xl gap-3 sm:grid-cols-2">
            {c.who !== 'p' && (
              <Go to="try-on" id={c.id} className="plate">
                Try This Look
              </Go>
            )}
            <button type="button" onClick={() => openInquiry(c.id)} className={cn(c.who === 'p' ? 'plate' : 'stitch')}>
              Ask About This Costume
            </button>
            <SaveButton id={c.id} className="stitch" />
            {c.shop ? (
              <a href={vintageUrl(c)} target="_blank" rel="noreferrer" className="stitch">
                View in vintage shop
              </a>
            ) : (
              <a href={BUSINESS.phoneHref} className="stitch">
                <Icon name="phone" /> {BUSINESS.phone}
              </a>
            )}
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-x-6">
            <button type="button" onClick={() => void copyLink(link)} className="flex min-h-11 items-center gap-2">
              <Icon name="link" /> <span className="text-link">Copy link</span>
            </button>
            <a href={facebookShareUrl(link)} target="_blank" rel="noreferrer" className="flex min-h-11 items-center gap-2">
              <Icon name="facebook" /> <span className="text-link">Share</span>
            </a>
            <Go to="collection" id={c.group} className="flex min-h-11 items-center gap-2">
              <Icon name="hanger" /> <span className="text-link">All of {groupById[c.group].name}</span>
            </Go>
            <Go to="store" id={deptOf(c).id} className="flex min-h-11 items-center gap-2">
              <Icon name="door" /> <span className="text-link">Visit the room</span>
            </Go>
          </div>

          <h3 className="mt-12 font-display text-[1.45rem]">Hanging nearby</h3>
          <ul className="no-scrollbar -mx-5 mt-4 flex gap-4 overflow-x-auto px-5 pb-2 md:mx-0 md:px-0">
            {related(c).map((r) => (
              <li key={r.id} className="w-28 shrink-0">
                <Go to="costume" id={r.id} className="hang block text-center">
                  <img src={cutUrl(r)} alt="" loading="lazy" className="mx-auto h-36 w-auto max-w-full object-contain drop-shadow-[0_10px_9px_rgb(56_39_31/.35)]" />
                  <span className="mt-2 block text-[0.97rem] leading-tight">{r.name}</span>
                </Go>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <button type="button" data-autofocus onClick={closeOverlay} className="fixed top-4 right-4 z-10 grid h-12 w-12 place-items-center rounded-full bg-burgundy text-cream shadow-lg hover:bg-ink md:top-5 md:right-6" aria-label="Close costume">
        <Icon name="close" />
      </button>
    </motion.div>
  );
}

/** Someone else's rail, opened from a shared link. */
export function LookbookView({ id }: { id?: string }) {
  const panel = useRef<HTMLDivElement>(null);
  const addMany = useBoutique((s) => s.addMany);
  useFocusTrap(panel, true, closeOverlay);
  const items = (id ?? '').split(',').map((x) => costumeById[x]).filter(Boolean);
  return (
    <motion.div ref={panel} role="dialog" aria-modal="true" aria-label="A shared rail" tabIndex={-1} className="velvet fixed inset-0 z-[60] overflow-y-auto outline-none" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="mx-auto max-w-[88rem] px-5 py-10 md:px-10 md:py-16">
        <div className="flex items-start justify-between gap-6">
          <div>
            <h2 className="display-lg">{items.length ? 'Someone chose these for you.' : 'This rail is empty.'}</h2>
            <p className="mt-3 text-lg text-cream/85">{items.length ? 'A rail of costumes, shared from the Costume Annex virtual store.' : 'The link did not contain any costumes. The rails are full, though.'}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              {items.length > 0 && (
                <button type="button" onClick={() => addMany(items.map((c) => c.id))} className="plate">
                  Add all to my rail
                </button>
              )}
              <Go to="store" className="stitch">
                Enter the store
              </Go>
            </div>
          </div>
          <button type="button" onClick={closeOverlay} className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-cream/40 hover:border-gold" aria-label="Close shared rail">
            <Icon name="close" />
          </button>
        </div>
        <ul className="mt-14 grid grid-cols-2 gap-x-5 gap-y-12 md:grid-cols-3 lg:grid-cols-4">
          {items.map((c) => (
            <li key={c.id}>
              <Go to="costume" id={c.id} className="hang group block text-center">
                <img src={cutUrl(c)} alt="" className="cut-shadow mx-auto h-72 w-auto max-w-full object-contain md:h-96" />
                <span className="mt-4 block font-display text-[1.3rem] leading-tight">{c.name}</span>
              </Go>
            </li>
          ))}
        </ul>
      </div>
    </motion.div>
  );
}

export function InquiryDrawer() {
  const { open, costumeId } = useUi((s) => s.inquiry);
  const panel = useRef<HTMLDivElement>(null);
  useFocusTrap(panel, open, closeInquiry);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[80] flex justify-end bg-ink/70" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={(e) => e.target === e.currentTarget && closeInquiry()}>
          <motion.div ref={panel} role="dialog" aria-modal="true" aria-label="Costume inquiry" tabIndex={-1} className="paper on-paper h-full w-full max-w-2xl overflow-y-auto px-5 py-7 outline-none sm:px-10 sm:py-10" initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ duration: 0.55, ease: [0.7, 0, 0.2, 1] }}>
            <div className="mb-8 flex items-start justify-between gap-4">
              <div>
                <h2 className="display-md">Ask about a costume</h2>
                <p className="mt-2">Linda will confirm fit, date and price.</p>
              </div>
              <button type="button" onClick={closeInquiry} className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-walnut/40 hover:border-burgundy" aria-label="Close inquiry form">
                <Icon name="close" />
              </button>
            </div>
            <InquiryForm costumeId={costumeId} onDone={closeInquiry} />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Toast() {
  const message = useUi((s) => s.message);
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-24 z-[90] flex justify-center px-4 md:bottom-8">
      <AnimatePresence>
        {message && (
          <motion.p key={message} className="flex items-center gap-3 rounded-[3px] bg-cream px-5 py-3 text-walnut shadow-2xl" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}>
            <Icon name="hanger" className="text-burgundy" /> {message}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
