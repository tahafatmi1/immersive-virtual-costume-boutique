import { useRef, useState } from 'react';
import { Go, Icon, SaveButton, useDragRail } from '../components/ui';
import { costumeById, cutUrl, type Costume } from '../data/costumes';
import { absoluteUrl, href } from '../lib/router';
import { copyLink, facebookShareUrl, openInquiry, useBoutique } from '../lib/store';
import { canvasBlob, loadImage } from '../lib/tryon';
import { Hook } from './Rails';

const SUGGEST = ['crimson-hooded-gown', 'green-chiffon-gatsby', 'lavender-lace-ensemble', 'ringmaster-jacket', 'royal-blue-court-gown'];

/** Draws the visitor's rail as a single picture they can post. */
async function drawLookbook(items: Costume[]) {
  const picks = items.slice(0, 6);
  const W = 1500;
  const H = 1125;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;
  const bg = ctx.createRadialGradient(W / 2, 260, 80, W / 2, 420, 1000);
  bg.addColorStop(0, '#7a3447');
  bg.addColorStop(0.5, '#491d2b');
  bg.addColorStop(1, '#1f0b12');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#f3ebdd';
  ctx.font = '400 68px "Bodoni Moda Variable", Georgia, serif';
  ctx.fillText('My rail at Costume Annex', W / 2, 110);
  const rail = ctx.createLinearGradient(0, 166, 0, 182);
  rail.addColorStop(0, '#7d6133');
  rail.addColorStop(0.35, '#f1dcae');
  rail.addColorStop(1, '#6a4f22');
  ctx.fillStyle = rail;
  ctx.fillRect(50, 166, W - 100, 15);
  const slot = (W - 120) / picks.length;
  for (const [i, c] of picks.entries()) {
    const img = await loadImage(cutUrl(c));
    const h = Math.min(690, ((slot - 16) / c.aspect) | 0);
    const w = h * c.aspect;
    const x = 60 + slot * (i + 0.5);
    ctx.strokeStyle = '#e6cf9f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, 172, 15, Math.PI, Math.PI * 2.3);
    ctx.moveTo(x, 190);
    ctx.lineTo(x, 226);
    ctx.stroke();
    ctx.shadowColor = 'rgba(0,0,0,.5)';
    ctx.shadowBlur = 34;
    ctx.shadowOffsetY = 20;
    ctx.drawImage(img, x - w / 2, 222, w, h);
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#e6cf9f';
    ctx.font = '400 25px "Jost Variable", sans-serif';
    const words = c.name.split(' ');
    const lines = [''];
    for (const word of words) {
      if (ctx.measureText(`${lines[lines.length - 1]} ${word}`).width > slot - 14 && lines[lines.length - 1]) lines.push(word);
      else lines[lines.length - 1] = `${lines[lines.length - 1]} ${word}`.trim();
    }
    lines.slice(0, 3).forEach((l, n) => ctx.fillText(l, x, 968 + n * 31));
  }
  ctx.fillStyle = 'rgba(243,235,221,.8)';
  ctx.font = '400 26px "Jost Variable", sans-serif';
  ctx.fillText('Thousand Oaks, California   805-444-1012', W / 2, H - 28);
  return canvasBlob(canvas);
}

export function Wardrobe() {
  const ids = useBoutique((s) => s.wardrobe);
  const looks = useBoutique((s) => s.looks);
  const { toggleWardrobe, removeLook, clearLooks } = useBoutique.getState();
  const rail = useRef<HTMLDivElement>(null);
  const [drawing, setDrawing] = useState(false);
  useDragRail(rail);
  const items = ids.map((i) => costumeById[i]).filter(Boolean);
  const link = absoluteUrl(href('lookbook', items.map((i) => i.id).join(',')));

  const download = async () => {
    setDrawing(true);
    try {
      const url = URL.createObjectURL(await drawLookbook(items));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'my-costume-annex-rail.jpg';
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    } finally {
      setDrawing(false);
    }
  };

  return (
    <section id="wardrobe" aria-labelledby="wardrobe-title" className="paper on-paper relative overflow-hidden py-24 md:py-32">
      <div className="mx-auto max-w-[88rem] px-5 md:px-10">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 id="wardrobe-title" className="display-lg">
              Your Look. <em className="text-burgundy">Your Story.</em>
            </h2>
            <p className="mt-4 max-w-[52ch] text-lg">Hang your favourites here while you decide. Send the rail to a friend, or bring it with you to the store.</p>
          </div>
          {items.length > 0 && (
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => void copyLink(link, 'Link to your rail copied')} className="stitch">
                <Icon name="link" /> Copy link
              </button>
              <a href={facebookShareUrl(link)} target="_blank" rel="noreferrer" className="stitch">
                <Icon name="facebook" /> Share
              </a>
              <button type="button" onClick={() => void download()} disabled={drawing} className="stitch">
                <Icon name="download" /> {drawing ? 'Drawing…' : 'Save as picture'}
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="relative mt-12">
        <div aria-hidden="true" className="brass-rail absolute inset-x-[-1rem] top-[1.05rem]" />
        {items.length > 0 ? (
          <div ref={rail} className="no-scrollbar relative flex cursor-grab gap-6 overflow-x-auto px-5 pb-4 select-none md:px-[max(2.5rem,calc((100vw-88rem)/2+2.5rem))]">
            {items.map((c) => (
              <div key={c.id} className="flex w-48 shrink-0 flex-col items-center md:w-56">
                <Go to="costume" id={c.id} className="hang flex flex-col items-center" aria-label={`Explore ${c.name}`}>
                  <Hook className="h-[3.6rem] w-10" />
                  <img src={cutUrl(c)} alt="" draggable={false} className="cut-shadow -mt-1 h-72 w-auto max-w-full object-contain object-top md:h-80" />
                </Go>
                <p className="mt-5 text-center font-display text-[1.15rem] leading-tight">{c.name}</p>
                <div className="mt-2 flex gap-1">
                  <button type="button" onClick={() => openInquiry(c.id)} className="text-link min-h-11 px-2">
                    Ask about it
                  </button>
                  <button type="button" onClick={() => toggleWardrobe(c.id)} className="grid h-11 w-11 place-items-center text-walnut/75 hover:text-burgundy" aria-label={`Take ${c.name} off my rail`}>
                    <Icon name="trash" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mx-auto max-w-[88rem] px-5 pt-20 md:px-10">
            <p className="font-display text-[1.6rem]">Nothing hung yet. Start with one of these?</p>
            <ul className="mt-6 grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-5">
              {SUGGEST.map((id) => costumeById[id])
                .filter(Boolean)
                .map((c) => (
                  <li key={c.id} className="flex flex-col items-center text-center max-lg:last:hidden">
                    <Go to="costume" id={c.id} className="hang" aria-label={`Explore ${c.name}`}>
                      <img src={cutUrl(c)} alt="" loading="lazy" className="cut-shadow h-64 w-auto object-contain" />
                    </Go>
                    <p className="mt-4 font-display text-[1.1rem] leading-tight">{c.name}</p>
                    <SaveButton id={c.id} className="text-link mt-1 flex min-h-11 items-center gap-2" />
                  </li>
                ))}
            </ul>
          </div>
        )}
      </div>

      {looks.length > 0 && (
        <div className="mx-auto mt-16 max-w-[88rem] px-5 md:px-10">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h3 className="display-md">Your fittings</h3>
            <button type="button" onClick={clearLooks} className="text-link min-h-11">
              Delete all saved photos
            </button>
          </div>
          <p className="mt-1">Saved on this device only.</p>
          <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {looks.map((l) => (
              <li key={l.id} className="relative">
                <img src={l.image} alt={`AI preview of you in the ${costumeById[l.costumeId]?.name}`} className="aspect-[3/4] w-full rounded-t-full border-4 border-gold object-cover" />
                <div className="mt-2 flex items-center justify-between gap-1">
                  <a href={l.image} download={`costume-annex-${l.costumeId}.jpg`} className="grid h-11 w-11 place-items-center" aria-label="Download this look">
                    <Icon name="download" />
                  </a>
                  <Go to="try-on" id={l.costumeId} className="text-link">
                    Again
                  </Go>
                  <button type="button" onClick={() => removeLook(l.id)} className="grid h-11 w-11 place-items-center" aria-label="Delete this look">
                    <Icon name="trash" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
