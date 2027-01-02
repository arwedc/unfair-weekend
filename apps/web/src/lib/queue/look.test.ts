import { describe, expect, it, vi } from 'vitest';
import { PARTS } from '@/components/figures/people-parts.generated';
import { PALETTE, SLOTS } from '@/components/figures/people.generated';
import { decodeLook, encodeLook, handsFree, lookColors, lookParts, randomLook } from './look';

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

  it('hat zu jedem Kopf und jeder Stimmung ein Gesicht, mit Bart ein eigenes', () => {
    for (let head = 0; head < 9; head++) {
      const look = { ...decodeLook('0000000'), head };
      for (const mood of ['open', 'happy'] as const) {
        const { face } = lookParts(look, mood);
        expect(PARTS).toHaveProperty(face);
        expect(face.startsWith('beard'), `Kopf ${head}`).toBe(head === 5);
      }
    }
  });

  it('ändert mit freien Händen nur die Haltung, nicht das Gesicht', () => {
    for (const code of ['4031502', '1012011', '3111302']) {
      expect(lookParts(decodeLook(handsFree(code))).face).toBe(lookParts(decodeLook(code)).face);
    }
  });

  it('ändert mit freien Händen nur die Haltung', () => {
    expect(decodeLook(handsFree('4031502'))).toEqual({ ...decodeLook('4031502'), pose: 0 });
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

  it('kennt alle Farben der Zeichnungen', () => {
    const known = new Set<string>([...SLOTS, ...Object.keys(PALETTE)]);
    const unknown = Object.values(PARTS)
      .flat()
      .map(([fill]) => fill)
      .filter((fill) => !known.has(fill));
    expect(unknown).toEqual([]);
  });
});
