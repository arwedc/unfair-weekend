'use client';

import { Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { STORAGE_BUCKETS, STORAGE_LIMITS } from '@repo/shared';
import { CompanyLogo } from '@/components/company/company-logo';
import { Button, buttonClass, FieldError, Spinner } from '@/components/ui';
import { IMAGE_ACCEPT, isAllowedImage, uploadPath } from '@/lib/company/upload';
import { useT } from '@/lib/i18n/context';
import { createClient } from '@/lib/supabase/client';

/**
 * Logo des Unternehmens: lädt direkt in den Bucket `company-logos` unter `<company_id>/…`
 * und gibt den Pfad als verstecktes Feld `logo_path` ans Formular. Gespeichert wird er erst
 * mit dem Formular (update_my_company).
 */
export function LogoPicker({
  companyId,
  companyName,
  path,
  onPathChange,
  savedPath,
  error,
}: {
  companyId: string;
  companyName: string;
  path: string;
  onPathChange: (path: string) => void;
  /** Logo, das gerade in der DB steht. */
  savedPath: string;
  error?: string;
}) {
  const { t } = useT();
  const m = t.profile.logo;
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string>();
  const input = useRef<HTMLInputElement>(null);

  /** Noch nicht gespeicherten Upload wieder löschen, wenn er ersetzt oder entfernt wird. */
  function discardUnsaved(oldPath: string) {
    if (!oldPath || oldPath === savedPath || !oldPath.startsWith(`${companyId}/`)) return;
    void createClient().storage.from(STORAGE_BUCKETS.companyLogos).remove([oldPath]);
  }

  async function handleFile(file: File | undefined) {
    if (!file) return;
    setUploadError(undefined);
    if (!isAllowedImage(file)) return setUploadError(m.onlyTypes);
    if (file.size > STORAGE_LIMITS.companyLogoMaxBytes) return setUploadError(m.tooLarge);

    setUploading(true);
    const newPath = uploadPath(companyId, file);
    const { error: failed } = await createClient()
      .storage.from(STORAGE_BUCKETS.companyLogos)
      .upload(newPath, file, { contentType: file.type });
    setUploading(false);
    if (failed) return setUploadError(m.uploadFailed);
    discardUnsaved(path);
    onPathChange(newPath);
  }

  const shownError = uploadError ?? error;

  return (
    <div>
      <p className="mb-2 text-subhead font-semibold text-text-primary">{m.label}</p>
      <input type="hidden" name="logo_path" value={path} />
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <CompanyLogo
          name={companyName}
          path={path}
          className="size-20 rounded-[20px] text-title1"
        />
        <div className="flex min-w-0 flex-1 basis-52 flex-wrap gap-x-2 gap-y-1">
          <label
            className={buttonClass(
              'secondary',
              `cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-border-focus ${
                uploading ? 'pointer-events-none opacity-60' : ''
              }`,
            )}
          >
            {uploading ? <Spinner /> : <Upload aria-hidden />}
            {uploading ? m.uploading : path ? m.change : m.upload}
            <input
              ref={input}
              type="file"
              accept={IMAGE_ACCEPT}
              className="sr-only"
              disabled={uploading}
              onChange={(e) => {
                const file = e.target.files?.[0];
                // Gleich leeren, sonst reagiert das Feld nicht, wenn dieselbe Datei noch einmal kommt.
                e.target.value = '';
                void handleFile(file);
              }}
            />
          </label>
          {path ? (
            <Button
              type="button"
              variant="ghost"
              disabled={uploading}
              onClick={() => {
                discardUnsaved(path);
                onPathChange('');
                setUploadError(undefined);
                // Der Knopf verschwindet gleich, der Fokus soll in der Nähe bleiben.
                input.current?.focus();
              }}
            >
              {m.remove}
            </Button>
          ) : null}
        </div>
      </div>
      <div role="status">
        {shownError ? (
          <FieldError id="logo_path" error={shownError} />
        ) : (
          <p className="mt-2 text-footnote text-text-tertiary">{m.hint}</p>
        )}
      </div>
    </div>
  );
}
