'use client';

import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { VenuePreview } from '@/components/company/venue-preview';
import { SplitLayout } from '@/components/public/split-layout';
import { Button, Field, inputClass, Notice, Spinner } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import { submitWithoutReset } from '@/lib/submit-form';
import { useEarlyInput } from '@/lib/use-early-input';
import { useFieldErrors } from '@/lib/use-field-errors';
import { useFormAction } from '@/lib/use-form-action';
import { registerCompanyAction, type RegistrationField } from './actions';

/** Längen wie in `registerCompanySchema`, damit das Feld nichts abschneidet, was erlaubt ist. */
const MAX_LENGTH: Record<RegistrationField, number> = {
  company_name: 100,
  company_description: 2000,
  location_name: 100,
  street: 120,
  postal_code: 5,
  city: 80,
  phone: 40,
  website: 300,
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-border-subtle pt-7">
      <h2 className="mb-4 text-title3 text-text-primary">{title}</h2>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3 sm:gap-x-4">{children}</div>
    </section>
  );
}

/**
 * Zweiter Schritt der Registrierung. Rechts entsteht beim Tippen die Seite, die Gäste später in
 * der App sehen, deshalb liegt der Rahmen hier und nicht in `page.tsx`.
 */
export function RegistrationForm({ intro, actions }: { intro: ReactNode; actions: ReactNode }) {
  const { t } = useT();
  const m = t.onboarding.registration;
  const [state, action, pending] = useFormAction(
    registerCompanyAction,
    { errors: {} },
    (state, formError) => ({ ...state, errors: {}, formError }),
  );
  const formRef = useRef<HTMLFormElement>(null);
  useEarlyInput(formRef);
  const { errors, stale, onChange } = useFieldErrors(state);
  const [company, setCompany] = useState('');
  /** `null`: noch nicht selbst geändert. Dann gilt der Name des Unternehmens auch hier. */
  const [location, setLocation] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [city, setCity] = useState('');
  const [hasWebsite, setHasWebsite] = useState(false);

  useEffect(() => {
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [state]);

  const field = (
    name: RegistrationField,
    label: string,
    { hint, className, optional, ...input }: FieldOptions = {},
  ) => {
    const error = errors[name];
    return (
      <Field
        id={name}
        label={label}
        hint={hint}
        error={error}
        className={className}
        optional={optional ? t.common.optional : undefined}
      >
        <input
          id={name}
          name={name}
          required={!optional}
          maxLength={MAX_LENGTH[name]}
          className={inputClass}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${name}-error` : hint ? `${name}-hint` : undefined}
          {...input}
        />
      </Field>
    );
  };

  return (
    <SplitLayout
      wide
      homeLabel={t.shell.toHome}
      actions={actions}
      aside={
        <div className="grid size-full place-items-center overflow-y-auto p-10">
          <span
            aria-hidden
            className="absolute -right-24 -top-16 size-80 rotate-12 rounded-[64px] bg-gold-300"
          />
          <span
            aria-hidden
            className="absolute -bottom-32 -left-24 size-80 -rotate-12 rounded-[64px] bg-gold-300"
          />
          <div className="relative w-full max-w-[21rem]">
            <VenuePreview
              onGold
              name={company}
              description={description}
              logoPath=""
              images={[]}
              location={{
                name: location ?? company,
                city: city.trim() || 'Münster',
                hasPhone: true,
                hasWebsite,
                rating: null,
              }}
            />
          </div>
        </div>
      }
    >
      {intro}
      <form
        ref={formRef}
        action={action}
        onSubmit={(event) => submitWithoutReset(event, action)}
        onChange={onChange}
        className="space-y-7"
      >
        {state.formError && !stale ? <Notice tone="error">{state.formError}</Notice> : null}

        <Section title={m.companyTitle}>
          {field('company_name', m.companyName, {
            className: 'sm:col-span-3',
            placeholder: m.companyNamePlaceholder,
            autoComplete: 'organization',
            value: company,
            onChange: (event) => setCompany(event.target.value),
          })}
          <Field
            id="company_description"
            label={m.description}
            optional={t.common.optional}
            hint={m.descriptionHint}
            error={errors.company_description}
            className="sm:col-span-3"
          >
            <textarea
              id="company_description"
              name="company_description"
              maxLength={MAX_LENGTH.company_description}
              rows={3}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              className={inputClass}
              aria-describedby="company_description-hint"
            />
          </Field>
        </Section>

        <Section title={m.locationTitle}>
          {field('location_name', m.locationName, {
            className: 'sm:col-span-3',
            hint: m.locationNameHint,
            autoComplete: 'off',
            value: location ?? company,
            onChange: (event) => setLocation(event.target.value),
          })}
          {field('street', m.street, {
            className: 'sm:col-span-3',
            autoComplete: 'street-address',
          })}
          {field('postal_code', m.postalCode, {
            inputMode: 'numeric',
            autoComplete: 'postal-code',
          })}
          {field('city', m.city, {
            className: 'sm:col-span-2',
            autoComplete: 'address-level2',
            value: city,
            onChange: (event) => setCity(event.target.value),
          })}
        </Section>

        <Section title={m.contactTitle}>
          {field('phone', m.phone, {
            className: 'sm:col-span-3',
            hint: m.phoneHint,
            type: 'tel',
            autoComplete: 'tel',
          })}
          {field('website', m.website, {
            className: 'sm:col-span-3',
            optional: true,
            type: 'text',
            inputMode: 'url',
            autoComplete: 'url',
            autoCapitalize: 'none',
            spellCheck: false,
            onChange: (event) => setHasWebsite(event.target.value.trim() !== ''),
          })}
        </Section>

        <div className="border-t border-border-subtle pt-7">
          <p className="mb-4 text-callout text-text-secondary">{m.after}</p>
          <Button type="submit" size="lg" disabled={pending} className="w-full">
            {pending ? <Spinner /> : null}
            {pending ? m.submitting : m.submit}
          </Button>
        </div>
      </form>
    </SplitLayout>
  );
}

interface FieldOptions extends ComponentProps<'input'> {
  hint?: string;
  optional?: boolean;
}
