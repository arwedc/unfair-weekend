import type { StaticImageData } from 'next/image';
import { CITY, kiepe, WAVING, type FigureData } from './figures.generated';

const percent = (part: number, whole: number) => `${(part / whole) * 100}%`;

/** SVG aus `scripts/figures.ts`. Reine Deko: Screenreader überspringen sie. */
export function Drawing({
  image,
  priority = false,
  className,
  style,
}: {
  image: StaticImageData;
  /** Gleich beim Öffnen der Seite zu sehen, lädt deshalb zuerst. */
  priority?: boolean;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    // Zeichnungen sind klein und skalieren selbst, next/image bringt hier nichts.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={image.src}
      width={image.width}
      height={image.height}
      alt=""
      draggable={false}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      className={className}
      style={style}
    />
  );
}

/**
 * Figur der Marke, dieselbe wie in der App. Die Breite kommt über `className`. Köpfe, Hände und
 * der versetzte Schatten ragen bewusst über den Rahmen hinaus.
 */
export function Figure({
  figure,
  plane = false,
  scale,
  priority = false,
  className = '',
}: {
  /** Aus `figures.generated.ts`, z. B. `pause`. */
  figure: FigureData;
  /** Goldene Fläche hinter der Figur, für ruhige Hintergründe. Nicht jede Figur hat eine. */
  plane?: boolean;
  /** Feste Größe statt einer Breite. Mit demselben Faktor sind alle Personen gleich groß. */
  scale?: number;
  priority?: boolean;
  className?: string;
}) {
  const { image, size, bounds, plane: planePath } = figure;
  const [width, height] = size;
  const [left, top, imageWidth] = bounds;
  return (
    <span
      aria-hidden
      className={`pointer-events-none relative block max-w-full select-none ${className}`}
      style={{ aspectRatio: `${width} / ${height}`, width: scale ? width * scale : undefined }}
    >
      {plane && planePath ? (
        <svg viewBox={`0 0 ${width} ${height}`} className="absolute inset-0 size-full">
          <path d={planePath} className="fill-accent-solid" />
        </svg>
      ) : null}
      <Drawing
        image={image}
        priority={priority}
        className="absolute h-auto max-w-none"
        style={{
          left: percent(left, width),
          top: percent(top, height),
          width: percent(imageWidth, width),
        }}
      />
    </span>
  );
}

interface SceneProps {
  /**
   * `false`, wenn die Fläche auf dem Handy fehlt: Sofort geladene Bilder kämen dort trotzdem über
   * die Leitung.
   */
  priority?: boolean;
  className?: string;
}

/** Der Kiepenkerl. Er winkt einmal, außer jemand möchte weniger Bewegung. */
export function Kiepenkerl({ priority = true, className = '' }: SceneProps) {
  const { image, size, bounds } = kiepe;
  const [width, height] = size;
  const [left, top, imageWidth] = bounds;
  return (
    <span
      aria-hidden
      className={`pointer-events-none relative block select-none ${className}`}
      style={{ aspectRatio: `${width} / ${height}` }}
    >
      <picture>
        <source media="(prefers-reduced-motion: reduce)" srcSet={image.src} />
        <Drawing
          image={WAVING}
          priority={priority}
          className="absolute h-auto max-w-none"
          style={{
            left: percent(left, width),
            top: percent(top, height),
            width: percent(imageWidth, width),
          }}
        />
      </picture>
    </span>
  );
}

/** Münster im Kleinen für goldene Flächen: volle Breite, unten bündig, oben bleibt Himmel. */
export function City({ priority = true, className = '' }: SceneProps) {
  return (
    <span aria-hidden className={`pointer-events-none absolute inset-0 select-none ${className}`}>
      <Drawing
        image={CITY}
        priority={priority}
        className="absolute inset-x-0 bottom-0 h-auto w-full"
      />
    </span>
  );
}
