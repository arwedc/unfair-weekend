import type { Ref } from 'react';

/** Große Überschrift der Startseite in zwei Zeilen, ein Wort trägt einen Markerstrich. */
export function MarkedTitle({
  ref,
  id,
  first,
  before,
  marked,
  after,
}: {
  /** Damit der Fokus hierher springen kann, wenn sich die Seite darunter geändert hat. */
  ref?: Ref<HTMLHeadingElement>;
  id: string;
  /** Die erste Zeile. */
  first: string;
  /** Steht in der zweiten Zeile vor dem markierten Wort. */
  before?: string;
  marked: string;
  after: string;
}) {
  return (
    <h1
      ref={ref}
      id={id}
      tabIndex={ref ? -1 : undefined}
      className="text-hero text-text-primary outline-none lg:text-[length:var(--hero)]"
    >
      <span className="block">{first}</span>
      {before ? `${before} ` : null}
      <span className="relative inline-block">
        <span
          aria-hidden
          className="absolute -inset-x-[0.08em] bottom-[0.06em] h-[42%] -rotate-[1.5deg] rounded-[0.12em] bg-accent-solid"
        />
        <span className="relative">{marked}</span>
      </span>
      {after}
    </h1>
  );
}
