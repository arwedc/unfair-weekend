/** Anmelden, Profil und Konto. Abläufe nach docs/BACKEND.md, Abschnitt „Rollen und Auth“. */
import * as AppleAuthentication from 'expo-apple-authentication';
import Constants from 'expo-constants';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import type { UserSignUpInput } from '@repo/shared';

import { removeAllAvatars } from '@/features/profile/avatar-api';
import { forgetDevice, unregisterDevice } from '@/features/push/push';
import { ApiError, toApiError } from '@/lib/api-error';
import { getLocale } from '@/lib/i18n/locale-store';
import { getMessages } from '@/lib/i18n/messages';
import { supabase } from '@/lib/supabase';

import {
  authCodeFromUrl,
  parseAccount,
  revealsAccount,
  supabaseSafeRedirectUrl,
  type Account,
} from './account';
import { runCaptcha } from './captcha';

/** Der Nutzer hat den Login selbst abgebrochen. Dafür zeigen wir keinen Fehler. */
export const CANCELLED = 'ABGEBROCHEN';

/** Texte der Anmeldung in der gewählten Sprache. */
const authText = () => getMessages(getLocale()).common.auth;

function authMessage(code: string): string | undefined {
  const m = authText();
  const map: Record<string, string> = {
    invalid_credentials: m.invalidCredentials,
    email_not_confirmed: m.emailNotConfirmed,
    weak_password: m.weakPassword,
    same_password: m.samePassword,
    user_already_exists: m.userExists,
    email_exists: m.userExists,
    email_address_not_authorized: m.emailNotAuthorized,
    otp_expired: m.otpExpired,
    over_email_send_rate_limit: m.confirmRateLimit,
    over_request_rate_limit: m.rateLimit,
    email_address_invalid: m.emailInvalid,
    captcha_failed: m.captchaFailed,
    provider_disabled: m.notSetUp,
    validation_failed: m.notSetUp,
  };
  return map[code];
}

interface AuthErrorLike {
  message?: string;
  code?: string | null;
  /** Nur bei `weak_password`: `length`, `characters` oder `pwned`. */
  reasons?: readonly string[];
}

/** Fehler von Supabase Auth in einen verständlichen Text übersetzen (nie den Rohtext zeigen). */
function toAuthError(error: AuthErrorLike): ApiError {
  const code = error.code ?? '';
  // Länge und Zeichen prüft die App schon selbst, übrig bleibt meist die Liste der Lecks.
  const onlyLeaked = error.reasons?.length === 1 && error.reasons[0] === 'pwned';
  const known = onlyLeaked ? authText().leakedPassword : authMessage(code);
  if (known) return new ApiError(code, known);
  const fallback = toApiError({ message: error.message });
  return fallback.code === 'OFFLINE' ? fallback : new ApiError(code || 'AUTH', authText().failed);
}

/**
 * Ergebnis des Bot-Schutzes für Supabase, leer solange er aus ist. Supabase verlangt es bei jeder
 * Anmeldung mit Passwort und bei allem, was eine E-Mail verschickt.
 */
async function captchaOptions(): Promise<{ captchaToken?: string }> {
  const result = await runCaptcha();
  if (result === null) return {};
  if (result === 'abbruch') throw new ApiError(CANCELLED, '');
  if (result === 'fehler') throw new ApiError('CAPTCHA', authText().captchaFailed);
  return { captchaToken: result.token };
}

export async function fetchAccount(): Promise<Account> {
  const { data, error } = await supabase.rpc('get_my_account');
  if (error) throw toApiError(error);
  const account = parseAccount(data);
  if (!account) throw new ApiError('KEIN_PROFIL', authText().accountLoadFailed);
  return account;
}

export async function updateProfile(firstName: string, lastName: string): Promise<void> {
  const { error } = await supabase.rpc('update_my_profile', {
    p_first_name: firstName,
    p_last_name: lastName,
  });
  if (error) throw toApiError(error);
}

/** Schickt einen Einmal-Code per E-Mail. Legt das Konto an, falls es noch keins gibt. */
export async function requestEmailCode(email: string): Promise<void> {
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      ...(await captchaOptions()),
      shouldCreateUser: true,
      data: { locale: getLocale() },
    },
  });
  if (error) throw toAuthError(error);
}

export async function verifyEmailCode(email: string, token: string): Promise<void> {
  const { error } = await supabase.auth.verifyOtp({ email, token, type: 'email' });
  if (error) throw toAuthError(error);
}

/** Anmeldung mit E-Mail und Passwort (auch für die Seed-Konten in der Entwicklung). */
export async function signInWithPassword(email: string, password: string): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
    options: await captchaOptions(),
  });
  if (error) throw toAuthError(error);
}

/**
 * Registriert einen Nutzer per E-Mail und Passwort. Gibt zurück, ob direkt eine Session besteht.
 * Vor- und Nachname übernimmt der Trigger `handle_new_user` aus den Metadaten ins Profil.
 * In der Sprache `locale` schreiben wir später die E-Mails.
 */
export async function signUpWithEmail(
  input: UserSignUpInput,
  name?: { firstName: string; lastName: string },
): Promise<boolean> {
  const { data, error } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      ...(await captchaOptions()),
      data: {
        ...(name ? { first_name: name.firstName, last_name: name.lastName } : {}),
        ...(input.age !== undefined ? { age: input.age } : {}),
        interests: input.interests,
        locale: getLocale(),
      },
      emailRedirectTo: authRedirectUrl(),
    },
  });
  if (error) throw toAuthError(error);
  // Bei „Confirm email“ meldet Supabase ein bestehendes Konto nicht als Fehler, sondern liefert
  // einen Platzhalter-Nutzer ohne Identitäten. Ohne Bestätigung kommt direkt `user_already_exists`.
  if (data.user?.identities?.length === 0) throw toAuthError({ code: 'user_already_exists' });
  return data.session !== null;
}

/** Bestätigt die Registrierung mit dem Code aus der E-Mail. Danach ist der Nutzer angemeldet. */
export async function confirmSignUpWithCode(email: string, code: string): Promise<void> {
  const { error } = await supabase.auth.verifyOtp({ email, token: code, type: 'signup' });
  if (error) throw toAuthError(error);
}

/** Schickt die Bestätigungs-E-Mail der Registrierung nochmal. */
export async function resendSignUpConfirmation(email: string): Promise<void> {
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email,
    options: { ...(await captchaOptions()), emailRedirectTo: authRedirectUrl() },
  });
  if (error) throw toAuthError(error);
}

/**
 * Schickt einen Code zum Zurücksetzen des Passworts (Vorlage „Reset Password“ mit `{{ .Token }}`).
 * Verrät nicht, ob es das Konto gibt: Auch dann läuft die App weiter zur Eingabe des Codes.
 */
export async function requestPasswordReset(email: string): Promise<void> {
  const { error } = await supabase.auth.resetPasswordForEmail(email, await captchaOptions());
  if (!error) return;
  if (!revealsAccount(error.code)) throw toAuthError(error);
  if (__DEV__) console.warn(`Es ging keine E-Mail raus: ${error.code}`);
}

/** Prüft den Code zum Zurücksetzen. Danach ist der Nutzer angemeldet und darf ein neues Passwort setzen. */
export async function verifyPasswordResetCode(email: string, code: string): Promise<void> {
  const { error } = await supabase.auth.verifyOtp({ email, token: code, type: 'recovery' });
  if (error) throw toAuthError(error);
}

export async function updatePassword(password: string): Promise<void> {
  const { error } = await supabase.auth.updateUser({ password });
  if (error) throw toAuthError(error);
}

export async function isAppleSignInAvailable(): Promise<boolean> {
  try {
    return await AppleAuthentication.isAvailableAsync();
  } catch {
    return false;
  }
}

/**
 * Sign in with Apple (nur iOS). Apple nennt den Namen nur beim allerersten Login,
 * deshalb geben wir ihn zurück, damit die App das Profil gleich füllen kann.
 */
export async function signInWithApple(): Promise<{ firstName: string; lastName: string }> {
  let credential: AppleAuthentication.AppleAuthenticationCredential;
  try {
    credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
    });
  } catch (error) {
    const code = (error as { code?: string }).code;
    if (code === 'ERR_REQUEST_CANCELED') throw new ApiError(CANCELLED, '');
    throw new ApiError('APPLE', authText().appleFailed);
  }
  if (!credential.identityToken) {
    throw new ApiError('APPLE', authText().appleFailed);
  }
  const { error } = await supabase.auth.signInWithIdToken({
    provider: 'apple',
    token: credential.identityToken,
  });
  if (error) throw toAuthError(error);
  return {
    firstName: credential.fullName?.givenName ?? '',
    lastName: credential.fullName?.familyName ?? '',
  };
}

/** Schema der App aus app.json (`scheme`). */
const APP_SCHEME = (() => {
  const scheme = Constants.expoConfig?.scheme;
  return (Array.isArray(scheme) ? scheme[0] : scheme) ?? 'unfairweekend';
})();

/**
 * Rücksprungadresse nach dem Browser-Login. Muss in Supabase unter „Redirect URLs“ erlaubt sein
 * (`exp://**`, `unfairweekend://**`). In Expo Go im WLAN wird daraus das App-Schema, weil
 * Supabase Adressen mit IP ablehnt (siehe `supabaseSafeRedirectUrl`).
 */
export function authRedirectUrl(): string {
  const path = 'auth/callback';
  return supabaseSafeRedirectUrl(Linking.createURL(path), APP_SCHEME, path);
}

/** Google-Login über den System-Browser (läuft auch in Expo Go). */
export async function signInWithGoogle(): Promise<void> {
  const redirectTo = authRedirectUrl();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo, skipBrowserRedirect: true },
  });
  if (error) throw toAuthError(error);
  if (!data.url) throw new ApiError('GOOGLE', authText().googleFailed);

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type !== 'success') throw new ApiError(CANCELLED, '');
  await completeSignInFromUrl(result.url);
}

/**
 * Schließt OAuth oder E-Mail-Bestätigung ab: tauscht den Einmal-Code aus der Rücksprung-URL
 * gegen eine Session. Wird auch von der Route /auth/callback genutzt, falls die URL als
 * Deep Link ankommt.
 *
 * Fertige Tokens aus einer URL nehmen wir nie an. Sonst könnte ein fremder Link die App
 * unbemerkt in ein anderes Konto einloggen.
 */
export async function completeSignInFromUrl(url: string): Promise<void> {
  const code = authCodeFromUrl(url);
  if (!code) throw new ApiError('AUTH', authText().failed);
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) throw toAuthError(error);
}

export async function signOut(): Promise<void> {
  // Erst das Gerät für Pushes abmelden, solange die Session noch gilt.
  await unregisterDevice();
  // Auch ohne Netz abmelden: lokal reicht, der Server-Token läuft von selbst ab.
  await supabase.auth.signOut({ scope: 'local' });
}

/** Löscht das Konto endgültig (Pflicht im App Store) und meldet ab. */
export async function deleteAccount(): Promise<void> {
  // Profilbilder vorher löschen: Die DB kann Dateien im Storage nicht selbst entfernen.
  const { data } = await supabase.auth.getSession();
  const userId = data.session?.user.id;
  if (userId) await removeAllAvatars(userId).catch(() => undefined);

  const { error } = await supabase.rpc('delete_my_account');
  if (error) throw toApiError(error);
  // Push-Tokens hat der Server mit dem Konto gelöscht, lokal nur vergessen.
  await forgetDevice();
  await supabase.auth.signOut({ scope: 'local' });
}
