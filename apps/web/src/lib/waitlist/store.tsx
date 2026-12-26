'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { parseRpcError, type OfferCategory, type WaitlistCity } from '@repo/shared';
import { useT } from '@/lib/i18n/context';
import { withOwnPlace } from '@/lib/queue/street';
import type { Place, Waiter, Waitlist } from './types';

/** Hier merkt sich der Browser den Schlüssel zum eigenen Platz. Kein Cookie, der Server sieht ihn nicht. */
const STORAGE_KEY = 'kiepn.platz';
/** So oft fragt die offene Seite nach neuen Leuten. */
const REFRESH_MS = 20_000;
/** Beim Umziehen der Figur geht erst der letzte Stand an die Datenbank. */
const SAVE_DELAY_MS = 700;

export type JoinResult =
  | { status: 'joined'; place: Place }
  | { status: 'already' }
  | { status: 'failed'; message: string };

interface WaitlistStore {
  waitlist: Waitlist;
  /** Hat die Datenbank geantwortet? Sonst zeigt die Seite keine Zahlen. */
  known: boolean;
  place: Place | null;
  /** Ist klar, ob es schon einen eigenen Platz gibt? Kurz nach dem Öffnen noch nicht. */
  settled: boolean;
  /** Wer eingeladen hat, bei Links wie `/platz/42`. */
  invitedBy: Waiter | null;
  join: (input: { email: string; city: WaitlistCity; figure: string }) => Promise<JoinResult>;
  change: (patch: { figure?: string; categories?: readonly OfferCategory[] }) => void;
  /** Gibt den Platz auf und löscht alles dazu. `false`, wenn es nicht geklappt hat. */
  leave: () => Promise<boolean>;
}

const WaitlistContext = createContext<WaitlistStore | null>(null);

const EMPTY: Waitlist = {
  status: { launchAt: null, people: 0, muenster: 0, koeln: 0, nextNumber: 1, partners: 0 },
  figures: [],
};

/** Erst laden, wenn es etwas zu tun gibt: Die meisten Besucher schauen nur. */
async function database() {
  const { createClient } = await import('@/lib/supabase/client');
  return createClient();
}

function readToken(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    // Speicher gesperrt, z. B. im privaten Fenster.
    return null;
  }
}

function writeToken(token: string | null): void {
  try {
    if (token) window.localStorage.setItem(STORAGE_KEY, token);
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Dann gilt der Platz nur, solange die Seite offen ist.
  }
}

/** Der Platz zum Schlüssel. `null`, wenn es ihn nicht mehr gibt, `undefined` bei einer Störung. */
async function loadPlace(token: string): Promise<Place | null | undefined> {
  const { data, error } = await (
    await database()
  )
    .rpc('get_waitlist_entry', { p_token: token })
    .maybeSingle();
  if (error) return undefined;
  return data ? { token, ...data } : null;
}

export function WaitlistProvider({
  initial,
  invitedBy = null,
  demo = false,
  children,
}: {
  initial: Waitlist | null;
  invitedBy?: Waiter | null;
  /** Erfundene Schlange zum Ansehen, fragt und schreibt nichts (`lib/waitlist/demo.ts`). */
  demo?: boolean;
  children: ReactNode;
}) {
  const { locale, t } = useT();
  const [waitlist, setWaitlist] = useState(initial);
  const [place, setPlace] = useState<Place | null>(null);

  // --- Auffrischen, solange jemand zuschaut --------------------------------
  useEffect(() => {
    if (demo) return;
    let last = Date.now();
    let stopped = false;
    const refresh = async () => {
      if (document.hidden) return;
      last = Date.now();
      try {
        const response = await fetch('/api/warteliste');
        const next = response.ok ? ((await response.json()) as Waitlist | null) : null;
        if (next && !stopped) setWaitlist(next);
      } catch {
        // Kein Netz: Der alte Stand bleibt stehen, der nächste Versuch kommt von selbst.
      }
    };
    const timer = setInterval(() => void refresh(), REFRESH_MS);
    const onVisible = () => {
      if (!document.hidden && Date.now() - last > REFRESH_MS) void refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [demo]);

  // --- Eigener Platz aus einem früheren Besuch -----------------------------
  const [settled, setSettled] = useState(demo);
  useEffect(() => {
    if (demo) return;
    let stopped = false;
    const token = readToken();
    void (token ? loadPlace(token) : Promise.resolve(undefined))
      .then((found) => {
        if (stopped || found === undefined) return;
        if (found === null) writeToken(null);
        setPlace(found);
      })
      .catch(() => {})
      .then(() => {
        if (!stopped) setSettled(true);
      });
    return () => {
      stopped = true;
    };
  }, [demo]);

  const join = useCallback<WaitlistStore['join']>(
    async ({ email, city, figure }) => {
      const seat = (token: string, number: number, ahead: number): JoinResult => {
        const joined: Place = {
          token,
          number,
          figure,
          city,
          categories: [],
          ahead,
          behind: 0,
          invited: 0,
        };
        setPlace(joined);
        return { status: 'joined', place: joined };
      };
      if (demo) {
        await new Promise((resolve) => setTimeout(resolve, 700));
        const { people, nextNumber } = (waitlist ?? EMPTY).status;
        return seat('demo', nextNumber, people);
      }
      try {
        const { data, error } = await (
          await database()
        )
          .rpc('join_waitlist', {
            p_email: email,
            p_city: city,
            p_figure: figure,
            p_locale: locale,
            ...(invitedBy ? { p_invited_by: invitedBy.number } : {}),
          })
          .single();
        if (error) {
          return {
            status: 'failed',
            message: parseRpcError(error, locale)?.message ?? t.common.noAnswer,
          };
        }
        if (data.already_waiting) return { status: 'already' };
        writeToken(data.token);
        return seat(data.token, data.number, data.ahead);
      } catch (error) {
        console.error(error);
        return { status: 'failed', message: t.common.noAnswer };
      }
    },
    [demo, invitedBy, locale, t, waitlist],
  );

  // --- Umziehen: sofort zeigen, etwas später speichern ----------------------
  const unsaved = useRef<{ figure?: string; categories?: readonly OfferCategory[] }>({});
  const saveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const token = place?.token;
  const change = useCallback<WaitlistStore['change']>(
    (patch) => {
      setPlace((previous) => previous && { ...previous, ...patch });
      if (demo || !token) return;
      unsaved.current = { ...unsaved.current, ...patch };
      clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => {
        const { figure, categories } = unsaved.current;
        unsaved.current = {};
        void (async () => {
          const { error } = await (
            await database()
          ).rpc('update_waitlist_entry', {
            p_token: token,
            ...(figure ? { p_figure: figure } : {}),
            ...(categories ? { p_categories: [...categories] } : {}),
          });
          if (parseRpcError(error)?.code !== 'WARTEPLATZ_NICHT_GEFUNDEN') return;
          writeToken(null);
          setPlace(null);
        })().catch(() => {});
      }, SAVE_DELAY_MS);
    },
    [demo, token],
  );

  const leave = useCallback<WaitlistStore['leave']>(async () => {
    if (!token) return true;
    if (!demo) {
      clearTimeout(saveTimer.current);
      try {
        const { error } = await (await database()).rpc('leave_waitlist', { p_token: token });
        if (error) return false;
      } catch {
        return false;
      }
      writeToken(null);
    }
    const left = place?.number;
    setPlace(null);
    // Der nächste Stand kommt erst in ein paar Sekunden, bis dahin selbst abziehen.
    setWaitlist((previous) =>
      previous && previous.figures.some(({ number }) => number === left)
        ? {
            status: { ...previous.status, people: previous.status.people - 1 },
            figures: previous.figures.filter(({ number }) => number !== left),
          }
        : previous,
    );
    return true;
  }, [demo, place?.number, token]);

  const store = useMemo<WaitlistStore>(
    () => ({
      waitlist: withOwnPlace(waitlist ?? EMPTY, place),
      known: waitlist !== null,
      place,
      settled,
      invitedBy,
      join,
      change,
      leave,
    }),
    [waitlist, place, settled, invitedBy, join, change, leave],
  );
  return <WaitlistContext value={store}>{children}</WaitlistContext>;
}

export function useWaitlist(): WaitlistStore {
  const store = useContext(WaitlistContext);
  if (!store) throw new Error('useWaitlist braucht einen WaitlistProvider darüber.');
  return store;
}
