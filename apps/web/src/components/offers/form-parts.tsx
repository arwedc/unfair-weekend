'use client';

import {
  CalendarClock,
  CalendarDays,
  CalendarRange,
  Check,
  Minus,
  Plus,
  type LucideIcon,
} from 'lucide-react';
import { useState, type ComponentProps, type ReactNode, type Ref } from 'react';
import { OFFER_CATEGORIES, OFFER_LIMITS, OFFER_TYPES, type Enums } from '@repo/shared';
import {
  discountPercent,
  formatDiscount,
  formatPrice,
  maxDealPriceCents,
} from '@repo/shared/utils';
import { Card, Field, FieldError, inputClass } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import { centsToEuroInput, parseEuroToCents } from '@/lib/offers/form';
import { CategoryTile } from './category';

/** Bausteine, die sich das Formular für Angebote und das für Vorlagen teilen. */

export type OfferType = Enums<'offer_type'>;
export type OfferCategory = Enums<'offer_category'>;

/** Verweist ein Feld auf seinen Fehler bzw. Hinweis (`Field` vergibt die IDs). */
export function fieldAria(id: string, error: string | undefined, hasHint = false) {
  if (error) return { 'aria-invalid': true as const, 'aria-describedby': `${id}-error` };
  return hasHint ? { 'aria-describedby': `${id}-hint` } : {};
}

/** Setzt den Fokus auf das erste fehlerhafte Feld. Bei Auswahlgruppen auf deren erste Option. */
export function focusFirstInvalid(root: ParentNode | null | undefined): void {
  const invalid = root?.querySelector<HTMLElement>('[aria-invalid="true"]');
  const target = invalid?.matches('[role="radiogroup"]')
    ? invalid.querySelector<HTMLElement>('input')
    : invalid;
  target?.focus();
}

/** Abschnitt eines Formulars als Karte. */
export function FormSection({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={`abschnitt-${id}`}>
      <Card className="p-5 sm:p-7">
        <h2 id={`abschnitt-${id}`} className="text-title3 text-text-primary">
          {title}
        </h2>
        {description ? (
          <p className="mt-1 text-callout text-text-secondary">{description}</p>
        ) : null}
        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">{children}</div>
      </Card>
    </section>
  );
}

/**
 * Leiste mit den Knöpfen am Ende eines Formulars. Bleibt beim Scrollen sichtbar, auf dem Handy
 * über der Leiste mit den Bereichen.
 */
export function FormActions({ children, notice }: { children: ReactNode; notice?: ReactNode }) {
  return (
    <div className="sticky bottom-(--shell-bottom) z-10 -mx-4 border-t border-border-subtle bg-surface-default px-4 py-3 sm:mx-0 sm:rounded-card sm:border sm:px-5">
      {notice ? <div className="mb-3">{notice}</div> : null}
      <div className="flex items-center justify-between gap-3">{children}</div>
    </div>
  );
}

const optionClass = (selected: boolean, disabled: boolean) =>
  `relative flex rounded-input border transition-colors duration-150 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-border-focus ${
    selected
      ? 'border-accent-strong bg-accent-subtle'
      : 'border-border-strong bg-surface-default hover:border-gray-400'
  } ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`;

const TYPE_ICONS: Record<OfferType, LucideIcon> = {
  einzeltermin: CalendarClock,
  zeitraum: CalendarRange,
};

/** Auswahl Einzeltermin/Zeitraum als zwei Karten (Radio-Feld `type`). */
export function TypePicker({
  value,
  onChange,
  disabled = false,
}: {
  value: OfferType;
  onChange: (type: OfferType) => void;
  disabled?: boolean;
}) {
  const { t, labels } = useT();
  return (
    <fieldset className="sm:col-span-2" disabled={disabled}>
      <legend className="mb-1.5 text-subhead font-semibold text-text-primary">
        {t.offers.form.typeLegend}
      </legend>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {OFFER_TYPES.map((type) => {
          const selected = value === type;
          const Icon = TYPE_ICONS[type];
          return (
            <label key={type} className={`${optionClass(selected, disabled)} gap-3.5 p-4`}>
              <input
                type="radio"
                name="type"
                value={type}
                checked={selected}
                onChange={() => onChange(type)}
                className="sr-only"
              />
              <span
                aria-hidden
                className={`grid size-10 shrink-0 place-items-center rounded-[12px] transition-colors ${
                  selected ? 'bg-accent-solid text-accent-on-solid' : 'bg-background-muted'
                }`}
              >
                <Icon className="size-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-body-strong text-text-primary">
                  {labels.offerType[type]}
                </span>
                <span className="mt-0.5 block text-footnote text-text-secondary">
                  {t.offers.form.typeHints[type]}
                </span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Kategorie als Kacheln mit Icon (Radio-Feld `category`), auf dem Handy gut zu treffen. */
export function CategoryPicker({
  value,
  onChange,
  error,
}: {
  value: string;
  onChange: (category: OfferCategory) => void;
  error?: string;
}) {
  const { t, labels } = useT();
  return (
    <fieldset
      role="radiogroup"
      aria-required
      className="sm:col-span-2"
      {...fieldAria('category', error)}
    >
      <legend className="mb-1.5 text-subhead font-semibold text-text-primary">
        {t.offers.form.category}
      </legend>
      <div className="grid grid-cols-1 gap-2.5 min-[22.5rem]:grid-cols-2 sm:grid-cols-3">
        {OFFER_CATEGORIES.map((category) => {
          const selected = value === category;
          return (
            <label
              key={category}
              className={`${optionClass(selected, false)} min-h-14 items-center gap-2 p-2 sm:gap-2.5 sm:pr-3`}
            >
              <input
                type="radio"
                name="category"
                value={category}
                checked={selected}
                onChange={() => onChange(category)}
                className="sr-only"
              />
              <CategoryTile category={category} className="size-8 rounded-[10px] sm:size-9" />
              <span className="min-w-0 text-subhead font-semibold leading-[1.2] text-text-primary">
                {labels.offerCategory[category]}
              </span>
              {selected ? (
                <Check
                  aria-hidden
                  className="ml-auto size-4 shrink-0 text-accent-strong max-sm:hidden"
                  strokeWidth={3}
                />
              ) : null}
            </label>
          );
        })}
      </div>
      <FieldError id="category" error={error} />
    </fieldset>
  );
}

/**
 * Datum und Uhrzeit. Safari auf dem iPhone macht das Feld sonst breiter als alle anderen und zeigt
 * es leer ganz ohne Hinweis. Deshalb `appearance-none` und nur dort ein Kalender.
 */
export function DateTimeInput(props: ComponentProps<'input'>) {
  return (
    <span className="relative block">
      <input type="datetime-local" {...props} className={`${inputClass} appearance-none`} />
      <CalendarDays
        aria-hidden
        className="pointer-events-none absolute right-3.5 top-1/2 hidden size-5 -translate-y-1/2 text-text-tertiary supports-[-webkit-touch-callout:none]:block"
      />
    </span>
  );
}

/** Preise als Text („39,00“) und ausgerechnet. Der Server prüft beim Speichern noch einmal. */
export function usePrices(initial: { original_price?: string; deal_price?: string }) {
  const [original, setOriginal] = useState(initial.original_price ?? '');
  const [deal, setDeal] = useState(initial.deal_price ?? '');
  const originalCents = parseEuroToCents(original);
  const dealCents = parseEuroToCents(deal);
  const discount =
    originalCents && dealCents !== null && dealCents < originalCents
      ? discountPercent(originalCents, dealCents)
      : null;
  return { original, setOriginal, deal, setDeal, originalCents, dealCents, discount };
}

function EuroInput(props: ComponentProps<'input'>) {
  return (
    <span className="relative block">
      <input inputMode="decimal" autoComplete="off" {...props} className={`${inputClass} pr-9`} />
      <span
        aria-hidden
        className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-body text-text-tertiary"
      >
        €
      </span>
    </span>
  );
}

/** Rabatte zum Antippen, zusätzlich zum Mindestrabatt. */
const DISCOUNT_SUGGESTIONS = [30, 40, 50];

/** Originalpreis und Deal-Preis, dazu Rabatte zum Antippen und die Ersparnis im Klartext. */
export function PriceFields({
  prices,
  errors,
  minDiscountPercent,
  locked = false,
  onPick,
}: {
  prices: ReturnType<typeof usePrices>;
  errors: { original_price?: string; deal_price?: string };
  minDiscountPercent: number;
  locked?: boolean;
  /** Ein Knopf hat den Wert des Felds gesetzt. Beim Tippen meldet sich das Feld selbst. */
  onPick: (field: 'deal_price') => void;
}) {
  const { locale, t } = useT();
  const f = t.offers.form;
  const { originalCents, dealCents, discount } = prices;
  const tooLow = discount !== null && discount < minDiscountPercent;
  const euro = (cents: number) => formatPrice(cents, { locale, omitZeroCents: true });
  const suggestions = [
    minDiscountPercent,
    ...DISCOUNT_SUGGESTIONS.filter((percent) => percent > minDiscountPercent),
  ];

  return (
    <>
      <Field id="original_price" label={f.originalPrice} error={errors.original_price}>
        <EuroInput
          id="original_price"
          name="original_price"
          placeholder={f.pricePlaceholderOriginal}
          value={prices.original}
          onChange={(e) => prices.setOriginal(e.target.value)}
          disabled={locked}
          {...fieldAria('original_price', errors.original_price)}
        />
      </Field>
      <Field
        id="deal_price"
        label={f.dealPrice}
        hint={
          locked ? undefined : tooLow ? (
            <span className="text-status-error-text">
              {f.discountLabel(formatDiscount(discount, locale))}
              {f.discountMin(minDiscountPercent)}
            </span>
          ) : originalCents ? (
            f.discountMax(euro(maxDealPriceCents(originalCents, minDiscountPercent)))
          ) : (
            f.discountMinOnly(minDiscountPercent)
          )
        }
        error={errors.deal_price}
      >
        <EuroInput
          id="deal_price"
          name="deal_price"
          placeholder={f.pricePlaceholderDeal}
          value={prices.deal}
          onChange={(e) => prices.setDeal(e.target.value)}
          disabled={locked}
          {...fieldAria('deal_price', errors.deal_price, !locked)}
        />
      </Field>
      {locked || !originalCents ? null : (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 sm:col-span-2">
          <div role="group" aria-label={f.suggestions} className="flex flex-wrap gap-2">
            {suggestions.map((percent) => {
              const cents = maxDealPriceCents(originalCents, percent);
              const active = dealCents === cents;
              return (
                <button
                  key={percent}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    prices.setDeal(centsToEuroInput(cents));
                    onPick('deal_price');
                  }}
                  className={`min-h-10 rounded-full border px-4 text-subhead font-semibold transition-colors ${
                    active
                      ? 'border-accent-solid bg-accent-solid text-accent-on-solid'
                      : 'border-border-strong bg-surface-default text-text-secondary hover:border-gray-400 hover:text-text-primary'
                  }`}
                >
                  {formatDiscount(percent, locale)}
                </button>
              );
            })}
          </div>
          {discount !== null && !tooLow && dealCents !== null ? (
            <p className="text-callout text-text-secondary">
              {f.savings(euro(originalCents), euro(dealCents), euro(originalCents - dealCents))}
            </p>
          ) : null}
        </div>
      )}
    </>
  );
}

/** Zahl mit Minus und Plus daneben. Eintippen geht weiterhin. */
function Stepper({
  id,
  label,
  defaultValue,
  min,
  max,
  onPick,
  ...aria
}: {
  id: string;
  label: string;
  defaultValue: string;
  min: number;
  max: number;
  onPick: () => void;
  'aria-invalid'?: true;
  'aria-describedby'?: string;
}) {
  const { t } = useT();
  const [value, setValue] = useState(defaultValue);
  const number = /^\d+$/.test(value) ? Number(value) : min;
  const change = (by: number) => {
    setValue(String(Math.min(max, Math.max(min, number + by))));
    onPick();
  };
  const buttonClass =
    'grid w-12 shrink-0 place-items-center border border-border-strong bg-surface-default text-text-primary transition-colors hover:bg-background-muted disabled:cursor-not-allowed disabled:bg-surface-default disabled:text-text-disabled';
  return (
    <div className="flex">
      <button
        type="button"
        aria-label={t.offers.form.less(label)}
        onClick={() => change(-1)}
        disabled={number <= min}
        className={`${buttonClass} rounded-l-input border-r-0`}
      >
        <Minus aria-hidden className="size-4" />
      </button>
      <input
        id={id}
        name={id}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className={`${inputClass} rounded-none text-center font-semibold [appearance:textfield] focus:relative [&::-webkit-inner-spin-button]:appearance-none`}
        {...aria}
      />
      <button
        type="button"
        aria-label={t.offers.form.more(label)}
        onClick={() => change(1)}
        disabled={number >= max}
        className={`${buttonClass} rounded-r-input border-l-0`}
      >
        <Plus aria-hidden className="size-4" />
      </button>
    </div>
  );
}

/** Plätze insgesamt und je Person. */
export function SeatsFields({
  values,
  errors,
  seatsTaken = 0,
  onPick,
}: {
  values: { capacity?: string; max_per_user?: string };
  errors: { capacity?: string; max_per_user?: string };
  /** Vergebene Plätze, das Kontingent kann nicht darunter sinken. */
  seatsTaken?: number;
  /** Minus oder Plus hat den Wert des Felds geändert, siehe `PriceFields`. */
  onPick: (field: 'capacity' | 'max_per_user') => void;
}) {
  const { t } = useT();
  const f = t.offers.form;
  return (
    <>
      <Field
        id="capacity"
        label={f.capacity}
        hint={seatsTaken > 0 ? f.capacityTaken(seatsTaken) : f.capacityHint}
        error={errors.capacity}
      >
        <Stepper
          id="capacity"
          label={f.capacity}
          defaultValue={values.capacity ?? '10'}
          min={Math.max(1, seatsTaken)}
          max={OFFER_LIMITS.capacityMax}
          onPick={() => onPick('capacity')}
          {...fieldAria('capacity', errors.capacity, true)}
        />
      </Field>
      <Field
        id="max_per_user"
        label={f.maxPerUser}
        hint={f.maxPerUserHint}
        error={errors.max_per_user}
      >
        <Stepper
          id="max_per_user"
          label={f.maxPerUser}
          defaultValue={values.max_per_user ?? '2'}
          min={1}
          max={OFFER_LIMITS.maxPerUserMax}
          onPick={() => onPick('max_per_user')}
          {...fieldAria('max_per_user', errors.max_per_user, true)}
        />
      </Field>
    </>
  );
}

/** Titel und Beschreibung mit Zähler. Der Titel wird für die Vorschau nach oben gemeldet. */
export function TextFields({
  title,
  onTitleChange,
  titleHint,
  description,
  errors,
  titleRef,
}: {
  title: string;
  onTitleChange: (title: string) => void;
  titleHint: string;
  description: string;
  errors: { title?: string; description?: string };
  titleRef?: Ref<HTMLInputElement>;
}) {
  const { t } = useT();
  const f = t.offers.form;
  const [length, setLength] = useState(description.length);
  return (
    <>
      <Field
        id="title"
        label={f.title}
        hint={titleHint}
        error={errors.title}
        counter={`${title.length}/${OFFER_LIMITS.titleMax}`}
        className="sm:col-span-2"
      >
        <input
          ref={titleRef}
          id="title"
          name="title"
          maxLength={OFFER_LIMITS.titleMax}
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          className={inputClass}
          {...fieldAria('title', errors.title, true)}
        />
      </Field>
      <Field
        id="description"
        label={f.description}
        hint={f.descriptionHint}
        error={errors.description}
        counter={`${length}/${OFFER_LIMITS.descriptionMax}`}
        className="sm:col-span-2"
      >
        <textarea
          id="description"
          name="description"
          rows={5}
          maxLength={OFFER_LIMITS.descriptionMax}
          defaultValue={description}
          onChange={(e) => setLength(e.target.value.length)}
          className={`${inputClass} field-sizing-content min-h-32`}
          {...fieldAria('description', errors.description, true)}
        />
      </Field>
    </>
  );
}
