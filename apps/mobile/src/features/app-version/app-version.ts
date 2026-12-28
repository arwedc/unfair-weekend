/** Version dieser App und das zuletzt ohne Store eingespielte Update. */
import { isRunningInExpoGo } from 'expo';
import * as Application from 'expo-application';
import Constants from 'expo-constants';
import * as Updates from 'expo-updates';

/** Version des installierten Builds, z. B. „1.0.0“. In Expo Go die aus app.json. */
export function appVersion(): string | null {
  if (isRunningInExpoGo()) return Constants.expoConfig?.version ?? null;
  return Application.nativeApplicationVersion ?? Constants.expoConfig?.version ?? null;
}

/** Stand des eingespielten Updates. `null`, wenn genau das läuft, was aus dem Store kam. */
export function lastUpdateAt(): Date | null {
  return Updates.isEnabled && !Updates.isEmbeddedLaunch ? Updates.createdAt : null;
}
