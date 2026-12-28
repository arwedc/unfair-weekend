import type { Tables } from '@repo/shared';
import {
  setMinVersionAction,
  setWaitlistCaptchaAction,
} from '@/app/(admin)/admin/einstellungen/actions';
import { ActionButton, ConfirmAction } from '@/components/admin/actions';
import { Card, Field, inputClass, Notice } from '@/components/ui';
import { TURNSTILE_SITE_KEY } from '@/lib/captcha';
import type { Messages } from '@/lib/i18n/messages';

type Settings = Tables<'settings'>;

/** Mindestversion der App: aussperren erst nach Rückfrage, aufheben sofort. */
export function AppVersionCard({ settings, t }: { settings: Settings; t: Messages }) {
  const m = t.adminArea.settings;
  const version = settings.min_app_version;
  return (
    <Card className="p-5 sm:p-7">
      <h2 className="text-title3 text-text-primary">{m.appTitle}</h2>
      <p className="mb-4 mt-1 text-callout text-text-secondary">
        {version ? m.appSince(version) : m.appNone}
      </p>
      <ConfirmAction
        action={setMinVersionAction}
        id="eintragen"
        open={m.appChange}
        title={m.appConfirmTitle}
        text={m.appConfirmText}
        confirm={m.appConfirm}
        fields={
          <Field id="version" label={m.appLabel} hint={m.appHint} className="mt-4">
            <input
              id="version"
              name="version"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              maxLength={14}
              defaultValue={version ?? ''}
              aria-describedby="version-hint"
              className={`${inputClass} max-w-40 tabular-nums`}
            />
          </Field>
        }
      >
        {version ? (
          <ActionButton action={setMinVersionAction} id="aufheben">
            {m.appClear}
          </ActionButton>
        ) : null}
      </ConfirmAction>
    </Card>
  );
}

/** Schalter für die Sicherheitsprüfung beim Eintragen auf der Startseite. */
export function WaitlistCaptchaCard({ settings, t }: { settings: Settings; t: Messages }) {
  const m = t.adminArea.settings;
  const on = settings.waitlist_captcha;
  return (
    <Card className="p-5 sm:p-7">
      <h2 className="text-title3 text-text-primary">{m.captchaTitle}</h2>
      <p className="mb-4 mt-1 text-callout text-text-secondary">
        {on ? m.captchaOn : m.captchaOff}
      </p>
      {TURNSTILE_SITE_KEY ? null : (
        <Notice tone={on ? 'error' : 'neutral'} className={on ? 'mb-4' : ''}>
          {m.captchaMissing}
        </Notice>
      )}
      {on ? (
        <ActionButton key="aus" action={setWaitlistCaptchaAction} id="aus">
          {m.captchaTurnOff}
        </ActionButton>
      ) : TURNSTILE_SITE_KEY ? (
        <ConfirmAction
          key="an"
          action={setWaitlistCaptchaAction}
          id="an"
          open={m.captchaTurnOn}
          title={m.captchaTurnOnTitle}
          text={m.captchaTurnOnText}
          confirm={m.captchaTurnOn}
          danger={false}
        />
      ) : null}
    </Card>
  );
}
