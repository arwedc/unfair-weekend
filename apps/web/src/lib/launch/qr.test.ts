import { describe, expect, it } from 'vitest';
import { qrGrid, qrPicture } from './qr';

const draw = (text: string) =>
  qrGrid(text).map((row) => row.map((dark) => (dark ? '#' : '.')).join(''));

describe('qrGrid', () => {
  it('zeichnet denselben Code wie das Paket qrcode 1.5.4', () => {
    expect(draw('https://example.de/app')).toEqual([
      '#######.....#.##..#######',
      '#.....#.#.#.####..#.....#',
      '#.###.#..###......#.###.#',
      '#.###.#....##..#..#.###.#',
      '#.###.#.####.###..#.###.#',
      '#.....#....##.##..#.....#',
      '#######.#.#.#.#.#.#######',
      '..........#.###.#........',
      '#.#.#.#..##.##.##...#..#.',
      '..##...#.##.##....#.....#',
      '##.##.##...#..#....##.###',
      '#.#..#..#.#..#####.....#.',
      '..#...##.##..#..###..#.##',
      '...#.#.#.#.#.##.###..#..#',
      '#.###.#.#.#...#.#.##..###',
      '.#.#.#.#.#.#.#.##...#..#.',
      '#.###.#.#...##.#######...',
      '........#..######...##.##',
      '#######..#.##.###.#.##.##',
      '#.....#..##.##..#...##.##',
      '#.###.#.#..#..#.######.##',
      '#.###.#..#.#...#...####..',
      '#.###.#.###..#..#...#...#',
      '#.....#..#.#....#.#.##.#.',
      '#######.#...#..#####...##',
    ]);
  });

  it('wächst mit der Länge und hört bei 106 Zeichen auf', () => {
    const size = (length: number) => qrGrid('x'.repeat(length)).length;
    expect([14, 15, 26, 27, 42, 62, 84, 106].map(size)).toEqual([21, 25, 25, 29, 29, 33, 37, 41]);
    expect(() => size(107)).toThrow(RangeError);
  });
});

describe('qrPicture', () => {
  it('fasst Punkte nebeneinander zu Strichen zusammen', () => {
    const { size, path } = qrPicture('https://example.de/app');
    expect(size).toBe(25);
    // Oben links beginnt die erste Ecke, sieben Punkte breit.
    expect(path.startsWith('M0 0h7v1H0z')).toBe(true);
    const dark = [...path.matchAll(/h(\d+)v1/g)].reduce((sum, [, width]) => sum + Number(width), 0);
    expect(dark).toBe(draw('https://example.de/app').join('').split('#').length - 1);
  });
});
