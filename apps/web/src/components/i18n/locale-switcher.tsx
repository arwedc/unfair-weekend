'use client';

import { LOCALE_NAMES, LOCALES } from '@repo/shared/i18n';
import { setLocaleAction } from '@/lib/i18n/actions';
import { useT } from '@/lib/i18n/context';

/**
 * Speichert die Sprache. Ohne Antwort (kein Netz) bleibt die Seite einfach, wie sie ist.
 *
 * Nicht `setLocaleAction` direkt ans Formular hängen: Wer klickt, bevor das Skript geladen ist,
 * schickt es sonst ohne React ab. Next antwortet dann bei vorab gerenderten Seiten ohne deren
 * Gerüst, und die Seite bleibt leer. Eine eigene Funktion ruft React nach dem Laden selbst auf.
 */
async function switchLocale(formData: FormData) {
  await setLocaleAction(formData).catch(() => {});
}

/** Umschalter Deutsch/Englisch. Zeigt beide Sprachen, die aktive ist markiert. */
export function LocaleSwitcher() {
  const { locale, t } = useT();
  return (
    <form action={switchLocale} className="shrink-0">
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
