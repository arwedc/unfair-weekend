'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { parseRpcError, type OfferCategory, type WaitlistCity } from '@repo/shared';
import { useT } from '@/lib/i18n/context';
import { withOwnPlace } from '@/lib/queue/street';
import { replaceHash } from '@/lib/queue/use-hash';
import { isUuid } from '@/lib/uuid';
import { demoPlace } from './demo';
import { requestPlace } from './join';
import { JOIN_HREF, readMailKey } from './links';
import type { MailLink, Place, Waiter, Waitlist } from './types';

/** Hier merkt sich der Browser den Schlüssel zum eigenen Platz. Kein Cookie, der Server sieht ihn nicht. */
const STORAGE_KEY = 'hereinspaziert.platz';
/** So oft fragt die offene Seite nach neuen Leuten. */
const REFRESH_MS = 20_000;
/** Beim Umziehen der Figur geht erst der letzte Stand an die Datenbank. */
const SAVE_DELAY_MS = 700;

export type JoinResult =
  | { status: 'joined'; place: Place }
  /** Die Adresse steht schon an. `mailSent`: Die Mail zum Bestätigen ging noch einmal raus. */
  | { status: 'already'; mailSent: boolean }
  | { status: 'failed'; message: string };

interface WaitlistStore {
  waitlist: Waitlist;
  /** Hat die Datenbank geantwortet? Sonst zeigt die Seite keine Zahlen. */
  known: boolean;
  /** Der Laden ist aufgegangen, während diese Seite schon offen war. */
  justOpened: boolean;
  place: Place | null;
  /** Ist klar, ob es schon einen eigenen Platz gibt? Kurz nach dem Öffnen noch nicht. */
  settled: boolean;
  /** Wer eingeladen hat, bei Links wie `/platz/42`. */
  invitedBy: Waiter | null;
  /** Was ein Link aus einer Mail ergeben hat. */
  mailLink: MailLink | null;
  join: (input: {
    email: string;
    city: WaitlistCity;
    figure: string;
    /** Ergebnis der Sicherheitsprüfung, leer ohne Bot-Schutz. */
    captcha: string;
  }) => Promise<JoinResult>;
  change: (patch: { figure?: string; categories?: readonly OfferCategory[] }) => void;
  /** Gibt den Platz auf und löscht alles dazu. `false`, wenn es nicht geklappt hat. */
  leave: () => Promise<boolean>;
  /** Bestätigt die Adresse mit dem Schlüssel aus der Mail. `false`, wenn es nicht geklappt hat. */
  confirm: () => Promise<boolean>;
  /** Der Link aus der Mail ist erledigt, ab jetzt zeigt die Seite den Platz wie sonst. */
  closeMailLink: () => void;
  /** Schickt die Mail zum Bestätigen noch einmal. Gibt den Text des Fehlers zurück, sonst `null`. */
  resend: () => Promise<string | null>;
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
  try {
    const { data, error } = await (
      await database()
    )
      .rpc('get_waitlist_entry', { p_token: token })
      .maybeSingle();
    if (error) return undefined;
    if (!data) return null;
    const { unconfirmed_email, ...rest } = data;
    return { token, ...rest, unconfirmedEmail: unconfirmed_email || null };
  } catch {
    return undefined;
  }
}

/** Tauscht den Schlüssel aus einer Mail gegen den zum Platz. Antworten wie bei `loadPlace`. */
async function openMailKey(key: string): Promise<string | null | undefined> {
  if (!isUuid(key)) return null;
  try {
    const { data, error } = await (
      await database()
    ).rpc('open_waitlist_entry', { p_mail_token: key });
    return error ? undefined : data;
  } catch {
    return undefined;
  }
}

/** Sucht den eigenen Platz: über den Link aus einer Mail, sonst den aus einem früheren Besuch. */
async function findPlace(
  key: string | null,
): Promise<{ place: Place | null | undefined; mailLink: MailLink | null }> {
  let mailLink: MailLink | null = null;
  if (key !== null) {
    const token = await openMailKey(key);
    const place = typeof token === 'string' ? await loadPlace(token) : token;
    if (place) return { place, mailLink: place.confirmed ? null : { state: 'stamp', key } };
    mailLink = { state: place === null ? 'gone' : 'failed' };
  }
  const token = readToken();
  return { place: token ? await loadPlace(token) : null, mailLink };
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function WaitlistProvider({
  initial,
  invitedBy = null,
  open = false,
  demo = false,
  children,
}: {
  initial: Waitlist | null;
  invitedBy?: Waiter | null;
  /** Hat der Laden auf? Dann steht niemand mehr an, und es kommt niemand dazu. */
  open?: boolean;
  /** Erfundene Schlange zum Ansehen, fragt und schreibt nichts (`lib/waitlist/demo.ts`). */
  demo?: boolean;
  children: ReactNode;
}) {
  const { locale, t } = useT();
  const [waitlist, setWaitlist] = useState(initial);
  const [place, setPlace] = useState<Place | null>(null);
  const [closedAtFirst] = useState(!open);

  // --- Auffrischen, solange jemand zuschaut --------------------------------
  useEffect(() => {
    if (demo || open) return;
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
  }, [demo, open]);

  // --- Eigener Platz: aus einem früheren Besuch oder über den Link in einer Mail ---
  const [settled, setSettled] = useState(false);
  const [mailLink, setMailLink] = useState<MailLink | null>(null);
  const first = useRef(initial);
  // Der Schlüssel gehört nicht in die Adresszeile, sonst gibt ihn jemand mit dem Link weiter.
  const hideKey = useEffectEvent((gone: boolean) => replaceHash(open || gone ? '' : JOIN_HREF));
  // Geht der Laden auf, läuft das nicht noch einmal: Der Platz bleibt, wie er ist.
  useEffect(() => {
    let latest = 0;
    const load = async () => {
      const run = (latest += 1);
      const key = readMailKey(window.location.hash);
      const found = await (demo ? demoPlace(first.current, key) : findPlace(key));
      if (run !== latest) return;
      if (found.place !== undefined) {
        if (!demo) writeToken(found.place?.token ?? null);
        setPlace(found.place);
      }
      setMailLink(found.mailLink);
      setSettled(true);
      // Nach einer Störung bleibt der Schlüssel stehen, dann hilft neu laden.
      if (key !== null && found.mailLink?.state !== 'failed') {
        hideKey(found.mailLink?.state === 'gone');
      }
    };
    const onHashChange = () => {
      if (readMailKey(window.location.hash) === null) return;
      setSettled(false);
      void load();
    };
    void load();
    window.addEventListener('hashchange', onHashChange);
    return () => {
      latest = -1;
      window.removeEventListener('hashchange', onHashChange);
    };
  }, [demo]);

  /** Den Platz gibt es nicht mehr, etwa weil er woanders aufgegeben wurde. */
  const forget = useCallback(() => {
    writeToken(null);
    setPlace(null);
  }, []);

  const join = useCallback<WaitlistStore['join']>(
    async ({ email, city, figure, captcha }) => {
      const seat = (
        token: string,
        number: number,
        ahead: number,
        unconfirmedEmail: string | null,
      ): JoinResult => {
        const joined: Place = {
          token,
          number,
          figure,
          city,
          categories: [],
          ahead,
          behind: 0,
          invited: 0,
          confirmed: false,
          unconfirmedEmail,
        };
        setPlace(joined);
        return { status: 'joined', place: joined };
      };
      if (demo) {
        await pause(700);
        const { people, nextNumber } = (waitlist ?? EMPTY).status;
        return seat('demo', nextNumber, people, email);
      }
      try {
        const { data, error } = await requestPlace(await database(), {
          email,
          city,
          figure,
          locale,
          captcha,
          invitedBy: invitedBy?.number ?? null,
        });
        if (error) {
          return {
            status: 'failed',
            message: parseRpcError(error, locale)?.message ?? t.common.noAnswer,
          };
        }
        if (data.already_waiting) return { status: 'already', mailSent: data.mail_sent };
        writeToken(data.token);
        return seat(data.token, data.number, data.ahead, data.mail_sent ? email : null);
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
          if (parseRpcError(error)?.code === 'WARTEPLATZ_NICHT_GEFUNDEN') forget();
        })().catch(() => {});
      }, SAVE_DELAY_MS);
    },
    [demo, forget, token],
  );

  // --- Adresse bestätigen ---------------------------------------------------
  /** Holt den Platz neu. Was man gerade umzieht, bleibt, das ist vielleicht noch nicht gespeichert. */
  const reload = useCallback(
    async (own: string) => {
      const found = await loadPlace(own);
      if (found === null) forget();
      if (found) {
        setPlace(
          (previous) =>
            previous && { ...found, figure: previous.figure, categories: previous.categories },
        );
      }
    },
    [forget],
  );

  // Die Mail öffnet man oft am Handy. Diese Seite soll trotzdem merken, dass alles erledigt ist.
  const waiting = Boolean(place?.unconfirmedEmail);
  useEffect(() => {
    if (demo || !token || !waiting) return;
    const check = () => {
      if (!document.hidden) void reload(token);
    };
    const timer = setInterval(check, REFRESH_MS);
    document.addEventListener('visibilitychange', check);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
    };
  }, [demo, reload, token, waiting]);

  const key = mailLink?.state === 'stamp' ? mailLink.key : null;
  const confirm = useCallback<WaitlistStore['confirm']>(async () => {
    if (key === null) return false;
    if (demo) {
      await pause(400);
    } else {
      try {
        const { error } = await (
          await database()
        ).rpc('confirm_waitlist_entry', { p_mail_token: key });
        if (parseRpcError(error)?.code === 'WARTEPLATZ_NICHT_GEFUNDEN') {
          forget();
          setMailLink({ state: 'gone' });
          replaceHash('');
        }
        if (error) return false;
      } catch {
        return false;
      }
    }
    setPlace((previous) => previous && { ...previous, confirmed: true, unconfirmedEmail: null });
    return true;
  }, [demo, forget, key]);

  const closeMailLink = useCallback(() => setMailLink(null), []);

  const resend = useCallback<WaitlistStore['resend']>(async () => {
    if (demo || !token) {
      await pause(500);
      return null;
    }
    try {
      const { data, error } = await (
        await database()
      ).rpc('resend_waitlist_confirmation', { p_token: token });
      if (error) {
        const known = parseRpcError(error, locale);
        if (known?.code === 'WARTEPLATZ_NICHT_GEFUNDEN') forget();
        return known?.message ?? t.common.noAnswer;
      }
      if (data) return null;
      // Keine Mail: Entweder ist die Adresse inzwischen bestätigt oder der Versand ist aus.
      await reload(token);
      return t.start.place.resendLater;
    } catch {
      return t.common.noAnswer;
    }
  }, [demo, forget, locale, reload, t, token]);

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
    setMailLink(null);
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
      justOpened: open && closedAtFirst,
      place,
      settled,
      invitedBy,
      mailLink,
      join,
      change,
      leave,
      confirm,
      closeMailLink,
      resend,
    }),
    [
      waitlist,
      open,
      closedAtFirst,
      place,
      settled,
      invitedBy,
      mailLink,
      join,
      change,
      leave,
      confirm,
      closeMailLink,
      resend,
    ],
  );
  return <WaitlistContext value={store}>{children}</WaitlistContext>;
}

export function useWaitlist(): WaitlistStore {
  const store = useContext(WaitlistContext);
  if (!store) throw new Error('useWaitlist braucht einen WaitlistProvider darüber.');
  return store;
}
