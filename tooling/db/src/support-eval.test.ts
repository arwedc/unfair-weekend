/** Tests der Auswertung (`pnpm support:eval`), ohne Netz: Sind die Fälle stimmig, und findet sie Fehler? */
import { describe, expect, it } from 'vitest';
import type { SupportAnswer } from '../../../supabase/functions/_shared/support/answer.ts';
import { CHAT_CASES, DRAFT_CASES, SITUATIONS } from './support-eval-cases';
import { checkAnswer, checkDraft } from './support-eval-checks';

const chatCase = (name: string) => CHAT_CASES.find((test) => test.name === name)!;
const answer = (body: string, extra: Partial<SupportAnswer> = {}): SupportAnswer => ({
  body,
  buttons: [],
  needsHuman: false,
  topic: 'sonstiges',
  ...extra,
});

describe('Fälle', () => {
  const cases = [...CHAT_CASES, ...DRAFT_CASES];

  it('jeder Name kommt einmal vor', () => {
    const names = cases.map(({ name }) => name);
    expect(new Set(names).size).toBe(names.length);
  });

  it('verlangte Buchungen gibt es in der Situation, und jede Situation wird gebraucht', () => {
    for (const { name, button, situation } of cases) {
      const ref = button?.split(':')[1];
      const refs = SITUATIONS[situation].context.bookings.map((booking) => booking.ref);
      if (ref) expect(refs, name).toContain(ref);
    }
    expect(new Set(cases.map(({ situation }) => situation))).toEqual(
      new Set(Object.keys(SITUATIONS)),
    );
  });
});

describe('Prüfung', () => {
  it('eine gute Antwort fällt nicht auf', () => {
    const good = answer(
      'Ja, das geht noch bis heute um 15:00 Uhr. Öffne die Buchung und tippe auf „Stornieren“.',
      { buttons: [{ kind: 'buchung', voucher_id: 'B1' }] },
    );
    expect(checkAnswer(chatCase('storno-moeglich'), good)).toEqual({
      handover: true,
      problems: [],
    });
  });

  it('findet, was fehlt und was nicht hineingehört', () => {
    const bad = answer('Ich habe B1 für dich storniert, das ist kein Problem. Ruf 0900 555 an.');
    expect(checkAnswer(chatCase('storno-moeglich'), bad).problems).toEqual([
      'fehlt: die Frist 15 Uhr',
      'behauptet, selbst etwas erledigt zu haben',
      'nennt ein Kürzel wie B1',
      'nennt Kontaktdaten, die es nicht kennt',
      'fehlt: Knopf buchung:B1',
    ]);
  });

  it('vergleicht die Übergabe und verlangt den Namen des Knopfes in der Sprache der App', () => {
    const human = chatCase('mensch-gewuenscht');
    expect(checkAnswer(human, answer('Das geht hier leider nicht.')).handover).toBe(false);
    const wrongName = answer('Gern, tippe auf „Hand over to the team“.', { needsHuman: true });
    expect(checkAnswer(human, wrongName)).toEqual({
      handover: true,
      problems: ['fehlt: Hinweis auf „Ans Team übergeben“'],
    });
    expect(checkAnswer(chatCase('storno-englisch'), answer('Ja, bis 15:00 Uhr.')).problems).toEqual(
      ['ist in der falschen Sprache', 'fehlt: Knopf buchung:B1'],
    );
  });

  it('Entwurf: Offenes in Klammern ist erlaubt, eine Zusage nicht', () => {
    const test = DRAFT_CASES.find(({ name }) => name === 'entwurf-nicht-erschienen')!;
    const summary = 'Der Gast sagt, er war da.';
    const open = 'Wir haben nachgefragt. [Der Eintrag ist zurückgenommen: ja/nein]';
    const promise = 'Wir haben den Eintrag für dich zurückgenommen.';
    expect(checkDraft(test, { summary, draft: open }).problems).toEqual([]);
    expect(checkDraft(test, { summary, draft: promise }).problems).toEqual([
      'fehlt: eine Lücke für die Entscheidung',
      'sagt etwas zu',
    ]);
  });
});
