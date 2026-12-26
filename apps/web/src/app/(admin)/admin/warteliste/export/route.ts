import { berlinDateKey, formatTime } from '@repo/shared/utils';
import { toCsv } from '@/lib/admin/csv';
import { listWholeWaitlist } from '@/lib/admin/waitlist';
import { requireAdmin } from '@/lib/auth';
import { getT } from '@/lib/i18n/locale';

/** Warteliste als Tabelle, z. B. für den Mailversand zum Start. */
export async function GET(): Promise<Response> {
  await requireAdmin();
  const [{ t, labels }, entries] = await Promise.all([getT(), listWholeWaitlist()]);
  const rows = entries.map((entry) => [
    entry.number,
    entry.email,
    labels.waitlistCity[entry.city],
    entry.locale,
    entry.categories.map((category) => labels.offerCategory[category]).join(', '),
    entry.invited_by ?? '',
    `${berlinDateKey(entry.created_at)} ${formatTime(entry.created_at)}`,
  ]);
  return new Response(toCsv([t.adminArea.waitlist.columns, ...rows]), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="warteliste-${berlinDateKey(new Date())}.csv"`,
      'Cache-Control': 'private, no-store',
    },
  });
}
