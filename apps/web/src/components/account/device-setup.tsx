'use client';

import { useEffect, useRef, useState } from 'react';
import { setupDeviceAction, type SetupState } from '@/app/zweiter-faktor/actions';
import { Button, Field, inputClass, Notice, Spinner } from '@/components/ui';
import { DEVICE_NAME_MAX } from '@/lib/account/second-factor';
import { useT } from '@/lib/i18n/context';
import { NEXT_PARAM } from '@/lib/safe-redirect';
import { submitWithoutReset } from '@/lib/submit-form';
import { useFormAction } from '@/lib/use-form-action';
import { FactorCodeField } from './factor-code-field';

/** Ein Gerät mit Authenticator-App einrichten: benennen, scannen, mit einem Code bestätigen. */
export function DeviceSetup({
  next,
  first,
}: {
  /** Seite, auf die es danach geht. Ohne bleibt man hier und sieht die Bestätigung. */
  next?: string;
  /** Das erste Gerät? Dann steht das Formular gleich offen und mit einem Namen da. */
  first: boolean;
}) {
  const { t } = useT();
  const m = t.account.factor;
  const [state, action, pending] = useFormAction<SetupState>(
    setupDeviceAction,
    { step: 'name', name: first ? m.nameDefault : '' },
    (previous, error) => ({ ...previous, error }),
  );
  const { step, device, error } = state;
  const [open, setOpen] = useState(first);
  const formRef = useRef<HTMLFormElement>(null);
  const initial = useRef(state);

  // Nach jeder Antwort dorthin springen, wo es weitergeht.
  useEffect(() => {
    if (state !== initial.current)
      formRef.current?.querySelector<HTMLElement>('input:not([type=hidden])')?.focus();
  }, [state]);

  if (!open) {
    return (
      <Button type="button" variant="secondary" onClick={() => setOpen(true)}>
        {m.another}
      </Button>
    );
  }

  return (
    <form
      key={step}
      ref={formRef}
      action={action}
      onSubmit={(event) => submitWithoutReset(event, action)}
      className="space-y-5"
      noValidate
    >
      {next ? <input type="hidden" name={NEXT_PARAM} value={next} /> : null}

      {step === 'scan' && device ? (
        <>
          <ol className="list-decimal space-y-1.5 pl-5 text-callout text-text-secondary">
            {m.steps.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ol>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-4 rounded-input bg-background-muted p-4 sm:p-5">
            {/* Kommt als fertiges Bild von Supabase. Der helle Rand gehört dazu, sonst liest ihn keine Kamera. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={device.qr}
              alt={m.qrAlt}
              width={176}
              height={176}
              className="size-44 rounded-input bg-surface-default p-2"
            />
            <div className="min-w-0 flex-1 basis-56 text-callout text-text-secondary">
              <p>{m.noCamera}</p>
              <code className="mt-1.5 block select-all break-all text-body-strong text-text-primary">
                {device.secret}
              </code>
              <a
                href={device.uri}
                className="mt-1 inline-flex min-h-9 items-center text-subhead font-semibold text-text-link hover:underline lg:hidden"
              >
                {m.openApp}
              </a>
            </div>
          </div>
          <FactorCodeField error={error} />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" name="schritt" value="bestaetigen" disabled={pending}>
              {pending ? <Spinner /> : null}
              {m.finish}
            </Button>
            <Button
              type="submit"
              name="schritt"
              value="abbrechen"
              variant="ghost"
              disabled={pending}
            >
              {t.common.cancel}
            </Button>
          </div>
        </>
      ) : step === 'done' ? (
        <>
          <Notice tone="success" title={m.doneTitle}>
            {m.doneText}
          </Notice>
          <Button
            type="submit"
            name="schritt"
            value="weiteres"
            variant="secondary"
            disabled={pending}
          >
            {m.another}
          </Button>
        </>
      ) : (
        <>
          <Field id="name" label={m.name} hint={m.nameHint} error={error}>
            <input
              id="name"
              name="name"
              type="text"
              autoComplete="off"
              maxLength={DEVICE_NAME_MAX}
              defaultValue={state.name}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? 'name-error' : 'name-hint'}
              className={`${inputClass} max-w-sm`}
            />
          </Field>
          <Button type="submit" name="schritt" value="anlegen" disabled={pending}>
            {pending ? <Spinner /> : null}
            {m.start}
          </Button>
        </>
      )}
    </form>
  );
}
