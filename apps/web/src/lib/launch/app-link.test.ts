import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { ANDROID_PACKAGE, APP_SCHEME, appOfferLink, appStoreId } from './app-link';

const ID = '11111111-1111-4111-8111-111111111111';
const PLAY = 'https://play.google.com/store/apps/details?id=de.unfairweekend.app';

describe('Kennungen der App', () => {
  it('sind dieselben wie in apps/mobile/app.json', () => {
    const file = fileURLToPath(new URL('../../../../mobile/app.json', import.meta.url));
    const { expo } = JSON.parse(readFileSync(file, 'utf8')) as {
      expo: { scheme: string; android: { package: string } };
    };
    expect(APP_SCHEME).toBe(expo.scheme);
    expect(ANDROID_PACKAGE).toBe(expo.android.package);
  });
});

describe('appOfferLink', () => {
  it('nimmt auf dem iPhone und am Computer das Schema der App', () => {
    expect(appOfferLink(ID, 'ios', null)).toBe(`unfairweekend://angebot/${ID}`);
    expect(appOfferLink(ID, null, null)).toBe(`unfairweekend://angebot/${ID}`);
  });

  it('führt auf Android ohne App in den Store', () => {
    expect(appOfferLink(ID, 'android', { ios: null, android: PLAY })).toBe(
      `intent://angebot/${ID}#Intent;scheme=unfairweekend;package=de.unfairweekend.app;` +
        `S.browser_fallback_url=${encodeURIComponent(PLAY)};end`,
    );
  });

  it('kommt auf Android auch ohne Link zum Store aus', () => {
    expect(appOfferLink(ID, 'android', null)).toBe(
      `intent://angebot/${ID}#Intent;scheme=unfairweekend;package=de.unfairweekend.app;end`,
    );
  });
});

describe('appStoreId', () => {
  it.each([
    ['https://apps.apple.com/de/app/hereinspaziert/id6471234567', '6471234567'],
    ['https://apps.apple.com/de/app/hereinspaziert/id6471234567?pt=1', '6471234567'],
    ['https://apps.apple.com/de', null],
    [null, null],
  ])('%s', (link, id) => {
    expect(appStoreId(link)).toBe(id);
  });
});
