import raw from './catalog.json';

export type DeptId = 'historical' | 'vintage' | 'victorian' | 'medieval' | 'themed';
export type GroupId =
  | 'court'
  | 'regency'
  | 'civilwar'
  | 'victorian'
  | 'edwardian'
  | 'gatsby'
  | 'swing'
  | 'mod'
  | 'bridal'
  | 'hats'
  | 'medieval'
  | 'renaissance'
  | 'pirates'
  | 'circus'
  | 'western'
  | 'safari'
  | 'mardigras'
  | 'tailcoats';
export type EraId =
  | 'medieval'
  | 'renaissance'
  | 'georgian'
  | 'victorian'
  | 'edwardian'
  | 'titanic'
  | '1920s'
  | '1930s'
  | '1940s'
  | '1950s'
  | 'vintage'
  | 'theatrical';
export type Character = 'royal' | 'rogue' | 'romantic' | 'star' | 'sophisticate' | 'hero';

export interface Costume {
  id: string;
  name: string;
  group: GroupId;
  eras: EraId[];
  period: string;
  look: string;
  /** [rental, deposit, purchase] in dollars, only where costumeannex.com lists them */
  r?: number[];
  /** [handle, price] in the store's own online vintage shop */
  shop?: [string, number];
  size?: string;
  note?: string;
  who: 'w' | 'm' | 'p' | 'h';
  char: Character[];
  /** width / height of the cut-out */
  aspect: number;
  /** pixel sizes of the photographs */
  shots: [number, number][];
}

export interface Group {
  id: GroupId;
  dept: DeptId;
  name: string;
  intro: string;
  styles: ('historical' | 'vintage' | 'fantasy' | 'theatrical')[];
  occasions: Occasion[];
  cover: string;
}
export type Occasion = 'party' | 'stage' | 'gala' | 'faire' | 'halloween' | 'mystery';

export const COSTUMES = raw as unknown as Costume[];
export const costumeById: Record<string, Costume> = Object.fromEntries(COSTUMES.map((c) => [c.id, c]));

const DIR = './images/costumes';
export const cutUrl = (c: Costume) => `${DIR}/${c.id}.webp`;
export const shotUrl = (c: Costume, n = 0) => `${DIR}/${c.id}-${n + 1}.webp`;

export const GROUPS: Group[] = [
  { id: 'court', dept: 'historical', name: 'The 18th Century', intro: 'Court gowns, looped skirts and frock coats from the world of Marie Antoinette and 1776.', styles: ['historical', 'theatrical'], occasions: ['gala', 'stage', 'party'], cover: 'royal-blue-court-gown' },
  { id: 'regency', dept: 'historical', name: 'Regency & Empire', intro: 'High waists and long lines for a ball in the manner of Jane Austen.', styles: ['historical'], occasions: ['gala', 'party', 'stage'], cover: 'aqua-empire-gown' },
  { id: 'civilwar', dept: 'historical', name: '1850s & Civil War Era', intro: 'Off-the-shoulder ballgowns with skirts that fill a doorway.', styles: ['historical'], occasions: ['stage', 'gala'], cover: 'evergreen-ballgown' },
  { id: 'victorian', dept: 'victorian', name: 'Victorian', intro: 'Bustles, walking suits and gentlemen in linen.', styles: ['historical'], occasions: ['stage', 'gala', 'mystery', 'halloween'], cover: 'white-cotton-ballgown' },
  { id: 'edwardian', dept: 'victorian', name: 'Edwardian & Titanic', intro: 'Lace, pintucks and hats in full bloom, for tea on the promenade deck.', styles: ['historical'], occasions: ['party', 'stage', 'mystery'], cover: 'lavender-lace-ensemble' },
  { id: 'gatsby', dept: 'vintage', name: '1920s Gatsby', intro: 'Fringe, chiffon and beads that never sit still.', styles: ['vintage', 'historical'], occasions: ['party', 'mystery', 'gala'], cover: 'burgundy-fringe-flapper' },
  { id: 'swing', dept: 'vintage', name: '1940s & 1950s', intro: 'Circle skirts, halters and a proper bow.', styles: ['vintage'], occasions: ['party', 'gala'], cover: 'red-party-dress' },
  { id: 'mod', dept: 'vintage', name: '1960s to 1990s', intro: 'Bark cloth, psychedelia and big lapels.', styles: ['vintage'], occasions: ['party', 'halloween'], cover: 'psychedelic-maxi' },
  { id: 'bridal', dept: 'vintage', name: 'Vintage Bridal', intro: 'One-of-a-kind gowns with pearls, trains and names of their own.', styles: ['vintage'], occasions: ['gala'], cover: 'angelina-wedding-gown' },
  { id: 'hats', dept: 'vintage', name: 'Hats', intro: 'The last thing you put on and the first thing they notice.', styles: ['vintage'], occasions: ['party', 'gala', 'mystery'], cover: 'orange-feather-hat' },
  { id: 'medieval', dept: 'medieval', name: 'Medieval', intro: 'Hoods, trailing sleeves and brocade.', styles: ['historical', 'fantasy'], occasions: ['faire', 'halloween', 'stage'], cover: 'crimson-hooded-gown' },
  { id: 'renaissance', dept: 'medieval', name: 'Renaissance', intro: 'Laced bodices, doublets and velvet, ready for the faire.', styles: ['historical', 'fantasy'], occasions: ['faire', 'stage', 'party'], cover: 'violet-bodice-gown' },
  { id: 'pirates', dept: 'medieval', name: 'Pirates & Rogues', intro: 'Gold braid, baldrics and ragged hems.', styles: ['fantasy', 'theatrical'], occasions: ['faire', 'halloween', 'party'], cover: 'captains-coat' },
  { id: 'circus', dept: 'themed', name: 'Circus & Burlesque', intro: 'Ringmasters, corsets and showmen of the 1890s carnival.', styles: ['theatrical', 'fantasy'], occasions: ['party', 'halloween', 'stage'], cover: 'ringmaster-jacket' },
  { id: 'western', dept: 'themed', name: 'Saloon & Western', intro: 'Gamblers, prairie calico and satin at the bar.', styles: ['theatrical', 'historical'], occasions: ['party', 'mystery', 'halloween'], cover: 'gamblers-frock-coat' },
  { id: 'safari', dept: 'themed', name: 'Vintage Safari', intro: 'Pale linen, laced boots and pith helmets.', styles: ['theatrical', 'historical'], occasions: ['party', 'mystery', 'stage'], cover: 'safari-walking-suit' },
  { id: 'mardigras', dept: 'themed', name: 'Mardi Gras', intro: 'Purple, green, gold and a great deal of sequin.', styles: ['theatrical', 'fantasy'], occasions: ['party', 'gala'], cover: 'mardi-gras-gown' },
  { id: 'tailcoats', dept: 'themed', name: 'Tailcoats & Zoot Suits', intro: 'Drape jackets, evening tails and couples who match.', styles: ['theatrical', 'vintage'], occasions: ['party', 'mystery', 'gala'], cover: 'violet-zoot-suit' },
];
export const groupById = Object.fromEntries(GROUPS.map((g) => [g.id, g])) as Record<GroupId, Group>;

export interface Dept {
  id: DeptId;
  name: string;
  intro: string;
}
export const DEPTS: Dept[] = [
  { id: 'historical', name: 'Historical Costumes', intro: 'Court gowns, Regency muslins and frock coats, from the 1700s to the 1860s.' },
  { id: 'vintage', name: 'Vintage Fashion', intro: 'Gatsby fringe, circle skirts, bridal and hats. Much of it is true vintage you can buy and keep.' },
  { id: 'victorian', name: 'Victorian & Edwardian', intro: 'Bustles, walking suits and lace tea gowns ready to board the Titanic.' },
  { id: 'medieval', name: 'Medieval & Fantasy', intro: 'Hooded velvet, laced bodices and doublets for the faire or the high seas.' },
  { id: 'themed', name: 'Themed & Special Occasion', intro: 'Circus, saloon, safari and Mardi Gras. If there is a theme, there is a rail for it.' },
];

export const deptOf = (c: Costume): Dept => DEPTS.find((d) => d.id === groupById[c.group].dept)!;
export const inDept = (d: DeptId) => COSTUMES.filter((c) => groupById[c.group].dept === d);
export const inGroup = (g: GroupId) => COSTUMES.filter((c) => c.group === g);
export const inEra = (e: EraId) => COSTUMES.filter((c) => c.eras.includes(e));

/** A collection link can point at a whole department or at one rail inside it. */
export function resolveCollection(id: string | undefined): { dept: Dept; group?: Group } | null {
  const dept = DEPTS.find((d) => d.id === id);
  // "victorian" and "medieval" name both a department and a rail; links use the department
  if (dept) return { dept };
  const group = GROUPS.find((g) => g.id === id);
  if (group) return { dept: DEPTS.find((d) => d.id === group.dept)!, group };
  return null;
}

export interface Era {
  id: EraId;
  name: string;
  years: string;
  /** Position on the tape: start and end year */
  from: number;
  to: number;
  text: string;
  hero: string;
}
export const ERAS: Era[] = [
  { id: 'medieval', name: 'Medieval', years: '5th to 15th century', from: 500, to: 1499, text: 'Clothes hung from the shoulder and moved with the wearer. Rank showed in colour, in the length of a sleeve and in how much cloth you could afford to trail behind you.', hero: 'crimson-hooded-gown' },
  { id: 'renaissance', name: 'Renaissance', years: '1500 to 1600s', from: 1500, to: 1699, text: 'Tailoring arrived. Bodices were laced to shape the body, sleeves were slashed to show the linen beneath, and men wore doublets as decorated as any gown.', hero: 'sapphire-renaissance-gown' },
  { id: 'georgian', name: '18th Century & Regency', years: '1700s to 1830s', from: 1700, to: 1836, text: 'Two revolutions in one era. Wide court skirts and gold lace gave way to high-waisted gowns that fell straight to the floor, almost overnight.', hero: 'emerald-court-gown' },
  { id: 'victorian', name: 'Victorian', years: '1837 to 1901', from: 1837, to: 1900, text: 'Skirts grew to fill a doorway, then swept back into the bustle. A lady changed several times a day, with a walking suit for outdoors and satin for the evening.', hero: 'mint-brocade-walking-suit' },
  { id: 'edwardian', name: 'Edwardian', years: '1901 to 1910', from: 1901, to: 1911, text: 'Lace, pintucks and pale cotton for long afternoons. Hats spread wider and flowers piled higher every season.', hero: 'edwardian-morning-dress' },
  { id: 'titanic', name: 'Titanic Era', years: '1912', from: 1912, to: 1919, text: 'The silhouette slimmed to a column just as the great liners sailed. Beaded lace for dinner, a tea gown for the deck, and a hat that needed its own box.', hero: 'black-lace-titanic-gown' },
  { id: '1920s', name: '1920s', years: '1920 to 1929', from: 1920, to: 1929, text: 'Waists dropped, hems rose and everything was made to dance in. Fringe and beads did the talking.', hero: 'green-chiffon-gatsby' },
  { id: '1930s', name: '1930s', years: '1930 to 1939', from: 1930, to: 1939, text: 'Satin cut on the bias, hats worn at a slant. Hollywood set the tone and the rest of the world followed it home.', hero: 'satin-mermaid-gown' },
  { id: '1940s', name: '1940s', years: '1940 to 1949', from: 1940, to: 1949, text: 'Cloth was rationed, so the zoot suit used far too much of it on purpose. Shoulders were square, hats were sharp and swing was loud.', hero: 'violet-zoot-suit' },
  { id: '1950s', name: '1950s', years: '1950 to 1959', from: 1950, to: 1959, text: 'Full circle skirts over stiff petticoats, tiny waists and matching everything. Made for proms, diners and spinning on the spot.', hero: 'red-party-dress' },
  { id: 'vintage', name: 'Vintage Fashion', years: '1960s to 1990s', from: 1960, to: 1999, text: 'Swirling prints, Hawaiian bark cloth, power lapels and wedding gowns with names. Most of these are true vintage pieces, one of each.', hero: 'psychedelic-maxi' },
  { id: 'theatrical', name: 'Theatrical Costumes', years: 'Outside of time', from: 2000, to: 2030, text: 'Some clothes were never meant for the street. Ringmasters, showmen, pirates and carnival queens, built to be seen from the back row.', hero: 'ringmaster-jacket' },
];

export const money = (n: number) => `$${Number.isInteger(n) ? n : n.toFixed(2)}`;
export const vintageUrl = (c: Costume) => (c.shop ? `https://awalkthrutimevintage.com/products/${c.shop[0]}` : '');

export function related(c: Costume, n = 6): Costume[] {
  return COSTUMES.filter((x) => x.id !== c.id)
    .map((x) => ({
      x,
      s: (x.group === c.group ? 4 : 0) + x.eras.filter((e) => c.eras.includes(e)).length * 2 + (x.who === c.who ? 1 : 0),
    }))
    .sort((a, b) => b.s - a.s)
    .slice(0, n)
    .map((r) => r.x);
}
