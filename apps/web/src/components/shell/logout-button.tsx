import { LogOut } from 'lucide-react';
import { logout } from '@/app/actions';

/** Meldet diesen Browser ab, siehe `logout`. */
export function LogoutButton({ label }: { label: string }) {
  return (
    <form action={logout}>
      <button
        type="submit"
        className="btn btn-sm text-text-secondary transition-colors hover:bg-background-muted hover:text-text-primary"
      >
        <LogOut aria-hidden />
        {label}
      </button>
    </form>
  );
}
