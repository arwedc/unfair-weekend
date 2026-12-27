'use client';

import { ArrowUp, RotateCcw, ScanLine } from 'lucide-react';
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { QrArt } from '@/components/checkin/code-art';
import { Figure } from '@/components/figures/figure';
import { jubel } from '@/components/figures/figures.generated';
import { AppOfferCard } from '@/components/offers/app-card';
import { Button } from '@/components/ui';
import { useT } from '@/lib/i18n/context';
import { prefersReducedMotion } from '@/lib/queue/moves';

/** So weit nach oben gezogen, liegt das Ticket unter dem Scanner. */
const SCAN_AT = -96;
const TAP_TOLERANCE = 6;

/** Ablauf zum Mitspielen: Angebot antippen, Ticket an das Handy der Kochschule halten, eingelöst. */
export function TryIt({
  text,
}: {
  /** Satz unter der Überschrift, vor und nach dem Start ein anderer. */
  text: string;
}) {
  const { locale, t } = useT();
  const m = t.start.how;
  const [step, setStep] = useState(0);
  return (
    <section
      id="ablauf"
      aria-labelledby="ablauf-titel"
      className="grid scroll-mt-24 grid-cols-1 items-center gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]"
    >
      <div>
        <h2 id="ablauf-titel" className="text-section text-text-primary">
          {m.title}
        </h2>
        <p className="mt-3 max-w-xl text-lead text-text-secondary">{text}</p>
        <ol className="mt-8 space-y-2">
          {m.steps.map(({ title, text }, index) => (
            <li key={title}>
              <button
                type="button"
                aria-current={index === step ? 'step' : undefined}
                onClick={() => setStep(index)}
                className={`flex w-full gap-5 rounded-xl p-4 text-left transition-colors ${
                  index === step ? 'bg-block-cream' : 'hover:bg-background-muted'
                }`}
              >
                <span
                  aria-hidden
                  className="w-8 shrink-0 font-display text-[2.75rem] font-black leading-[0.85] tracking-tight"
                >
                  {index + 1}
                </span>
                <span>
                  <span className="block text-title3 text-text-primary">{title}</span>
                  <span className="mt-1 block text-body text-text-secondary">{text}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>
      <div className="flex justify-center rounded-2xl rounded-tr-arc-lg bg-accent-solid px-4 pb-10 pt-14 sm:rounded-tr-arc-xl sm:py-14">
        <div className="relative h-[35rem] w-[18.5rem] max-w-full overflow-hidden rounded-[2.75rem] border-[10px] border-ink bg-surface-default text-text-primary">
          {step === 0 ? (
            <div className="flex h-full flex-col px-4 pb-5 pt-8 motion-safe:animate-rise">
              <AppOfferCard
                locale={locale}
                title={m.sample.title}
                when={m.sample.when}
                venue={m.sample.venue}
                category="kochen_essen"
                dealPriceCents={3900}
                originalPriceCents={6500}
                discount={40}
              />
              <Button type="button" size="lg" className="mt-auto w-full" onClick={() => setStep(1)}>
                {m.get}
              </Button>
            </div>
          ) : step === 1 ? (
            <ScanTicket onScanned={() => setStep(2)} />
          ) : (
            <div
              role="status"
              className="flex h-full flex-col items-center bg-block-sky px-5 pb-6 pt-12 text-center motion-safe:animate-rise"
            >
              <p className="text-title1">{m.done}</p>
              <p className="mt-1 text-body">{m.doneText}</p>
              <Figure figure={jubel} className="mt-6 w-full" />
              <Button
                type="button"
                variant="secondary"
                className="mt-auto"
                onClick={() => setStep(0)}
              >
                <RotateCcw aria-hidden />
                {m.again}
              </Button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/** Ticket, das man zum Scanner zieht. Ein Tipp darauf macht dasselbe von allein. */
function ScanTicket({ onScanned }: { onScanned: () => void }) {
  const { t } = useT();
  const m = t.start.how;
  const [offset, setOffset] = useState<number | null>(null);
  const [scanning, setScanning] = useState(false);
  const start = useRef<number | null>(null);
  const skipClick = useRef(false);

  useEffect(() => {
    if (!scanning) return;
    const timer = setTimeout(onScanned, prefersReducedMotion() ? 0 : 900);
    return () => clearTimeout(timer);
  }, [onScanned, scanning]);

  const pointer = {
    onPointerDown(event: PointerEvent<HTMLButtonElement>) {
      skipClick.current = false;
      if (scanning || event.button !== 0) return;
      start.current = event.clientY;
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerMove(event: PointerEvent<HTMLButtonElement>) {
      if (start.current === null) return;
      setOffset(Math.min(24, Math.max(-190, event.clientY - start.current)));
    },
    onPointerUp(event: PointerEvent<HTMLButtonElement>) {
      if (start.current === null) return;
      const distance = event.clientY - start.current;
      start.current = null;
      setOffset(null);
      skipClick.current = Math.abs(distance) > TAP_TOLERANCE;
      if (distance < SCAN_AT) setScanning(true);
    },
    onPointerCancel() {
      start.current = null;
      setOffset(null);
    },
  };

  const near = scanning || (offset ?? 0) < SCAN_AT;
  return (
    <div className="relative h-full bg-sand-100 motion-safe:animate-rise">
      <div className="absolute inset-x-6 top-0 h-52 rounded-b-2xl bg-ink px-4 pt-7 text-center text-text-inverse">
        <p className="text-caption font-semibold">{m.scanner}</p>
        <span
          aria-hidden
          className={`mx-auto mt-3 grid size-28 place-items-center rounded-xl border-4 border-dashed transition-colors ${
            near ? 'border-accent-solid text-accent-solid' : 'border-sand-500 text-sand-500'
          }`}
        >
          <ScanLine className="size-10" />
        </span>
      </div>
      <p className="absolute inset-x-4 top-[14.25rem] flex items-center justify-center gap-1.5 text-subhead font-semibold">
        <ArrowUp aria-hidden className="size-4 [--nudge:-4px] motion-safe:animate-nudge" />
        {m.drag}
      </p>
      <button
        type="button"
        aria-label={m.show}
        {...pointer}
        onClick={() => {
          if (!skipClick.current) setScanning(true);
          skipClick.current = false;
        }}
        className={`absolute inset-x-9 top-[17rem] cursor-grab touch-none select-none rounded-2xl rounded-tr-arc-md bg-accent-solid px-4 pb-5 pt-5 text-center active:cursor-grabbing ${
          offset === null
            ? 'transition-transform duration-500 ease-out motion-reduce:transition-none'
            : ''
        }`}
        style={{ transform: `translateY(${scanning ? -202 : (offset ?? 0)}px)` }}
      >
        <QrArt className="mx-auto size-24" />
        <span className="mt-2.5 block font-display text-[1.5rem] font-black leading-none tracking-[0.06em]">
          K7Q-4MX
        </span>
        <span className="mt-2 block text-footnote font-semibold">{m.sample.title}</span>
        <span className="block text-footnote">{m.sample.when}</span>
      </button>
    </div>
  );
}
