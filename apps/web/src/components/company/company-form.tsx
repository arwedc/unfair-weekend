'use client';

import { useRef } from 'react';
import { LogoPicker } from '@/components/company/logo-picker';
import { fieldAria } from '@/components/offers/form-parts';
import { Button, Card, Field, inputClass, Notice, Spinner } from '@/components/ui';
import type { CompanyFormState, CompanyFormValues } from '@/lib/company/form';
import { useT } from '@/lib/i18n/context';
import { useEarlyInput } from '@/lib/use-early-input';
import { useFieldErrors } from '@/lib/use-field-errors';
import { useFormAction } from '@/lib/use-form-action';

const NAME_MAX = 100;
const DESCRIPTION_MAX = 2000;

export type CompanyDraft = Required<CompanyFormValues>;

/**
 * Name, Logo und Beschreibung. Der Entwurf liegt in `ProfileEditor`, damit die Vorschau jede
 * Änderung sofort zeigt.
 */
export function CompanyForm({
  action,
  companyId,
  saved,
  draft,
  onDraftChange,
}: {
  action: (prev: CompanyFormState, formData: FormData) => Promise<CompanyFormState>;
  companyId: string;
  /** Stand in der Datenbank. Kommt nach dem Speichern frisch vom Server. */
  saved: CompanyDraft;
  draft: CompanyDraft;
  onDraftChange: (changes: Partial<CompanyDraft>) => void;
}) {
  const { t } = useT();
  const m = t.profile.company;
  const [state, formAction, pending] = useFormAction(
    action,
    { errors: {} },
    ({ values }, formError) => ({ errors: {}, values, formError }),
  );
  const { errors, stale, onChange } = useFieldErrors(state);
  const formRef = useRef<HTMLFormElement>(null);
  useEarlyInput(formRef);
  const changed =
    draft.name.trim() !== saved.name.trim() ||
    draft.description.trim() !== saved.description.trim() ||
    draft.logo_path !== saved.logo_path;

  return (
    <Card id="unternehmen" className="scroll-mt-6">
      <form ref={formRef} action={formAction} onChange={onChange} noValidate>
        <div className="space-y-6 p-5 sm:p-7">
          <div>
            <h2 className="text-title3 text-text-primary">{m.title}</h2>
            <p className="mt-1 text-callout text-text-secondary">{m.intro}</p>
          </div>
          <LogoPicker
            companyId={companyId}
            companyName={draft.name}
            path={draft.logo_path}
            onPathChange={(logo_path) => onDraftChange({ logo_path })}
            savedPath={saved.logo_path}
            error={errors.logo_path}
          />
          <Field id="name" label={m.name} hint={m.nameHint} error={errors.name}>
            <input
              id="name"
              name="name"
              maxLength={NAME_MAX}
              autoComplete="organization"
              value={draft.name}
              onChange={(e) => onDraftChange({ name: e.target.value })}
              className={inputClass}
              {...fieldAria('name', errors.name, true)}
            />
          </Field>
          <Field
            id="description"
            label={m.description}
            hint={m.descriptionHint}
            error={errors.description}
            counter={`${draft.description.length}/${DESCRIPTION_MAX}`}
          >
            <textarea
              id="description"
              name="description"
              maxLength={DESCRIPTION_MAX}
              value={draft.description}
              onChange={(e) => onDraftChange({ description: e.target.value })}
              className={`${inputClass} field-sizing-content min-h-32`}
              {...fieldAria('description', errors.description, true)}
            />
          </Field>
          {state.formError && !stale ? <Notice tone="error">{state.formError}</Notice> : null}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle px-5 py-4 sm:px-7">
          <p role="status" className="text-footnote text-text-secondary">
            {changed ? m.unsaved : state.saved ? m.saved : null}
          </p>
          <Button type="submit" disabled={pending} className="max-sm:w-full">
            {pending ? <Spinner /> : null}
            {pending ? t.common.saving : t.common.saveChanges}
          </Button>
        </div>
      </form>
    </Card>
  );
}
