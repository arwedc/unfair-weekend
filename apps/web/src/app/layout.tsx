import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import { satoshiVariable } from '@/fonts/satoshi.generated';
import { LocaleProvider } from '@/lib/i18n/context';
import { getLocale, getT } from '@/lib/i18n/locale';
import './globals.css';

const inter = Inter({ variable: '--font-inter', subsets: ['latin'] });

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  return {
    // Für das Vorschaubild geteilter Links. Ohne eingetragene Adresse gilt der Standard von Next.
    ...(siteUrl ? { metadataBase: new URL(siteUrl) } : {}),
    title: { default: t.common.appTitle, template: '%s · Hereinspaziert' },
    description: t.common.appDescription,
  };
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  // Gibt den Rand um die Leiste unten frei (iPhone), siehe `safe-area-inset-bottom`.
  viewportFit: 'cover',
  // Es gibt nur ein helles Design. Sonst färben manche Browser die Seite im Dunkelmodus selbst um.
  colorScheme: 'only light',
};

/**
 * Die Sprache hängt am Cookie, deshalb entsteht jede Seite erst beim Aufruf. Mit `<Suspense>` an
 * dieser Stelle käme vorab ein leeres Gerüst, und der Inhalt würde warten: Safari zeichnet leere
 * Seiten erst, wenn alle Skripte da sind, und React blendet Nachgeliefertes bis zu 300 ms später ein.
 */
export const instant = false;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  return (
    <html
      lang={locale}
      data-scroll-behavior="smooth"
      className={`${inter.variable} ${satoshiVariable} antialiased`}
    >
      <body className="min-h-dvh font-sans">
        <LocaleProvider locale={locale}>{children}</LocaleProvider>
      </body>
    </html>
  );
}
