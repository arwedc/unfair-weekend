'use client';

import { Check } from 'lucide-react';
import { useT } from '@/lib/i18n/context';

/**
 * Fortschritt im Angebots-Assistenten: ein Balken je Schritt mit dem Namen darunter.
 * Schon erreichte Schritte lassen sich direkt anklicken.
 */
export function StepProgress({
  steps,
  current,
  reached,
  onSelect,
}: {
  steps: readonly { id: string; title: string }[];
  current: number;
  /** Höchster Schritt, der schon erreicht wurde. */
  reached: number;
  onSelect: (index: number) => void;
}) {
  const { t } = useT();
  const p = t.offers.progress;

  return (
    <nav aria-label={p.label}>
      <p className="mb-3 text-subhead font-semibold text-text-secondary sm:hidden">
        {p.stepOf(current + 1, steps.length)}
      </p>
      <ol className="flex gap-2 sm:gap-3">
        {steps.map((step, index) => {
          const done = index < current;
          const active = index === current;
          const selectable = index <= reached && !active;
          return (
            <li key={step.id} className="min-w-0 flex-1">
              <button
                type="button"
                onClick={() => onSelect(index)}
                disabled={!selectable}
                aria-current={active ? 'step' : undefined}
                aria-label={p.stepLabel(index + 1, step.title, done)}
                title={selectable ? p.goTo(step.title) : undefined}
                className="group block w-full rounded-badge py-1 text-left disabled:cursor-default"
              >
                <span
                  className={`block h-2 rounded-full transition-colors duration-300 ${
                    done || active
                      ? 'bg-accent-solid group-enabled:group-hover:bg-accent-solid-pressed'
                      : 'bg-sand-100'
                  }`}
                />
                <span
                  className={`mt-2.5 hidden items-center gap-1.5 text-subhead sm:flex ${
                    active
                      ? 'font-semibold text-text-primary'
                      : selectable
                        ? 'text-text-secondary group-hover:text-text-primary'
                        : 'text-text-tertiary'
                  }`}
                >
                  {done ? (
                    <Check aria-hidden className="size-4 shrink-0" strokeWidth={2.5} />
                  ) : (
                    <span aria-hidden>{index + 1}.</span>
                  )}
                  <span className="truncate">{step.title}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
