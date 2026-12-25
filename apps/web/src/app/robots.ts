import type { MetadataRoute } from 'next';
import { PROTECTED_PREFIXES } from '@/lib/protected-paths';

/** Suchmaschinen sollen nur die öffentlichen Seiten sehen, nicht Portal und Admin-Bereich. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', allow: '/', disallow: [...PROTECTED_PREFIXES] } };
}
