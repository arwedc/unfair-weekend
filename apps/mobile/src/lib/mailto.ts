/** Link, der die Mail-App mit einer angefangenen E-Mail öffnet (RFC 6068). Reine Logik mit Tests. */
export function mailtoUrl(mail: { to: string; subject: string; text?: string }): string {
  // Zeilenumbrüche in E-Mails bestehen aus zwei Zeichen, sonst verschlucken manche Apps sie.
  const encode = (value: string) => encodeURIComponent(value.replace(/\r?\n/g, '\r\n'));
  const fields = [`subject=${encode(mail.subject)}`];
  if (mail.text) fields.push(`body=${encode(mail.text)}`);
  return `mailto:${mail.to}?${fields.join('&')}`;
}
