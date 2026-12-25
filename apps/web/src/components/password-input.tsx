'use client';

import { Eye, EyeOff } from 'lucide-react';
import { useState, type ComponentProps } from 'react';
import { inputClass } from '@/components/ui';
import { useT } from '@/lib/i18n/context';

/** Passwortfeld mit Knopf zum Anzeigen, damit man sich beim Tippen nicht zweimal vertut. */
export function PasswordInput({ className = '', ...props }: Omit<ComponentProps<'input'>, 'type'>) {
  const { t } = useT();
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  return (
    <span className="relative block">
      <input
        type={visible ? 'text' : 'password'}
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        {...props}
        className={`${inputClass} pr-12 ${className}`}
      />
      <button
        type="button"
        onClick={() => setVisible((value) => !value)}
        aria-label={visible ? t.shell.hidePassword : t.shell.showPassword}
        className="absolute right-1 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-input text-text-tertiary transition-colors hover:text-text-primary focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-border-focus"
      >
        <Icon aria-hidden className="size-5" />
      </button>
    </span>
  );
}
