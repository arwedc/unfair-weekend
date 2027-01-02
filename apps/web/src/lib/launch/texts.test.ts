import { describe, expect, it } from 'vitest';
import { getMessages } from '@/lib/i18n/messages';
import { onlyOneStore, openFaq } from './texts';

const t = getMessages('de');
const ios = 'https://apps.apple.com/de/app/hereinspaziert/id1';
const android = 'https://play.google.com/store/apps/details?id=hereinspaziert';

describe('onlyOneStore', () => {
  it('weist darauf hin, solange es die App erst in einem Store gibt', () => {
    expect(onlyOneStore(t, { ios, android })).toBeNull();
    expect(onlyOneStore(t, { ios, android: null })).toContain('iPhone');
    expect(onlyOneStore(t, { ios: null, android })).toContain('Android');
  });
});

describe('openFaq', () => {
  it('nennt nur die Stores, in denen es die App gibt', () => {
    const answer = (stores: Parameters<typeof openFaq>[1]) =>
      openFaq(t, stores, false).items[1]?.answer;
    expect(answer({ ios, android })).toContain('Google Play');
    expect(answer({ ios, android: null })).not.toContain('Google Play');
    expect(answer({ ios: null, android })).not.toContain('iPhone');
  });

  it('erklärt die Nummer nur, solange es die Warteliste noch gibt', () => {
    const { number } = t.start.open.faq;
    expect(openFaq(t, { ios, android }, true).items).toContainEqual(number);
    expect(openFaq(t, { ios, android }, false).items).not.toContainEqual(number);
  });
});
