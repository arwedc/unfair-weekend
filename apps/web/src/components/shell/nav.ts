import {
  Banknote,
  CreditCard,
  LayoutTemplate,
  type LucideIcon,
  Plus,
  ScanQrCode,
  Star,
  Store,
  Ticket,
} from 'lucide-react';
import type { Messages } from '@/lib/i18n/messages';

export type ShellArea = 'portal' | 'admin';

export interface NavItem {
  href: string;
  label: (t: Messages) => string;
  icon: LucideIcon;
  /** Auf dem Handy direkt in der Leiste unten (höchstens drei). Alles andere steht unter „Mehr“. */
  tab?: boolean;
}

/**
 * Menü der Website, eine Zeile je Bereich. Seitenleiste (Rechner), Leiste unten und „Mehr“ (Handy)
 * entstehen alle aus dieser Liste. Neue Seiten in (portal) und (admin) hier eintragen.
 */
export const NAV: Record<ShellArea, readonly NavItem[]> = {
  portal: [
    { href: '/angebote', label: (t) => t.common.nav.offers, icon: Ticket, tab: true },
    { href: '/einloesen', label: (t) => t.common.nav.checkin, icon: ScanQrCode, tab: true },
    { href: '/vorlagen', label: (t) => t.common.nav.templates, icon: LayoutTemplate },
    { href: '/bewertungen', label: (t) => t.common.nav.reviews, icon: Star, tab: true },
    { href: '/auszahlungen', label: (t) => t.common.nav.payouts, icon: Banknote },
    { href: '/profil', label: (t) => t.common.nav.profile, icon: Store },
  ],
  admin: [
    { href: '/admin/standorte', label: (t) => t.common.nav.locations, icon: Store, tab: true },
    { href: '/admin/zahlungen', label: (t) => t.common.nav.payments, icon: CreditCard, tab: true },
  ],
};

/** Hervorgehobene Aktion in der Mitte der Leiste auf dem Handy. */
export const TAB_ACTION: Partial<Record<ShellArea, NavItem>> = {
  portal: { href: '/angebote/neu', label: (t) => t.shell.create, icon: Plus },
};

/** Startseite je Bereich, für das Logo. */
export const AREA_HOME: Record<ShellArea, string> = {
  portal: '/angebote',
  admin: '/admin/zahlungen',
};

/** Eintrag, zu dem die aktuelle Seite gehört. Bei mehreren Treffern gewinnt der genauere Pfad. */
export function activeHref(pathname: string | null, items: readonly NavItem[]): string | null {
  if (!pathname) return null;
  const matches = items.filter(({ href }) => pathname === href || pathname.startsWith(`${href}/`));
  return matches.sort((a, b) => b.href.length - a.href.length)[0]?.href ?? null;
}
