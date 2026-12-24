'use client';

import { useActionState } from 'react';
import {
  approveLocationAction,
  rejectLocationAction,
  type ReviewLocationState,
} from '@/app/(admin)/admin/standorte/actions';
import { Notice } from '@/components/offers/form-parts';
import { Button, Field, inputClass } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import { submitWithoutReset } from '@/lib/submit-form';

/** Partnerantrag freischalten (approve_location), wahlweise für ein bestehendes Unternehmen. */
export function ApproveLocation({
  locationId,
  companies,
}: {
  locationId: string;
  companies: { id: string; name: string }[];
}) {
  const { t } = useT();
  const a = t.onboarding.admin;
  const [state, action, pending] = useActionState<ReviewLocationState, FormData>(
    approveLocationAction,
    {},
  );

  return (
    <form action={action} onSubmit={(e) => submitWithoutReset(e, action)} className="space-y-3">
      <input type="hidden" name="location_id" value={locationId} />
      <p className="text-footnote text-text-secondary">{a.checkHint}</p>
      <Field id={`merge-${locationId}`} label={a.mergeLabel} hint={a.mergeHint}>
        <select
          id={`merge-${locationId}`}
          name="merge_company_id"
          className={inputClass}
          defaultValue=""
        >
          <option value="">{a.mergeNone}</option>
          {companies.map((company) => (
            <option key={company.id} value={company.id}>
              {company.name}
            </option>
          ))}
        </select>
      </Field>
      <label className="flex items-start gap-2 text-footnote text-text-secondary">
        <input type="checkbox" name="verified" required className="mt-1 accent-accent-solid" />
        <span>{a.verified}</span>
      </label>
      {state.error ? <Notice tone="error">{state.error}</Notice> : null}
      <Button type="submit" disabled={pending}>
        {pending ? t.common.saving : a.approve}
      </Button>
    </form>
  );
}

/** Partnerantrag ablehnen (reject_location). Den Grund sieht das Unternehmen. */
export function RejectLocation({ locationId }: { locationId: string }) {
  const { t } = useT();
  const a = t.onboarding.admin;
  const [state, action, pending] = useActionState<ReviewLocationState, FormData>(
    rejectLocationAction,
    {},
  );

  return (
    <form action={action} onSubmit={(e) => submitWithoutReset(e, action)} className="space-y-3">
      <input type="hidden" name="location_id" value={locationId} />
      <Field id={`reason-${locationId}`} label={a.rejectReason}>
        <textarea
          id={`reason-${locationId}`}
          name="reason"
          required
          minLength={3}
          maxLength={500}
          rows={2}
          className={inputClass}
          placeholder={a.rejectPlaceholder}
        />
      </Field>
      {state.error ? <Notice tone="error">{state.error}</Notice> : null}
      <Button type="submit" variant="secondary" disabled={pending}>
        {pending ? t.common.saving : a.reject}
      </Button>
    </form>
  );
}
