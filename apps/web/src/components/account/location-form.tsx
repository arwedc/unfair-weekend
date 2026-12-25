'use client';

import { useEffect, useRef, type ComponentProps } from 'react';
import { Button, Card, Field, inputClass, Notice } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import type { LocationFormField, LocationFormState, LocationFormValues } from '@/lib/location/form';
import { submitWithoutReset } from '@/lib/submit-form';
import { useFormAction } from '@/lib/use-form-action';

/** Längen wie in `locationSchema`, damit das Feld nichts abschneidet, was erlaubt ist. */
const MAX_LENGTH: Record<LocationFormField, number> = {
  name: 100,
  street: 120,
  postal_code: 5,
  city: 80,
  phone: 40,
  website: 300,
};

export function LocationForm({
  action,
  initialValues,
}: {
  action: (prev: LocationFormState, formData: FormData) => Promise<LocationFormState>;
  initialValues: LocationFormValues;
}) {
  const { t } = useT();
  const m = t.account.location;
  const [state, formAction, pending] = useFormAction(
    action,
    { errors: {}, values: initialValues },
    ({ values }, formError) => ({ errors: {}, values, formError }),
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [state]);

  const field = (
    name: LocationFormField,
    label: string,
    options: { hint?: string; className?: string } & ComponentProps<'input'> = {},
  ) => {
    const { hint, className, ...input } = options;
    const error = state.errors[name];
    return (
      <Field id={name} label={label} hint={hint} error={error} className={className}>
        <input
          // Der Server ergänzt z. B. https://. Ein neuer gespeicherter Wert baut das Feld neu auf.
          key={state.values[name]}
          id={name}
          name={name}
          maxLength={MAX_LENGTH[name]}
          defaultValue={state.values[name]}
          className={inputClass}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${name}-error` : hint ? `${name}-hint` : undefined}
          {...input}
        />
      </Field>
    );
  };

  return (
    <form
      ref={formRef}
      action={formAction}
      onSubmit={(event) => submitWithoutReset(event, formAction)}
      className="max-w-2xl space-y-5"
      noValidate
    >
      <Card className="p-5 sm:p-7">
        <h2 className="text-title3 text-text-primary">{m.addressTitle}</h2>
        <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-3">
          {field('name', m.name, {
            hint: m.nameHint,
            className: 'sm:col-span-3',
            autoComplete: 'organization',
          })}
          {field('street', m.street, {
            className: 'sm:col-span-3',
            autoComplete: 'street-address',
          })}
          {field('postal_code', m.postalCode, {
            inputMode: 'numeric',
            autoComplete: 'postal-code',
          })}
          {field('city', m.city, { className: 'sm:col-span-2', autoComplete: 'address-level2' })}
        </div>
        <p className="mt-5 text-footnote text-text-tertiary">{m.addressNote}</p>
      </Card>

      <Card className="p-5 sm:p-7">
        <h2 className="text-title3 text-text-primary">{m.contactTitle}</h2>
        <div className="mt-5 grid grid-cols-1 gap-5">
          {field('phone', m.phone, { hint: m.phoneHint, type: 'tel', autoComplete: 'tel' })}
          {field('website', m.website, {
            type: 'text',
            inputMode: 'url',
            autoComplete: 'url',
            autoCapitalize: 'none',
            spellCheck: false,
          })}
        </div>
      </Card>

      {state.formError ? <Notice tone="error">{state.formError}</Notice> : null}
      {state.saved ? <Notice tone="success">{m.saved}</Notice> : null}

      <Button type="submit" disabled={pending}>
        {pending ? t.common.saving : t.common.saveChanges}
      </Button>
    </form>
  );
}
