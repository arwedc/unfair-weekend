import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ChevronDown,
  CircleAlert,
  CircleCheck,
  Info,
  type LucideIcon,
} from 'lucide-react';
import Link from 'next/link';
import { Children, type ComponentProps, type ReactNode } from 'react';
import { Figure } from '@/components/figures/figure';
import type { FigureData } from '@/components/figures/figures.generated';

/** Kleine Bausteine mit den semantischen Tokens aus @repo/shared (über Tailwind-Theme). */

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'dangerSecondary';
type ButtonSize = 'sm' | 'md' | 'lg';

const buttonBase =
  'btn transition-[background-color,border-color,color,transform] duration-150 motion-safe:active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-border-focus disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100';

const buttonVariants: Record<ButtonVariant, string> = {
  primary: 'bg-accent-solid text-accent-on-solid hover:bg-accent-solid-pressed',
  secondary:
    'border border-border-strong bg-surface-default text-text-primary hover:border-sand-400 hover:bg-background-muted',
  ghost: 'text-text-secondary hover:bg-background-muted hover:text-text-primary',
  danger: 'bg-status-error-solid text-status-error-on-solid hover:bg-status-error-on-subtle',
  dangerSecondary:
    'border border-border-strong bg-surface-default text-status-error-text hover:border-status-error-text hover:bg-status-error-subtle',
};

const buttonSizes: Record<ButtonSize, string> = { sm: 'btn-sm', md: '', lg: 'btn-lg' };

export function buttonClass(
  variant: ButtonVariant = 'primary',
  extra = '',
  size: ButtonSize = 'md',
): string {
  return `${buttonBase} ${buttonSizes[size]} ${buttonVariants[variant]} ${extra}`;
}

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  ...props
}: ComponentProps<'button'> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <button className={buttonClass(variant, className, size)} {...props} />;
}

export const inputClass =
  'block min-h-12 w-full rounded-input border border-border-strong bg-surface-default px-3.5 py-2.5 text-body text-text-primary transition-colors placeholder:text-text-tertiary hover:border-sand-400 focus:border-border-focus focus:outline-3 focus:outline-offset-0 focus:outline-border-focus/25 disabled:cursor-not-allowed disabled:bg-background-muted disabled:text-text-tertiary aria-invalid:border-status-error-solid aria-invalid:focus:outline-status-error-solid/20';

/** Fehler unter einem Feld. Das Feld verweist mit `aria-describedby="<id>-error"` darauf. */
export function FieldError({ id, error }: { id: string; error?: string }) {
  if (!error) return null;
  return (
    <p
      id={`${id}-error`}
      className="mt-1.5 flex items-start gap-1.5 text-footnote text-status-error-text"
    >
      <CircleAlert aria-hidden className="mt-px size-4 shrink-0" />
      {error}
    </p>
  );
}

/** Feld mit Beschriftung, darunter ein Hinweis oder der Fehler. */
export function Field({
  id,
  label,
  optional,
  hint,
  error,
  counter,
  children,
  className = '',
}: {
  id: string;
  label: ReactNode;
  /** Zusatz hinter der Beschriftung, z. B. „(optional)“. */
  optional?: string;
  hint?: ReactNode;
  error?: string;
  /** Zeichenzähler rechts unter dem Feld, z. B. „12/80“. */
  counter?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-subhead font-semibold text-text-primary">
        {label}
        {optional ? <span className="font-normal text-text-tertiary"> {optional}</span> : null}
      </label>
      {children}
      {error || hint || counter ? (
        <div className="flex items-start justify-between gap-4">
          {error ? (
            <FieldError id={id} error={error} />
          ) : hint ? (
            <p id={`${id}-hint`} className="mt-1.5 min-w-0 text-footnote text-text-tertiary">
              {hint}
            </p>
          ) : (
            <span />
          )}
          {counter ? (
            <span aria-hidden className="mt-1.5 text-footnote tabular-nums text-text-tertiary">
              {counter}
            </span>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

/** Auswahlfeld im Stil der Eingabefelder. Bleibt ein echtes `<select>` (Handy, Tastatur). */
export function Select({
  className = '',
  wrapperClassName = '',
  ...props
}: ComponentProps<'select'> & { wrapperClassName?: string }) {
  return (
    <span className={`relative block ${wrapperClassName}`}>
      <select className={`${inputClass} appearance-none truncate pr-9 ${className}`} {...props} />
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-text-tertiary"
      />
    </span>
  );
}

/** Schalter für an und aus. Bleibt ein echtes Kontrollkästchen und geht mit dem Formular mit. */
export function Switch({ className = '', ...props }: ComponentProps<'input'>) {
  return (
    <span className={`relative inline-block h-8 w-14 shrink-0 ${className}`}>
      <input
        type="checkbox"
        role="switch"
        className="peer absolute inset-0 z-10 m-0 size-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
        {...props}
      />
      <span
        aria-hidden
        className="absolute inset-0 rounded-full bg-sand-500 transition-colors peer-checked:bg-accent-solid peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-border-focus peer-disabled:opacity-60"
      />
      <span
        aria-hidden
        className="absolute left-1 top-1 grid size-6 place-items-center rounded-full bg-surface-default text-accent-on-subtle transition-transform *:opacity-0 peer-checked:translate-x-6 peer-checked:*:opacity-100 motion-reduce:transition-none"
      >
        <Check className="size-4" strokeWidth={3} />
      </span>
    </span>
  );
}

export function Card({ className = '', ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={`rounded-card border border-border-subtle bg-surface-raised ${className}`}
      {...props}
    />
  );
}

/** Kopf einer Seite: Titel, ein Satz dazu und die wichtigste Aktion. */
export function PageHeader({
  title,
  intro,
  back,
  children,
}: {
  title: ReactNode;
  intro?: ReactNode;
  /** Link zur übergeordneten Seite, meist `<BackLink>`. */
  back?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="mb-6 sm:mb-8">
      {back ? <div className="mb-3">{back}</div> : null}
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="min-w-0 max-w-2xl flex-1 basis-80">
          <h1 className="text-title2 text-text-primary sm:text-title1">{title}</h1>
          {intro ? <p className="mt-1.5 text-callout text-text-secondary">{intro}</p> : null}
        </div>
        {children ? <div className="flex flex-wrap items-center gap-2">{children}</div> : null}
      </div>
    </header>
  );
}

/** „← Angebote“: Link zur Seite darüber. */
export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="group -ml-1.5 inline-flex min-h-9 items-center gap-1.5 rounded-full py-1 pl-1.5 pr-3 text-subhead font-semibold text-text-secondary transition-colors hover:text-text-primary print:hidden"
    >
      <ArrowLeft
        aria-hidden
        className="size-4 transition-transform motion-safe:group-hover:-translate-x-0.5"
      />
      {children}
    </Link>
  );
}

export type Tone = 'neutral' | 'accent' | 'success' | 'warning' | 'error';

const toneClass: Record<Tone, string> = {
  neutral: 'bg-background-muted text-text-secondary',
  accent: 'bg-accent-subtle text-accent-on-subtle',
  success: 'bg-status-success-subtle text-status-success-on-subtle',
  warning: 'bg-status-warning-subtle text-status-warning-on-subtle',
  error: 'bg-status-error-subtle text-status-error-on-subtle',
};

const toneIcon: Record<Tone, LucideIcon> = {
  neutral: Info,
  accent: Info,
  success: CircleCheck,
  warning: AlertTriangle,
  error: CircleAlert,
};

/** Hinweis über oder in einem Bereich. Fehler werden Screenreadern sofort vorgelesen. */
export function Notice({
  tone = 'accent',
  title,
  action,
  className = '',
  children,
  role = tone === 'error' ? 'alert' : tone === 'success' ? 'status' : undefined,
}: {
  tone?: Tone;
  title?: ReactNode;
  action?: ReactNode;
  className?: string;
  children?: ReactNode;
  role?: 'alert' | 'status';
}) {
  const Icon = toneIcon[tone];
  return (
    <div
      role={role}
      className={`flex flex-wrap items-center gap-x-4 gap-y-3 rounded-input px-4 py-3 text-callout ${toneClass[tone]} ${className}`}
    >
      <div className="flex min-w-0 flex-1 basis-64 items-start gap-3">
        <Icon aria-hidden className="mt-0.5 size-[18px] shrink-0" />
        <div className="min-w-0">
          {title ? <p className="font-semibold">{title}</p> : null}
          {children}
        </div>
      </div>
      {action}
    </div>
  );
}

/**
 * Kurze Angaben in einer Zeile mit Punkten dazwischen, z. B. „2 Plätze · bezahlt“. Bricht die Zeile
 * um, steht nie ein Punkt am Rand: Der erste jeder Zeile liegt außerhalb des sichtbaren Bereichs.
 */
export function DotList({ className = '', children }: { className?: string; children: ReactNode }) {
  return (
    <span className={`block overflow-hidden ${className}`}>
      <span className="-ml-3 flex flex-wrap items-center">
        {Children.toArray(children).map((child, index) => (
          <span
            key={index}
            className="relative min-w-0 pl-3 before:absolute before:left-1 before:content-['·']"
          >
            {child}
          </span>
        ))}
      </span>
    </span>
  );
}

/** Kleines Schild für einen Status. */
export function Badge({
  tone = 'neutral',
  icon: Icon,
  className = '',
  children,
}: {
  tone?: Tone;
  icon?: LucideIcon;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-badge px-2 py-1 text-caption font-semibold ${toneClass[tone]} ${className}`}
    >
      {Icon ? <Icon aria-hidden className="size-3.5 shrink-0" /> : null}
      {children}
    </span>
  );
}

/**
 * Leerer Bereich: sagt, was hier stehen wird, und bietet den nächsten Schritt an. Eine Figur erzählt
 * den Zustand (z. B. „ausguck“: nichts gefunden), sonst steht das Icon auf einer kleinen Fläche mit
 * Bogen.
 */
export function EmptyState({
  icon: Icon,
  figure,
  title,
  children,
  action,
  className = '',
}: {
  icon?: LucideIcon;
  figure?: FigureData;
  title: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <Card className={`px-6 py-12 text-center ${className}`}>
      {figure ? (
        <Figure figure={figure} plane scale={0.64} className="mx-auto mb-7 mt-3" />
      ) : Icon ? (
        <span
          aria-hidden
          className="mx-auto mb-5 grid h-16 w-[4.5rem] place-items-center rounded-lg rounded-tr-arc-sm bg-accent-solid"
        >
          <Icon className="size-7 text-accent-on-solid" strokeWidth={2} />
        </span>
      ) : null}
      <p className="text-title3 text-text-primary">{title}</p>
      {children ? (
        <div className="mx-auto mt-1.5 max-w-md text-balance text-callout text-text-secondary">
          {children}
        </div>
      ) : null}
      {action ? <div className="mt-6 flex flex-wrap justify-center gap-3">{action}</div> : null}
    </Card>
  );
}

/** Füllstand, z. B. vergebene Plätze. Die Zahl steht immer als Text daneben. */
export function Meter({
  value,
  max,
  label,
  className = '',
}: {
  value: number;
  max: number;
  /** Vollständiger Satz für Screenreader, z. B. „8 von 12 Plätzen vergeben“. */
  label: string;
  className?: string;
}) {
  const percent = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <span
      role="img"
      aria-label={label}
      className={`block h-2 overflow-hidden rounded-full bg-gold-100 print:hidden ${className}`}
    >
      <span
        className="block h-full rounded-full bg-gold-400"
        style={{ width: `${value > 0 ? Math.max(percent, 4) : 0}%` }}
      />
    </span>
  );
}

/** Kennzahl: Name, Wert und höchstens eine kurze Zeile dazu. */
export function StatTile({
  label,
  value,
  detail,
  icon: Icon,
  children,
  className = '',
}: {
  label: ReactNode;
  value: ReactNode;
  detail?: ReactNode;
  icon?: LucideIcon;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <Card className={`flex flex-col p-4 sm:p-5 ${className}`}>
      <div className="flex items-center gap-2 text-subhead text-text-secondary">
        {Icon ? <Icon aria-hidden className="size-4 shrink-0 text-text-tertiary" /> : null}
        {label}
      </div>
      <div className="mt-2 text-title1 text-text-primary">{value}</div>
      {detail ? <div className="mt-0.5 text-footnote text-text-tertiary">{detail}</div> : null}
      {children}
    </Card>
  );
}

/** Platzhalter beim Laden. `data-loading` hilft Tests zu erkennen, wann eine Seite fertig ist. */
export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <span
      aria-hidden
      data-loading
      className={`block rounded-input bg-sand-100 motion-safe:animate-pulse ${className}`}
    />
  );
}

/** Umschließt Platzhalter und sagt Screenreadern, dass geladen wird. */
export function Loading({
  label,
  className = '',
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div role="status" className={className}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

/** Ladekreis für Buttons. */
export function Spinner({ className = '' }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={`inline-block size-4 shrink-0 animate-spin rounded-full border-2 border-current border-r-transparent ${className}`}
    />
  );
}
