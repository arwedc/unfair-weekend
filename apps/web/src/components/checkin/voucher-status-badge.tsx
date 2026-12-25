import { CircleCheck, CircleDot, CircleX, Clock, UserX, type LucideIcon } from 'lucide-react';
import type { Enums } from '@repo/shared';
import { getLabels, type Locale } from '@repo/shared/i18n';
import { Badge, type Tone } from '@/components/ui';

const STATUS_LOOK: Record<Enums<'voucher_status'>, { tone: Tone; icon: LucideIcon }> = {
  aktiv: { tone: 'accent', icon: CircleDot },
  eingeloest: { tone: 'success', icon: CircleCheck },
  no_show: { tone: 'warning', icon: UserX },
  storniert: { tone: 'neutral', icon: CircleX },
  abgelaufen: { tone: 'neutral', icon: Clock },
};

export function VoucherStatusBadge({
  status,
  locale,
}: {
  status: Enums<'voucher_status'>;
  locale: Locale;
}) {
  const { tone, icon } = STATUS_LOOK[status];
  return (
    <Badge tone={tone} icon={icon}>
      {getLabels(locale).voucherStatus[status]}
    </Badge>
  );
}
