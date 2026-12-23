import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface SavedLook {
  id: string;
  costumeId: string;
  image: string;
  createdAt: number;
}

interface BoutiqueState {
  wardrobe: string[];
  looks: SavedLook[];
  toggleWardrobe: (id: string) => void;
  addMany: (ids: string[]) => void;
  saveLook: (look: Omit<SavedLook, 'id' | 'createdAt'>) => boolean;
  removeLook: (id: string) => void;
  clearLooks: () => void;
}

/** Favourites and (only with consent) try-on previews. Kept on this device only. */
export const useBoutique = create<BoutiqueState>()(
  persist(
    (set, get) => ({
      wardrobe: [],
      looks: [],
      toggleWardrobe: (id) => {
        const has = get().wardrobe.includes(id);
        set({ wardrobe: has ? get().wardrobe.filter((w) => w !== id) : [...get().wardrobe, id] });
        toast(has ? 'Taken off your rail' : 'Hung on your rail');
      },
      addMany: (ids) => {
        const merged = [...new Set([...get().wardrobe, ...ids])];
        set({ wardrobe: merged });
        toast('Collection added to your rail');
      },
      saveLook: (look) => {
        const next: SavedLook = { ...look, id: crypto.randomUUID?.() ?? String(Date.now()), createdAt: Date.now() };
        try {
          set({ looks: [next, ...get().looks].slice(0, 6) });
          return true;
        } catch {
          return false;
        }
      },
      removeLook: (id) => set({ looks: get().looks.filter((l) => l.id !== id) }),
      clearLooks: () => set({ looks: [] }),
    }),
    { name: 'costume-annex-wardrobe' },
  ),
);

interface UiState {
  inquiry: { open: boolean; costumeId?: string };
  message: string | null;
  menuOpen: boolean;
}

export const useUi = create<UiState>()(() => ({ inquiry: { open: false }, message: null, menuOpen: false }));

export const openInquiry = (costumeId?: string) => useUi.setState({ inquiry: { open: true, costumeId } });
export const closeInquiry = () => useUi.setState((s) => ({ inquiry: { ...s.inquiry, open: false } }));

let timer: number | undefined;
export function toast(message: string) {
  useUi.setState({ message });
  window.clearTimeout(timer);
  timer = window.setTimeout(() => useUi.setState({ message: null }), 2600);
}

export async function copyLink(url: string, note = 'Link copied') {
  try {
    await navigator.clipboard.writeText(url);
    toast(note);
    return true;
  } catch {
    // Clipboard is unavailable on some browsers and insecure origins
    const area = document.createElement('textarea');
    area.value = url;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    toast(ok ? note : 'Copy failed. Long-press the address bar to copy the link.');
    return ok;
  }
}

export const facebookShareUrl = (url: string) =>
  `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
export const pinterestShareUrl = (url: string, media: string, text: string) =>
  `https://www.pinterest.com/pin/create/button/?url=${encodeURIComponent(url)}&media=${encodeURIComponent(
    media,
  )}&description=${encodeURIComponent(text)}`;
