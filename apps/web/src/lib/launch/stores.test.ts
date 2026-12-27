import { describe, expect, it } from 'vitest';
import type { Waitlist } from '@/lib/waitlist/types';
import { isOpen, readStoreLink, storeFor } from './stores';

const LAUNCH = '2027-02-06T09:00:00Z';
const stores = { ios: 'https://example.com/ios', android: null };
const waitlist = (launchAt: string | null): Waitlist => ({
  status: { launchAt, people: 0, muenster: 0, koeln: 0, nextNumber: 1, partners: 0 },
  figures: [],
});

describe('isOpen', () => {
  it('öffnet genau zum Startdatum', () => {
    expect(isOpen(waitlist(LAUNCH), Date.parse(LAUNCH) - 1, stores)).toBe(false);
    expect(isOpen(waitlist(LAUNCH), Date.parse(LAUNCH), stores)).toBe(true);
  });

  it('bleibt ohne Startdatum oder ohne Link zu einem Store zu', () => {
    expect(isOpen(waitlist(null), Date.parse(LAUNCH), stores)).toBe(false);
    expect(isOpen(waitlist(LAUNCH), Date.parse(LAUNCH), null)).toBe(false);
  });

  it('verlässt sich ohne Antwort der Datenbank auf die Links', () => {
    expect(isOpen(null, Date.parse(LAUNCH), stores)).toBe(true);
    expect(isOpen(null, Date.parse(LAUNCH), null)).toBe(false);
  });
});

describe('readStoreLink', () => {
  it('nimmt nur vollständige https-Links', () => {
    expect(readStoreLink(' https://example.com/app ')).toBe('https://example.com/app');
    for (const value of [undefined, '', 'example.com', 'http://example.com', 'javascript:alert(1)'])
      expect(readStoreLink(value)).toBeNull();
  });
});

describe('storeFor', () => {
  const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15';

  it('erkennt Handys und Tablets', () => {
    expect(storeFor('Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X)')).toBe('ios');
    expect(storeFor('Mozilla/5.0 (Linux; Android 16; Pixel 9)')).toBe('android');
    expect(storeFor(mac, 5)).toBe('ios');
  });

  it('kennt am Computer keinen Store', () => {
    expect(storeFor(mac)).toBeNull();
    expect(storeFor('Mozilla/5.0 (Windows NT 10.0; Win64; x64)')).toBeNull();
  });
});
