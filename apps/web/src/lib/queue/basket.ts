import { PERSON } from '@/components/figures/people.generated';

/** Plätze in der Kiepe als Zahlen, in den Maßen einer Person (120 × 320). */
export const BASKET_SPOTS = PERSON.packed.map((transform) => {
  const [x = 0, y = 0, angle = 0, scale = 1] = (transform.match(/-?[\d.]+/g) ?? []).map(Number);
  return { x, y, angle, scale };
});

/** Leinwand einer Ware im Regal. So passen alle sechs hinein, unten stehen sie auf dem Brett. */
export const GOOD_BOX = { x: -4, y: 4, width: 76, height: 130 } as const;

/** Von hier oben fallen Waren in die Kiepe, damit sie hinter ihrem Rand verschwinden. */
export const DROP = 40;
