import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createReconnect } from './reconnect';

let online = false;
let active = true;
const ping = vi.fn(() => (online ? Promise.resolve() : Promise.reject(new Error('kein Netz'))));
const onBack = vi.fn();

const seconds = (n: number) => vi.advanceTimersByTimeAsync(n * 1000);

beforeEach(() => {
  vi.useFakeTimers();
  online = false;
  active = true;
  ping.mockClear();
  onBack.mockClear();
});
afterEach(() => vi.useRealTimers());

describe('createReconnect', () => {
  it('meldet sich, sobald der Server wieder antwortet, und hört dann auf zu fragen', async () => {
    const lost = createReconnect({ ping, isActive: () => active, onBack });
    lost();
    await seconds(20);
    expect(ping).toHaveBeenCalled();
    expect(onBack).not.toHaveBeenCalled();

    online = true;
    await seconds(30);
    expect(onBack).toHaveBeenCalledTimes(1);

    const pings = ping.mock.calls.length;
    await seconds(300);
    expect(ping).toHaveBeenCalledTimes(pings);
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('fragt nur einmal, auch wenn viele Abfragen gleichzeitig scheitern', async () => {
    const lost = createReconnect({ ping, isActive: () => active, onBack });
    for (let i = 0; i < 10; i += 1) lost();
    await seconds(3);
    expect(ping).toHaveBeenCalledTimes(1);
  });

  it('fragt in wachsenden Abständen: 3, 6, 12, 24 und dann alle 30 Sekunden', async () => {
    const lost = createReconnect({ ping, isActive: () => active, onBack });
    lost();
    const at: number[] = [];
    for (let second = 1; second <= 110; second += 1) {
      const before = ping.mock.calls.length;
      await seconds(1);
      if (ping.mock.calls.length > before) at.push(second);
    }
    expect(at).toEqual([3, 9, 21, 45, 75, 105]);
  });

  it('fragt nicht, solange die App im Hintergrund ist', async () => {
    active = false;
    const lost = createReconnect({ ping, isActive: () => active, onBack });
    lost();
    await seconds(120);
    expect(ping).not.toHaveBeenCalled();

    active = true;
    online = true;
    await seconds(3);
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('wird nicht hektisch, wenn die Verbindung gleich wieder abreißt', async () => {
    online = true;
    // Der Server antwortet auf die kleine Anfrage, die Abfragen scheitern aber sofort wieder.
    const lost: () => void = createReconnect({
      ping,
      isActive: () => active,
      onBack: () => lost(),
    });
    lost();
    await seconds(110);
    expect(ping).toHaveBeenCalledTimes(6);
  });

  it('fängt nach einer stabilen Zeit wieder mit kurzen Abständen an', async () => {
    const lost = createReconnect({ ping, isActive: () => active, onBack });
    lost();
    await seconds(50);
    online = true;
    await seconds(30);
    expect(onBack).toHaveBeenCalledTimes(1);

    await seconds(120);
    lost();
    await seconds(3);
    expect(onBack).toHaveBeenCalledTimes(2);
  });
});
