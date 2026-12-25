import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import { Suspense } from 'react';
import { satoshiVariable } from '@/fonts/satoshi.generated';
import { LocaleProvider } from '@/lib/i18n/context';
import { getT } from '@/lib/i18n/locale';
import './globals.css';

const inter = Inter({ variable: '--font-inter', subsets: ['latin'] });

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  return {
    // Für das Vorschaubild geteilter Links. Ohne eingetragene Adresse gilt der Standard von Next.
    ...(siteUrl ? { metadataBase: new URL(siteUrl) } : {}),
    title: { default: t.common.appTitle, template: '%s · Kiepn' },
    description: t.common.appDescription,
  };
}

/** `cover` gibt den Rand um die Leiste unten frei (iPhone), siehe `safe-area-inset-bottom`. */
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover' };

/** Die Sprache hängt am Cookie, deshalb wird alles darunter zur Anfragezeit gerendert. */
async function LocaleRoot({ children }: { children: React.ReactNode }) {
  const { locale } = await getT();
  return <LocaleProvider locale={locale}>{children}</LocaleProvider>;
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="de"
      data-scroll-behavior="smooth"
      className={`${inter.variable} ${satoshiVariable} antialiased`}
    >
      <body className="min-h-dvh font-sans">
        <Suspense fallback={null}>
          <LocaleRoot>{children}</LocaleRoot>
        </Suspense>
      </body>
    </html>
  );
}
