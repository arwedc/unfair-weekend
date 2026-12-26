'use client';

import { RotateCw } from 'lucide-react';
import Link from 'next/link';
import { useEffect } from 'react';
import { kabel } from '@/components/figures/figures.generated';
import { StandaloneFrame, StatusMessage } from '@/components/status-message';
import { Button, buttonClass } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import { reportError } from '@/lib/monitoring/report-error';

/** Der Fehler kommt vom Server ohne Text (nur Kennung), aus dem Browser kann es alles sein. */
function digestOf(error: unknown): string | null {
  if (typeof error !== 'object' || error === null || !('digest' in error)) return null;
  return typeof error.digest === 'string' ? error.digest : null;
}

/** Fehlerseite eines Bereichs. Menü und Kopfzeile bleiben stehen, nur der Inhalt wird ersetzt. */
export function ErrorView({
  error,
  retry,
  home = '/partner',
}: {
  error: unknown;
  retry: () => void;
  /** Wohin „Zum Start“ führt. Angemeldete landen über `/partner` in ihrem Bereich. */
  home?: string;
}) {
  const { t } = useT();
  const m = t.common.errorPage;
  const digest = digestOf(error);

  useEffect(() => {
    reportError(error);
  }, [error]);

  return (
    <div role="alert">
      <StatusMessage figure={kabel} title={m.title} text={m.text}>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button type="button" onClick={() => retry()}>
            <RotateCw aria-hidden />
            {m.retry}
          </Button>
          <Link href={home} className={buttonClass('secondary')}>
            {m.toStart}
          </Link>
        </div>
        {digest ? <p className="mt-6 text-footnote text-text-tertiary">{m.code(digest)}</p> : null}
      </StatusMessage>
    </div>
  );
}

/** Dasselbe für Seiten ohne Menü, z. B. Login und Startseite. */
export function StandaloneErrorView(props: { error: unknown; retry: () => void }) {
  const { t } = useT();
  return (
    <StandaloneFrame homeLabel={t.shell.toHome}>
      <ErrorView {...props} home="/" />
    </StandaloneFrame>
  );
}
