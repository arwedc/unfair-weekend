import { describe, expect, it } from 'vitest';
import { getMessages } from '@/lib/i18n/messages';
import { EXAMPLES, FIRST_ROOM, nextRoom, ROOM_WIDTH, ROOMS, SPOTS } from './rooms';

describe('Räume', () => {
  it('kommen reihum dran, jeder einmal, und am Ende wieder der erste', () => {
    const seen = ROOMS.reduce(
      (list) => [...list, nextRoom(list.at(-1) ?? FIRST_ROOM)],
      [FIRST_ROOM],
    );
    expect(new Set(seen)).toEqual(new Set(ROOMS));
    expect(seen.at(-1)).toBe(FIRST_ROOM);
  });

  it('haben ihren freien Platz dort, wo man ihn sieht', () => {
    for (const { x, y } of Object.values(SPOTS)) {
      expect(x).toBeGreaterThan(ROOM_WIDTH * 0.25);
      expect(x).toBeLessThan(ROOM_WIDTH * 0.75);
      expect(y).toBeLessThan(120);
    }
  });

  it('zeigen Beispiele, die auch in der App möglich wären', () => {
    for (const { time, dealPriceCents, originalPriceCents } of Object.values(EXAMPLES)) {
      expect(time).toMatch(/^(1[6-9]|2[0-1]):[0-5]0$/);
      expect(dealPriceCents).toBeLessThan(originalPriceCents);
    }
  });

  it('sagen in beiden Sprachen, dass es Beispiele sind', () => {
    expect(getMessages('de').start.visit.example).toMatch(/^Beispiel/);
    expect(getMessages('en').start.visit.example).toMatch(/^Example/);
  });
});
