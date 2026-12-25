'use client';

import { ExternalLink } from 'lucide-react';
import { useActionState } from 'react';
import {
  openStripeDashboardAction,
  startOnboardingAction,
  type ConnectActionState,
} from '@/app/(portal)/auszahlungen/actions';
import { Button, FieldError, Spinner } from '@/components/ui';
import { useT } from '@/lib/i18n/context';

const INITIAL_STATE: ConnectActionState = {};

/** Knopf, der zu Stripe weiterleitet. Der Link dorthin gilt nur kurz und entsteht erst beim Klick. */
function StripeButton({
  action: serverAction,
  label,
  variant,
}: {
  action: (prev: ConnectActionState, formData: FormData) => Promise<ConnectActionState>;
  label: string;
  variant: 'primary' | 'secondary';
}) {
  const { t } = useT();
  const [state, action, pending] = useActionState(serverAction, INITIAL_STATE);
  return (
    <form action={action}>
      <Button type="submit" variant={variant} disabled={pending} className="whitespace-nowrap">
        {pending ? <Spinner /> : null}
        {pending ? t.payments.opening : label}
        {pending ? null : <ExternalLink aria-hidden />}
      </Button>
      <div role="alert">
        <FieldError id="stripe" error={state.error} />
      </div>
    </form>
  );
}

export function OnboardingButton({ label }: { label: string }) {
  return <StripeButton action={startOnboardingAction} label={label} variant="primary" />;
}

export function StripeDashboardButton() {
  const { t } = useT();
  return (
    <StripeButton
      action={openStripeDashboardAction}
      label={t.payments.dashboard}
      variant="secondary"
    />
  );
}
