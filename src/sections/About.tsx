import { useState } from 'react';
import { InquiryForm } from '../components/InquiryForm';
import { Go, Icon, Masks, Settle, Unveil } from '../components/ui';
import { ADDRESS_LINE, BUSINESS, DIRECTIONS_URL, FACEBOOK_EMBED_URL, MAP_EMBED_URL } from '../config/business';
import { costumeById, shotUrl } from '../data/costumes';
import { HOLIDAY_HOURS, holidayHoursActive, REGULAR_HOURS, storeStatus } from '../lib/hours';
import { absoluteUrl, href } from '../lib/router';
import { copyLink, facebookShareUrl } from '../lib/store';
import { cn } from '../utils/cn';

export function About() {
  return (
    <section id="about" aria-labelledby="about-title" className="walnut relative overflow-hidden py-24 md:py-36">
      <div className="mx-auto grid max-w-[88rem] gap-12 px-5 md:px-10 lg:grid-cols-12 lg:gap-8">
        <Settle className="lg:col-span-7">
          <h2 id="about-title" className="display-xl">
            More Than Costumes. A World Of <em className="text-gold-light">Imagination.</em>
          </h2>
          <div className="mt-10 grid gap-6 text-lg text-cream/90 md:max-w-[62ch]">
            <p>Costume Annex was established in 1996, dressing the cast of The Magnificent Moorpark Melodrama Theater. It has been putting people into character ever since.</p>
            <p>
              These are not bagged costumes. They are theatrical-quality pieces, vintage clothing and vintage reproductions, with eras from Biblical times to the 1980s. The store dresses parties, plays, corporate events, church and school productions, and every Halloween.
            </p>
            <p>
              It shares its rails with {BUSINESS.sister}, so you can rent a bustle for the weekend and go home with a 1950s hat of your own. Most costumes rent for ${BUSINESS.rentalFrom} to ${BUSINESS.rentalTo}.
            </p>
          </div>
        </Settle>
        <div className="grid grid-cols-6 content-start gap-3 lg:col-span-5 lg:pl-6">
          <Unveil className="col-span-6 aspect-[13/6]" from="left">
            <img src="./images/store/sign.webp" alt="The Costumes and Vintage sign on the tiled roof of the store" loading="lazy" className="h-full w-full object-cover" />
          </Unveil>
          <Unveil className="col-span-4 h-[19rem] sm:h-[27rem]">
            <img src={shotUrl(costumeById['feathered-pillbox'], 1)} alt="A 1960s feathered hat from the vintage boutique, on a mannequin" loading="lazy" className="h-full w-full object-cover" />
          </Unveil>
          <div className="col-span-2 grid h-[19rem] grid-rows-2 gap-3 sm:h-[27rem]">
            <Unveil className="min-h-0" from="right">
              <img src={shotUrl(costumeById['royal-blue-court-gown'])} alt="The royal blue court gown in the store" loading="lazy" className="h-full w-full object-cover" />
            </Unveil>
            <Unveil className="min-h-0" from="left">
              <img src={shotUrl(costumeById['brown-corduroy-walking-suit'])} alt="The brown corduroy walking suit in the store" loading="lazy" className="h-full w-full object-cover" />
            </Unveil>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-24 max-w-[88rem] px-5 md:mt-36 md:px-10">
        <figure className="grid gap-8 border-y border-gold/30 py-14 md:grid-cols-12 md:py-20">
          <Masks className="h-20 w-28 md:col-span-2" />
          <div className="md:col-span-10">
            <blockquote className="font-display text-[clamp(1.7rem,1.1rem+2.5vw,3.3rem)] leading-[1.16] tracking-[-0.01em]">
              &ldquo;My greatest joy is the look on someone&rsquo;s face when they try on an outfit that brings their vision to life!&rdquo;
            </blockquote>
            <figcaption className="mt-7 max-w-[60ch] text-lg text-cream/85">
              Linda, owner. She has worked with costumes and vintage for over thirty years, and is best known for her historical fashion shows, her{' '}
              <a href={BUSINESS.murderMystery} target="_blank" rel="noreferrer" className="text-link text-gold-light">
                murder mystery parties
              </a>{' '}
              and her dancing.
            </figcaption>
          </div>
        </figure>
      </div>
    </section>
  );
}

const WALL = [
  { id: 'gilded-court-gown', n: 0, c: 'col-span-2 row-span-3' },
  { id: 'orange-feather-hat', n: 1, c: 'col-span-2 row-span-2' },
  { id: 'magenta-medieval-gown', n: 0, c: 'col-span-2 row-span-3' },
  { id: 'red-party-dress', n: 2, c: 'col-span-2 row-span-2' },
  { id: 'brocade-robe-gown', n: 0, c: 'col-span-2 row-span-3' },
  { id: 'hibiscus-maxi', n: 2, c: 'col-span-2 row-span-2' },
  { id: 'ringmaster-jacket', n: 0, c: 'col-span-2 row-span-2' },
];

export function Social() {
  const [open, setOpen] = useState(false);
  const home = absoluteUrl(href('home'));
  return (
    <section id="facebook" aria-labelledby="social-title" className="paper on-paper relative overflow-hidden py-24 md:py-32">
      <div className="mx-auto grid max-w-[88rem] gap-12 px-5 md:px-10 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h2 id="social-title" className="display-lg">
            Straight from the shop floor.
          </h2>
          <p className="mt-4 max-w-[50ch] text-lg">Photographed by the store, on its own mannequins, between its own doors and curtains. Choose one to see it properly.</p>
          <div className="mt-9 grid auto-rows-[4.6rem] grid-cols-4 gap-2.5 sm:auto-rows-[6.4rem] sm:grid-cols-6">
            {WALL.map((w) => {
              const c = costumeById[w.id];
              if (!c) return null;
              return (
                <Go key={w.id} to="costume" id={c.id} className={cn('group relative overflow-hidden bg-cream-deep', w.c)} aria-label={`Explore ${c.name}`}>
                  <img src={shotUrl(c, w.n)} alt="" loading="lazy" className="h-full w-full object-cover object-[50%_25%] transition-transform duration-[1.2s] ease-settle group-hover:scale-105" />
                </Go>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 lg:pl-8">
          <div className="border-t-4 border-burgundy bg-[#fbf7ee] p-6 shadow-[0_30px_60px_-34px_rgb(56_39_31/.7)] md:p-8">
            {open ? (
              <iframe title="Costume Annex on Facebook" src={FACEBOOK_EMBED_URL(420)} className="h-[38rem] w-full" loading="lazy" allow="encrypted-media; clipboard-write; web-share" />
            ) : (
              <>
                <Icon name="facebook" className="h-9 w-9 text-burgundy" />
                <h3 className="display-md mt-4">See what Linda is posting.</h3>
                <p className="mt-3 text-lg">The Costume Annex &amp; A Walk Thru Time Vintage page, straight from the store.</p>
                <button type="button" onClick={() => setOpen(true)} className="plate mt-6 w-full">
                  Show the latest posts here
                </button>
                <p className="mt-2 text-[0.97rem] text-walnut/85">This loads content from Facebook, which may set cookies.</p>
              </>
            )}
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <a href={BUSINESS.facebook} target="_blank" rel="noreferrer" className="stitch sm:col-span-2">
                <Icon name="facebook" /> Follow on Facebook
              </a>
              <a href={facebookShareUrl(home)} target="_blank" rel="noreferrer" className="stitch">
                <Icon name="share" /> Share the store
              </a>
              <button type="button" onClick={() => void copyLink(home)} className="stitch">
                <Icon name="link" /> Copy link
              </button>
            </div>
          </div>
          <div className="mt-8">
            <h3 className="font-display text-[1.45rem]">Worn one of ours?</h3>
            <p className="mt-2">
              Post it on the{' '}
              <a href={BUSINESS.facebook} target="_blank" rel="noreferrer" className="text-link">
                Facebook page
              </a>
              . With your permission, your photo could be the next one on this wall.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Visit() {
  const [map, setMap] = useState(false);
  const status = storeStatus();
  return (
    <section id="contact" aria-labelledby="visit-title" className="velvet relative overflow-hidden py-24 md:py-32">
      <div className="mx-auto max-w-[88rem] px-5 md:px-10">
        <h2 id="visit-title" className="display-xl max-w-[15ch]">
          Come Discover The <em className="text-gold-light">Magic</em> In Person.
        </h2>
        <div className="mt-14 grid gap-14 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-5">
            <div className="relative overflow-hidden rounded-[3px] bg-ink">
              {map ? (
                <iframe title="Map to Costume Annex" src={MAP_EMBED_URL} className="h-80 w-full" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
              ) : (
                <>
                  <img src="./images/store/awning.webp" alt="The store sign: A Walk Thru Time Vintage Boutique, Costume Annex" loading="lazy" className="aspect-[1316/488] w-full object-cover" />
                  <button type="button" onClick={() => setMap(true)} className="flex min-h-12 w-full items-center justify-center gap-2 border-t border-cream/15 px-4 text-cream hover:text-gold-light">
                    <Icon name="pin" /> Show the map
                  </button>
                </>
              )}
            </div>
            <address className="mt-7 text-xl leading-relaxed not-italic">
              {BUSINESS.street}
              <br />
              {BUSINESS.city}, {BUSINESS.region} {BUSINESS.zip}
              <span className="mt-1 block text-lg text-cream/80">{BUSINESS.landmark}</span>
            </address>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <a href={BUSINESS.phoneHref} className="plate">
                <Icon name="phone" /> Call {BUSINESS.phone}
              </a>
              <a href={DIRECTIONS_URL} target="_blank" rel="noreferrer" className="stitch" aria-label={`Get directions to ${ADDRESS_LINE}`}>
                <Icon name="pin" /> Get directions
              </a>
            </div>
            <div className="mt-10">
              <p className="flex items-center gap-3 font-display text-[1.45rem]">
                <span aria-hidden="true" className={cn('h-3 w-3 rounded-full', status.open ? 'bg-[#9fd08f]' : 'bg-rose')} />
                {status.label}
              </p>
              <dl className="mt-4">
                {REGULAR_HOURS.map((h) => (
                  <div key={h.days} className="flex justify-between gap-6 border-b border-cream/15 py-2.5">
                    <dt>{h.days}</dt>
                    <dd className="text-right">{h.hours}</dd>
                  </div>
                ))}
              </dl>
              {holidayHoursActive() && (
                <>
                  <h3 className="mt-7 font-display text-[1.3rem] text-gold-light">Holiday hours</h3>
                  <dl className="mt-2">
                    {HOLIDAY_HOURS.map((h) => (
                      <div key={h.days} className="flex justify-between gap-6 border-b border-cream/15 py-2">
                        <dt>{h.days}</dt>
                        <dd className="text-right">{h.hours}</dd>
                      </div>
                    ))}
                  </dl>
                </>
              )}
            </div>
          </div>
          <div className="lg:col-span-7">
            <div className="paper on-paper rounded-[3px] px-5 py-9 shadow-[0_50px_90px_-40px_rgb(0_0_0/.9)] sm:px-10 md:py-12">
              <h3 className="display-md">Tell us who you want to be.</h3>
              <p className="mt-2 mb-8 max-w-[48ch] text-lg">Dates, sizes, a character, a vague idea. Linda will look for it, even in the boxes at the back.</p>
              <InquiryForm />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="relative overflow-hidden bg-ink pt-20 pb-32 md:pb-12">
      <div className="mx-auto max-w-[88rem] px-5 md:px-10">
        <div className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-5">
            <img src="./images/store/logo.webp" alt="Costume Annex and A Walk Thru Time Vintage logo" loading="lazy" className="h-28 w-28 rounded-full" />
            <p className="mt-5 max-w-[36ch] text-lg text-cream/85">Theatrical specialty costume rentals and vintage clothing in Thousand Oaks, California.</p>
          </div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-8 md:col-span-4">
            {(
              [
                ['store', 'Enter the Store'],
                ['collections', 'Collections'],
                ['eras', 'Historical Eras'],
                ['try-on', 'Virtual Try-On'],
                ['character', 'Find Your Character'],
                ['wardrobe', 'My Rail'],
                ['about', 'About'],
                ['contact', 'Contact'],
              ] as const
            ).map(([to, label]) => (
              <Go key={to} to={to} className="flex min-h-11 items-center text-cream/90 hover:text-gold-light">
                {label}
              </Go>
            ))}
          </nav>
          <div className="md:col-span-3">
            <a href={BUSINESS.phoneHref} className="font-display text-[1.7rem] text-gold-light">
              {BUSINESS.phone}
            </a>
            <p className="mt-2 text-cream/85">{ADDRESS_LINE}</p>
            <div className="mt-4 flex flex-col">
              {[
                [BUSINESS.facebook, 'Facebook'],
                [BUSINESS.instagram, 'Instagram'],
                [BUSINESS.vintageShop, 'Online vintage shop'],
                [BUSINESS.website, 'costumeannex.com'],
              ].map(([url, label]) => (
                <a key={url} href={url} target="_blank" rel="noreferrer" className="flex min-h-11 items-center text-cream/90 hover:text-gold-light">
                  {label}
                </a>
              ))}
            </div>
          </div>
        </div>
        <p aria-hidden="true" className="mt-16 text-center font-display text-[clamp(3.2rem,13.4vw,13rem)] leading-[0.9] tracking-[-0.035em] text-burgundy select-none">
          Costume Annex
        </p>
        <p className="mt-8 max-w-[80ch] text-[0.97rem] text-cream/75">
          The rooms in this virtual store are illustrated sets. Every costume you can open is a real piece photographed by Costume Annex, with small web photos digitally enhanced. Prices and sizes appear only where the store publishes them and can change, so please confirm before your event.
        </p>
      </div>
    </footer>
  );
}
