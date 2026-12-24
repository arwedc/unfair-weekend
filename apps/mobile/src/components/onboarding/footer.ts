import { space } from '@/theme';

/**
 * Fußbereich des Onboardings, in jedem Schritt gleich hoch: Hauptknopf (56) und darunter Platz
 * für die zweite Aktion (48). So bleibt der Hauptknopf immer an derselben Stelle.
 */
export const FOOTER = { height: 56 + space[2] + 48, gap: space[2] } as const;
