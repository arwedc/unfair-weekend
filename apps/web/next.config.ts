import type { NextConfig } from 'next';

const isDev = process.env.NODE_ENV === 'development';

/** Der Browser lädt Bilder direkt zu Supabase hoch, deshalb muss die Adresse erlaubt sein. */
function supabaseOrigin(): string[] {
  try {
    return [new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').origin];
  } catch {
    return [];
  }
}

/** Fehlerberichte (Sentry) und Bot-Schutz (Turnstile) nur erlauben, wenn sie eingeschaltet sind. */
function sentryOrigin(): string[] {
  try {
    return [new URL(process.env.NEXT_PUBLIC_SENTRY_DSN ?? '').origin];
  } catch {
    return [];
  }
}
const turnstile = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim()
  ? 'https://challenges.cloudflare.com'
  : false;

/**
 * Was die Seite laden und wohin sie senden darf. `'unsafe-inline'` bei Skripten ist nötig,
 * weil Next.js vorab gerenderte Seiten (cacheComponents) keine Einmal-Kennung (Nonce) tragen
 * können. Fremde Skripte, Einbetten in andere Seiten und fremde Ziele bleiben gesperrt.
 */
const contentSecurityPolicy = [
  ["default-src 'self'"],
  ["script-src 'self' 'unsafe-inline'", isDev && "'unsafe-eval'", turnstile],
  ["style-src 'self' 'unsafe-inline'"],
  ["img-src 'self' blob: data: https:"],
  ["font-src 'self'"],
  ["connect-src 'self'", ...supabaseOrigin(), ...sentryOrigin(), isDev && 'ws:'],
  ["frame-src 'self'", turnstile],
  ["object-src 'none'"],
  ["base-uri 'self'"],
  // Die Buttons unter „Auszahlungen“ leiten nach dem Absenden zu Stripe weiter.
  ["form-action 'self' https://*.stripe.com"],
  ["frame-ancestors 'none'"],
]
  .map((parts) => parts.filter(Boolean).join(' '))
  .join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: contentSecurityPolicy },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  // Adressen wie /einloesen/<Code> dürfen nicht an fremde Seiten weitergegeben werden.
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  // Wirkt nur über HTTPS, lokal also ohne Folgen. Ohne Subdomains, die gehören nicht alle uns.
  { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
  // Mit dem gemerkten Stand vom letzten Mal fehlen neue Regeln aus `globals.css` manchmal im
  // Ergebnis (Next 16.4.6 mit dem Tailwind-Loader). Ohne ihn dauert es nur Sekunden länger.
  experimental: {
    turbopackFileSystemCacheForBuild: false,
    turbopackFileSystemCacheForDev: false,
  },
  headers: async () => [{ source: '/:path*', headers: securityHeaders }],
};

export default nextConfig;
