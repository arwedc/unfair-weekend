import type { init } from '@sentry/nextjs';
import { scrubErrorReport } from '@repo/shared';

/** Ziel der Fehlerberichte. Leer (Standard): Es wird nichts geladen und nichts verschickt. */
export const SENTRY_DSN = process.env.NEXT_PUBLIC_SENTRY_DSN?.trim() ?? '';

/**
 * Diese Teile von Sentry bleiben aus. Sie zählen Besuche, zeichnen Klicks und Adressen auf oder
 * hängen Angaben zur Anfrage an. Gebraucht wird nur der Fehler selbst.
 */
const UNWANTED =
  /Session|Breadcrumbs|HttpContext|RequestData|Console|Http|Fetch|Tracing|LocalVariables|Modules|Culture/i;

type DataCollection = NonNullable<NonNullable<Parameters<typeof init>[0]>['dataCollection']>;

/**
 * Alles aus. `userInfo: false` verhindert auch, dass Sentry sich die IP-Adresse der Verbindung
 * merkt. `Required` macht den Build rot, wenn ein Update etwas Neues sammeln möchte.
 */
const dataCollection: Required<DataCollection> = {
  userInfo: false,
  cookies: false,
  httpHeaders: false,
  httpBodies: [],
  urlQueryParams: false,
  graphQL: { document: false, variables: false },
  genAI: { inputs: false, outputs: false },
  mcp: { inputs: false, outputs: false },
  databaseQueryData: false,
  queues: false,
  stackFrameVariables: false,
  frameContextLines: 5,
};

/** Gleiche Einstellungen für Browser und Server: nur Abstürze, ohne Angaben zur Person. */
export const sentryOptions = {
  dsn: SENTRY_DSN,
  environment: process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT?.trim() || 'entwicklung',
  dataCollection,
  sendClientReports: false,
  maxBreadcrumbs: 0,
  integrations: <Integration extends { name: string }>(defaults: Integration[]) =>
    defaults.filter(({ name }) => !UNWANTED.test(name)),
  beforeSend: <Event extends object>(event: Event) => scrubErrorReport(event),
};
