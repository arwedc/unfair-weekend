'use client';

import { Check, ImagePlus, Images, Star, Trash2 } from 'lucide-react';
import { startTransition, useRef, useState, type DragEvent } from 'react';
import { OFFER_LIMITS, STORAGE_BUCKETS, STORAGE_LIMITS } from '@repo/shared';
import { storageImageUrl } from '@repo/shared/utils';
import type { LocationImagesState } from '@/app/(portal)/profil/actions';
import { Button, Card, FieldError, Spinner } from '@/components/ui';
import { IMAGE_ACCEPT, isAllowedImage, uploadPath } from '@/lib/company/upload';
import { useT } from '@/lib/i18n/context';
import { createClient } from '@/lib/supabase/client';
import { SUPABASE_URL } from '@/lib/supabase/env';
import { useConfirm } from '@/lib/use-confirm';
import { useFormAction } from '@/lib/use-form-action';

/**
 * Bilder des Standorts. Hochladen, Reihenfolge und Entfernen speichern sich von selbst. Klappt das
 * nicht, bleibt der neue Stand sichtbar und lässt sich noch einmal speichern.
 */
export function LocationImages({
  locationId,
  initialPaths,
  action,
  onPathsChange,
}: {
  locationId: string;
  initialPaths: string[];
  action: (prev: LocationImagesState, formData: FormData) => Promise<LocationImagesState>;
  /** Für die Vorschau daneben. */
  onPathsChange?: (paths: string[]) => void;
}) {
  const { t } = useT();
  const m = t.profile.locationImages;
  const [state, saveAction, saving] = useFormAction(
    action,
    { paths: initialPaths },
    ({ paths }, error) => ({ paths, error }),
  );
  const [paths, setPaths] = useState(initialPaths);
  // Der neueste Stand auch dann, wenn während eines Uploads ein Bild entfernt wird.
  const latest = useRef(initialPaths);
  const title = useRef<HTMLHeadingElement>(null);
  const [uploads, setUploads] = useState<{ id: string; url: string }[]>([]);
  const [uploadError, setUploadError] = useState<string>();
  const [dragging, setDragging] = useState(false);
  const uploading = uploads.length > 0;
  const max = OFFER_LIMITS.imagesMax;
  const free = max - paths.length - uploads.length;

  function save(next: string[]) {
    latest.current = next;
    setPaths(next);
    onPathsChange?.(next);
    const formData = new FormData();
    for (const path of next) formData.append('image_paths', path);
    startTransition(() => saveAction(formData));
  }

  async function addFiles(files: File[]) {
    if (files.length === 0 || free <= 0) return;
    const selected = files.slice(0, free);
    if (!selected.every(isAllowedImage)) return setUploadError(m.onlyTypes);
    if (selected.some((file) => file.size > STORAGE_LIMITS.offerImageMaxBytes)) {
      return setUploadError(m.tooLarge);
    }
    setUploadError(files.length > free ? m.tooMany(max) : undefined);

    const pending = selected.map((file) => ({
      id: crypto.randomUUID(),
      url: URL.createObjectURL(file),
    }));
    setUploads((current) => [...current, ...pending]);
    const bucket = createClient().storage.from(STORAGE_BUCKETS.offerImages);
    const results = await Promise.all(
      selected.map(async (file) => {
        const path = uploadPath(locationId, file);
        const { error } = await bucket.upload(path, file, { contentType: file.type });
        return error ? null : path;
      }),
    );
    const uploaded = results.filter((path) => path !== null);
    if (uploaded.length < selected.length) setUploadError(m.uploadFailed);
    if (uploaded.length > 0) save([...latest.current, ...uploaded]);
    setUploads((current) => current.filter(({ id }) => !pending.some((item) => item.id === id)));
    for (const { url } of pending) URL.revokeObjectURL(url);
  }

  /** Nach „Entfernen“ und „Als Titelbild“ ist der Knopf weg, der Fokus soll in der Karte bleiben. */
  function keepFocus() {
    title.current?.focus({ preventScroll: true });
  }

  function remove(path: string) {
    // Gespeicherte Bilder löscht die Action. Was nie gespeichert wurde, räumen wir hier auf.
    if (!state.paths.includes(path) && path.startsWith(`${locationId}/`)) {
      void createClient().storage.from(STORAGE_BUCKETS.offerImages).remove([path]);
    }
    save(latest.current.filter((item) => item !== path));
    keepFocus();
  }

  function makeMain(path: string) {
    save([path, ...latest.current.filter((item) => item !== path)]);
    keepFocus();
  }

  const dropZone = {
    onDragOver: (event: DragEvent) => {
      if (free <= 0 || !event.dataTransfer.types.includes('Files')) return;
      event.preventDefault();
      setDragging(true);
    },
    onDragLeave: (event: DragEvent) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
    },
    onDrop: (event: DragEvent) => {
      event.preventDefault();
      setDragging(false);
      void addFiles([...event.dataTransfer.files]);
    },
  };

  const fileInput = (
    <input
      type="file"
      accept={IMAGE_ACCEPT}
      multiple
      className="sr-only"
      onChange={(event) => {
        const files = [...(event.target.files ?? [])];
        // Gleich leeren, sonst reagiert das Feld nicht, wenn dieselbe Datei noch einmal kommt.
        event.target.value = '';
        void addFiles(files);
      }}
    />
  );
  const zoneClass = `cursor-pointer border-2 border-dashed text-center transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-border-focus ${
    dragging
      ? 'border-accent-strong bg-accent-subtle'
      : 'border-border-strong hover:border-ink hover:bg-background-subtle'
  }`;

  return (
    <Card id="bilder" className="scroll-mt-6 p-5 sm:p-7" {...dropZone}>
      <h2 ref={title} tabIndex={-1} className="text-title3 text-text-primary">
        {m.title}
      </h2>
      <p className="mt-1 text-callout text-text-secondary">{m.intro}</p>

      {paths.length === 0 && !uploading ? (
        <label className={`mt-5 flex flex-col items-center rounded-card px-6 py-10 ${zoneClass}`}>
          <span
            aria-hidden
            className="grid h-16 w-[4.5rem] place-items-center rounded-lg rounded-tr-arc-sm bg-accent-solid text-accent-on-solid"
          >
            <Images className="size-7" />
          </span>
          <span className="mt-4 text-body-strong text-text-primary">{m.addFirst}</span>
          <span className="text-callout text-text-secondary max-lg:hidden">{m.drop}</span>
          <span className="mt-2 max-w-sm text-footnote text-text-tertiary">{m.emptyText}</span>
          {fileInput}
        </label>
      ) : (
        <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {paths.map((path, index) => (
            <ImageTile
              key={path}
              src={storageImageUrl(SUPABASE_URL, STORAGE_BUCKETS.offerImages, path)}
              index={index}
              onMakeMain={() => makeMain(path)}
              onRemove={() => remove(path)}
            />
          ))}
          {uploads.map(({ id, url }, index) => (
            <li
              key={id}
              className={`relative aspect-4/3 overflow-hidden rounded-image bg-background-muted ${
                paths.length + index === 0 ? 'col-span-2 row-span-2' : ''
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt="" className="size-full object-cover opacity-50" />
              <span className="absolute inset-0 grid place-items-center text-text-primary">
                <span className="grid size-10 place-items-center rounded-full bg-surface-default">
                  <Spinner className="size-5" />
                </span>
              </span>
            </li>
          ))}
          {free > 0 ? (
            <li>
              <label
                className={`flex aspect-4/3 flex-col items-center justify-center gap-1.5 rounded-image p-2 ${zoneClass}`}
              >
                <ImagePlus aria-hidden className="size-6 text-text-tertiary" />
                <span className="text-footnote font-semibold text-text-secondary">{m.add}</span>
                {fileInput}
              </label>
            </li>
          ) : null}
        </ul>
      )}

      <div role="status" className="mt-3 text-footnote text-text-tertiary">
        {uploading || saving ? (
          <span className="inline-flex items-center gap-2 text-text-secondary">
            <Spinner className="size-3.5" />
            {uploading ? m.uploading : t.common.saving}
          </span>
        ) : uploadError ? (
          <FieldError id="bilder" error={uploadError} />
        ) : state.error ? (
          <span className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <FieldError id="bilder" error={state.error} />
            <Button type="button" variant="secondary" size="sm" onClick={() => save(paths)}>
              {m.retry}
            </Button>
          </span>
        ) : state.saved ? (
          <span className="inline-flex items-center gap-1.5 text-status-success-text">
            <Check aria-hidden className="size-4" strokeWidth={2.5} />
            {m.saved}
          </span>
        ) : (
          m.hint(max)
        )}
      </div>
    </Card>
  );
}

const iconButton =
  'grid size-9 place-items-center rounded-full bg-surface-default text-text-primary transition-colors hover:bg-gold-100';

/** Ein Bild. Das erste ist groß und heißt „Titelbild“. */
function ImageTile({
  src,
  index,
  onMakeMain,
  onRemove,
}: {
  src: string;
  index: number;
  onMakeMain: () => void;
  onRemove: () => void;
}) {
  const { t } = useT();
  const m = t.profile.locationImages;
  const { open, focusRef, ask, dismiss } = useConfirm();
  const main = index === 0;

  return (
    <li
      className={`relative aspect-4/3 overflow-hidden rounded-image bg-background-muted ${
        main ? 'col-span-2 row-span-2' : ''
      }`}
    >
      {/* Bilder liegen in Supabase Storage, next/image bräuchte dafür extra Konfiguration. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={m.imageN(index + 1)} className="size-full object-cover" />
      {main ? (
        <span className="absolute left-3 top-3 rounded-badge bg-badge-deal-background px-2 py-1 text-caption font-semibold text-badge-deal-foreground">
          {m.main}
        </span>
      ) : null}
      {open ? (
        <div
          ref={focusRef}
          tabIndex={-1}
          role="group"
          aria-label={m.removeQuestion}
          className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-surface-default/95 p-2 text-center"
        >
          <p className="text-footnote font-semibold text-text-primary max-sm:sr-only">
            {m.removeQuestion}
          </p>
          <div className="flex flex-wrap justify-center gap-1.5">
            <Button type="button" variant="danger" size="sm" onClick={onRemove}>
              {m.remove}
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={dismiss}>
              {t.common.cancel}
            </Button>
          </div>
        </div>
      ) : (
        <div className="absolute bottom-2 right-2 flex gap-1.5">
          {main ? null : (
            <button
              type="button"
              onClick={onMakeMain}
              aria-label={m.makeMain(index + 1)}
              title={m.makeMain(index + 1)}
              className={iconButton}
            >
              <Star aria-hidden className="size-[18px]" />
            </button>
          )}
          <button
            ref={focusRef}
            type="button"
            onClick={ask}
            aria-label={m.removeN(index + 1)}
            title={m.removeN(index + 1)}
            className={iconButton}
          >
            <Trash2 aria-hidden className="size-[18px]" />
          </button>
        </div>
      )}
    </li>
  );
}
