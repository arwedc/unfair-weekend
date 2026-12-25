'use client';

import { LOCALE_NAMES, LOCALES } from '@repo/shared/i18n';
import { setLocaleAction } from '@/lib/i18n/actions';
import { useT } from '@/lib/i18n/context';

/** Umschalter Deutsch/Englisch. Zeigt beide Sprachen, die aktive ist markiert. */
export function LocaleSwitcher() {
  const { locale, t } = useT();
  return (
    <form action={setLocaleAction} className="shrink-0">
      <div
        role="group"
        aria-label={t.common.locale.label}
        className="flex items-center whitespace-nowrap rounded-button bg-background-muted p-1"
      >
        {LOCALES.map((l) => (
          <button
            key={l}
            type="submit"
            name="locale"
            value={l}
            lang={l}
            aria-pressed={l === locale}
            title={t.common.locale.switchTo(LOCALE_NAMES[l])}
            className={`min-h-8 min-w-10 rounded-button px-2.5 text-caption font-semibold uppercase transition-colors ${
              l === locale
                ? 'bg-surface-default text-text-primary shadow-xs'
                : 'text-text-tertiary hover:text-text-primary'
            }`}
          >
            {l}
          </button>
        ))}
      </div>
    </form>
  );
}
