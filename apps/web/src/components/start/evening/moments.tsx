'use client';

import { useT } from '@/lib/i18n/context';
import { formatMinute, MOMENTS, type Moment } from '@/lib/evening/moments';

/**
 * Der Abend in vier Momenten, zugleich die Bedienung ohne Ziehen. Ab `lg` steht jeder unter seiner
 * Stelle in der Szene. Darunter gibt es oben die Uhrzeiten und einen Text, die anderen liegen
 * unsichtbar an derselben Stelle, damit beim Wechseln nichts springt.
 */
export function Moments({
  current,
  onSelect,
}: {
  current: Moment;
  onSelect: (moment: Moment) => void;
}) {
  const { t } = useT();
  return (
    <ol className="grid grid-cols-4 gap-x-1.5 gap-y-3.5 lg:gap-x-10">
      {t.start.how.moments.map(({ title, text }, index) => {
        const active = index === current;
        const time = formatMinute(MOMENTS[index as Moment].minute);
        return (
          <li key={title} className="group relative contents lg:block">
            <button
              type="button"
              aria-label={`${time}, ${title}`}
              aria-current={active ? 'step' : undefined}
              onClick={() => onSelect(index as Moment)}
              className={`row-start-1 min-h-11 rounded-full font-display text-headline font-black tabular-nums transition-colors lg:min-h-0 lg:rounded-md lg:text-title1 lg:after:absolute lg:after:-inset-x-4 lg:after:-inset-y-3 lg:after:rounded-xl ${
                active
                  ? 'bg-ink text-text-inverse lg:bg-transparent lg:text-text-primary'
                  : 'text-text-tertiary hover:text-text-primary lg:group-hover:text-text-primary'
              }`}
            >
              {time}
            </button>
            <div
              className={`col-span-4 col-start-1 row-start-2 transition-colors ${
                active ? '' : 'max-lg:invisible'
              }`}
            >
              <h3
                className={`text-title3 transition-colors ${
                  active
                    ? 'text-text-primary'
                    : 'text-text-tertiary lg:group-hover:text-text-primary'
                }`}
              >
                {title}
              </h3>
              <p
                className={`mt-1 text-body transition-colors lg:text-callout ${
                  active ? 'text-text-secondary' : 'text-text-tertiary'
                }`}
              >
                {text}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
