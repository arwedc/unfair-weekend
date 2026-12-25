import { Check } from 'lucide-react';
import type { Messages } from '@/lib/i18n/messages';

const STEPS = ['signUp', 'registration', 'review'] as const;
export type RegistrationStep = (typeof STEPS)[number];

/** Wo man auf dem Weg zum Partner steht: Zugang, Unternehmen, Prüfung. */
export function RegistrationSteps({ current, t }: { current: RegistrationStep; t: Messages }) {
  const m = t.onboarding.steps;
  const position = STEPS.indexOf(current);
  return (
    <ol aria-label={m.label} className="mb-8 flex gap-2 sm:gap-3">
      {STEPS.map((step, index) => {
        const done = index < position;
        const active = index === position;
        return (
          <li key={step} aria-current={active ? 'step' : undefined} className="min-w-0 flex-1">
            <span
              aria-hidden
              className={`block h-2 rounded-full ${done || active ? 'bg-accent-solid' : 'bg-gray-100'}`}
            />
            <span
              className={`mt-2 flex items-center gap-1.5 text-footnote sm:text-subhead ${
                active ? 'font-semibold text-text-primary' : 'text-text-tertiary'
              }`}
            >
              {done ? (
                <Check aria-hidden className="size-4 shrink-0" strokeWidth={2.5} />
              ) : (
                <span aria-hidden>{index + 1}.</span>
              )}
              <span className="truncate">{m[step]}</span>
              {done ? <span className="sr-only">({m.done})</span> : null}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
