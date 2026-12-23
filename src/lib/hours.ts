/** Store hours in Pacific time, as published by the store. */
type Span = [open: number, close: number] | null;

const REGULAR: Record<number, Span> = {
  0: null,
  1: null,
  2: null,
  3: [11, 18],
  4: [11, 18],
  5: [11, 18],
  6: [11, 15],
};

/** Holiday hours posted on costumeannex.com for the 2026 season. They retire themselves. */
const SPECIAL: Record<string, Span> = {
  '2026-12-21': [11, 18],
  '2026-12-22': [11, 18],
  '2026-12-23': [11, 18],
  '2026-12-24': null,
  '2026-12-25': null,
  '2026-12-26': null,
  '2026-12-27': [11, 15],
  '2026-12-28': [11, 18],
  '2026-12-29': [11, 18],
  '2026-12-30': [11, 18],
  '2026-12-31': [11, 15],
  '2027-01-01': null,
  '2027-01-02': [11, 15],
};

export const REGULAR_HOURS = [
  { days: 'Wednesday to Friday', hours: '11 am to 6 pm' },
  { days: 'Saturday', hours: '11 am to 3 pm' },
  { days: 'Sunday to Tuesday', hours: 'Closed' },
];

export const HOLIDAY_HOURS = [
  { days: 'Dec 21, 22 and 23', hours: '11 am to 6 pm' },
  { days: 'Dec 24, 25 and 26', hours: 'Closed' },
  { days: 'Sunday, Dec 27', hours: '11 am to 3 pm' },
  { days: 'Dec 28, 29 and 30', hours: '11 am to 6 pm' },
  { days: 'Dec 31', hours: '11 am to 3 pm' },
  { days: 'Jan 1', hours: 'Closed' },
  { days: 'Jan 2', hours: '11 am to 3 pm' },
];

function pacificParts(d: Date) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Los_Angeles',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '0';
  const key = `${get('year')}-${get('month')}-${get('day')}`;
  const weekday = new Date(`${key}T12:00:00Z`).getUTCDay();
  return { key, weekday, hour: Number(get('hour')) + Number(get('minute')) / 60 };
}

const spanFor = (key: string, weekday: number): Span => (key in SPECIAL ? SPECIAL[key] : REGULAR[weekday]);

const clock = (h: number) => `${h > 12 ? h - 12 : h} ${h >= 12 ? 'pm' : 'am'}`;

export function holidayHoursActive(now = new Date()) {
  return pacificParts(now).key <= '2027-01-02';
}

export function storeStatus(now = new Date()): { open: boolean; label: string } {
  const today = pacificParts(now);
  const span = spanFor(today.key, today.weekday);
  if (span && today.hour >= span[0] && today.hour < span[1]) {
    return { open: true, label: `Open now until ${clock(span[1])}` };
  }
  if (span && today.hour < span[0]) {
    return { open: false, label: `Opens today at ${clock(span[0])}` };
  }
  for (let i = 1; i <= 10; i++) {
    const next = new Date(now.getTime() + i * 86_400_000);
    const p = pacificParts(next);
    const s = spanFor(p.key, p.weekday);
    if (s) {
      const day =
        i === 1
          ? 'tomorrow'
          : new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', weekday: 'long' }).format(next);
      return { open: false, label: `Closed now. Opens ${day} at ${clock(s[0])}` };
    }
  }
  return { open: false, label: 'Call for hours' };
}
