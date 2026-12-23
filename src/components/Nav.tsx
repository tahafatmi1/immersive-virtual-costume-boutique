import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { BUSINESS } from '../config/business';
import { useBase, useRoute, type RouteName } from '../lib/router';
import { useBoutique, useUi } from '../lib/store';
import { cn } from '../utils/cn';
import { Go, Icon, Masks, useFocusTrap, type IconName } from './ui';

const LINKS: { to: RouteName; label: string }[] = [
  { to: 'store', label: 'Enter the Store' },
  { to: 'collections', label: 'Collections' },
  { to: 'eras', label: 'Historical Eras' },
  { to: 'try-on', label: 'Virtual Try-On' },
  { to: 'about', label: 'About' },
  { to: 'contact', label: 'Contact' },
];

const TABS: { to: RouteName; label: string; icon: IconName }[] = [
  { to: 'store', label: 'Store', icon: 'door' },
  { to: 'collections', label: 'Rails', icon: 'hanger' },
  { to: 'try-on', label: 'Try on', icon: 'mirror' },
  { to: 'wardrobe', label: 'My rail', icon: 'heart' },
];

export function Nav() {
  const route = useRoute();
  const base = useBase();
  const count = useBoutique((s) => s.wardrobe.length);
  const menuOpen = useUi((s) => s.menuOpen);
  const [scrolled, setScrolled] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const close = () => useUi.setState({ menuOpen: false });
  useFocusTrap(panel, menuOpen, close);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  useEffect(close, [route]);

  const inStore = base.name === 'store';
  const active = (to: RouteName) => (inStore ? to === 'store' : route.name === to);

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5 sm:pt-4">
        <nav
          aria-label="Main"
          className={cn(
            'mx-auto flex max-w-[84rem] items-center justify-between gap-4 rounded-md border px-3 py-1.5 transition-colors duration-500 sm:px-4',
            scrolled || inStore ? 'border-gold/25 bg-ink/80 backdrop-blur-md' : 'border-transparent bg-ink/20 backdrop-blur-[2px]',
          )}
        >
          <Go to="home" className="flex min-h-11 items-center gap-3 rounded-sm" aria-label="Costume Annex, back to the entrance">
            <Masks className="h-7 w-10" />
            <span className="font-display text-[1.35rem] leading-none tracking-tight whitespace-nowrap">Costume Annex</span>
          </Go>

          <ul className="hidden items-center gap-1 lg:flex">
            {LINKS.map((l) => (
              <li key={l.to}>
                <Go
                  to={l.to}
                  aria-current={active(l.to) ? 'page' : undefined}
                  className={cn(
                    'relative flex min-h-11 items-center px-3 text-[0.97rem] whitespace-nowrap text-cream/85 transition-colors hover:text-gold-light xl:px-4',
                    active(l.to) && 'text-gold-light',
                  )}
                >
                  {l.label}
                  {active(l.to) && <motion.span layoutId="nav-thread" className="absolute inset-x-3 bottom-1.5 h-px bg-gold xl:inset-x-4" />}
                </Go>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-1">
            <Go to="wardrobe" className="relative hidden min-h-11 items-center gap-2 px-3 text-[0.97rem] text-cream/85 hover:text-gold-light sm:flex" aria-label={`My rail, ${count} saved`}>
              <Icon name="hanger" />
              <span className="tabular-nums">{count}</span>
            </Go>
            <a href={BUSINESS.phoneHref} className="flex min-h-11 items-center gap-2 px-3 text-[0.97rem] whitespace-nowrap text-cream/85 hover:text-gold-light" aria-label={`Call ${BUSINESS.phone}`}>
              <Icon name="phone" />
              <span className="hidden xl:inline">{BUSINESS.phone}</span>
            </a>
            <button type="button" onClick={() => useUi.setState({ menuOpen: true })} className="grid h-11 w-11 place-items-center lg:hidden" aria-label="Open menu" aria-expanded={menuOpen}>
              <Icon name="menu" className="h-6 w-6" />
            </button>
          </div>
        </nav>
      </header>

      {/* Phones get a thumb-height bar; the showroom replaces it with its own controls */}
      {!inStore && (
        <nav aria-label="Quick" className="fixed inset-x-0 bottom-0 z-40 border-t border-gold/20 bg-ink/92 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden">
          <ul className="grid grid-cols-4">
            {TABS.map((t) => (
              <li key={t.to}>
                <Go to={t.to} className={cn('flex min-h-15 flex-col items-center justify-center gap-0.5 text-[0.8rem] text-cream/80', route.name === t.to && 'text-gold-light')}>
                  <span className="relative">
                    <Icon name={t.icon} className="h-[1.35rem] w-[1.35rem]" />
                    {t.to === 'wardrobe' && count > 0 && (
                      <span className="absolute -top-1.5 -right-2.5 grid h-4 min-w-4 place-items-center rounded-full bg-gold px-1 text-[0.65rem] font-semibold text-ink">{count}</span>
                    )}
                  </span>
                  {t.label}
                </Go>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            tabIndex={-1}
            className="velvet fixed inset-0 z-[70] flex flex-col overflow-y-auto px-6 pt-5 pb-10 outline-none"
            initial={{ clipPath: 'inset(0 0 100% 0)' }}
            animate={{ clipPath: 'inset(0 0 0% 0)' }}
            exit={{ clipPath: 'inset(0 0 100% 0)' }}
            transition={{ duration: 0.65, ease: [0.7, 0, 0.2, 1] }}
          >
            <div className="flex items-center justify-between">
              <Masks className="h-8 w-12" />
              <button type="button" onClick={close} className="grid h-12 w-12 place-items-center" aria-label="Close menu">
                <Icon name="close" className="h-6 w-6" />
              </button>
            </div>
            <ul className="mt-6 flex-1">
              {[...LINKS.slice(0, 4), { to: 'character' as const, label: 'Find Your Character' }, { to: 'wardrobe' as const, label: 'My Rail' }, ...LINKS.slice(4)].map((l) => (
                <li key={l.to} className="border-b border-cream/12">
                  <Go to={l.to} onClick={close} className="flex min-h-15 items-center font-display text-[1.75rem] leading-tight">
                    {l.label}
                  </Go>
                </li>
              ))}
            </ul>
            <a href={BUSINESS.phoneHref} className="plate mt-8 w-full">
              <Icon name="phone" /> Call {BUSINESS.phone}
            </a>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
