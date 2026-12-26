import { berlinDateKey, formatTime } from '@repo/shared/utils';
import { toCsv } from '@/lib/admin/csv';
import { listWholeWaitlist } from '@/lib/admin/waitlist';
import { requireAdmin } from '@/lib/auth';
import { getT } from '@/lib/i18n/locale';

/** Datum und Uhrzeit in Berlin, zum Sortieren in der Tabelle. */
const moment = (date: string | null) => (date ? `${berlinDateKey(date)} ${formatTime(date)}` : '');

/** Warteliste als Tabelle. */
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
    moment(entry.created_at),
    moment(entry.confirmed_at),
    moment(entry.launch_mail_at),
  ]);
  return new Response(toCsv([t.adminArea.waitlist.columns, ...rows]), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="warteliste-${berlinDateKey(new Date())}.csv"`,
      'Cache-Control': 'private, no-store',
    },
  });
}
