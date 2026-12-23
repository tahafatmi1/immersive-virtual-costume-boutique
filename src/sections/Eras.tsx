import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { Go, Icon, useDragRail } from '../components/ui';
import { costumeById, cutUrl, ERAS, inEra, type EraId } from '../data/costumes';
import { useRoute } from '../lib/router';
import { cn } from '../utils/cn';

const MARK: Partial<Record<EraId, string>> = { theatrical: 'Stage' };

/** The timeline is a tailor's tape: every era is a length of it. */
export function Eras() {
  const route = useRoute();
  const [active, setActive] = useState(3);
  const tape = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  useDragRail(tape);
  const moveStrip = useDragRail(strip);
  const era = ERAS[active];
  const pieces = inEra(era.id);
  const hero = costumeById[era.hero] ?? pieces[0];

  const choose = (i: number, focus = false) => {
    const n = (i + ERAS.length) % ERAS.length;
    setActive(n);
    const el = tabs.current[n];
    const box = tape.current;
    if (el && box) box.scrollTo({ left: el.offsetLeft - box.clientWidth / 2 + el.clientWidth / 2, behavior: 'smooth' });
    if (focus) el?.focus({ preventScroll: true });
    strip.current?.scrollTo({ left: 0 });
  };

  useEffect(() => {
    if (route.name !== 'eras' || !route.id) return;
    const i = ERAS.findIndex((e) => e.id === route.id);
    if (i >= 0) choose(i);
  }, [route]);

  return (
    <section id="eras" aria-labelledby="eras-title" className="paper on-paper relative overflow-hidden pt-24 pb-20 md:pt-32 md:pb-28">
      <div className="mx-auto max-w-[88rem] px-5 md:px-10">
        <h2 id="eras-title" className="display-lg max-w-[16ch]">
          Fifteen centuries on one tape measure.
        </h2>
        <p className="mt-4 max-w-[52ch] text-lg">Slide along it and choose a mark. Each one opens the pieces the store has from that time.</p>
      </div>

      <div ref={tape} className="no-scrollbar relative mt-10 cursor-grab overflow-x-auto pt-3 pb-8 select-none">
        <div
          role="tablist"
          aria-label="Historical eras"
          className="relative flex min-w-[160rem] shadow-[0_18px_30px_-14px_rgb(56_39_31/.5)]"
          style={{ background: 'linear-gradient(180deg,#f1dfae 0%,#e7cd8c 46%,#d8b86f 100%)' }}
          onKeyDown={(e) => {
            const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
            if (d) {
              e.preventDefault();
              choose(active + d, true);
            }
          }}
        >
          <span aria-hidden="true" className="w-9 shrink-0 bg-gradient-to-r from-[#7d6133] via-[#f1dcae] to-[#87672f]" />
          {ERAS.map((e, i) => (
            <button
              key={e.id}
              ref={(el) => void (tabs.current[i] = el)}
              role="tab"
              id={`era-tab-${e.id}`}
              aria-selected={i === active}
              aria-controls="era-panel"
              tabIndex={i === active ? 0 : -1}
              onClick={() => choose(i)}
              className="relative h-[7.4rem] flex-1 border-l-2 border-[#3a2317] text-left outline-offset-[-4px]"
            >
              {/* inch and half-inch marks, top and bottom */}
              <span aria-hidden="true" className="absolute inset-x-0 top-0 h-3.5 bg-[repeating-linear-gradient(90deg,transparent_0,transparent_calc(10%-1.5px),#3a2317_calc(10%-1.5px),#3a2317_10%)]" />
              <span aria-hidden="true" className="absolute top-0 left-1/2 h-6 w-[2px] bg-[#3a2317]" />
              <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-2.5 bg-[repeating-linear-gradient(90deg,transparent_0,transparent_calc(10%-1.5px),#3a231799_calc(10%-1.5px),#3a231799_10%)]" />
              <span className="absolute top-[1.55rem] left-3 font-display text-[2.1rem] leading-none font-semibold text-[#3a2317] tabular-nums">{MARK[e.id] ?? e.from}</span>
              <span className="absolute bottom-[1.05rem] left-3 text-[0.98rem] leading-tight font-medium text-[#5b2a30]">{e.name}</span>
              {i === active && (
                <motion.span
                  layoutId="tape-clip"
                  transition={{ type: 'spring', stiffness: 210, damping: 28 }}
                  aria-hidden="true"
                  className="absolute -inset-y-[7px] inset-x-0 rounded-[3px] border-[5px] border-gold-dark shadow-[0_8px_18px_rgb(56_39_31/.45),inset_0_0_0_1px_rgb(255_240_200/.8)]"
                />
              )}
            </button>
          ))}
          <span aria-hidden="true" className="w-9 shrink-0 bg-gradient-to-r from-[#87672f] via-[#f1dcae] to-[#7d6133]" />
        </div>
      </div>

      <div id="era-panel" role="tabpanel" aria-labelledby={`era-tab-${era.id}`} className="mx-auto max-w-[88rem] px-5 pt-6 md:px-10 md:pt-10">
        <AnimatePresence mode="wait">
          <motion.div key={era.id} initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.45, ease: [0.2, 0.75, 0.2, 1] }} className="grid items-center gap-8 md:grid-cols-12">
            <div className="relative md:col-span-5">
              <div aria-hidden="true" className="absolute inset-x-6 top-10 bottom-4 rounded-t-full bg-burgundy" />
              {hero && (
                <Go to="costume" id={hero.id} className="hang relative block" aria-label={`Explore ${hero.name}`}>
                  <img src={cutUrl(hero)} alt={hero.name} loading="lazy" className="cut-shadow mx-auto h-[25rem] w-auto object-contain md:h-[36rem]" />
                </Go>
              )}
            </div>
            <div className="md:col-span-7 md:pl-10">
              <p className="text-lg text-rose-deep">{era.years}</p>
              <h3 className="display-lg mt-1">{era.name}</h3>
              <p className="mt-5 max-w-[52ch] text-lg">{era.text}</p>
              {hero && (
                <p className="mt-4 text-walnut/85">
                  Shown:{' '}
                  <Go to="costume" id={hero.id} className="text-link">
                    {hero.name}
                  </Go>
                </p>
              )}
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Go to="collection" id={`era-${era.id}`} className="plate">
                  Open all {pieces.length} pieces
                </Go>
                <button type="button" onClick={() => choose(active + 1)} className="stitch">
                  Next era <Icon name="right" className="h-4 w-4" />
                </button>
              </div>

              {pieces.length > 3 && (
                <div className="relative mt-10">
                  <div aria-hidden="true" className="brass-rail absolute inset-x-0 top-0 h-2" />
                  <div ref={strip} className="no-scrollbar flex cursor-grab gap-5 overflow-x-auto pt-4 pb-2 select-none" onDoubleClick={() => moveStrip(1)}>
                    {pieces
                      .filter((p) => p.id !== hero?.id)
                      .map((p) => (
                        <Go key={p.id} to="costume" id={p.id} title={p.name} aria-label={p.name} className={cn('hang shrink-0')}>
                          <img src={cutUrl(p)} alt="" loading="lazy" draggable={false} className="h-40 w-auto max-w-32 object-contain drop-shadow-[0_10px_9px_rgb(56_39_31/.35)] md:h-44" />
                        </Go>
                      ))}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
