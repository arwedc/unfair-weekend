import { CircleAlert, CircleCheck, Clock } from 'lucide-react';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { formatDateTime } from '@repo/shared/utils';
import { SectionTitle } from '@/components/admin/list';
import {
  Badge,
  Card,
  DotList,
  Loading,
  Notice,
  PageHeader,
  Skeleton,
  StatTile,
} from '@/components/ui';
import { splitPushFailures, type JobStatus, type PushStatus } from '@/lib/admin/operations';
import { getOperatingStatus } from '@/lib/admin/queries';
import { requireAdmin } from '@/lib/auth';
import { getT } from '@/lib/i18n/locale';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return { title: t.adminArea.operations.title };
}

type I18n = Awaited<ReturnType<typeof getT>>;

/** Zeitpunkt relativ zum Stand der Abfrage, z. B. „heute, 14:05“. */
type TimeLabel = (value: string) => string;

/** Fehler mit ihrer Häufigkeit. Ohne Fehler steht hier nichts. */
function Failures({
  title,
  failures,
  i18n,
}: {
  title: string;
  failures: { text: string; count: number }[];
  i18n: I18n;
}) {
  if (failures.length === 0) return null;
  return (
    <Card className="px-5 py-4 sm:px-6">
      <h3 className="text-body-strong text-text-primary">{title}</h3>
      <ul className="mt-2 space-y-1.5 text-callout text-text-secondary">
        {failures.map(({ text, count }) => (
          <li key={text} className="flex justify-between gap-4">
            <span className="min-w-0 break-words">{text}</span>
            <span className="shrink-0 tabular-nums">
              {i18n.t.adminArea.operations.times(count)}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Push({ push, time, i18n }: { push: PushStatus; time: TimeLabel; i18n: I18n }) {
  const m = i18n.t.adminArea.operations;
  const { normal, unusual } = splitPushFailures(push);
  return (
    <section aria-labelledby="push" className="space-y-3">
      <SectionTitle id="push" title={m.pushTitle} />
      {push.secrets_ready ? null : (
        <Notice tone="error" role={undefined} title={m.pushSecretsTitle}>
          {m.pushSecretsText}
        </Notice>
      )}
      {push.overdue > 0 ? (
        <Notice tone="error" role={undefined} title={m.pushOverdueTitle(push.overdue)}>
          {push.oldest_due_at ? m.pushOverdueText(time(push.oldest_due_at)) : null}
        </Notice>
      ) : null}
      {push.ok ? (
        <Notice tone="success" role={undefined}>
          {m.pushOk}
        </Notice>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-3">
        <StatTile label={m.waiting} value={push.waiting} />
        <StatTile
          label={m.sent}
          value={push.sent_7d}
          detail={push.last_sent_at ? m.lastSent(time(push.last_sent_at)) : m.neverSent}
        />
        <StatTile label={m.undelivered} value={normal} detail={m.undeliveredDetail} />
      </div>
      <Failures
        title={m.unusual}
        failures={unusual.map(({ error, count }) => ({ text: error, count }))}
        i18n={i18n}
      />
      <Failures
        title={m.httpErrors}
        failures={push.http_errors_1h.map(({ status_code, error, count }) => ({
          text: m.httpError(status_code, error),
          count,
        }))}
        i18n={i18n}
      />
    </section>
  );
}

function JobRow({ job, time, i18n }: { job: JobStatus; time: TimeLabel; i18n: I18n }) {
  const m = i18n.t.adminArea.operations;
  // Neue Aufgaben ohne Übersetzung erscheinen mit ihrem technischen Namen.
  const title = m.jobs[job.name];
  return (
    <li className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2 px-5 py-4 sm:px-6">
      <div className="min-w-0 flex-1 basis-72">
        <h3 className="text-body-strong text-text-primary">{title ?? job.name}</h3>
        <DotList className="mt-0.5 text-footnote text-text-tertiary">
          {job.last_run_at ? m.jobLastRun(time(job.last_run_at)) : null}
          {job.failed_24h > 0 ? m.jobFailures(job.failed_24h) : null}
          {title ? job.name : null}
        </DotList>
        {job.last_error && (job.ok === false || job.failed_24h > 0) ? (
          <p className="mt-1.5 break-words text-footnote text-status-error-text">
            {job.last_error}
          </p>
        ) : null}
      </div>
      {job.ok === null ? (
        <Badge icon={Clock}>{m.jobNever}</Badge>
      ) : job.ok ? (
        <Badge tone="success" icon={CircleCheck}>
          {m.jobOk}
        </Badge>
      ) : (
        <Badge tone="error" icon={CircleAlert}>
          {m.jobFailed}
        </Badge>
      )}
    </li>
  );
}

async function Operations() {
  const [i18n] = await Promise.all([getT(), requireAdmin()]);
  const status = await getOperatingStatus();
  const m = i18n.t.adminArea.operations;
  const time: TimeLabel = (value) => formatDateTime(value, status.as_of, i18n.locale);
  return (
    <div className="space-y-10">
      <Push push={status.push} time={time} i18n={i18n} />
      <section aria-labelledby="aufgaben">
        <SectionTitle id="aufgaben" title={m.jobsTitle} />
        <Card>
          <ul className="divide-y divide-border-subtle">
            {status.jobs.map((job) => (
              <JobRow key={job.name} job={job} time={time} i18n={i18n} />
            ))}
          </ul>
        </Card>
      </section>
      <p className="text-footnote text-text-tertiary">{m.asOf(time(status.as_of))}</p>
    </div>
  );
}

export default async function AdminOperationsPage() {
  const { t } = await getT();
  return (
    <>
      <PageHeader title={t.adminArea.operations.title} intro={t.adminArea.operations.intro} />
      <Suspense
        fallback={
          <Loading label={t.common.loading} className="space-y-5">
            <Skeleton className="h-14" />
            <Skeleton className="h-28 rounded-card" />
            <Skeleton className="h-80 rounded-card" />
          </Loading>
        }
      >
        <Operations />
      </Suspense>
    </>
  );
}
