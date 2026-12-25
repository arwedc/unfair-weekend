'use client';

import { Search } from 'lucide-react';
import Form from 'next/form';
import { useEffect, useRef, type ReactNode } from 'react';
import { Button, inputClass, Select } from '@/components/ui';
import { PARAM } from '@/lib/admin/list';
import { useT } from '@/lib/i18n/context';
import { useEarlyInput } from '@/lib/use-early-input';

/**
 * Filter über einer Liste. Alles landet in der Adresse. Auswahlfelder wirken sofort, das
 * Suchfeld erst mit Enter oder dem Knopf. `view` behält die gewählte Ansicht.
 */
export function FilterForm({
  action,
  view,
  children,
}: {
  action: string;
  view?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLFormElement>(null);
  useEarlyInput(ref);
  return (
    <Form
      ref={ref}
      action={action}
      scroll={false}
      role="search"
      onChange={(event) => {
        const target = event.target as HTMLElement;
        if (!target.matches('[type="search"]')) event.currentTarget.requestSubmit();
      }}
      className="flex flex-wrap items-center gap-2.5 print:hidden"
    >
      {view ? <input type="hidden" name={PARAM.view} value={view} /> : null}
      {children}
    </Form>
  );
}

/** Hält ein Feld auf dem Stand der Adresse, z. B. nach „Filter löschen“, ohne den Fokus zu stören. */
function useSyncedValue<T extends HTMLInputElement | HTMLSelectElement>(value: string) {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (ref.current) ref.current.value = value;
  }, [value]);
  return ref;
}

export function SearchField({ label, value }: { label: string; value: string }) {
  const { t } = useT();
  const ref = useSyncedValue<HTMLInputElement>(value);
  return (
    <div className="flex min-w-0 flex-1 basis-72 gap-2 sm:max-w-md">
      <label className="relative min-w-0 flex-1">
        <span className="sr-only">{label}</span>
        <Search
          aria-hidden
          className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-text-tertiary"
        />
        <input
          ref={ref}
          type="search"
          name={PARAM.search}
          defaultValue={value}
          placeholder={label}
          maxLength={100}
          autoComplete="off"
          className={`${inputClass} pl-10`}
        />
      </label>
      <Button type="submit" variant="secondary">
        {t.adminArea.list.search}
      </Button>
    </div>
  );
}

export function PartnerSelect({
  partners,
  value,
}: {
  partners: { id: string; name: string }[];
  value: string;
}) {
  const { t } = useT();
  const ref = useSyncedValue<HTMLSelectElement>(value);
  return (
    <label className="block min-w-0 max-sm:w-full sm:w-64">
      <span className="sr-only">{t.adminArea.list.partner}</span>
      <Select ref={ref} name={PARAM.partner} defaultValue={value}>
        <option value="">{t.adminArea.list.allPartners}</option>
        {partners.map((partner) => (
          <option key={partner.id} value={partner.id}>
            {partner.name}
          </option>
        ))}
      </Select>
    </label>
  );
}

export function CheckboxFilter({
  name,
  label,
  checked,
}: {
  name: string;
  label: string;
  checked: boolean;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.checked = checked;
  }, [checked]);
  return (
    <label className="flex min-h-11 items-center gap-2.5 px-1 text-subhead text-text-primary">
      <input
        ref={ref}
        type="checkbox"
        name={name}
        value="1"
        defaultChecked={checked}
        className="size-5 accent-accent-solid"
      />
      {label}
    </label>
  );
}
