import { describe, expect, it } from 'vitest';

import { readFunctionError } from './function-error';

const body = { error: { code: 'STRIPE_NICHT_ERREICHBAR' } };

describe('readFunctionError', () => {
  it('liest den Code auch aus einer Antwort, die keine echte Response ist (Expo)', async () => {
    expect(await readFunctionError({ json: () => Promise.resolve(body) })).toEqual(body);
    expect(await readFunctionError(new Response(JSON.stringify(body)))).toEqual(body);
  });

  it('kommt mit allem anderen zurecht', async () => {
    expect(await readFunctionError(new Response('kaputt'))).toBeNull();
    expect(await readFunctionError(new TypeError('Network request failed'))).toBeNull();
    expect(await readFunctionError(undefined)).toBeNull();
  });
});
