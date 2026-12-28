/**
 * Einstellungen (aus dem Profil): Sprache, Benachrichtigungen, Standortzugriff, Datenschutz,
 * Hinweis zu den Handy-Einstellungen, Abmelden, Konto löschen und ganz unten die Version.
 */
import { formatDate } from '@repo/shared';
import { LOCALE_NAMES, LOCALES } from '@repo/shared/i18n';
import { useRouter } from 'expo-router';
import {
  Bell,
  Check,
  Languages,
  LogOut,
  Megaphone,
  Navigation,
  ShieldCheck,
  Trash2,
  type LucideIcon,
} from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { AppState, Linking, StyleSheet, Switch, View } from 'react-native';

import { LogoMark } from '@/components/brand/LogoMark';
import {
  Button,
  ListGroup,
  ListRow,
  Page,
  Sheet,
  Skeleton,
  Text,
  type SheetRef,
} from '@/components/ui';
import { appVersion, lastUpdateAt } from '@/features/app-version/app-version';
import { deleteAccount, signOut } from '@/features/auth/api';
import { useAuth } from '@/features/auth/auth-context';
import { useLocationRow } from '@/features/profile/use-location-permission';
import type { PushKind } from '@/features/push/push-logic';
import { usePushSettings, useSetPushChoice } from '@/features/push/use-push';
import { errorMessage } from '@/lib/api-error';
import { haptics } from '@/lib/haptics';
import { useT } from '@/lib/i18n/context';
import { colors, space } from '@/theme';

function SettingSwitch({
  value,
  disabled,
  onChange,
  label,
}: {
  value: boolean;
  disabled?: boolean;
  onChange: (value: boolean) => void;
  label: string;
}) {
  return (
    <Switch
      value={value}
      disabled={disabled}
      onValueChange={onChange}
      trackColor={{ true: colors.accent.solid, false: colors.border.strong }}
      accessibilityLabel={label}
      style={styles.switch}
    />
  );
}

/**
 * Benachrichtigungen: ein Schalter für eigene Buchungen, einer für neue Angebote (mit Einwilligung).
 * Erklärt, warum es (noch) nicht geht, statt still nichts zu tun.
 */
function PushRows() {
  const { data: state, refetch } = usePushSettings();
  const { mutate, isPending, error } = useSetPushChoice();
  const { t } = useT();
  const s = t.profile.settings;

  useEffect(() => {
    // Nach der Rückkehr aus den Handy-Einstellungen den Stand neu lesen.
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') void refetch();
    });
    return () => subscription.remove();
  }, [refetch]);

  if (!state) return <Skeleton height={56} />;
  if (state.action !== 'toggle') {
    return (
      <ListRow
        icon={Bell}
        title={s.notifications}
        detail={state.detail}
        onPress={state.action === 'settings' ? () => void Linking.openSettings() : undefined}
      />
    );
  }

  const row = (kind: PushKind, icon: LucideIcon, title: string, detail: string) => {
    const change = (enabled: boolean) => mutate({ kind, enabled });
    return (
      <ListRow
        icon={icon}
        title={title}
        detail={detail}
        onPress={isPending ? undefined : () => change(!state.choices[kind])}
        trailing={
          <SettingSwitch
            value={state.choices[kind]}
            disabled={isPending}
            onChange={change}
            label={title}
          />
        }
      />
    );
  };
  return (
    <>
      {row('bookings', Bell, s.pushBookings, s.pushBookingsHint)}
      {row('offers', Megaphone, s.pushOffers, s.pushOffersHint)}
      {error ? (
        <Text
          variant="callout"
          accessibilityLiveRegion="polite"
          style={{ color: colors.status.error.text }}
        >
          {errorMessage(error)}
        </Text>
      ) : null}
    </>
  );
}

/** Standortzugriff: Schalter zeigt den Stand, ein Tipp fragt oder öffnet die Handy-Einstellungen. */
function LocationRow() {
  const { state, press, pending } = useLocationRow();
  const { t } = useT();
  const title = t.profile.settings.location;
  if (!state) return <Skeleton height={56} />;
  return (
    <ListRow
      icon={Navigation}
      title={title}
      detail={state.detail}
      onPress={pending ? undefined : press}
      trailing={
        <SettingSwitch value={state.enabled} disabled={pending} onChange={press} label={title} />
      }
    />
  );
}

export function SettingsScreen() {
  const router = useRouter();
  const { userId, account } = useAuth();
  const { t, locale, setLocale } = useT();
  const s = t.profile.settings;
  const p = t.common.profile;
  const languageSheet = useRef<SheetRef>(null);
  const deleteSheet = useRef<SheetRef>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const version = appVersion();
  const updatedAt = lastUpdateAt();
  const signedIn = userId !== null;
  // Standort- und Admin-Konten löschen sich nicht in der App (KONTO_NICHT_LOESCHBAR).
  const canDelete = account?.role === 'nutzer';

  const leave = () => (router.canGoBack() ? router.back() : router.replace('/profil'));

  const confirmDelete = async () => {
    setDeleteError(null);
    setDeleting(true);
    try {
      await deleteAccount();
      haptics.success();
      deleteSheet.current?.dismiss();
      leave();
    } catch (caught) {
      haptics.error();
      setDeleteError(errorMessage(caught));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <Page title={s.title}>
      <View style={styles.rows}>
        <ListGroup>
          <ListRow
            icon={Languages}
            title={s.language}
            detail={LOCALE_NAMES[locale]}
            onPress={() => languageSheet.current?.present()}
          />
          {signedIn ? <PushRows /> : null}
          <LocationRow />
          <ListRow
            icon={ShieldCheck}
            title={s.privacy}
            onPress={() =>
              router.push({ pathname: '/rechtliches/[seite]', params: { seite: 'datenschutz' } })
            }
          />
        </ListGroup>
        <Text variant="footnote" color="tertiary">
          {s.deviceHint}
        </Text>
      </View>

      {signedIn ? (
        <View style={styles.account}>
          <ListGroup>
            <ListRow
              icon={LogOut}
              title={t.common.signOut}
              onPress={() => void signOut().then(leave)}
              trailing={null}
            />
            {canDelete ? (
              <ListRow
                icon={Trash2}
                title={s.deleteAccount}
                destructive
                onPress={() => {
                  setDeleteError(null);
                  deleteSheet.current?.present();
                }}
                trailing={null}
              />
            ) : null}
          </ListGroup>
        </View>
      ) : null}

      <View style={styles.imprint}>
        <LogoMark size={28} color={colors.border.strong} />
        {version ? (
          <Text variant="footnote" color="tertiary">
            {updatedAt
              ? s.versionUpdated(
                  version,
                  formatDate(updatedAt, { locale, withWeekday: false, withYear: true }),
                )
              : s.version(version)}
          </Text>
        ) : null}
      </View>

      <Sheet ref={languageSheet} title={s.languageTitle}>
        <ListGroup>
          {LOCALES.map((key) => (
            <ListRow
              key={key}
              title={LOCALE_NAMES[key]}
              onPress={() => {
                haptics.selection();
                setLocale(key);
                languageSheet.current?.dismiss();
              }}
              trailing={
                key === locale ? <Check size={20} color={colors.accent.strong} /> : <View />
              }
            />
          ))}
        </ListGroup>
        <Text variant="footnote" color="secondary">
          {p.languageHint}
        </Text>
      </Sheet>

      <Sheet ref={deleteSheet} title={p.deleteTitle}>
        <Text variant="body" color="secondary">
          {p.deleteText}
        </Text>
        {deleteError ? (
          <Text
            variant="callout"
            accessibilityLiveRegion="polite"
            style={{ color: colors.status.error.text }}
          >
            {deleteError}
          </Text>
        ) : null}
        <Button
          label={p.deleteConfirm}
          variant="danger"
          size="lg"
          fullWidth
          loading={deleting}
          onPress={() => void confirmDelete()}
        />
        <Button
          label={t.common.cancel}
          variant="secondary"
          fullWidth
          disabled={deleting}
          onPress={() => deleteSheet.current?.dismiss()}
        />
      </Sheet>
    </Page>
  );
}

const styles = StyleSheet.create({
  rows: { gap: space[3] },
  account: { borderTopWidth: 2, borderTopColor: colors.text.primary },
  // React Native richtet den Schalter sonst oben aus.
  switch: { alignSelf: 'center' },
  // Zeichen und Version als leiser Abschluss.
  imprint: { alignItems: 'center', gap: space[2], paddingTop: space[8] },
});
