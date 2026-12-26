import type { MetadataRoute } from 'next';

/**
 * Öffentliche Seiten für Suchmaschinen. Ohne eingetragene Adresse (z. B. beim Bauen in GitHub)
 * bleibt die Liste leer, statt den Bau abzubrechen.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const site = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, '');
  if (!site) return [];
  return ['/', '/partner', '/partner-werden'].map((path) => ({ url: `${site}${path}` }));
}
