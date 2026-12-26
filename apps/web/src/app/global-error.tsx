'use client';

import { RotateCw } from 'lucide-react';
import { useEffect } from 'react';
import { kabel } from '@/components/figures/figures.generated';
import { StatusMessage } from '@/components/status-message';
import { Button } from '@/components/ui';
import { getMessages } from '@/lib/i18n/messages';
import { reportError } from '@/lib/monitoring/report-error';
import './globals.css';

/**
 * Letzte Rettung, wenn sogar das Grundgerüst der Seite scheitert. Ersetzt das ganze Dokument,
 * deshalb eigenes `<html>`. Die gewählte Sprache ist hier nicht bekannt, also beide.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  const de = getMessages('de').common;
  const en = getMessages('en').common;

  useEffect(() => {
    reportError(error);
  }, [error]);

  return (
    <html lang="de">
      <head>
        <title>{de.appTitle}</title>
      </head>
      <body className="font-sans">
        <main role="alert" className="grid min-h-dvh place-items-center">
          <StatusMessage
            figure={kabel}
            title={de.errorPage.title}
            text={
              <>
                <p>{de.errorPage.text}</p>
                <p lang="en" className="mt-2 text-callout text-text-tertiary">
                  {en.errorPage.title}. {en.errorPage.text}
                </p>
              </>
            }
          >
            <Button type="button" className="mt-8" onClick={() => retry()}>
              <RotateCw aria-hidden />
              {de.errorPage.retry}
            </Button>
          </StatusMessage>
        </main>
      </body>
    </html>
  );
}
