import { settingsSchema, type SettingsInput } from '@repo/shared';
import { translateValidationMessage, type Locale } from '@repo/shared/i18n';

/** Felder des Formulars in der Reihenfolge der Seite, wie die Parameter von `update_settings`. */
export const SETTINGS_FIELDS = [
  'min_discount_percent',
  'cancel_deadline_hours',
  'reminder_hours_before',
  'max_active_vouchers',
  'max_claims_per_day',
  'no_show_limit',
  'block_days',
] as const satisfies readonly (keyof SettingsInput)[];
export type SettingsField = (typeof SETTINGS_FIELDS)[number];
export type SettingsValues = Record<SettingsField, string>;

export interface SettingsState {
  errors: Partial<Record<SettingsField, string>>;
  formError?: string;
  /** Eingaben zum Wiederbefüllen nach einem Fehler bzw. gespeicherte Werte. */
  values: SettingsValues;
  saved?: boolean;
}

function mapFields(read: (field: SettingsField) => string): SettingsValues {
  return Object.fromEntries(SETTINGS_FIELDS.map((field) => [field, read(field)])) as SettingsValues;
}

export function settingsToValues(settings: Record<SettingsField, number>): SettingsValues {
  return mapFields((field) => String(settings[field]));
}

export function readSettingsValues(formData: FormData): SettingsValues {
  return mapFields((field) => String(formData.get(field) ?? '').trim());
}

/** Prüft die Eingaben. Leere Felder und alles außer Ziffern gelten als Fehler, nicht als 0. */
export function parseSettings(
  values: SettingsValues,
  locale: Locale,
): { input: SettingsInput; errors?: never } | { input?: never; errors: SettingsState['errors'] } {
  const numbers = Object.fromEntries(
    SETTINGS_FIELDS.map((field) => [
      field,
      /^\d+$/.test(values[field]) ? Number(values[field]) : Number.NaN,
    ]),
  );
  const parsed = settingsSchema.safeParse(numbers);
  if (parsed.success) return { input: parsed.data };

  const errors: SettingsState['errors'] = {};
  for (const issue of parsed.error.issues) {
    const field = String(issue.path[0]) as SettingsField;
    errors[field] ??= translateValidationMessage(issue.message, locale);
  }
  return { errors };
}
