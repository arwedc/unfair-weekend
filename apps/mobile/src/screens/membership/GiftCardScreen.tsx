/** Geschenkkarte senden: Platzhalter, bis es Geschenkkarten gibt. */

import { EmptyState } from '@/components/ui';
import { useT } from '@/lib/i18n/context';

export function GiftCardScreen() {
  const { t } = useT();
  const m = t.profile.giftCard;
  return <EmptyState figure="geschenk" title={m.soonTitle} message={m.soonText} />;
}
