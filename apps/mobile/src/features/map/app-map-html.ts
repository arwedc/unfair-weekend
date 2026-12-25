/**
 * Die Karten-Seite der App. Einmal gebaut und von Karte-Tab und Abschnitts-Seite gemeinsam
 * genutzt, damit beide gleich aussehen. Farben und Nadeln stehen in `map-look.ts`.
 */
import { env } from '@/lib/env';

import { buildMapHtml } from './map-html';

export const APP_MAP_HTML = buildMapHtml({ styleUrl: env.mapStyleUrl });
