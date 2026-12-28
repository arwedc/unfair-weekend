'use client';

import { ArrowDown, ArrowLeft, ArrowUp, CircleAlert } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent, type PointerEvent } from 'react';
import { emailSchema, joinWaitlistSchema, WAITLIST_CITIES, type WaitlistCity } from '@repo/shared';
import { translateValidationMessage } from '@repo/shared/i18n';
import { Captcha } from '@/components/captcha/captcha';
import { inputClass } from '@/components/ui';
import { CAPTCHA_FIELD, TURNSTILE_SITE_KEY } from '@/lib/captcha';
import { useT } from '@/lib/i18n/context';
import { useWaitlist } from '@/lib/waitlist/store';
import { PaperNumber, TORN, tornOff } from './paper';

/** Ab so vielen Pixeln reißt der Zettel beim Ziehen ab. */
const TEAR_AT = 56;
/** Fehlt noch etwas, gibt er nur so weit nach. */
const REFUSE_AT = 16;

type Errors = Partial<Record<'email' | 'city', string>>;

/**
 * Nummernautomat wie an der Käsetheke: Stadt wählen, Adresse eintragen und den Zettel abreißen.
 * Der Zettel ist der Absenden-Knopf, man kann ihn ziehen, anklicken oder mit der Tastatur auslösen.
 */
export function TicketMachine({
  figure,
  onJoined,
  onBack,
}: {
  /** Aussehen der Figur, mit der man sich anstellt. */
  figure: string;
  onJoined: () => void;
  onBack: () => void;
}) {
  const { locale, t, labels } = useT();
  const m = t.start.ticket;
  const { waitlist, known, invitedBy, join } = useWaitlist();
  const [city, setCity] = useState<WaitlistCity | null>(null);
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState<Errors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [printing, setPrinting] = useState(false);
  /** Zählt mit, damit die Sicherheitsprüfung nach jedem Versuch neu läuft. Sie gilt nur einmal. */
  const [tries, setTries] = useState(0);
  const form = useRef<HTMLFormElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const missing = !city ? 'city' : emailSchema.safeParse(email.trim()).success ? null : 'email';

  // Auf dem Handy soll nicht gleich die Tastatur aufgehen, deshalb die Überschrift statt des Felds.
  useEffect(() => title.current?.focus({ preventScroll: true }), []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (printing) return;
    const parsed = joinWaitlistSchema.safeParse({
      email,
      city: city ?? undefined,
      figure,
      locale,
    });
    setMessage(null);
    if (!parsed.success) {
      const found: Errors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (field === 'email' || field === 'city') {
          found[field] ??= translateValidationMessage(issue.message, locale);
        }
      }
      setErrors(found);
      const first = found.city ? 'city' : 'email';
      form.current?.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setErrors({});
    const captcha = String(new FormData(event.currentTarget).get(CAPTCHA_FIELD) ?? '');
    if (TURNSTILE_SITE_KEY && !captcha) {
      setMessage(t.account.errors.captcha);
      return;
    }
    setPrinting(true);
    const result = await join({ ...parsed.data, captcha });
    setTries((count) => count + 1);
    if (result.status === 'joined') {
      // Die Bühne zeigt jetzt den eigenen Platz, der Automat ist schon weg.
      onJoined();
      return;
    }
    setPrinting(false);
    if (result.status === 'failed') setMessage(result.message);
    else setMessage(result.mailSent ? m.alreadySent : m.already);
  }

  return (
    <form
      ref={form}
      noValidate
      onSubmit={(event) => void submit(event)}
      className="relative flex flex-1 flex-col text-ink motion-safe:animate-rise"
    >
      <div className="relative z-10 rounded-2xl rounded-tr-arc-lg bg-block-coral p-5 pb-16 sm:px-7">
        <button
          type="button"
          onClick={onBack}
          className="-ml-1.5 -mt-1.5 inline-flex min-h-9 items-center gap-1.5 rounded-full pl-1.5 pr-3 text-subhead font-semibold hover:bg-ink/10"
        >
          <ArrowLeft aria-hidden className="size-4" />
          {m.back}
        </button>
        <h1
          id="start"
          ref={title}
          tabIndex={-1}
          className="pr-8 text-section outline-none lg:text-[2.5rem]"
        >
          {invitedBy ? m.invited(invitedBy.number) : m.title}
        </h1>

        <fieldset className="mt-4">
          <legend className="mb-1.5 block">
            <FieldLabel id="city" label={m.city} error={errors.city} />
          </legend>
          <div className="grid grid-cols-3 gap-1.5">
            {WAITLIST_CITIES.map((value) => (
              <label
                key={value}
                className="relative grid min-h-12 cursor-pointer place-items-center rounded-input bg-surface-default px-1.5 text-center text-callout font-semibold leading-tight transition-colors has-checked:bg-ink has-checked:text-text-inverse has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink"
              >
                <input
                  type="radio"
                  name="city"
                  value={value}
                  checked={city === value}
                  onChange={() => {
                    setCity(value);
                    setErrors(({ email: open }) => ({ email: open }));
                  }}
                  aria-describedby={errors.city ? 'city-error' : undefined}
                  className="absolute inset-0 cursor-pointer opacity-0"
                />
                {labels.waitlistCity[value]}
              </label>
            ))}
          </div>
        </fieldset>

        <label htmlFor="warteliste-email" className="mb-1.5 mt-4 block">
          <FieldLabel id="email" label={m.email} error={errors.email} />
        </label>
        <input
          id="warteliste-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          placeholder={m.emailPlaceholder}
          value={email}
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={errors.email ? 'email-error' : undefined}
          onChange={(event) => {
            setEmail(event.target.value);
            setErrors(({ city: open }) => ({ city: open }));
            setMessage(null);
          }}
          className={`${inputClass} border-transparent hover:border-transparent focus:border-ink focus:outline-ink/25 aria-invalid:border-ink`}
        />
        <div className="mt-3 empty:hidden">
          <Captcha answer={tries} />
        </div>
      </div>
      <div className="relative z-20 min-h-40 flex-1">
        {/* Die Stange, auf der der Automat steht */}
        <span
          aria-hidden
          className="absolute -bottom-(--pole) left-[calc(1.75rem+4.5rem-0.375rem)] top-0 w-3 bg-ink"
        />
        {/* Schlitz, aus dem der Zettel kommt */}
        <span
          aria-hidden
          className="absolute -top-10 left-5 h-3 w-[10rem] rounded-full bg-ink sm:left-5"
        />
        <PaperTicket
          number={known ? waitlist.status.nextNumber : null}
          missing={missing}
          printing={printing}
          onTear={() => form.current?.requestSubmit()}
        />
        {/* Neben dem Zettel, denn dort schaut man gerade hin. */}
        <div role="alert" className="ml-[12.25rem] sm:max-w-60">
          {message ? (
            <p className="mt-4 flex gap-1.5 rounded-input bg-surface-default py-1 text-footnote font-medium text-text-primary motion-safe:animate-rise">
              <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-status-error-text" />
              {message}
            </p>
          ) : null}
        </div>
        {message ? null : (
          <p className="ml-[12.25rem] pt-4 text-footnote text-text-secondary sm:max-w-60">
            {m.note}{' '}
            <Link
              href="/datenschutz"
              className="underline decoration-current/40 underline-offset-2 hover:decoration-current"
            >
              {t.start.privacy}
            </Link>
          </p>
        )}
      </div>
    </form>
  );
}

/**
 * Beschriftung eines Felds. Fehlt etwas, steht an derselben Stelle, was zu tun ist. So verrutscht
 * nichts, während man gerade am Zettel zieht. Weiß unterlegt, denn Rot auf Koralle liest niemand.
 */
function FieldLabel({ id, label, error }: { id: string; label: string; error?: string }) {
  if (!error)
    return <span className="flex h-6 items-center text-subhead font-semibold">{label}</span>;
  return (
    <span className="flex min-h-6 items-center">
      <span className="sr-only">{label}: </span>
      <span
        id={`${id}-error`}
        className="inline-flex min-h-6 items-center gap-1.5 rounded-md bg-surface-default px-2 text-footnote font-semibold leading-tight text-status-error-text motion-safe:animate-pop max-[24rem]:text-caption max-[24rem]:font-semibold"
      >
        <CircleAlert aria-hidden className="size-3.5 shrink-0" />
        {error}
      </span>
    </span>
  );
}

/**
 * Der Zettel mit der nächsten Nummer. Er sagt selbst, was noch fehlt. Ist alles da, schiebt ihn der
 * Automat ein Stück heraus. Beim Ziehen reißt er ab, sobald man weit genug ist, nicht erst beim
 * Loslassen.
 */
function PaperTicket({
  number,
  missing,
  printing,
  onTear,
}: {
  number: number | null;
  missing: 'city' | 'email' | null;
  /** Abgerissen, die Datenbank antwortet gleich. */
  printing: boolean;
  onTear: () => void;
}) {
  const { t } = useT();
  const m = t.start.ticket;
  const [pull, setPull] = useState<number | null>(null);
  const start = useRef<number | null>(null);
  /** Nach dem Ziehen feuert der Browser noch einen Klick, der darf nicht (noch einmal) absenden. */
  const skipClick = useRef(false);
  const ready = missing === null;

  const letGo = () => {
    start.current = null;
    setPull(null);
  };
  const pointer = {
    onPointerDown(event: PointerEvent<HTMLButtonElement>) {
      skipClick.current = false;
      if (printing || event.button !== 0) return;
      start.current = event.clientY;
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerMove(event: PointerEvent<HTMLButtonElement>) {
      if (start.current === null) return;
      const distance = Math.max(0, event.clientY - start.current);
      if (distance < (ready ? TEAR_AT : REFUSE_AT)) {
        // Papier gibt am Ende etwas schwerer nach. Fehlt noch etwas, hält der Automat es fest.
        setPull(ready ? distance * (1 - distance / (TEAR_AT * 4)) : distance / 3);
        return;
      }
      letGo();
      skipClick.current = true;
      event.currentTarget.releasePointerCapture(event.pointerId);
      // Kurzes Rucken in der Hand, wo es das Gerät kann.
      if (ready) navigator.vibrate?.(14);
      onTear();
    },
    onPointerUp: letGo,
    onPointerCancel: letGo,
  };

  return (
    // Oben abgeschnitten, damit das Papier im Schlitz verschwindet. Unten und seitlich ist Platz.
    <div className="pointer-events-none absolute -top-[2.125rem] left-7 w-36 [clip-path:inset(0_-2rem_-8rem_-2rem)]">
      {/* Was nach dem Abreißen im Automaten bleibt */}
      <span aria-hidden className="absolute inset-x-0 top-0 h-7 bg-accent-solid" style={TORN} />
      <button
        type="submit"
        aria-disabled={printing}
        {...pointer}
        onClick={(event) => {
          // Von der Tastatur ausgelöst ist `detail` 0, das zählt immer.
          if (skipClick.current && event.detail > 0) event.preventDefault();
          skipClick.current = false;
        }}
        className={`pointer-events-auto relative -mt-28 block w-full origin-[50%_70%] touch-none select-none bg-accent-solid px-3 pb-5 pt-[7.75rem] text-center text-ink outline-none focus-visible:underline ${
          ready && !printing ? 'cursor-grab active:cursor-grabbing' : ''
        } ${
          pull === null
            ? 'transition-transform duration-300 ease-[cubic-bezier(0.3,1.5,0.6,1)] motion-reduce:transition-none'
            : ''
        }`}
        style={{
          ...(printing ? tornOff('6.625rem') : TORN),
          transform: printing
            ? 'translateY(3.5rem) rotate(-5deg)'
            : `translateY(calc(${ready ? '0.875rem' : '0rem'} + ${pull ?? 0}px))`,
        }}
      >
        <PaperNumber label={printing ? m.printing : m.number} number={number}>
          <span
            className={`mt-2.5 flex items-center justify-center gap-1.5 text-subhead font-semibold ${
              printing ? 'invisible' : ''
            }`}
          >
            {ready ? (
              <>
                <ArrowDown aria-hidden className="size-4 motion-safe:animate-nudge" />
                {m.tear}
              </>
            ) : (
              <>
                <ArrowUp aria-hidden className="size-4" />
                {m.missing[missing]}
              </>
            )}
          </span>
        </PaperNumber>
      </button>
    </div>
  );
}
