import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useRef, useState, type DragEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { Go, Icon, useDragRail } from '../components/ui';
import { costumeById, COSTUMES, cutUrl, GROUPS, type Costume, type GroupId } from '../data/costumes';
import { absoluteUrl, href, useRoute } from '../lib/router';
import { copyLink, facebookShareUrl, toast, useBoutique } from '../lib/store';
import { canvasBlob, engineLabel, generateLook, getToken, loadImage, prepareCostume, preparePhoto, setToken, TryOnError, type PreparedPhoto } from '../lib/tryon';
import { cn } from '../utils/cn';

const CHOICES = COSTUMES.filter((c) => c.who !== 'p');
const SAMPLE = './images/tryon/visitor.webp';
const EXAMPLE_AFTER = './images/tryon/visitor-white-cotton-ballgown.webp';
/** Catalogue pictures that include a model: only the clothes are sent to the AI. */
const WITH_MODEL = new Set(['red-velvet-ballgown', 'purple-satin-ballgown', 'silver-gold-ballgown', 'green-corduroy-capelet', 'black-brocade-ballgown']);

type Phase = 'idle' | 'working' | 'done' | 'error';

/** Before and after, wiped by dragging or with the arrow keys. */
function Compare({ before, after, labels }: { before: string; after: string; labels: [string, string] }) {
  const [cut, setCut] = useState(50);
  return (
    <div className="absolute inset-0 select-none">
      <img src={after} alt={labels[1]} className="absolute inset-0 h-full w-full object-cover" draggable={false} />
      <img src={before} alt={labels[0]} className="absolute inset-0 h-full w-full object-cover" style={{ clipPath: `inset(0 ${100 - cut}% 0 0)` }} draggable={false} />
      <span aria-hidden="true" className="absolute inset-y-0 w-[3px] -translate-x-1/2 bg-gold-light shadow-[0_0_12px_rgb(26_15_18/.6)]" style={{ left: `${cut}%` }}>
        <span className="absolute top-1/2 left-1/2 grid h-12 w-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-gold-light bg-burgundy text-gold-light shadow-lg">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 6l-5 6 5 6M15 6l5 6-5 6" />
          </svg>
        </span>
      </span>
      <span aria-hidden="true" className={cn('absolute bottom-4 left-4 rounded-[3px] bg-ink/75 px-3 py-1 text-[0.95rem] transition-opacity', cut < 16 && 'opacity-0')}>
        Before
      </span>
      <span aria-hidden="true" className={cn('absolute right-4 bottom-4 rounded-[3px] bg-ink/75 px-3 py-1 text-[0.95rem] transition-opacity', cut > 84 && 'opacity-0')}>
        After
      </span>
      <input type="range" min={0} max={100} value={cut} onChange={(e) => setCut(Number(e.target.value))} aria-label="Compare before and after" className="absolute inset-0 h-full w-full cursor-ew-resize touch-pan-y opacity-0" />
    </div>
  );
}

/** Adds a small caption so a shared picture always says what it is. */
async function captioned(src: string, costume: Costume, note: string): Promise<Blob> {
  const img = await loadImage(src);
  const bar = Math.round(img.naturalHeight * 0.07);
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight + bar;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0);
  ctx.fillStyle = '#491d2b';
  ctx.fillRect(0, img.naturalHeight, canvas.width, bar);
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#e6cf9f';
  ctx.font = `500 ${Math.round(bar * 0.36)}px "Bodoni Moda Variable", Georgia, serif`;
  ctx.fillText('Costume Annex', bar * 0.35, img.naturalHeight + bar * 0.34);
  ctx.fillStyle = '#f3ebdd';
  ctx.font = `400 ${Math.round(bar * 0.26)}px "Jost Variable", sans-serif`;
  ctx.fillText(`${costume.name}. ${note}`, bar * 0.35, img.naturalHeight + bar * 0.72, canvas.width - bar * 0.7);
  return canvasBlob(canvas);
}

function saveFile(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/** Hand placement for when the AI is unavailable. Labelled for what it is. */
function Sketch({ photo, costume }: { photo: PreparedPhoto; costume: Costume }) {
  const [box, setBox] = useState({ x: 50, y: 58, size: 74 });
  const area = useRef<HTMLDivElement>(null);
  const grab = useRef<{ px: number; py: number; x: number; y: number } | null>(null);
  const down = (e: ReactPointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    grab.current = { px: e.clientX, py: e.clientY, x: box.x, y: box.y };
  };
  const move = (e: ReactPointerEvent) => {
    const g = grab.current;
    const r = area.current?.getBoundingClientRect();
    if (!g || !r) return;
    setBox((b) => ({ ...b, x: g.x + ((e.clientX - g.px) / r.width) * 100, y: g.y + ((e.clientY - g.py) / r.height) * 100 }));
  };
  const download = async () => {
    const [p, c] = await Promise.all([loadImage(photo.url), loadImage(cutUrl(costume))]);
    const canvas = document.createElement('canvas');
    canvas.width = photo.width;
    canvas.height = photo.height;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(p, 0, 0, photo.width, photo.height);
    const h = (box.size / 100) * photo.height;
    const w = h * costume.aspect;
    ctx.drawImage(c, (box.x / 100) * photo.width - w / 2, (box.y / 100) * photo.height - h / 2, w, h);
    const url = URL.createObjectURL(await canvasBlob(canvas));
    saveFile(await captioned(url, costume, 'Placed by hand, not AI'), `costume-annex-sketch-${costume.id}.jpg`);
    URL.revokeObjectURL(url);
  };
  return (
    <div className="absolute inset-0">
      <div ref={area} className="absolute inset-0 overflow-hidden">
        <img src={photo.url} alt="Your photograph" className="absolute inset-0 h-full w-full object-cover" />
        <img
          src={cutUrl(costume)}
          alt={`${costume.name}, placed over your photo`}
          draggable={false}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={() => (grab.current = null)}
          className="absolute max-w-none -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none active:cursor-grabbing"
          style={{ left: `${box.x}%`, top: `${box.y}%`, height: `${box.size}%` }}
        />
      </div>
      <p className="absolute inset-x-4 top-4 rounded-[3px] bg-cream px-3 py-2 text-center text-[0.95rem] text-walnut">Hand-placed sketch. This is not an AI try-on.</p>
      <div className="absolute inset-x-4 bottom-4 flex items-center gap-3 rounded-[3px] bg-ink/85 px-4 py-2">
        <label htmlFor="sketch-size" className="text-[0.95rem]">
          Size
        </label>
        <input id="sketch-size" type="range" min={30} max={130} value={box.size} onChange={(e) => setBox((b) => ({ ...b, size: Number(e.target.value) }))} className="h-11 flex-1 accent-gold" />
        <button type="button" onClick={() => void download()} className="grid h-11 w-11 place-items-center" aria-label="Download this sketch">
          <Icon name="download" />
        </button>
      </div>
    </div>
  );
}

function Picker({ value, onPick }: { value: string; onPick: (id: string) => void }) {
  const [group, setGroup] = useState<GroupId | 'all'>('all');
  const strip = useRef<HTMLDivElement>(null);
  useDragRail(strip);
  const list = CHOICES.filter((c) => group === 'all' || c.group === group);
  return (
    <div>
      <label className="flex items-center gap-3">
        <span className="sr-only">Choose a collection</span>
        <select value={group} onChange={(e) => setGroup(e.target.value as GroupId | 'all')} className="min-h-11 w-full rounded-[3px] border border-cream/30 bg-ink/60 px-3 text-cream">
          <option value="all">All collections</option>
          {GROUPS.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
      </label>
      <div ref={strip} className="no-scrollbar mt-3 flex cursor-grab gap-2 overflow-x-auto pb-1 select-none" role="group" aria-label="Costumes">
        {list.map((c) => (
          <button key={c.id} type="button" aria-pressed={c.id === value} aria-label={c.name} title={c.name} onClick={() => onPick(c.id)} className={cn('relative h-32 w-20 shrink-0 rounded-[3px] border-2 bg-burgundy/60 p-1.5 transition-colors', c.id === value ? 'border-gold bg-burgundy' : 'border-transparent hover:border-gold/50')}>
            <img src={cutUrl(c)} alt="" loading="lazy" draggable={false} className="h-full w-full object-contain" />
          </button>
        ))}
      </div>
    </div>
  );
}

export function TryOn() {
  const route = useRoute();
  const [costumeId, setCostumeId] = useState('white-cotton-ballgown');
  const [photo, setPhoto] = useState<PreparedPhoto | null>(null);
  const [isSample, setIsSample] = useState(false);
  const [consent, setConsent] = useState(false);
  const [phase, setPhase] = useState<Phase>('idle');
  const [status, setStatus] = useState('');
  const [error, setError] = useState<TryOnError | null>(null);
  const [result, setResult] = useState<{ url: string; costumeId: string } | null>(null);
  const [manual, setManual] = useState(false);
  const [dropping, setDropping] = useState(false);
  const [token, setTokenText] = useState(getToken());
  const [shareOpen, setShareOpen] = useState(false);
  const seed = useRef(7);
  const abort = useRef<AbortController | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const saveLook = useBoutique((s) => s.saveLook);
  const costume = costumeById[costumeId] ?? CHOICES[0];
  const shown = result ? costumeById[result.costumeId] : costume;

  useEffect(() => {
    if (route.name === 'try-on' && route.id && costumeById[route.id] && costumeById[route.id].who !== 'p') {
      setCostumeId(route.id);
      setResult(null);
      setPhase('idle');
    }
  }, [route]);
  useEffect(() => () => abort.current?.abort(), []);

  const take = useCallback(async (blob: Blob, sample = false) => {
    try {
      const next = await preparePhoto(blob);
      setPhoto((old) => {
        if (old) URL.revokeObjectURL(old.url);
        return next;
      });
      setIsSample(sample);
      setResult(null);
      setError(null);
      setPhase('idle');
      setManual(false);
    } catch (e) {
      setError(e instanceof TryOnError ? e : new TryOnError('failed', 'That file could not be read as a photo. Try a JPG or PNG.'));
      setPhase('error');
    }
  }, []);

  const useSample = async () => take(await (await fetch(SAMPLE)).blob(), true);

  const run = async () => {
    if (!photo) {
      file.current?.click();
      return;
    }
    if (!consent && !isSample) {
      document.getElementById('tryon-consent')?.focus();
      toast('Please tick the photo permission first');
      return;
    }
    abort.current?.abort();
    const ctrl = new AbortController();
    abort.current = ctrl;
    setManual(false);
    setPhase('working');
    setError(null);
    setStatus('Preparing the costume');
    try {
      const garment = await prepareCostume(cutUrl(costume), WITH_MODEL.has(costume.id) ? 0.17 : 0);
      const blob = await generateLook({ person: photo, costume: garment, costumeName: costume.name, hat: costume.who === 'h', seed: seed.current, signal: ctrl.signal, onStatus: setStatus });
      setResult((old) => {
        if (old) URL.revokeObjectURL(old.url);
        return { url: URL.createObjectURL(blob), costumeId: costume.id };
      });
      setPhase('done');
    } catch (e) {
      const err = e instanceof TryOnError ? e : new TryOnError('failed', 'Something went wrong. Please try again.');
      if (err.kind === 'cancelled') setPhase('idle');
      else {
        setError(err);
        setPhase('error');
      }
    }
  };

  const again = () => {
    seed.current += 11;
    void run();
  };

  const downloadLook = async () => {
    if (!result || !shown) return;
    saveFile(await captioned(result.url, shown, 'AI-generated preview'), `costume-annex-${shown.id}.jpg`);
  };

  const share = async () => {
    if (!result || !shown) return;
    const blob = await captioned(result.url, shown, 'AI-generated preview');
    const pic = new File([blob], `costume-annex-${shown.id}.jpg`, { type: 'image/jpeg' });
    if (navigator.canShare?.({ files: [pic] })) {
      try {
        await navigator.share({ files: [pic], title: `Me in the ${shown.name}`, text: `Trying on the ${shown.name} at Costume Annex` });
      } catch {
        /* the visitor closed the share sheet */
      }
    } else setShareOpen((o) => !o);
  };

  const keep = async () => {
    if (!result || !shown) return;
    const img = await loadImage(result.url);
    const k = Math.min(1, 720 / img.naturalHeight);
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth * k);
    canvas.height = Math.round(img.naturalHeight * k);
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
    toast(saveLook({ costumeId: shown.id, image: canvas.toDataURL('image/jpeg', 0.8) }) ? 'Look saved on this device' : 'This device has no room to save the look');
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDropping(false);
    const f = e.dataTransfer.files[0];
    if (f) void take(f);
  };

  const link = absoluteUrl(href('costume', shown?.id));

  return (
    <section id="try-on" aria-labelledby="tryon-title" className="velvet relative overflow-hidden py-24 md:py-32">
      <div className="mx-auto grid max-w-[88rem] gap-12 px-5 md:px-10 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-6 lg:order-2">
          <h2 id="tryon-title" className="display-lg">
            See Yourself <em className="text-gold-light">In The Costume</em>
          </h2>
          <p className="mt-4 max-w-[50ch] text-lg text-cream/90">Pick a costume, add a photo, and AI paints you a preview of yourself wearing it. Full-length photos with your arms at your sides work best.</p>

          <div className="mt-9 space-y-8">
            <div>
              <div className="mb-3 flex items-baseline justify-between gap-4">
                <h3 className="font-display text-[1.45rem]">Your costume</h3>
                <Go to="costume" id={costume.id} className="text-link text-right text-gold-light">
                  {costume.name}
                </Go>
              </div>
              <Picker
                value={costume.id}
                onPick={(id) => {
                  setCostumeId(id);
                  if (phase === 'error') setPhase('idle');
                }}
              />
            </div>

            <div>
              <h3 className="mb-3 font-display text-[1.45rem]">Your photo</h3>
              <input ref={file} id="tryon-photo" type="file" accept="image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) void take(f); e.target.value = ''; }} />
              <div className="flex flex-wrap gap-3">
                <label htmlFor="tryon-photo" className="stitch cursor-pointer focus-within:outline-2">
                  <Icon name="camera" /> {photo && !isSample ? 'Choose another photo' : 'Upload a photo'}
                </label>
                <button type="button" onClick={() => void useSample()} aria-pressed={isSample} className={cn('stitch', isSample && 'border-solid border-gold text-gold-light')}>
                  Use our sample visitor
                </button>
              </div>
              {!isSample && (
                <label className="mt-5 flex cursor-pointer items-start gap-3 text-cream/90">
                  <input id="tryon-consent" type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-gold" />
                  <span>I agree to send this photo to {engineLabel} to make my preview. Costume Annex does not keep it.</span>
                </label>
              )}
            </div>

            <div>
              {phase === 'working' ? (
                <button type="button" onClick={() => abort.current?.abort()} className="stitch w-full">
                  Cancel
                </button>
              ) : (
                <button type="button" onClick={() => void run()} className="plate w-full">
                  {photo ? 'Try This Look' : 'Add a photo to begin'}
                </button>
              )}
              <p role="status" className="mt-3 min-h-6 text-center text-gold-light">
                {phase === 'working' ? `${status}…` : ''}
              </p>
            </div>

            <AnimatePresence>
              {phase === 'error' && error && (
                <motion.div role="alert" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-[3px] border border-gold/40 bg-ink/55 p-5">
                  <p className="font-display text-[1.3rem] leading-snug">{error.message}</p>
                  {error.kind === 'quota' && <p className="mt-2 text-cream/85">This demo uses a free public AI service that allows each visitor a few previews a day{error.retryIn ? `. Yours resets in ${error.retryIn}` : ''}.</p>}
                  {error.kind === 'busy' && <p className="mt-2 text-cream/85">It is a free public service and gets crowded. Trying again in a minute usually works.</p>}
                  <div className="mt-4 flex flex-wrap gap-3">
                    {error.kind !== 'quota' && photo && (
                      <button type="button" onClick={() => void run()} className="stitch min-h-11 py-2">
                        <Icon name="again" /> Try again
                      </button>
                    )}
                    {photo && (
                      <button
                        type="button"
                        onClick={() => {
                          setManual(true);
                          setPhase('idle');
                        }}
                        className="stitch min-h-11 py-2"
                      >
                        Place it by hand (not AI)
                      </button>
                    )}
                  </div>
                  {(error.kind === 'quota' || error.kind === 'busy') && (
                    <details className="mt-4">
                      <summary className="text-link min-h-11 py-2 text-cream/85">Have a Hugging Face account?</summary>
                      <form
                        className="mt-2 flex flex-wrap gap-2"
                        onSubmit={(e) => {
                          e.preventDefault();
                          setToken(token.trim());
                          void run();
                        }}
                      >
                        <label htmlFor="hf-token" className="w-full text-[0.97rem] text-cream/80">
                          Paste an access token to skip the visitor queue. It stays in this tab only.
                        </label>
                        <input id="hf-token" type="password" autoComplete="off" value={token} onChange={(e) => setTokenText(e.target.value)} placeholder="hf_…" className="min-h-11 flex-1 rounded-[3px] border border-cream/30 bg-ink/60 px-3" />
                        <button type="submit" className="stitch min-h-11 py-2">
                          Use token
                        </button>
                      </form>
                    </details>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            <details className="border-t border-cream/15 pt-3">
              <summary className="min-h-11 py-2 text-gold-light">What happens to my photo?</summary>
              <div className="max-w-[58ch] space-y-2 pb-2 text-cream/85">
                <p>Your photo is resized in your browser. It is sent only when you press Try This Look, over an encrypted connection, to {engineLabel}, which runs on Hugging Face servers and holds it temporarily to draw the picture.</p>
                <p>Costume Annex never receives or stores it. A finished look is kept only if you choose to save it, and then only on this device. You can delete it under Your Look. Your Story.</p>
                <p>The preview is an AI interpretation. Fit, colour and small details will differ from the real costume.</p>
              </div>
            </details>
          </div>
        </div>

        {/* The mirror */}
        <div className="lg:col-span-6 lg:order-1">
          <div className="lg:sticky lg:top-24">
            <div className="mx-auto max-w-[34rem] rounded-t-[15rem] rounded-b-md bg-[linear-gradient(135deg,#f1dcae,#a98448_28%,#e6cf9f_52%,#7d6133_76%,#d9b877)] p-3.5 shadow-[0_40px_80px_-30px_rgb(0_0_0/.8),inset_0_0_0_1px_rgb(92_66_28/.6)] sm:p-4">
              <div
                className={cn('relative overflow-hidden rounded-t-[14.2rem] rounded-b-[3px] bg-ink ring-1 ring-black/50', dropping && 'ring-4 ring-gold-light')}
                style={{ aspectRatio: photo ? `${photo.width} / ${photo.height}` : '3 / 4' }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDropping(true);
                }}
                onDragLeave={() => setDropping(false)}
                onDrop={onDrop}
              >
                {manual && photo ? (
                  <Sketch photo={photo} costume={costume} />
                ) : result && photo && phase !== 'working' ? (
                  <Compare before={photo.url} after={result.url} labels={['Your photo', `You in the ${shown?.name}`]} />
                ) : photo ? (
                  <>
                    <img src={photo.url} alt={isSample ? 'Our sample visitor' : 'Your photograph'} className="h-full w-full object-cover" />
                    {phase === 'working' && (
                      <>
                        <motion.span aria-hidden="true" className="absolute inset-x-0 h-1/3 bg-gradient-to-b from-transparent via-gold-light/45 to-transparent mix-blend-screen" animate={{ top: ['-35%', '105%'] }} transition={{ duration: 2.6, repeat: Infinity, ease: 'linear' }} />
                        <span className="absolute inset-x-0 bottom-0 flex items-end gap-4 bg-gradient-to-t from-ink/90 to-transparent p-5 pt-16">
                          <img src={cutUrl(costume)} alt="" className="h-28 w-auto max-w-24 object-contain" />
                          <span className="pb-2 font-display text-[1.25rem] leading-tight">{costume.name}</span>
                        </span>
                      </>
                    )}
                  </>
                ) : (
                  <Compare before={SAMPLE} after={EXAMPLE_AFTER} labels={['Sample visitor in her own clothes', 'The same visitor in the White Cotton Ballgown']} />
                )}
              </div>
            </div>

            <div className="mx-auto mt-5 max-w-[34rem]">
              {result && phase === 'done' && !manual ? (
                <>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {[
                      { label: 'Regenerate', icon: 'again' as const, act: again },
                      { label: 'Download', icon: 'download' as const, act: () => void downloadLook() },
                      { label: 'Share', icon: 'share' as const, act: () => void share() },
                      { label: 'Save here', icon: 'heart' as const, act: () => void keep() },
                    ].map((b) => (
                      <button key={b.label} type="button" onClick={b.act} className="stitch min-h-12 px-3 py-2">
                        <Icon name={b.icon} /> {b.label}
                      </button>
                    ))}
                  </div>
                  {shareOpen && (
                    <div className="mt-3 flex flex-wrap items-center justify-center gap-3">
                      <a href={facebookShareUrl(link)} target="_blank" rel="noreferrer" className="stitch min-h-11 py-2">
                        <Icon name="facebook" /> Share costume on Facebook
                      </a>
                      <button type="button" onClick={() => void copyLink(link)} className="stitch min-h-11 py-2">
                        <Icon name="link" /> Copy link
                      </button>
                      <p className="w-full text-center text-[0.97rem] text-cream/80">Download the picture to post it alongside the link.</p>
                    </div>
                  )}
                  <p className="mt-3 text-center text-[0.97rem] text-cream/80">AI-generated preview. Saving keeps it on this device only.</p>
                </>
              ) : (
                !photo && <p className="text-center text-cream/85">A real result from this tool: an AI-generated sample visitor in the store&rsquo;s own White Cotton Ballgown. Drag to compare.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
