import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useRef, useState } from 'react';
import { Go, Icon, priceLine } from '../components/ui';
import { costumeById, COSTUMES, cutUrl, groupById, type Character as Role, type Costume, type EraId, type Occasion } from '../data/costumes';
import { useBoutique } from '../lib/store';
import { cn } from '../utils/cn';

type Style = 'vintage' | 'historical' | 'fantasy' | 'theatrical';
interface Answers {
  era?: EraId[];
  style?: Style;
  occasion?: Occasion;
  role?: Role;
}
interface Option {
  label: string;
  hint: string;
  cover: string;
  tone: string;
  set: Partial<Answers>;
}

const TONES = ['bg-[#6b2d3f]', 'bg-[#7f474c]', 'bg-[#4a3325]', 'bg-[#8a6c3c]', 'bg-[#5a2434]', 'bg-[#3b3a37]'];

const STEPS: { ask: string; options: Option[] }[] = [
  {
    ask: 'Which historical era interests you?',
    options: [
      { label: 'Castles and faires', hint: 'Medieval and Renaissance', cover: 'crimson-hooded-gown', tone: TONES[0], set: { era: ['medieval', 'renaissance'] } },
      { label: 'Court and ballroom', hint: '18th century and Regency', cover: 'gilded-court-gown', tone: TONES[1], set: { era: ['georgian'] } },
      { label: 'Gaslight and lace', hint: 'Victorian to Titanic', cover: 'lavender-lace-ensemble', tone: TONES[2], set: { era: ['victorian', 'edwardian', 'titanic'] } },
      { label: 'Jazz and fringe', hint: 'The 1920s and 1930s', cover: 'emerald-fringe-flapper', tone: TONES[4], set: { era: ['1920s', '1930s'] } },
      { label: 'Swing and jukebox', hint: 'The 1940s and later', cover: 'violet-zoot-suit', tone: TONES[3], set: { era: ['1940s', '1950s', 'vintage'] } },
      { label: 'Anywhere but here', hint: 'Surprise me', cover: 'showmans-tailcoat', tone: TONES[5], set: { era: undefined } },
    ],
  },
  {
    ask: 'Are you looking for vintage, historical, fantasy, or theatrical clothing?',
    options: [
      { label: 'Vintage', hint: 'Real pieces with a past', cover: 'psychedelic-maxi', tone: TONES[4], set: { style: 'vintage' } },
      { label: 'Historical', hint: 'True to the period', cover: 'brown-corduroy-walking-suit', tone: TONES[3], set: { style: 'historical' } },
      { label: 'Fantasy', hint: 'A little legend in it', cover: 'copper-corset-gown', tone: TONES[2], set: { style: 'fantasy' } },
      { label: 'Theatrical', hint: 'Seen from the back row', cover: 'ringmaster-jacket', tone: TONES[1], set: { style: 'theatrical' } },
    ],
  },
  {
    ask: 'What is your occasion?',
    options: [
      { label: 'A themed party', hint: 'Dressed to be photographed', cover: 'gangster-and-flapper', tone: TONES[0], set: { occasion: 'party' } },
      { label: 'A stage or a screen', hint: 'Theatre, school or church', cover: 'mint-brocade-walking-suit', tone: TONES[2], set: { occasion: 'stage' } },
      { label: 'A ball or a wedding', hint: 'Something formal', cover: 'anna-wedding-gown', tone: TONES[1], set: { occasion: 'gala' } },
      { label: 'A Renaissance faire', hint: 'Turkey leg in hand', cover: 'forest-bodice-gown', tone: TONES[3], set: { occasion: 'faire' } },
      { label: 'Halloween', hint: 'In it to win it', cover: 'burgundy-showman', tone: TONES[5], set: { occasion: 'halloween' } },
      { label: 'A murder mystery', hint: 'Someone did it', cover: 'gamblers-frock-coat', tone: TONES[4], set: { occasion: 'mystery' } },
    ],
  },
  {
    ask: 'What kind of character would you like to become?',
    options: [
      { label: 'Royalty', hint: 'Rooms go quiet', cover: 'emerald-court-gown', tone: TONES[4], set: { role: 'royal' } },
      { label: 'A charming rogue', hint: 'Trouble, politely', cover: 'captains-coat', tone: TONES[3], set: { role: 'rogue' } },
      { label: 'The romantic lead', hint: 'Letters, balconies, rain', cover: 'white-lace-tea-gown', tone: TONES[1], set: { role: 'romantic' } },
      { label: 'The showstopper', hint: 'Lights follow you', cover: 'mardi-gras-gown', tone: TONES[2], set: { role: 'star' } },
      { label: 'The clever one', hint: 'Knows more than they say', cover: 'wool-tilt-hat', tone: TONES[0], set: { role: 'sophisticate' } },
      { label: 'The adventurer', hint: 'Boots already muddy', cover: 'safari-explorer', tone: TONES[5], set: { role: 'hero' } },
    ],
  },
];

const VERDICT: Record<Role, { title: string; text: string }> = {
  royal: { title: 'You are the one they bow to.', text: 'Gold, weight and a train. Choose something that needs its own doorway.' },
  rogue: { title: 'You are the charming rogue.', text: 'Good tailoring, questionable motives. A coat with braid or a bodice with laces will do it.' },
  romantic: { title: 'You are the romantic lead.', text: 'Soft cloth, a long line and somewhere to put a letter.' },
  star: { title: 'You are the showstopper.', text: 'If it glitters, swings or has feathers, it is already yours.' },
  sophisticate: { title: 'You are the clever one.', text: 'A sharp hat and a perfect cut. Let everyone else explain themselves.' },
  hero: { title: 'You are the adventurer.', text: 'Sturdy cloth, good boots and a reason to leave at dawn.' },
};

function match(a: Answers): Costume[] {
  const scored = COSTUMES.filter((c) => c.who !== 'h').map((c, i) => {
    const g = groupById[c.group];
    let s = 0;
    if (a.era && c.eras.some((e) => a.era!.includes(e))) s += 5;
    if (a.style && g.styles.includes(a.style)) s += 3;
    if (a.occasion && g.occasions.includes(a.occasion)) s += 2;
    if (a.role && c.char.includes(a.role)) s += c.char[0] === a.role ? 4 : 3;
    return { c, s: s - i * 0.0001 };
  });
  scored.sort((x, y) => y.s - x.s);
  // Three pieces from more than one rail makes a better suggestion than three near-twins
  const picks: Costume[] = [];
  for (const { c } of scored) {
    if (picks.filter((p) => p.group === c.group).length >= 2) continue;
    picks.push(c);
    if (picks.length === 3) break;
  }
  return picks;
}

export function Character() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const addMany = useBoutique((s) => s.addMany);
  const top = useRef<HTMLDivElement>(null);
  const done = step >= STEPS.length;
  const picks = useMemo(() => (done ? match(answers) : []), [done, answers]);
  const role = answers.role ?? 'star';

  const pick = (o: Option) => {
    setAnswers((a) => ({ ...a, ...o.set }));
    setStep((s) => s + 1);
    window.setTimeout(() => {
      const box = top.current?.getBoundingClientRect();
      if (box && box.top < 0) top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  return (
    <section id="character" aria-labelledby="character-title" className="walnut relative overflow-hidden py-24 md:py-32">
      <div ref={top} className="mx-auto max-w-[88rem] scroll-mt-24 px-5 md:px-10">
        <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 id="character-title" className="display-lg">
              Find Your <em className="text-gold-light">Character</em>
            </h2>
            <p className="mt-4 max-w-[46ch] text-lg text-cream/85">Four questions. Then three real costumes, already pulled from the rail for you.</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex gap-2" aria-hidden="true">
              {STEPS.map((s, i) => (
                <span key={s.ask} className={cn('h-2.5 w-2.5 rounded-full border border-gold transition-colors duration-500', i < step && 'bg-gold')} />
              ))}
            </div>
            {step > 0 && (
              <button
                type="button"
                onClick={() => {
                  if (done) {
                    setStep(0);
                    setAnswers({});
                  } else setStep((s) => s - 1);
                }}
                className="stitch min-h-11 px-4 py-2"
              >
                {done ? 'Start again' : 'Back'}
              </button>
            )}
          </div>
        </div>

        <AnimatePresence mode="wait">
          {!done ? (
            <motion.div key={step} initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -50 }} transition={{ duration: 0.45, ease: [0.2, 0.75, 0.2, 1] }} className="mt-10 md:mt-14">
              <h3 className="display-md max-w-[26ch]" aria-live="polite">
                {STEPS[step].ask}
              </h3>
              <div className={cn('mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 md:gap-4', STEPS[step].options.length === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-6')}>
                {STEPS[step].options.map((o) => {
                  const c = costumeById[o.cover];
                  return (
                    <button key={o.label} type="button" onClick={() => pick(o)} className={cn('group relative flex h-[19rem] flex-col justify-end overflow-hidden rounded-[3px] text-left md:h-[26rem]', o.tone)}>
                      <span aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(90%_60%_at_50%_18%,rgb(255_214_150/.34),transparent_70%)] opacity-70 transition-opacity duration-500 group-hover:opacity-100" />
                      {c && (
                        <img
                          src={cutUrl(c)}
                          alt=""
                          loading="lazy"
                          className={cn('absolute inset-x-0 top-5 mx-auto w-auto max-w-[92%] object-contain object-top transition-transform duration-700 ease-settle group-hover:scale-[1.05]', c.who === 'h' ? 'h-[62%]' : 'h-[86%]')}
                        />
                      )}
                      <span className="relative bg-gradient-to-t from-ink/95 via-ink/80 to-transparent px-4 pt-14 pb-4">
                        <span className="block font-display text-[1.3rem] leading-tight">{o.label}</span>
                        <span className="mt-0.5 block text-[0.95rem] text-cream/80">{o.hint}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          ) : (
            <motion.div key="result" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }} className="mt-12 grid gap-10 lg:grid-cols-12">
              <div className="lg:col-span-4 lg:pt-10" aria-live="polite">
                <h3 className="display-lg">{VERDICT[role].title}</h3>
                <p className="mt-5 text-lg text-cream/90">{VERDICT[role].text}</p>
                <div className="mt-8 flex flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
                  {picks[0] && (
                    <Go to="collection" id={picks[0].group} className="plate">
                      See {groupById[picks[0].group].name}
                    </Go>
                  )}
                  <button type="button" onClick={() => addMany(picks.map((p) => p.id))} className="stitch">
                    <Icon name="heart" /> Save all three
                  </button>
                </div>
              </div>
              <ul className="grid gap-4 sm:grid-cols-3 lg:col-span-8">
                {picks.map((c, i) => (
                  <motion.li key={c.id} initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.14, duration: 0.7, ease: [0.2, 0.75, 0.2, 1] }} className={cn(i === 1 && 'sm:mt-12')}>
                    <Go to="costume" id={c.id} className="hang group block">
                      <span className={cn('relative flex h-[24rem] items-end justify-center overflow-hidden rounded-t-full px-3 pt-8 lg:h-[29rem]', TONES[(i * 2) % 6])}>
                        <img src={cutUrl(c)} alt={c.name} className="cut-shadow max-h-full w-auto object-contain transition-transform duration-700 group-hover:scale-[1.03]" />
                      </span>
                      <span className="mt-4 block font-display text-[1.35rem] leading-tight">{c.name}</span>
                      <span className="mt-1 block text-gold-light">{priceLine(c)}</span>
                    </Go>
                  </motion.li>
                ))}
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
