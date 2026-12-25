import { STORAGE_LIMITS } from '@repo/shared';

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

/** Wert für `accept` am Dateifeld. */
export const IMAGE_ACCEPT = STORAGE_LIMITS.allowedImageTypes.join(',');

export function isAllowedImage(file: File): boolean {
  const allowed: readonly string[] = STORAGE_LIMITS.allowedImageTypes;
  return allowed.includes(file.type);
}

/** Neuer Name je Upload im Ordner des Besitzers, damit kein altes Bild aus dem Cache kommt. */
export function uploadPath(folder: string, file: File): string {
  return `${folder}/${crypto.randomUUID()}.${EXTENSIONS[file.type] ?? 'jpg'}`;
}
