'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';

export interface Segment {
  key: string;
  href: string;
  label: string;
  count?: number;
}

/**
 * Umschalter zwischen wenigen Ansichten einer Seite. Die Ansicht steht in der Adresse und lässt
 * sich so verlinken. Mit `onSelect` wechselt sie ohne Anfrage an den Server, wenn alle Inhalte
 * schon geladen sind. Passen nicht alle nebeneinander, rollt die Leiste zur aktiven.
 */
export function Segmented({
  label,
  segments,
  active,
  onSelect,
}: {
  label: string;
  segments: readonly Segment[];
  active: string;
  onSelect?: (segment: Segment) => void;
}) {
  const bar = useRef<HTMLElement>(null);
  useEffect(() => {
    const current = bar.current?.querySelector<HTMLElement>('[aria-current]');
    if (!bar.current || !current) return;
    bar.current.scrollLeft =
      current.offsetLeft -
      bar.current.offsetLeft -
      (bar.current.clientWidth - current.offsetWidth) / 2;
  }, [active]);

  return (
    <nav
      ref={bar}
      aria-label={label}
      className="max-w-full overflow-x-auto rounded-full [scrollbar-width:none] print:hidden"
    >
      <ul className="inline-flex gap-1 rounded-full bg-sand-100 p-1">
        {segments.map((segment) => {
          const selected = segment.key === active;
          return (
            <li key={segment.key}>
              <Link
                href={segment.href}
                scroll={false}
                aria-current={selected ? 'page' : undefined}
                onNavigate={
                  onSelect
                    ? (event) => {
                        event.preventDefault();
                        onSelect(segment);
                      }
                    : undefined
                }
                className={`flex min-h-10 items-center gap-2 whitespace-nowrap rounded-full px-4 text-subhead font-semibold transition-colors ${
                  selected
                    ? 'bg-surface-default text-text-primary shadow-xs'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                {segment.label}
                {segment.count !== undefined ? (
                  <span
                    className={`min-w-6 rounded-full px-1.5 py-0.5 text-center text-caption tabular-nums ${
                      selected
                        ? 'bg-accent-solid text-accent-on-solid'
                        : 'bg-sand-200 text-text-secondary'
                    }`}
                  >
                    {segment.count}
                  </span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
