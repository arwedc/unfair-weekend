'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui';
import { getMessages } from '@/lib/i18n/messages';
import './globals.css';

/**
 * Letzte Rettung, wenn sogar das Grundgerüst der Seite scheitert. Ersetzt das ganze Dokument,
 * deshalb eigenes `<html>`. Die gewählte Sprache ist hier nicht bekannt, also beide.
 */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  const de = getMessages('de').common;
  const en = getMessages('en').common;

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="de">
      <head>
        <title>{de.appTitle}</title>
      </head>
      <body className="font-sans">
        <main role="alert" className="mx-auto max-w-md px-4 py-16 text-center">
          <h1 className="text-title2 text-text-primary">{de.errorPage.title}</h1>
          <p className="mt-2 text-callout text-text-secondary">{de.errorPage.text}</p>
          <p lang="en" className="mt-2 text-footnote text-text-tertiary">
            {en.errorPage.title}. {en.errorPage.text}
          </p>
          <Button type="button" className="mt-6" onClick={() => retry()}>
            {de.errorPage.retry}
          </Button>
        </main>
      </body>
    </html>
  );
}
