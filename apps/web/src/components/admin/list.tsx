import { ArrowLeft, ArrowRight, SearchX } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { buttonClass, EmptyState } from '@/components/ui';
import { listHref, pageCount, PARAM } from '@/lib/admin/list';
import type { Messages } from '@/lib/i18n/messages';

type Filters = Record<string, string | number | null | undefined>;

/** „Seite 2 von 5“ mit Zurück und Weiter. Bei nur einer Seite steht hier nichts. */
export function Pager({
  path,
  filters,
  page,
  total,
  t,
}: {
  path: string;
  filters: Filters;
  page: number;
  total: number;
  t: Messages;
}) {
  const pages = pageCount(total);
  if (pages <= 1) return null;
  const m = t.adminArea.list;
  const href = (target: number) => listHref(path, { ...filters, [PARAM.page]: target });
  return (
    <nav aria-label={m.pages} className="mt-6 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
      {page > 1 ? (
        <Link href={href(page - 1)} className={buttonClass('secondary', 'justify-self-start')}>
          <ArrowLeft aria-hidden />
          {m.previous}
        </Link>
      ) : (
        <span />
      )}
      <span className="text-footnote text-text-secondary">{m.page(page, pages)}</span>
      {page < pages ? (
        <Link href={href(page + 1)} className={buttonClass('secondary', 'justify-self-end')}>
          {m.next}
          <ArrowRight aria-hidden />
        </Link>
      ) : null}
    </nav>
  );
}

/** Leere Liste, obwohl gefiltert wird: der Ausweg ist immer „Filter löschen“. */
export function NoMatch({ href, t }: { href: string; t: Messages }) {
  const m = t.adminArea.list;
  return (
    <EmptyState
      icon={SearchX}
      title={m.noMatchTitle}
      action={
        <Link href={href} scroll={false} className={buttonClass('secondary')}>
          {m.clear}
        </Link>
      }
    >
      {m.noMatchText}
    </EmptyState>
  );
}

/** Eintrag einer Liste: links die Angaben, rechts die Knöpfe. Auf dem Handy stehen sie darunter. */
export function ListRow({ actions, children }: { actions?: ReactNode; children: ReactNode }) {
  return (
    <li className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4 px-5 py-5 sm:px-6">
      <div className="min-w-0 flex-1 basis-80">{children}</div>
      {actions}
    </li>
  );
}

/** Überschrift eines Abschnitts mit Platz für einen Umschalter rechts. */
export function SectionTitle({
  id,
  title,
  text,
  children,
}: {
  id: string;
  title: string;
  text?: string;
  children?: ReactNode;
}) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
      <div>
        <h2 id={id} className="text-title3 text-text-primary">
          {title}
        </h2>
        {text ? <p className="mt-0.5 text-footnote text-text-tertiary">{text}</p> : null}
      </div>
      {children}
    </div>
  );
}

/** Tabelle in einer Karte. Zu breite Tabellen lassen sich auf dem Handy seitlich schieben. */
export function DataTable({
  label,
  head,
  children,
}: {
  label: string;
  /** Spaltennamen. Alle nach der ersten stehen rechtsbündig, dort sind Zahlen. */
  head: readonly string[];
  children: ReactNode;
}) {
  return (
    <div
      role="region"
      aria-label={label}
      tabIndex={0}
      className="overflow-x-auto rounded-card border border-border-subtle bg-surface-raised"
    >
      <table className="w-full min-w-[640px] text-left text-subhead tabular-nums">
        <thead className="border-b border-border-subtle text-footnote text-text-secondary">
          <tr>
            {head.map((column, index) => (
              <th
                key={column}
                scope="col"
                className={`whitespace-nowrap px-4 py-3 font-medium first:pl-5 last:pr-5 ${
                  index > 0 ? 'text-right' : ''
                }`}
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border-subtle text-text-secondary">{children}</tbody>
      </table>
    </div>
  );
}

export function NumberCell({ children }: { children: ReactNode }) {
  return <td className="whitespace-nowrap px-4 py-3 text-right last:pr-5">{children}</td>;
}
