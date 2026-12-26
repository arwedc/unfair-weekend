import { describe, expect, it, vi } from 'vitest';
import { PARTS } from '@/components/figures/people-parts.generated';
import { PALETTE, SLOTS } from '@/components/figures/people.generated';
import {
  decodeLook,
  encodeLook,
  HEADSCARF,
  LOOK_PARTS,
  lookColors,
  lookParts,
  nextLook,
  randomLook,
} from './look';

// Die Zeichnungen sind nur für den Server, der Test läuft außerhalb von Next.js.
vi.mock('server-only', () => ({}));

/** Zufall, der bei jedem Lauf gleich ist. */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

describe('Aussehen in der Schlange', () => {
  it('überlebt Hin- und Rückweg', () => {
    const look = { pose: 4, top: 1, head: 7, skin: 2, hair: 3, outfit: 6, legs: 1 };
    expect(decodeLook(encodeLook(look))).toEqual(look);
  });

  it('macht aus jedem gespeicherten Code eine Person', () => {
    // Die Datenbank erlaubt 4 bis 12 Zeichen aus 0–9 und a–z.
    for (const code of ['0000', 'zzzzzzzzzzzz', '00a1b2', '2031502', 'q9x4']) {
      const look = decodeLook(code);
      for (const part of Object.values(lookParts(look))) expect(PARTS, code).toHaveProperty(part);
      for (const color of Object.values(lookColors(look))) expect(color).toMatch(/^#[0-9A-F]{6}$/);
    }
  });

  it('zufällige Personen passen zur Datenbank und wechseln beim Würfeln sichtbar', () => {
    const random = seeded(7);
    let previous = randomLook(undefined, random);
    for (let i = 0; i < 300; i++) {
      const next = randomLook(previous, random);
      expect(next).toMatch(/^[0-9a-z]{4,12}$/);
      expect(decodeLook(next).head).not.toBe(decodeLook(previous).head);
      expect(decodeLook(next).outfit).not.toBe(decodeLook(previous).outfit);
      previous = next;
    }
  });

  it('wechselt beim Umziehen nur das eine Teil und kommt reihum wieder an', () => {
    const start = encodeLook({ pose: 1, top: 0, head: 3, skin: 1, hair: 2, outfit: 3, legs: 1 });
    const mayChange = {
      head: 'head',
      hair: 'hair',
      skin: 'skin',
      top: 'top outfit pose',
      legs: 'legs',
    };
    for (const part of LOOK_PARTS) {
      const seen = new Set<string>();
      let code = start;
      do {
        const before = decodeLook(code);
        code = nextLook(code, part);
        const after = decodeLook(code);
        for (const key of Object.keys(before) as (keyof typeof before)[]) {
          if (!mayChange[part].includes(key))
            expect(after[key], `${part}: ${key}`).toBe(before[key]);
        }
        expect(seen.has(code), `${part}: ${code} doppelt`).toBe(false);
        seen.add(code);
      } while (code !== start);
      expect(seen.size).toBeGreaterThanOrEqual(part === 'legs' ? 3 : 4);
    }
  });

  it('bleibt auch bei einer eintönigen Person nicht hängen', () => {
    const dull = encodeLook({ pose: 0, top: 0, head: 0, skin: 0, hair: 0, outfit: 6, legs: 0 });
    for (const part of LOOK_PARTS) expect(nextLook(dull, part)).not.toBe(dull);
  });

  it('nur unter dem Kopftuch sieht man keine Haare', () => {
    const bald = Object.entries(PARTS)
      .filter(
        ([name, shapes]) => /^head\d$/.test(name) && !shapes.some(([fill]) => fill === 'hair'),
      )
      .map(([name]) => name);
    expect(bald).toEqual([`head${HEADSCARF}`]);
  });

  it('kennt alle Farben der Zeichnungen', () => {
    const known = new Set<string>([...SLOTS, ...Object.keys(PALETTE)]);
    const unknown = Object.values(PARTS)
      .flat()
      .map(([fill]) => fill)
      .filter((fill) => !known.has(fill));
    expect(unknown).toEqual([]);
  });
});
