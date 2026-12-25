'use client';

import { ChevronDown } from 'lucide-react';
import { Children, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui';
import { useT } from '@/lib/i18n/context';

/** Zeilen einer `DataTable`. Lange Listen wachsen per Knopf um jeweils `step` Zeilen. */
export function MoreRows({
  step,
  columns,
  children,
}: {
  step: number;
  columns: number;
  children: ReactNode;
}) {
  const { t } = useT();
  const [visible, setVisible] = useState(step);
  const rows = Children.toArray(children);
  const hidden = rows.length - visible;
  return (
    <>
      <tbody role="rowgroup" className="block divide-y divide-border-subtle @2xl:table-row-group">
        {rows.slice(0, visible)}
      </tbody>
      {hidden > 0 ? (
        <tfoot
          role="rowgroup"
          className="block border-t border-border-subtle @2xl:table-footer-group"
        >
          <tr role="row" className="block @2xl:table-row">
            <td role="cell" colSpan={columns} className="block p-3 text-center @2xl:table-cell">
              <Button type="button" variant="ghost" onClick={() => setVisible(visible + step)}>
                {t.common.showMore(Math.min(step, hidden))}
                <ChevronDown aria-hidden />
              </Button>
            </td>
          </tr>
        </tfoot>
      ) : null}
    </>
  );
}
