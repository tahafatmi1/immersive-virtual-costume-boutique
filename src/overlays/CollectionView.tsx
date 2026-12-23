import { motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Go, Icon, priceLine, RailArrows, SaveButton, useDragRail, useFocusTrap, whoLabel } from '../components/ui';
import { BUSINESS } from '../config/business';
import { COSTUMES, cutUrl, ERAS, GROUPS, inDept, inEra, inGroup, resolveCollection, shotUrl, type Costume, type DeptId, type GroupId } from '../data/costumes';
import { closeOverlay, navigate } from '../lib/router';
import { openInquiry } from '../lib/store';
import { Hook } from '../sections/Rails';
import { cn } from '../utils/cn';

function describe(id: string | undefined) {
  const era = id?.startsWith('era-') ? ERAS.find((e) => `era-${e.id}` === id) : undefined;
  if (era) return { title: era.name, intro: era.text, items: inEra(era.id), dept: 'historical' as DeptId, room: undefined, groups: [] as GroupId[] };
  const found = resolveCollection(id);
  if (!found) return { title: 'The whole store', intro: 'Every piece in the virtual store, on one very long rail.', items: COSTUMES, dept: 'themed' as DeptId, room: undefined, groups: [] as GroupId[] };
  if (found.group) return { title: found.group.name, intro: found.group.intro, items: inGroup(found.group.id), dept: found.dept.id, room: found.dept, groups: [] as GroupId[] };
  return { title: found.dept.name, intro: found.dept.intro, items: inDept(found.dept.id), dept: found.dept.id, room: found.dept, groups: GROUPS.filter((g) => g.dept === found.dept.id).map((g) => g.id) };
}

/** One garment on the big rail. Every sixth is swapped for its photograph to break the rhythm. */
function Garment({ c, index }: { c: Costume; index: number }) {
  const picture = index % 6 === 4 && c.shots.length > 0;
  return (
    <li className="flex w-[76vw] max-w-[21rem] shrink-0 snap-center flex-col sm:w-[19rem] lg:w-[21rem]">
      <Go to="costume" id={c.id} className="hang group flex flex-col items-center" aria-label={`Explore ${c.name}`}>
        <Hook className="h-[3.4rem] w-10" />
        <span className="-mt-1 flex h-[46svh] max-h-[33rem] min-h-[17rem] w-full items-start justify-center">
          {picture ? (
            <span className="block h-full w-[84%] border-[10px] border-[#f8f2e6] bg-[#f8f2e6] shadow-[0_26px_40px_-18px_rgb(0_0_0/.8)]">
              <img src={shotUrl(c)} alt="" loading="lazy" draggable={false} className="h-full w-full object-cover object-[50%_20%]" />
            </span>
          ) : (
            <img src={cutUrl(c)} alt="" loading={index > 4 ? 'lazy' : 'eager'} draggable={false} className={cn('cut-shadow w-auto max-w-full object-contain object-top transition-transform duration-700 ease-settle group-hover:scale-[1.03]', c.who === 'h' ? 'h-[70%]' : 'h-full')} />
          )}
        </span>
      </Go>
      <div className="mt-5 px-2 text-center">
        <h3 className="font-display text-[1.45rem] leading-tight">{c.name}</h3>
        <p className="mt-1 text-cream/80">
          {c.period}, {whoLabel[c.who].toLowerCase()}
        </p>
        <p className="mt-0.5 text-gold-light">
          {priceLine(c)}
          {c.size && c.size.length < 14 ? `, size ${c.size}` : ''}
        </p>
        <div className="mt-3 flex items-center justify-center gap-1">
          <Go to="costume" id={c.id} className="stitch min-h-11 px-4 py-2">
            Explore costume
          </Go>
          <SaveButton id={c.id} label={false} className="grid h-11 w-11 place-items-center" />
        </div>
        <button type="button" onClick={() => openInquiry(c.id)} className="text-link mt-1 min-h-11 text-cream/85">
          Ask about this costume
        </button>
      </div>
    </li>
  );
}

export function CollectionView({ id }: { id?: string }) {
  const view = useMemo(() => describe(id), [id]);
  const [group, setGroup] = useState<GroupId | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLUListElement>(null);
  const move = useDragRail(rail);
  useFocusTrap(panel, true, closeOverlay);
  useEffect(() => {
    setGroup(null);
    panel.current?.scrollTo({ top: 0 });
  }, [id]);
  useEffect(() => rail.current?.scrollTo({ left: 0 }), [id, group]);
  const items = group ? view.items.filter((c) => c.group === group) : view.items;

  return (
    <motion.div
      ref={panel}
      role="dialog"
      aria-modal="true"
      aria-label={view.title}
      tabIndex={-1}
      className="fixed inset-0 z-[60] overflow-x-hidden overflow-y-auto bg-ink outline-none"
      initial={{ clipPath: 'inset(0 50% 0 50%)' }}
      animate={{ clipPath: 'inset(0 0% 0 0%)' }}
      exit={{ clipPath: 'inset(0 50% 0 50%)', transition: { duration: 0.5, ease: [0.7, 0, 0.2, 1] } }}
      transition={{ duration: 0.9, ease: [0.7, 0, 0.2, 1] }}
      onKeyDown={(e) => {
        if ((e.target as HTMLElement).closest('input,select,textarea')) return;
        if (e.key === 'ArrowRight') move(1);
        if (e.key === 'ArrowLeft') move(-1);
      }}
    >
      <div aria-hidden="true" className="fixed inset-0">
        <img src={`./images/scene/${view.dept}.webp`} alt="" className="h-full w-full scale-105 object-cover opacity-35 blur-[7px]" />
        <div className="absolute inset-0 bg-[radial-gradient(90%_70%_at_50%_30%,rgb(73_29_43/.55),rgb(26_15_18/.94))]" />
      </div>

      <div className="relative flex min-h-full flex-col pt-6 pb-10 md:pt-9">
        <div className="mx-auto w-full max-w-[96rem] px-5 md:px-10">
          <div className="flex items-start justify-between gap-6">
            <div>
              <h2 className="display-lg">{view.title}</h2>
              <p className="mt-3 max-w-[56ch] text-lg text-cream/85">{view.intro}</p>
            </div>
            <button type="button" onClick={closeOverlay} className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-cream/40 bg-ink/50 hover:border-gold hover:text-gold-light" aria-label="Close collection">
              <Icon name="close" />
            </button>
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-x-2 gap-y-3">
            {view.groups.length > 1 && (
              <div role="group" aria-label="Rails in this department" className="no-scrollbar -mx-5 flex gap-1 overflow-x-auto px-5 md:mx-0 md:flex-wrap md:px-0">
                {[null, ...view.groups].map((g) => (
                  <button key={g ?? 'all'} type="button" aria-pressed={group === g} onClick={() => setGroup(g)} className={cn('min-h-11 shrink-0 rounded-[3px] px-4 transition-colors', group === g ? 'bg-gold text-ink' : 'text-cream/85 hover:text-gold-light')}>
                    {g ? GROUPS.find((x) => x.id === g)?.name : `All ${view.items.length}`}
                  </button>
                ))}
              </div>
            )}
            <div className="ml-auto flex items-center gap-3">
              {view.room && (
                <button type="button" onClick={() => navigate('store', view.room!.id)} className="stitch min-h-12 py-2">
                  <Icon name="door" /> Walk into this room
                </button>
              )}
              <RailArrows move={move} className="hidden md:flex" />
            </div>
          </div>
        </div>

        <div className="relative mt-9 flex-1">
          <div aria-hidden="true" className="brass-rail absolute inset-x-[-1rem] top-[0.95rem]" />
          <ul ref={rail} className="no-scrollbar relative flex cursor-grab snap-x snap-mandatory gap-3 overflow-x-auto px-[12vw] pb-3 select-none sm:snap-proximity sm:px-10 md:px-[max(2.5rem,calc((100vw-96rem)/2+2.5rem))]">
            {items.map((c, i) => (
              <Garment key={c.id} c={c} index={i} />
            ))}
            <li className="flex w-[76vw] max-w-[21rem] shrink-0 snap-center flex-col justify-center px-3 pt-16 text-center sm:w-[19rem]">
              <p className="font-display text-[1.7rem] leading-tight">Not seeing it?</p>
              <p className="mt-3 text-cream/85">This is a small part of what the store holds, and new pieces arrive every week. Describe it and Linda will look.</p>
              <button type="button" onClick={() => openInquiry()} className="plate mt-5">
                Ask Linda
              </button>
              <a href={BUSINESS.phoneHref} className="text-link mt-3 inline-flex min-h-11 items-center justify-center">
                or call {BUSINESS.phone}
              </a>
            </li>
          </ul>
        </div>
      </div>
    </motion.div>
  );
}
