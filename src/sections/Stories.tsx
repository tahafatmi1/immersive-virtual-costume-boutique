import { AnimatePresence, motion, useScroll, useTransform } from 'motion/react';
import { useRef, useState } from 'react';
import { Go, Settle, Unveil } from '../components/ui';
import { costumeById, cutUrl, shotUrl } from '../data/costumes';
import { openInquiry } from '../lib/store';
import { cn } from '../utils/cn';

function Actions({ id }: { id: string }) {
  return (
    <div className="mt-7 flex flex-wrap gap-3">
      <Go to="costume" id={id} className="plate">
        Explore costume
      </Go>
      <button type="button" onClick={() => openInquiry(id)} className="stitch">
        Ask about this costume
      </button>
    </div>
  );
}

const ANGLES = ['Front', 'Side', 'Back', 'Close up'];

/** One dress, walked round. */
function OperaSpread() {
  const c = costumeById['mint-brocade-walking-suit'];
  const [angle, setAngle] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const drift = useTransform(scrollYProgress, [0, 1], [60, -60]);
  if (!c) return null;
  return (
    <div ref={ref} className="relative mx-auto grid max-w-[88rem] items-center gap-10 px-5 md:grid-cols-12 md:gap-8 md:px-10">
      <div className="relative md:col-span-6 md:col-start-1">
        <div className="relative mx-auto aspect-[3/4] w-full max-w-[34rem] overflow-hidden rounded-t-[17rem] border border-gold/50 bg-burgundy-deep p-2.5">
          <div className="relative h-full w-full overflow-hidden rounded-t-[16.4rem]">
            <AnimatePresence initial={false}>
              <motion.img
                key={angle}
                src={shotUrl(c, angle)}
                alt={`${c.name}, ${ANGLES[angle].toLowerCase()} view`}
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover"
                initial={{ opacity: 0, scale: 1.05 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.8 }}
              />
            </AnimatePresence>
          </div>
        </div>
        <div role="group" aria-label="Turn the costume" className="mx-auto mt-5 flex max-w-[34rem] justify-center gap-1 sm:gap-2">
          {ANGLES.map((a, i) => (
            <button key={a} type="button" aria-pressed={i === angle} onClick={() => setAngle(i)} className={cn('min-h-11 rounded-[3px] px-4 transition-colors', i === angle ? 'bg-gold text-ink' : 'text-cream/80 hover:text-gold-light')}>
              {a}
            </button>
          ))}
        </div>
      </div>
      <motion.div style={{ y: drift }} className="md:col-span-5 md:col-start-8">
        <h3 className="display-lg">
          Sewn for <em className="text-gold-light">the opera.</em>
        </h3>
        <p className="mt-6 max-w-[46ch] text-lg text-cream/90">
          The bodice of this walking suit was handmade by LA Opera. Behind the frog buttons is a plain metal zip, there so the wearer could be out of it and into the next scene in seconds.
        </p>
        <p className="mt-4 max-w-[46ch] text-lg text-cream/90">Under it sits a rust silk bustle and a grey shantung skirt by Jessica McClintock, from 1980. Turn it round. The back is the best part.</p>
        <Actions id={c.id} />
      </motion.div>
    </div>
  );
}

/** Full-bleed photograph with the title laid across it. */
function EmbassySpread() {
  const c = costumeById['black-halter-dress'];
  if (!c) return null;
  return (
    <div className="paper on-paper relative mt-28 overflow-hidden md:mt-40">
      <div className="mx-auto grid max-w-[100rem] md:grid-cols-12">
        <Unveil from="right" className="h-[34rem] md:col-span-6 md:h-auto md:min-h-[52rem]">
          <img src={shotUrl(c, 0)} alt={`${c.name} on a mannequin outdoors, with hills behind`} loading="lazy" className="h-full w-full object-cover object-[50%_30%]" />
        </Unveil>
        <div className="flex flex-col justify-center px-5 py-14 md:col-span-6 md:px-14 md:py-24 lg:px-20">
          <h3 className="display-lg md:-ml-32 lg:-ml-44">
            <span className="md:bg-cream md:box-decoration-clone md:px-5 md:py-1">It has been to</span>
            <br />
            <em className="text-burgundy md:bg-cream md:box-decoration-clone md:px-5 md:py-1">the embassy.</em>
          </h3>
          <p className="mt-7 max-w-[46ch] text-lg">
            This 1950 halter dress was worn to military embassy parties in Europe and South America. Black taffeta, rhinestone daisies at the neckline, and a little bolero for when the speeches began.
          </p>
          <Actions id={c.id} />
          <div className="mt-12 grid max-w-xl grid-cols-5 items-end gap-4">
            <Unveil className="col-span-3 aspect-[4/5]">
              <img src={shotUrl(c, 1)} alt="The same dress worn with its bolero jacket" loading="lazy" className="h-full w-full object-cover" />
            </Unveil>
            <Unveil className="col-span-2 aspect-[3/4]" from="left">
              <img src={shotUrl(c, 3)} alt="Rhinestone daisies along the neckline" loading="lazy" className="h-full w-full object-cover" />
            </Unveil>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Two theatre pieces: one that went on, one that never did. */
function StageSpread() {
  const dress = costumeById['edwardian-morning-dress'];
  const suit = costumeById['teal-pinstripe-suit'];
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const up = useTransform(scrollYProgress, [0, 1], [70, -50]);
  const down = useTransform(scrollYProgress, [0, 1], [10, -110]);
  if (!dress || !suit) return null;
  return (
    <div ref={ref} className="relative mx-auto grid max-w-[88rem] gap-20 px-5 pt-28 md:grid-cols-2 md:gap-10 md:px-10 md:pt-40">
      <article className="relative">
        <div className="relative mx-auto h-[33rem] w-full max-w-md md:h-[44rem]">
          <div aria-hidden="true" className="absolute inset-x-[14%] top-[6%] bottom-0 rounded-t-full bg-rose/45" />
          <motion.img src={cutUrl(dress)} alt={dress.name} loading="lazy" style={{ y: up }} className="cut-shadow relative mx-auto h-full w-auto object-contain" />
        </div>
        <h3 className="display-md mt-8 max-w-[16ch]">Made for one production.</h3>
        <p className="mt-4 max-w-[44ch] text-lg text-cream/90">
          Grey chiffon with an orchid sash, created for an Edwardian play in the 1980s. The kind of dress worn to receive friends for tea, or to walk the deck of the Titanic.
        </p>
        <Actions id={dress.id} />
      </article>
      <article className="relative md:pt-56">
        <div className="relative mx-auto h-[33rem] w-full max-w-md md:h-[44rem]">
          <div aria-hidden="true" className="absolute inset-x-[10%] top-[12%] bottom-0 bg-gold/25" />
          <motion.img src={cutUrl(suit)} alt={suit.name} loading="lazy" style={{ y: down }} className="cut-shadow relative mx-auto h-full w-auto object-contain" />
        </div>
        <h3 className="display-md mt-8 max-w-[16ch]">The suit that never went on.</h3>
        <p className="mt-4 max-w-[44ch] text-lg text-cream/90">Linda bought this wide-lapelled wool suit in the 1980s for her theatre productions, then never needed it. The only one who has ever worn it is the mannequin.</p>
        <Actions id={suit.id} />
      </article>
    </div>
  );
}

export function Stories() {
  return (
    <section id="stories" aria-labelledby="stories-title" className="velvet relative overflow-hidden py-24 md:py-36">
      <Settle className="mx-auto mb-16 max-w-[88rem] px-5 md:mb-28 md:px-10">
        <h2 id="stories-title" className="display-xl max-w-[14ch]">
          Every Costume <em className="text-gold-light">Tells A Story.</em>
        </h2>
        <p className="mt-6 max-w-[48ch] text-xl text-cream/85">These four are hanging in the store now. Their stories come from Linda&rsquo;s own listings.</p>
      </Settle>
      <OperaSpread />
      <EmbassySpread />
      <StageSpread />
    </section>
  );
}
