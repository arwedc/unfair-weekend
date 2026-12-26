import { describe, expect, it } from 'vitest';
import { captchaOptions } from './captcha';

describe('captchaOptions', () => {
  it('reicht nur ein vorhandenes Ergebnis weiter', () => {
    const data = new FormData();
    expect(captchaOptions(data)).toEqual({});
    data.set('captcha', '');
    expect(captchaOptions(data)).toEqual({});
    data.set('captcha', 'abc');
    expect(captchaOptions(data)).toEqual({ captchaToken: 'abc' });
  });
});
