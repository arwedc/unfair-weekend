'use client';

import { ArrowDown, ArrowLeft, CircleAlert } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent, type PointerEvent } from 'react';
import { joinWaitlistSchema, WAITLIST_CITIES, type WaitlistCity } from '@repo/shared';
import { translateValidationMessage } from '@repo/shared/i18n';
import { FieldError, inputClass } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import { useWaitlist } from '@/lib/waitlist/store';
import { PaperNumber, TORN } from './paper';

/** Ab so vielen Pixeln reißt der Zettel beim Ziehen ab. */
const TEAR_AT = 64;
/** Weiter lässt er sich nicht herausziehen. */
const PULL_MAX = 92;
/** So viele Pixel darf ein Tippen verrutschen, ohne als Ziehen zu gelten. */
const TAP_TOLERANCE = 8;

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
  const [errors, setErrors] = useState<Errors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [printing, setPrinting] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const title = useRef<HTMLHeadingElement>(null);

  // Auf dem Handy soll nicht gleich die Tastatur aufgehen, deshalb die Überschrift statt des Felds.
  useEffect(() => title.current?.focus({ preventScroll: true }), []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (printing) return;
    const data = new FormData(event.currentTarget);
    const parsed = joinWaitlistSchema.safeParse({
      email: data.get('email'),
      city: data.get('city') ?? undefined,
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
    setPrinting(true);
    const result = await join(parsed.data);
    if (result.status === 'joined') {
      // Die Bühne zeigt jetzt den eigenen Platz, der Automat ist schon weg.
      onJoined();
      return;
    }
    setPrinting(false);
    setMessage(result.status === 'already' ? m.already : result.message);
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
        <h1 id="start" ref={title} tabIndex={-1} className="pr-10 text-section outline-none">
          {invitedBy ? m.invited(invitedBy.number) : m.title}
        </h1>

        <fieldset className="mt-4">
          <legend className="mb-1.5 text-subhead font-semibold">{m.city}</legend>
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
                    setErrors(({ email }) => ({ email }));
                  }}
                  aria-describedby={errors.city ? 'city-error' : undefined}
                  className="absolute inset-0 cursor-pointer opacity-0"
                />
                {labels.waitlistCity[value]}
              </label>
            ))}
          </div>
          <MachineError id="city" error={errors.city} />
        </fieldset>

        <label htmlFor="warteliste-email" className="mb-1.5 mt-4 block text-subhead font-semibold">
          {m.email}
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
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={errors.email ? 'email-error' : undefined}
          onChange={() => {
            setErrors(({ city: open }) => ({ city: open }));
            setMessage(null);
          }}
          className={`${inputClass} border-transparent hover:border-transparent focus:border-ink focus:outline-ink/25 aria-invalid:border-ink`}
        />
        <MachineError id="email" error={errors.email} />
        {message ? (
          <p
            role="alert"
            className="mt-3 flex items-start gap-2 rounded-input bg-surface-default px-3.5 py-3 text-callout text-text-primary"
          >
            <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-status-error-text" />
            {message}
          </p>
        ) : null}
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
          printing={printing}
          onTear={() => form.current?.requestSubmit()}
        />
        <p className="ml-[12.25rem] pt-4 text-footnote text-text-secondary sm:max-w-60">{m.note}</p>
      </div>
    </form>
  );
}

/** Rot auf Koralle liest niemand, deshalb steht der Fehler auf einem weißen Schild. */
function MachineError({ id, error }: { id: string; error?: string }) {
  return error ? (
    <div className="mt-1.5 w-fit rounded-md bg-surface-default px-2 pb-1.5 pt-px">
      <FieldError id={id} error={error} />
    </div>
  ) : null;
}

/** Der Zettel mit der nächsten Nummer. Hängt aus dem Schlitz und lässt sich nach unten abreißen. */
function PaperTicket({
  number,
  printing,
  onTear,
}: {
  number: number | null;
  printing: boolean;
  onTear: () => void;
}) {
  const { t } = useT();
  const m = t.start.ticket;
  const [pull, setPull] = useState<number | null>(null);
  const start = useRef<number | null>(null);
  /** Nach dem Ziehen feuert der Browser noch einen Klick, der darf nicht (noch einmal) absenden. */
  const skipClick = useRef(false);

  const pointer = {
    onPointerDown(event: PointerEvent<HTMLButtonElement>) {
      skipClick.current = false;
      if (printing || event.button !== 0) return;
      start.current = event.clientY;
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerMove(event: PointerEvent<HTMLButtonElement>) {
      if (start.current === null) return;
      // Papier gibt erst leicht nach und dann immer schwerer.
      const distance = Math.max(0, event.clientY - start.current);
      setPull(PULL_MAX * (1 - Math.exp(-distance / PULL_MAX)));
    },
    onPointerUp(event: PointerEvent<HTMLButtonElement>) {
      if (start.current === null) return;
      const distance = event.clientY - start.current;
      start.current = null;
      setPull(null);
      skipClick.current = Math.abs(distance) > TAP_TOLERANCE;
      if (distance < TEAR_AT) return;
      // Kurzes Rucken in der Hand, wo es das Gerät kann.
      navigator.vibrate?.(14);
      onTear();
    },
    onPointerCancel() {
      start.current = null;
      setPull(null);
    },
  };

  return (
    // Oben abgeschnitten, damit das Papier im Schlitz verschwindet. Unten und seitlich ist Platz.
    <div className="pointer-events-none absolute -top-[2.125rem] left-7 w-36 [clip-path:inset(0_-2rem_-8rem_-2rem)]">
      <button
        type="submit"
        aria-disabled={printing}
        {...pointer}
        onClick={(event) => {
          if (skipClick.current) event.preventDefault();
          skipClick.current = false;
        }}
        className={`pointer-events-auto -mt-28 block w-full origin-top cursor-grab touch-none select-none bg-accent-solid px-3 pb-5 pt-[7.75rem] text-center text-ink outline-none active:cursor-grabbing focus-visible:underline ${
          pull === null ? 'transition-transform duration-300 ease-out' : ''
        }`}
        style={{
          ...TORN,
          transform: printing ? 'translateY(4rem) rotate(-3deg)' : `translateY(${pull ?? 0}px)`,
        }}
      >
        <PaperNumber label={printing ? m.printing : m.number} number={number}>
          <span className="mt-2.5 flex items-center justify-center gap-1.5 text-subhead font-semibold">
            <ArrowDown aria-hidden className="size-4 motion-safe:animate-nudge" />
            {m.tear}
          </span>
        </PaperNumber>
      </button>
    </div>
  );
}
