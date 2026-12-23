import { BUSINESS, INQUIRY_ENDPOINT } from '../config/business';

export interface Inquiry {
  name: string;
  email: string;
  phone: string;
  costume: string;
  occasion: string;
  date: string;
  message: string;
}

export type InquiryErrors = Partial<Record<keyof Inquiry, string>>;

export function validateInquiry(i: Inquiry): InquiryErrors {
  const e: InquiryErrors = {};
  if (i.name.trim().length < 2) e.name = 'Please tell us your name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(i.email.trim())) e.email = 'Enter an email like name@example.com.';
  if (i.phone.trim() && i.phone.replace(/\D/g, '').length < 10) e.phone = 'Enter a 10-digit phone number, or leave it blank.';
  if (i.date) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (new Date(`${i.date}T00:00:00`) < today) e.date = 'That date has already passed.';
  }
  if (!i.costume.trim() && i.message.trim().length < 5) e.message = 'Choose a costume or tell us what you are looking for.';
  return e;
}

const lines = (i: Inquiry) =>
  [
    ['Name', i.name],
    ['Email', i.email],
    ['Phone', i.phone || 'Not given'],
    ['Costume', i.costume || 'Open to suggestions'],
    ['Occasion', i.occasion || 'Not given'],
    ['Preferred date', i.date || 'Flexible'],
    ['Message', i.message || 'None'],
  ] as const;

/** Resolves only when the form service confirms delivery. */
export async function sendInquiry(i: Inquiry): Promise<void> {
  const ctrl = new AbortController();
  const timer = window.setTimeout(() => ctrl.abort(), 20_000);
  try {
    const res = await fetch(INQUIRY_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        ...Object.fromEntries(lines(i)),
        _subject: `Costume inquiry: ${i.costume || 'general'} from ${i.name}`,
        _replyto: i.email,
        _template: 'table',
      }),
      signal: ctrl.signal,
    });
    const data = (await res.json().catch(() => ({}))) as { success?: boolean | string; ok?: boolean; message?: string };
    const ok = res.ok && (data.success === undefined ? data.ok !== false : String(data.success) === 'true');
    if (!ok) throw new Error(data.message || `The form service answered ${res.status}`);
  } finally {
    window.clearTimeout(timer);
  }
}

/** Always-available route: a ready-written email in the visitor's own mail app. */
export function inquiryMailto(i: Inquiry) {
  const body = lines(i)
    .map(([k, v]) => `${k}: ${v}`)
    .join('\n');
  return `mailto:${BUSINESS.email}?subject=${encodeURIComponent(
    `Costume inquiry: ${i.costume || 'general'}`,
  )}&body=${encodeURIComponent(`Hello Linda,\n\n${body}\n`)}`;
}
