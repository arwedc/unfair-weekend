/**
 * Zufall, der bei gleichem Startwert immer gleich ist. So zeichnen Server und Browser beim ersten
 * Bild dieselben Leute.
 */
export function steadyRandom(seed: number): () => number {
  let state = Math.max(1, Math.trunc(seed) % 2147483647);
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}
