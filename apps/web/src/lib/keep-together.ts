/** Hält „19:30–22:00“ und „48143 Münster“ zusammen, wenn eine Zeile umbricht. */
export function keepTogether(text: string): string {
  return text.replace(/(\d)–(?=\d)/g, '$1\u2060–\u2060').replace(/(\d{5}) (?=\S)/g, '$1\u00a0');
}
