import { ArrowDown } from 'lucide-react';
import type { ReactNode } from 'react';
import { MoreRows } from '@/components/more-rows';
import { Card } from '@/components/ui';

export interface Column<Row> {
  key: string;
  header: string;
  cell: (row: Row) => ReactNode;
  /** Zahlen stehen am Rechner rechts, damit die Stellen untereinander liegen. */
  numeric?: boolean;
  /** Auf schmalen Flächen über die ganze Breite. Sonst stehen zwei Angaben nebeneinander. */
  wide?: boolean;
}

const cellClass =
  'min-w-0 break-words @2xl:px-3 @2xl:py-4 @2xl:align-top @2xl:first:pl-6 @2xl:last:pr-6';

/**
 * Tabelle für den Admin-Bereich. Reicht der Platz nicht, wird jede Zeile zu einem Block: die erste
 * Spalte oben, darunter die übrigen mit ihrer Überschrift. Nichts muss seitlich gescrollt werden.
 * Lange Listen zeigen zuerst `step` Zeilen, der Rest kommt per Knopf dazu.
 */
export function DataTable<Row>({
  label,
  columns,
  rows,
  rowKey,
  step = 25,
}: {
  label: string;
  columns: readonly Column<Row>[];
  rows: readonly Row[];
  rowKey: (row: Row) => string | number;
  step?: number;
}) {
  return (
    <Card className="@container overflow-hidden">
      {/* Die Rollen stehen ausdrücklich da: Mit `display: grid` verlieren Tabellen sie sonst. */}
      <table
        role="table"
        aria-label={label}
        className="block w-full text-left text-callout @2xl:table"
      >
        <thead role="rowgroup" className="sr-only @2xl:not-sr-only @2xl:table-header-group">
          <tr role="row" className="@2xl:border-b @2xl:border-border-subtle">
            {columns.map(({ key, header, numeric }) => (
              <th
                key={key}
                role="columnheader"
                scope="col"
                className={`text-footnote font-medium text-text-secondary @2xl:px-3 @2xl:py-3 @2xl:first:pl-6 @2xl:last:pr-6 ${
                  numeric ? '@2xl:text-right' : ''
                }`}
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <MoreRows step={step} columns={columns.length}>
          {rows.map((row) => (
            <tr
              key={rowKey(row)}
              role="row"
              className="grid grid-cols-2 gap-x-4 gap-y-3 px-5 py-5 @2xl:table-row"
            >
              {columns.map(({ key, header, cell, numeric, wide }, index) => (
                <td
                  key={key}
                  role="cell"
                  className={`${cellClass} ${index === 0 || wide ? 'col-span-2' : ''} ${
                    numeric ? 'tabular-nums @2xl:whitespace-nowrap @2xl:text-right' : ''
                  }`}
                >
                  {index === 0 ? null : (
                    <span
                      aria-hidden
                      className="mb-0.5 block text-caption text-text-tertiary @2xl:hidden"
                    >
                      {header}
                    </span>
                  )}
                  {cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </MoreRows>
      </table>
    </Card>
  );
}

/** Aufklappbare Tabelle am Fuß einer Karte, z. B. mit allen Werten eines Diagramms. */
export function TableDisclosure({ label, children }: { label: string; children: ReactNode }) {
  return (
    <details className="group border-t border-border-subtle">
      <summary className="flex min-h-12 list-none items-center gap-2 px-5 py-3 text-subhead font-semibold text-text-link transition-colors hover:bg-background-muted focus-visible:-outline-offset-2 sm:px-6 [&::-webkit-details-marker]:hidden">
        {label}
        <ArrowDown
          aria-hidden
          className="size-4 transition-transform group-open:rotate-180 motion-reduce:transition-none"
        />
      </summary>
      <div className="border-t border-border-subtle *:rounded-none *:border-0">{children}</div>
    </details>
  );
}
