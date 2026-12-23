import { AnimatePresence, MotionConfig } from 'motion/react';
import { useEffect, useRef } from 'react';
import { Nav } from './components/Nav';
import { costumeById, resolveCollection } from './data/costumes';
import { isOverlay, useBase, useRoute, type Route, type RouteName } from './lib/router';
import { CollectionView } from './overlays/CollectionView';
import { CostumeView, InquiryDrawer, LookbookView, Toast } from './overlays/CostumeView';
import { About, Footer, Social, Visit } from './sections/About';
import { Character } from './sections/Character';
import { Entrance } from './sections/Entrance';
import { Eras } from './sections/Eras';
import { Rails } from './sections/Rails';
import { Stories } from './sections/Stories';
import { TryOn } from './sections/TryOn';
import { Wardrobe } from './sections/Wardrobe';
import { ROOMS, isRoom } from './store3d/layout';

const SECTIONS: RouteName[] = ['collections', 'eras', 'try-on', 'character', 'wardrobe', 'about', 'contact'];

const TITLES: Partial<Record<RouteName, string>> = {
  store: 'The Grand Hall',
  collections: 'Collections',
  eras: 'Historical Eras',
  'try-on': 'Virtual Try-On',
  character: 'Find Your Character',
  wardrobe: 'My Rail',
  lookbook: 'A shared rail',
  about: 'About',
  contact: 'Visit & Contact',
};

function titleFor(r: Route) {
  if (r.name === 'costume') return costumeById[r.id ?? '']?.name;
  if (r.name === 'collection') {
    const c = resolveCollection(r.id);
    return c ? (c.group?.name ?? c.dept.name) : 'Collection';
  }
  if (r.name === 'store' && isRoom(r.id)) return ROOMS[r.id].name;
  return TITLES[r.name];
}

function scrollToRoute(route: Route) {
  if (route.name === 'home') window.scrollTo({ top: 0, behavior: 'smooth' });
  if (SECTIONS.includes(route.name)) document.getElementById(route.name)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export default function App() {
  const route = useRoute();
  const base = useBase();
  const inStore = base.name === 'store';
  const previous = useRef<Route | null>(null);

  // Raise the house curtain once the app is standing
  useEffect(() => {
    const curtain = document.getElementById('house-curtain');
    const up = window.setTimeout(() => curtain?.classList.add('raised'), 250);
    const gone = window.setTimeout(() => curtain?.remove(), 3200);
    return () => {
      window.clearTimeout(up);
      window.clearTimeout(gone);
    };
  }, []);

  useEffect(() => {
    document.body.classList.toggle('locked', inStore || isOverlay(route));
  }, [inStore, route]);

  useEffect(() => {
    const t = titleFor(route);
    document.title = t ? `${t} | Costume Annex` : 'Costume Annex | Step into a virtual costume boutique in Thousand Oaks, CA';
  }, [route]);

  // Section links scroll. Closing a costume leaves you exactly where you were.
  useEffect(() => {
    const before = previous.current;
    previous.current = route;
    if (isOverlay(route) || route.name === 'store') return;
    if (before && isOverlay(before)) return;
    if (!before && route.name === 'home') return;
    const t = window.setTimeout(() => scrollToRoute(route), 60);
    return () => window.clearTimeout(t);
  }, [route]);
  useEffect(() => {
    const again = (e: Event) => scrollToRoute((e as CustomEvent<Route>).detail);
    window.addEventListener('route:again', again);
    return () => window.removeEventListener('route:again', again);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <Nav />
      <main>
        <Entrance />
        <div inert={inStore}>
          <Rails />
          <Stories />
          <Eras />
          <TryOn />
          <Character />
          <Wardrobe />
          <About />
          <Social />
          <Visit />
          <Footer />
        </div>
      </main>
      <AnimatePresence>
        {route.name === 'collection' && <CollectionView key="collection" id={route.id} />}
        {route.name === 'costume' && <CostumeView key="costume" id={route.id} />}
        {route.name === 'lookbook' && <LookbookView key="lookbook" id={route.id} />}
      </AnimatePresence>
      <InquiryDrawer />
      <Toast />
    </MotionConfig>
  );
}
