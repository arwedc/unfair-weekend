/** Tests der E-Mail-Bausteine aus supabase/functions/_shared/email (ohne Deno, ohne Netz). */
import { createHmac } from 'node:crypto';
import { WAITLIST_CONFIRM_DAYS } from '@repo/shared';
import { describe, expect, it } from 'vitest';
import { authEmails, verifySignature } from '../../../supabase/functions/_shared/email/auth.ts';
import { renderEmail } from '../../../supabase/functions/_shared/email/layout.ts';
import {
  notificationContent,
  type OutboxEmail,
} from '../../../supabase/functions/_shared/email/notifications.ts';
import {
  isAllowedRecipient,
  readConfig,
  sendEmail,
} from '../../../supabase/functions/_shared/email/provider.ts';
import { readMigrationFiles } from './migrations';

const SITE = 'https://example.com';
const FOOTER = { siteUrl: SITE, operator: 'Muster UG, Musterweg 1, Münster' };
const ENV: Record<string, string> = {
  EMAIL_PROVIDER: 'brevo',
  EMAIL_API_KEY: 'geheim',
  EMAIL_FROM: 'Hereinspaziert <hallo@example.com>',
  SITE_URL: 'https://example.com/',
};
const config = (extra: Record<string, string> = {}) =>
  readConfig((name) => ({ ...ENV, ...extra })[name]);

const PAYLOAD = {
  location_name: 'Café <Test>',
  city: 'Münster',
  offer_title: 'Pasta & Wein',
  offer_type: 'einzeltermin',
  starts_at: '2027-01-15T18:00:00+00:00',
  ends_at: '2027-01-15T21:00:00+00:00',
  reason: 'Zeile 1\nZeile 2',
  cause: 'admin',
  until: '2027-03-01T00:00:00+00:00',
  number: 42,
  mail_token: '0b7c9f1e-5d3a-4c86-9f20-1a2b3c4d5e6f',
  answer: 'Hallo,\ndein Konto ist wieder <b>frei</b>.',
};
const row = (kind: string, extra: Partial<OutboxEmail> = {}): OutboxEmail => ({
  kind,
  locale: 'de',
  first_name: 'Mia',
  payload: PAYLOAD,
  ...extra,
});

describe('Texte', () => {
  it('jede Art aus der Datenbank hat einen Text in beiden Sprachen', async () => {
    const sql = (await readMigrationFiles()).map((file) => file.sql).join('\n');
    const list = /create type public\.email_kind as enum \(([^)]*)\)/.exec(sql)?.[1] ?? '';
    const added = sql.matchAll(
      /alter type public\.email_kind add value (?:if not exists )?'(\w+)'/g,
    );
    const kinds = [...list.matchAll(/'(\w+)'/g), ...added].map((match) => match[1]!);
    expect(kinds).toContain('antrag_neu');
    expect(kinds).toContain('warteliste_start');
    for (const kind of kinds) {
      for (const locale of ['de', 'en'] as const) {
        const content = notificationContent(row(kind, { locale }), SITE);
        expect(content, kind).not.toBeNull();
        const mail = renderEmail(content!, locale, FOOTER);
        expect(mail.subject.length, kind).toBeGreaterThan(5);
        expect(mail.text + mail.html, kind).not.toMatch(/undefined|null|NaN|Invalid/);
        expect(mail.html, kind).not.toContain('<Test>');
      }
    }
  });

  it('nennt Termin in Berliner Zeit und die Nachricht des Anbieters', () => {
    const content = notificationContent(row('angebot_abgesagt'), SITE)!;
    const { text } = renderEmail(content, 'de', FOOTER);
    expect(text).toContain('19:00 Uhr');
    expect(text).toContain('> Zeile 1\n> Zeile 2');
    expect(text).not.toContain('Zahlung');
    expect(
      renderEmail(
        notificationContent(
          row('angebot_abgesagt', { payload: { ...PAYLOAD, paid: true } }),
          SITE,
        )!,
        'de',
        FOOTER,
      ).text,
    ).toContain('Deine Zahlung bekommst du vollständig zurück.');
  });

  it('erklärt automatische Sperren und kommt ohne Begründung und Namen aus', () => {
    const { text } = renderEmail(
      notificationContent(
        row('konto_gesperrt', {
          first_name: null,
          payload: { cause: 'no_show', until: PAYLOAD.until },
        }),
        SITE,
      )!,
      'de',
      FOOTER,
    );
    expect(text).toContain('Hallo,');
    expect(text).toContain('automatisch');
    expect(
      notificationContent(row('angebot_entfernt', { payload: { offer_title: 'X' } }), SITE)?.quote,
    ).toBeUndefined();
  });

  it('gibt bei unbekannter Art oder fehlenden Angaben null zurück', () => {
    expect(notificationContent(row('neu'), SITE)).toBeNull();
    expect(notificationContent(row('angebot_entfernt', { payload: {} }), SITE)).toBeNull();
    for (const kind of ['warteliste_bestaetigung', 'warteliste_start']) {
      expect(notificationContent(row(kind, { payload: { number: 42 } }), SITE), kind).toBeNull();
    }
  });

  it('Support: Die Mail an den Gast zitiert die Antwort, die ans Team verrät nichts', () => {
    const answer = renderEmail(notificationContent(row('support_antwort'), SITE)!, 'de', FOOTER);
    expect(answer.text).toContain('> Hallo,\n> dein Konto ist wieder <b>frei</b>.');
    expect(answer.html).not.toContain('<b>');
    expect(notificationContent(row('support_antwort', { payload: {} }), SITE)).toBeNull();

    const request = notificationContent(row('support_anfrage', { payload: {} }), SITE)!;
    expect(request.link?.url).toBe(`${SITE}/admin/support`);
    expect(request.quote).toBeUndefined();
  });

  it('Warteliste: Link zum eigenen Platz, kein Satz über ein Konto', () => {
    const place = `${SITE}/#platz=${PAYLOAD.mail_token}`;
    for (const locale of ['de', 'en'] as const) {
      const confirm = notificationContent(row('warteliste_bestaetigung', { locale }), SITE)!;
      expect(confirm.link?.url).toBe(place);
      const launch = notificationContent(row('warteliste_start', { locale }), SITE)!;
      expect(launch.link?.url).toBe(SITE);
      expect(launch.footerLink?.url).toBe(place);
      for (const content of [confirm, launch]) {
        const mail = renderEmail(content, locale, FOOTER);
        expect(mail.subject).toMatch(/^(Nummer|Number) 42\b/);
        expect(mail.html).toContain(`href="${place}"`);
        expect(mail.text).toContain(place);
        expect(mail.text).not.toMatch(/Konto|account/);
      }
    }
  });

  it('Warteliste: Die Mail nennt dieselbe Frist wie die Datenbank', () => {
    const text = (locale: 'de' | 'en') =>
      renderEmail(
        notificationContent(row('warteliste_bestaetigung', { locale }), SITE)!,
        locale,
        FOOTER,
      ).text;
    expect(text('de')).toContain(`nach ${WAITLIST_CONFIRM_DAYS} Tagen`);
    expect(text('en')).toContain(`after ${WAITLIST_CONFIRM_DAYS} days`);
  });

  it('Warteliste: Die Probe ist als solche zu erkennen und führt zu keinem Platz', () => {
    for (const kind of ['warteliste_bestaetigung', 'warteliste_start']) {
      const content = notificationContent(
        row(kind, { payload: { number: 42, test: true } }),
        SITE,
      )!;
      const mail = renderEmail(content, 'de', FOOTER);
      expect(mail.subject, kind).toMatch(/^Probe: Nummer 42/);
      expect(mail.html, kind).not.toContain('#platz');
    }
  });

  it('lässt keine Umbrüche in den Betreff', () => {
    const mail = renderEmail(
      { subject: 'A\r\nBcc: x@example.com', title: 'T', text: [] },
      'de',
      FOOTER,
    );
    expect(mail.subject).toBe('A Bcc: x@example.com');
  });
});

describe('Anmelde-Mails', () => {
  const event = (action: string, extra = {}, user = {}) => ({
    user: { email: 'mia@example.com', user_metadata: { first_name: 'WERBUNG' }, ...user },
    email_data: { token: '123456', email_action_type: action, ...extra },
  });

  it.each(['signup', 'recovery', 'magiclink', 'email', 'reauthentication'])(
    '%s: Code an die Adresse',
    (action) => {
      const [mail, ...rest] = authEmails(event(action));
      expect(rest).toEqual([]);
      expect(mail?.to).toBe('mia@example.com');
      const rendered = renderEmail(mail!.content, mail!.locale, FOOTER);
      expect(rendered.text).toContain('123456');
      expect(rendered.html).not.toContain('WERBUNG');
    },
  );

  it('Sprache aus dem Konto', () => {
    expect(
      authEmails(event('signup', {}, { user_metadata: { locale: 'en' } }))[0]?.content.title,
    ).toBe('Confirm your email address');
  });

  it('Adresse ändern: token an die alte, token_new an die neue', () => {
    const mails = authEmails(
      event('email_change', { token_new: '654321' }, { new_email: 'neu@example.com' }),
    );
    expect(mails.map((mail) => [mail.to, mail.content.code])).toEqual([
      ['mia@example.com', '123456'],
      ['neu@example.com', '654321'],
    ]);
    expect(
      authEmails(event('email_change', {}, { new_email: 'neu@example.com' })).map(
        (mail) => mail.to,
      ),
    ).toEqual(['neu@example.com']);
  });

  it('Hinweise: Passwort geändert ja, unbekannte nein', () => {
    expect(authEmails(event('password_changed_notification'))).toHaveLength(1);
    expect(authEmails(event('mfa_factor_enrolled_notification'))).toEqual([]);
  });
});

describe('Signatur', () => {
  const key = Buffer.from('ein-geheimer-schluessel-zum-testen');
  const secret = `v1,whsec_${key.toString('base64')}`;
  const now = new Date('2027-01-01T12:00:00Z');
  const stamp = String(now.getTime() / 1000);
  const sign = (body: string, timestamp = stamp) =>
    `v1,${createHmac('sha256', key).update(`msg_1.${timestamp}.${body}`).digest('base64')}`;
  const headers = (signature: string, timestamp = stamp) =>
    new Headers({
      'webhook-id': 'msg_1',
      'webhook-timestamp': timestamp,
      'webhook-signature': signature,
    });

  it('nimmt nur unveränderte, frische Anfragen an', async () => {
    expect(await verifySignature(secret, headers(sign('{}')), '{}', now)).toBe(true);
    expect(await verifySignature(secret, headers(`v1,AAAA ${sign('{}')}`), '{}', now)).toBe(true);
    expect(await verifySignature(secret, headers(sign('{}')), '{"a":1}', now)).toBe(false);
    expect(await verifySignature('v1,whsec_YW5kZXJz', headers(sign('{}')), '{}', now)).toBe(false);
    expect(await verifySignature(secret, headers('v1,%%%'), '{}', now)).toBe(false);
    expect(await verifySignature(secret, new Headers(), '{}', now)).toBe(false);
    expect(await verifySignature('', headers(sign('{}')), '{}', now)).toBe(false);
    const old = String(now.getTime() / 1000 - 301);
    expect(await verifySignature(secret, headers(sign('{}', old), old), '{}', now)).toBe(false);
  });
});

describe('Versanddienst', () => {
  const mail = { subject: 'S', html: '<p>H</p>', text: 'T' };
  function fakeFetch(status: number) {
    const calls: { url: string; headers: Headers; body: Record<string, unknown> }[] = [];
    const run = ((url: string, init: RequestInit) => {
      calls.push({
        url,
        headers: new Headers(init.headers),
        body: JSON.parse(init.body as string) as Record<string, unknown>,
      });
      return Promise.resolve(new Response('{}', { status }));
    }) as typeof fetch;
    return { calls, run };
  }

  it('fehlende Einstellungen nennen nur den Namen', () => {
    expect(() => config({ EMAIL_API_KEY: ' ' })).toThrow('SECRET_FEHLT: EMAIL_API_KEY');
    expect(() => config({ EMAIL_PROVIDER: 'x' })).toThrow('SECRET_UNGUELTIG: EMAIL_PROVIDER');
    expect(() => config({ EMAIL_FROM: 'Hereinspaziert' })).toThrow('SECRET_UNGUELTIG: EMAIL_FROM');
    expect(config().from).toEqual({ name: 'Hereinspaziert', email: 'hallo@example.com' });
    expect(config({ EMAIL_FROM: 'hallo@example.com' }).from.name).toBe('Hereinspaziert');
    expect(config().footer.siteUrl).toBe(SITE);
  });

  it('Brevo', async () => {
    const { calls, run } = fakeFetch(201);
    expect(
      await sendEmail(config({ EMAIL_REPLY_TO: 'post@example.com' }), 'a@b.de', mail, {
        fetch: run,
      }),
    ).toEqual({ ok: true });
    expect(calls[0]?.url).toBe('https://api.brevo.com/v3/smtp/email');
    expect(calls[0]?.headers.get('api-key')).toBe('geheim');
    expect(calls[0]?.body).toEqual({
      sender: { name: 'Hereinspaziert', email: 'hallo@example.com' },
      to: [{ email: 'a@b.de' }],
      replyTo: { email: 'post@example.com' },
      subject: 'S',
      htmlContent: '<p>H</p>',
      textContent: 'T',
    });
  });

  it('Resend', async () => {
    const { calls, run } = fakeFetch(200);
    await sendEmail(config({ EMAIL_PROVIDER: 'resend' }), 'a@b.de', mail, {
      fetch: run,
      idempotencyKey: 'k1',
    });
    expect(calls[0]?.headers.get('authorization')).toBe('Bearer geheim');
    expect(calls[0]?.headers.get('idempotency-key')).toBe('k1');
    expect(calls[0]?.body).toMatchObject({
      from: 'Hereinspaziert <hallo@example.com>',
      to: ['a@b.de'],
    });
  });

  it('Fehler: aufhören bei Limit oder falschem Schlüssel, sonst nur diese Mail', async () => {
    const result = (status: number) =>
      sendEmail(config(), 'a@b.de', mail, { fetch: fakeFetch(status).run });
    expect(await result(429)).toEqual({ ok: false, error: 'HTTP_429', retry: true, stop: true });
    expect(await result(400)).toEqual({ ok: false, error: 'HTTP_400', retry: true, stop: false });
    const offline = (() => Promise.reject(new Error('offline'))) as typeof fetch;
    expect(await sendEmail(config(), 'a@b.de', mail, { fetch: offline })).toMatchObject({
      error: 'DIENST_NICHT_ERREICHBAR',
    });
  });

  it('EMAIL_ONLY_TO hält andere Adressen zurück', async () => {
    const limited = config({ EMAIL_ONLY_TO: 'Ben@Example.org, @team.de' });
    expect(isAllowedRecipient(limited, 'ben@example.org')).toBe(true);
    expect(isAllowedRecipient(limited, 'x@team.de')).toBe(true);
    expect(isAllowedRecipient(limited, 'x@nichtteam.de')).toBe(false);
    const { calls, run } = fakeFetch(201);
    expect(await sendEmail(limited, 'fremd@example.com', mail, { fetch: run })).toMatchObject({
      error: 'NICHT_FREIGEGEBEN',
      retry: false,
    });
    expect(calls).toEqual([]);
  });
});
