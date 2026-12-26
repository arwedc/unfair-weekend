import {
  Activity,
  Banknote,
  ClipboardList,
  CreditCard,
  LayoutDashboard,
  LayoutTemplate,
  ListOrdered,
  type LucideIcon,
  Plus,
  ScanQrCode,
  Settings,
  Star,
  Store,
  Ticket,
  Users,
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
    { href: '/admin', label: (t) => t.adminArea.nav.overview, icon: LayoutDashboard, tab: true },
    {
      href: '/admin/standorte',
      label: (t) => t.adminArea.nav.applications,
      icon: ClipboardList,
      tab: true,
    },
    { href: '/admin/partner', label: (t) => t.adminArea.nav.partners, icon: Store },
    { href: '/admin/angebote', label: (t) => t.common.nav.offers, icon: Ticket },
    { href: '/admin/bewertungen', label: (t) => t.common.nav.reviews, icon: Star, tab: true },
    { href: '/admin/nutzer', label: (t) => t.adminArea.nav.users, icon: Users },
    { href: '/admin/warteliste', label: (t) => t.adminArea.nav.waitlist, icon: ListOrdered },
    { href: '/admin/zahlungen', label: (t) => t.common.nav.payments, icon: CreditCard },
    { href: '/admin/betrieb', label: (t) => t.adminArea.nav.operations, icon: Activity },
    { href: '/admin/einstellungen', label: (t) => t.adminArea.nav.settings, icon: Settings },
  ],
};

/** Hervorgehobene Aktion in der Mitte der Leiste auf dem Handy. */
export const TAB_ACTION: Partial<Record<ShellArea, NavItem>> = {
  portal: { href: '/angebote/neu', label: (t) => t.shell.create, icon: Plus },
};

/** Startseite je Bereich, für das Logo. */
export const AREA_HOME: Record<ShellArea, string> = {
  portal: '/angebote',
  admin: '/admin',
};

/** Eintrag, zu dem die aktuelle Seite gehört. Bei mehreren Treffern gewinnt der genauere Pfad. */
export function activeHref(pathname: string | null, items: readonly NavItem[]): string | null {
  if (!pathname) return null;
  const matches = items.filter(({ href }) => pathname === href || pathname.startsWith(`${href}/`));
  return matches.sort((a, b) => b.href.length - a.href.length)[0]?.href ?? null;
}
