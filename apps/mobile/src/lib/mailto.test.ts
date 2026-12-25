import { describe, expect, it } from 'vitest';

import { mailtoUrl } from './mailto';

describe('mailtoUrl', () => {
  it('verschlüsselt Umlaute, Sonderzeichen und Leerzeichen', () => {
    expect(mailtoUrl({ to: 'hilfe@example.com', subject: 'Frage & Antwort für Käthe?' })).toBe(
      'mailto:hilfe@example.com?subject=Frage%20%26%20Antwort%20f%C3%BCr%20K%C3%A4the%3F',
    );
  });

  it('behält Zeilenumbrüche im Text', () => {
    expect(mailtoUrl({ to: 'hilfe@example.com', subject: 'Hallo', text: 'eins\nzwei' })).toBe(
      'mailto:hilfe@example.com?subject=Hallo&body=eins%0D%0Azwei',
    );
  });

  it('verdoppelt vorhandene Windows-Umbrüche nicht', () => {
    expect(mailtoUrl({ to: 'a@example.com', subject: 'x', text: 'eins\r\nzwei' })).toMatch(
      /body=eins%0D%0Azwei$/,
    );
  });
});
