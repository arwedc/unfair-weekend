import { describe, expect, it } from 'vitest';
import {
  parseSettings,
  readSettingsValues,
  SETTINGS_FIELDS,
  settingsToValues,
  type SettingsValues,
} from './settings';

const settings = {
  min_discount_percent: 20,
  cancel_deadline_hours: 2,
  reminder_hours_before: 24,
  max_active_vouchers: 10,
  max_claims_per_day: 20,
  no_show_limit: 3,
  block_days: 14,
};
const values = settingsToValues(settings);
const change = (changes: Partial<SettingsValues>) => parseSettings({ ...values, ...changes }, 'de');

describe('Einstellungen', () => {
  it('überträgt Werte ins Formular und unverändert zurück', () => {
    const formData = new FormData();
    for (const field of SETTINGS_FIELDS) formData.set(field, ` ${values[field]} `);
    expect(parseSettings(readSettingsValues(formData), 'de')).toEqual({ input: settings });
  });

  it('nimmt die Grenzwerte an', () => {
    expect(
      change({ min_discount_percent: '0', reminder_hours_before: '0' }).errors,
    ).toBeUndefined();
    expect(change({ block_days: '365', no_show_limit: '1' }).errors).toBeUndefined();
  });

  it('meldet leere Felder und Text, statt 0 zu speichern', () => {
    for (const text of ['', 'viel', '2,5', '-1', '1e2', '0x10']) {
      expect(change({ min_discount_percent: text }).errors, text).toEqual({
        min_discount_percent: 'Mindestrabatt: ganze Zahl von 0 bis 100.',
      });
    }
  });

  it('meldet jedes Feld außerhalb der Grenzen, auch auf Englisch', () => {
    const errors = parseSettings({ ...values, no_show_limit: '0', block_days: '366' }, 'en').errors;
    expect(Object.keys(errors ?? {})).toEqual(['no_show_limit', 'block_days']);
    expect(errors?.no_show_limit).toBe('No-show limit: whole number from 1 to 20.');
  });
});
