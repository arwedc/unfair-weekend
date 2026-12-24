'use client';

import Link from 'next/link';
import { useEffect } from 'react';
import { Button, buttonClass } from '@/components/ui';
import { useT } from '@/lib/i18n/context';

/** Der Fehler kommt vom Server ohne Text (nur Kennung), aus dem Browser kann es alles sein. */
function digestOf(error: unknown): string | null {
  if (typeof error !== 'object' || error === null || !('digest' in error)) return null;
  return typeof error.digest === 'string' ? error.digest : null;
}

/** Fehlerseite eines Bereichs. Menü und Kopfzeile bleiben stehen, nur der Inhalt wird ersetzt. */
export function ErrorView({ error, retry }: { error: unknown; retry: () => void }) {
  const { t } = useT();
  const m = t.common.errorPage;
  const digest = digestOf(error);

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div role="alert" className="mx-auto max-w-md px-4 py-12 text-center">
      <h1 className="text-title2 text-text-primary">{m.title}</h1>
      <p className="mt-2 text-callout text-text-secondary">{m.text}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button type="button" onClick={() => retry()}>
          {m.retry}
        </Button>
        <Link href="/" className={buttonClass('secondary')}>
          {m.toStart}
        </Link>
      </div>
      {digest ? <p className="mt-6 text-footnote text-text-tertiary">{m.code(digest)}</p> : null}
    </div>
  );
}
