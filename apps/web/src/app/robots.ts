import type { MetadataRoute } from 'next';
import { PROTECTED_PREFIXES } from '@/lib/protected-paths';

/** Suchmaschinen sollen nur die öffentlichen Seiten sehen, nicht Portal und Admin-Bereich. */
export default function robots(): MetadataRoute.Robots {
  const site = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, '');
  return {
    rules: { userAgent: '*', allow: '/', disallow: [...PROTECTED_PREFIXES] },
    ...(site ? { sitemap: `${site}/sitemap.xml` } : {}),
  };
}
