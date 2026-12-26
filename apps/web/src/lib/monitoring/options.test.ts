import { getDefaultIntegrations } from '@sentry/nextjs';
import { describe, expect, it } from 'vitest';
import { sentryOptions } from './options';

describe('sentryOptions', () => {
  it('lässt nur, was für den Fehler selbst nötig ist', () => {
    const names = sentryOptions.integrations(getDefaultIntegrations({})).map(({ name }) => name);
    expect(names).toContain('OnUncaughtException');
    for (const name of names) expect(name).not.toMatch(/http|fetch|request|session|console/i);
    // Neue Teile nach einem Update fallen hier auf
    expect(names.sort()).toMatchInlineSnapshot(`
      [
        "AwsLambdaWeb",
        "ChildProcess",
        "Context",
        "ContextLines",
        "ConversationId",
        "Dedupe",
        "EventFilters",
        "Express",
        "Fastify",
        "FunctionToString",
        "Hapi",
        "Hono",
        "Koa",
        "LinkedErrors",
        "McpServer",
        "Nitro",
        "NodeSystemError",
        "ORPC",
        "OnUncaughtException",
        "OnUnhandledRejection",
        "WorkerThreads",
      ]
    `);
  });
});
