import { LogOut } from 'lucide-react';
import { logout } from '@/app/actions';

/** Meldet diesen Browser ab, siehe `logout`. */
export function LogoutButton({ label }: { label: string }) {
  return (
    <form action={logout}>
      <button
        type="submit"
        className="btn btn-sm text-text-secondary transition-colors max-[22.5rem]:px-2 hover:bg-background-muted hover:text-text-primary"
      >
        <LogOut aria-hidden className="max-[22.5rem]:hidden" />
        {label}
      </button>
    </form>
  );
}
