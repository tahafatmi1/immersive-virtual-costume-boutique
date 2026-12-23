import { Fragment, useRef } from 'react';
import { RailArrows, Go, useDragRail } from '../components/ui';
import { costumeById, cutUrl, DEPTS, GROUPS, inDept, inGroup, type Dept, type Group } from '../data/costumes';

const SHORT: Record<Dept['id'], string> = {
  historical: 'Historical',
  vintage: 'Vintage',
  victorian: 'Victorian',
  medieval: 'Medieval',
  themed: 'Themed',
};

/** The hook that every garment hangs from. */
export function Hook({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 58" className={className} aria-hidden="true" fill="none">
      <path d="M20 57V31c0-5 9-7.500 9-15.500A9 9 0 0 0 11 15" stroke="#7d6133" strokeWidth="3" strokeLinecap="round" />
      <path d="M20 57V31c0-5 9-7.500 9-15.500A9 9 0 0 0 11 15" stroke="#e6cf9f" strokeWidth="1.100" strokeLinecap="round" />
    </svg>
  );
}

/** The round size-dividers found on every shop rail, here marking departments. */
function Divider({ dept }: { dept: Dept }) {
  return (
    <Go
      to="collection"
      id={dept.id}
      className="group relative z-10 -mr-3 ml-1 grid h-[7.2rem] w-[7.2rem] shrink-0 snap-start place-items-center self-start rounded-full bg-[#f8f2e6] text-center shadow-[0_10px_22px_-6px_rgb(26_15_18/.45)] ring-1 ring-gold-dark/40 transition-transform duration-500 hover:rotate-[5deg]"
      aria-label={`${dept.name}, all ${inDept(dept.id).length} costumes`}
    >
      <span className="absolute top-[1.02rem] font-display text-[1.02rem] leading-none">{SHORT[dept.id]}</span>
      <span aria-hidden="true" className="h-8 w-8 rounded-full bg-gradient-to-b from-[#7d6133] via-[#e6cf9f] to-[#87672f] shadow-[inset_0_2px_5px_rgb(26_15_18/.5)] ring-4 ring-cream-deep" />
      <span className="absolute bottom-[0.95rem] text-[0.82rem] leading-none text-rose-deep">{inDept(dept.id).length} pieces</span>
    </Go>
  );
}

function RailItem({ group, index }: { group: Group; index: number }) {
  const cover = costumeById[group.cover];
  if (!cover) return null;
  const hat = group.id === 'hats';
  return (
    <Go to="collection" id={group.id} className="hang group relative flex w-[13.5rem] shrink-0 snap-center flex-col items-center sm:w-[15rem]">
      <Hook className="h-[3.6rem] w-10 pt-0" />
      <span className="-mt-1 flex h-[21rem] items-start justify-center sm:h-[25rem]">
        <img
          src={cutUrl(cover)}
          alt=""
          loading={index > 3 ? 'lazy' : 'eager'}
          draggable={false}
          className="cut-shadow max-h-full w-auto max-w-[15.5rem] transition-transform duration-700 ease-settle group-hover:scale-[1.03]"
          style={{ height: hat ? '62%' : '100%', objectFit: 'contain', objectPosition: 'top' }}
        />
      </span>
      <span className="swing-tag mt-4 flex min-h-[6.4rem] w-[11.5rem] flex-col items-center px-4 pt-8 pb-3.5 text-center">
        <span className="font-display text-[1.18rem] leading-[1.12]">{group.name}</span>
        <span className="mt-1.5 text-[0.88rem] text-rose-deep">{inGroup(group.id).length} pieces</span>
      </span>
    </Go>
  );
}

export function Rails() {
  const rail = useRef<HTMLDivElement>(null);
  const move = useDragRail(rail);
  let n = 0;
  return (
    <section id="collections" aria-labelledby="rails-title" className="paper on-paper relative overflow-hidden pt-20 pb-16 md:pt-28 md:pb-24">
      <div className="mx-auto flex max-w-[88rem] flex-col gap-6 px-5 md:flex-row md:items-end md:justify-between md:px-10">
        <div className="max-w-3xl">
          <h2 id="rails-title" className="display-lg">
            Run your hand along the rail.
          </h2>
          <p className="mt-4 max-w-[54ch] text-lg">
            Eighteen collections, from hooded medieval velvet to Hawaiian bark cloth. Pull the rail along and open whichever one catches your eye. What you see online is a small part of what the store holds.
          </p>
        </div>
        <RailArrows move={move} what="collections" className="hidden md:flex" />
      </div>

      <div className="relative mt-4 md:mt-6">
        <div aria-hidden="true" className="brass-rail absolute inset-x-[-1rem] top-[3.55rem]" />
        <div
          ref={rail}
          className="no-scrollbar relative flex cursor-grab snap-x snap-proximity items-start gap-1 overflow-x-auto px-5 pt-10 pb-6 select-none md:px-[max(2.5rem,calc((100vw-88rem)/2+2.5rem))]"
        >
          {DEPTS.map((d) => (
            <Fragment key={d.id}>
              <div className="-mt-[2.1rem] self-start">
                <Divider dept={d} />
              </div>
              {GROUPS.filter((g) => g.dept === d.id).map((g) => (
                <RailItem key={g.id} group={g} index={n++} />
              ))}
            </Fragment>
          ))}
          <div className="w-6 shrink-0" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}
