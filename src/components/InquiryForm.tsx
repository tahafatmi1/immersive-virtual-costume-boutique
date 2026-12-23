import { useEffect, useId, useState, type FormEvent, type ReactNode } from 'react';
import { BUSINESS } from '../config/business';
import { costumeById, COSTUMES, cutUrl, GROUPS } from '../data/costumes';
import { inquiryMailto, sendInquiry, validateInquiry, type Inquiry, type InquiryErrors } from '../lib/inquiry';
import { Icon } from './ui';

const EMPTY: Inquiry = { name: '', email: '', phone: '', costume: '', occasion: '', date: '', message: '' };
const OCCASIONS = ['Themed party', 'Halloween', 'Wedding', 'Theatre production', 'School or church production', 'Murder mystery party', 'Renaissance faire', 'Corporate event', 'Photo shoot'];

function Field({ id, label, error, optional, children, wide }: { id: string; label: string; error?: string; optional?: boolean; children: ReactNode; wide?: boolean }) {
  return (
    <div className={wide ? 'sm:col-span-2' : undefined}>
      <label htmlFor={id} className="block font-medium text-walnut">
        {label} {optional && <span className="font-normal text-walnut/75">(optional)</span>}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-[0.97rem] text-[#8f1c33]">
          {error}
        </p>
      )}
    </div>
  );
}

export function InquiryForm({ costumeId, onDone }: { costumeId?: string; onDone?: () => void }) {
  const uid = useId();
  const [form, setForm] = useState<Inquiry>({ ...EMPTY, costume: costumeById[costumeId ?? '']?.name ?? '' });
  const [errors, setErrors] = useState<InquiryErrors>({});
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle');
  const chosen = COSTUMES.find((c) => c.name === form.costume);

  useEffect(() => {
    const name = costumeById[costumeId ?? '']?.name;
    if (name) setForm((f) => ({ ...f, costume: name }));
  }, [costumeId]);

  const set = (key: keyof Inquiry) => (e: { target: { value: string } }) => {
    const value = e.target.value;
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((x) => ({ ...x, [key]: undefined }));
  };
  const field = (key: keyof Inquiry) => ({
    id: `${uid}-${key}`,
    name: key,
    value: form[key],
    onChange: set(key),
    'aria-invalid': errors[key] ? true : undefined,
    'aria-describedby': errors[key] ? `${uid}-${key}-error` : undefined,
    className: 'field',
  });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const found = validateInquiry(form);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      document.getElementById(`${uid}-${first}`)?.focus();
      return;
    }
    setState('sending');
    try {
      await sendInquiry(form);
      setState('sent');
    } catch {
      setState('failed');
    }
  };

  if (state === 'sent') {
    return (
      <div role="status" className="relative mx-auto max-w-lg py-4 text-center">
        <div className="relative border-2 border-dashed border-burgundy/40 px-6 py-9">
          <Icon name="hanger" className="mx-auto h-9 w-9 text-burgundy" />
          <h3 className="display-md mt-3 text-burgundy">Your inquiry is with Linda.</h3>
          <p className="mt-3">
            Thank you, {form.name.split(' ')[0]}. {form.costume ? `We have a note of the ${form.costume}` : 'We have a note of what you are looking for'}
            {form.date ? ` for ${new Date(`${form.date}T12:00:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}` : ''}.
          </p>
          <p className="mt-3">
            The store replies within 48 to 72 hours. For anything sooner, call{' '}
            <a href={BUSINESS.phoneHref} className="text-link whitespace-nowrap">
              {BUSINESS.phone}
            </a>
            .
          </p>
          <button
            type="button"
            className="stitch mt-6"
            onClick={() => {
              setForm(EMPTY);
              setState('idle');
              onDone?.();
            }}
          >
            {onDone ? 'Back to the costumes' : 'Send another inquiry'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={(e) => void submit(e)} noValidate className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
      <Field id={`${uid}-name`} label="Full name" error={errors.name}>
        <input {...field('name')} type="text" autoComplete="name" required />
      </Field>
      <Field id={`${uid}-email`} label="Email address" error={errors.email}>
        <input {...field('email')} type="email" autoComplete="email" inputMode="email" required />
      </Field>
      <Field id={`${uid}-phone`} label="Phone number" error={errors.phone} optional>
        <input {...field('phone')} type="tel" autoComplete="tel" inputMode="tel" />
      </Field>
      <Field id={`${uid}-date`} label="Preferred date" error={errors.date} optional>
        <input {...field('date')} type="date" min={new Date().toISOString().slice(0, 10)} />
      </Field>
      <Field id={`${uid}-costume`} label="Selected costume" error={errors.costume} wide>
        <div className="flex items-end gap-4">
          <select {...field('costume')} className="field flex-1">
            <option value="">Not sure yet, please suggest something</option>
            {GROUPS.map((g) => (
              <optgroup key={g.id} label={g.name}>
                {COSTUMES.filter((c) => c.group === g.id).map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          {chosen && <img src={cutUrl(chosen)} alt="" className="h-24 w-16 object-contain object-bottom" />}
        </div>
      </Field>
      <Field id={`${uid}-occasion`} label="Event or occasion" optional wide>
        <input {...field('occasion')} type="text" list={`${uid}-occasions`} />
        <datalist id={`${uid}-occasions`}>
          {OCCASIONS.map((o) => (
            <option key={o} value={o} />
          ))}
        </datalist>
      </Field>
      <Field id={`${uid}-message`} label="Additional message" error={errors.message} optional wide>
        <textarea {...field('message')} rows={3} placeholder="Sizes, how many people, colours you love" className="field resize-y" />
      </Field>

      {state === 'failed' && (
        <div role="alert" className="rounded-[3px] border-l-4 border-burgundy bg-rose/15 px-5 py-4 sm:col-span-2">
          <p className="font-medium">The message did not go through. Nothing you typed is lost.</p>
          <p className="mt-1">
            <a href={inquiryMailto(form)} className="text-link">
              Send it from your own email
            </a>{' '}
            (already filled in), or call{' '}
            <a href={BUSINESS.phoneHref} className="text-link whitespace-nowrap">
              {BUSINESS.phone}
            </a>
            .
          </p>
        </div>
      )}

      <div className="sm:col-span-2">
        <button type="submit" disabled={state === 'sending'} className="plate w-full sm:w-auto">
          {state === 'sending' ? 'Sending…' : 'INQUIRE ABOUT THIS COSTUME'}
        </button>
        <p className="mt-4 text-[0.97rem] text-walnut/85">Your details go to Costume Annex only. The store never asks for payment by PayPal or Zelle.</p>
      </div>
    </form>
  );
}
