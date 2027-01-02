import type { Metadata } from 'next';
import { AppCaptcha } from './app-captcha';

export const metadata: Metadata = {
  title: 'Hereinspaziert',
  robots: { index: false, follow: false },
};

/**
 * Nur für die App: Turnstile läuft ausschließlich auf Webseiten. Die App öffnet diese Seite
 * unsichtbar in einem WebView und bekommt das Ergebnis per `postMessage`.
 */
export default function AppCaptchaPage() {
  return <AppCaptcha />;
}
