import { useRouter } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';

import {
  Appear,
  EmptyState,
  LoadError,
  Screen,
  SectionHeader,
  Skeleton,
  Text,
} from '@/components/ui';
import { StaleCodesNotice } from '@/components/vouchers/StaleCodesNotice';
import { PastVoucherRow, VoucherTicket } from '@/components/vouchers/VoucherTicket';
import { useAuth } from '@/features/auth/auth-context';
import { useMyCodes } from '@/features/vouchers/queries';
import { splitVouchers } from '@/features/vouchers/voucher-logic';
import { haptics } from '@/lib/haptics';
import { useT } from '@/lib/i18n/context';
import { arcCorners, colors, radii, space, type Block } from '@/theme';

function Header() {
  const { t } = useT();
  return (
    <Text variant="title1" accessibilityRole="header">
      {t.screens.codes.title}
    </Text>
  );
}

/** Farben der weiteren Tickets. Gold gehört dem nächsten. */
const LATER_BLOCKS: readonly Block[] = ['sky', 'coral', 'cream'];

/** Tab „Meine Buchungen“: das nächste Ticket groß, weitere darunter, der Verlauf eingeklappt. */
export function CodesScreen() {
  const router = useRouter();
  const { t } = useT();
  const m = t.screens.codes;
  const { ready, userId } = useAuth();
  const { vouchers, error, isPending, staleSince, onlyActive, isRefetching, refetch } =
    useMyCodes();
  // Vergangene Codes sind zunächst eingeklappt, damit die aktiven im Blick bleiben.
  const [showPast, setShowPast] = useState(false);

  if (!ready) {
    return (
      <Screen>
        <Header />
        <Skeleton height={340} style={arcCorners('lg', radii['2xl'])} />
      </Screen>
    );
  }

  if (userId === null) {
    return (
      <Screen>
        <Header />
        <EmptyState
          figure="ticket"
          title={m.signedOutTitle}
          message={m.signedOutText}
          actionLabel={t.common.signIn}
          onAction={() => router.push('/anmelden')}
        />
      </Screen>
    );
  }

  const { active, past } = splitVouchers(vouchers ?? []);
  const [next, ...later] = active;

  return (
    <Screen
      refreshControl={
        <RefreshControl
          refreshing={isRefetching}
          onRefresh={() => {
            haptics.selection();
            void refetch();
          }}
          tintColor={colors.accent.strong}
          colors={[colors.accent.strong]}
        />
      }
    >
      <Header />

      {staleSince !== null ? (
        <StaleCodesNotice
          error={error}
          since={staleSince}
          hint={onlyActive ? m.pastHidden : undefined}
        />
      ) : null}

      {!vouchers && isPending ? (
        <View style={styles.list} accessible accessibilityLabel={m.loading}>
          <Skeleton height={340} style={arcCorners('lg', radii['2xl'])} />
          <Skeleton height={148} radius={radii['2xl']} />
        </View>
      ) : !vouchers && error ? (
        <LoadError error={error} onRetry={() => void refetch()} />
      ) : active.length === 0 && past.length === 0 ? (
        <EmptyState
          figure="ticket"
          title={m.emptyTitle}
          message={m.emptyText}
          actionLabel={m.discover}
          onAction={() => router.navigate('/')}
        />
      ) : (
        <>
          {next ? (
            <>
              <Appear>
                <VoucherTicket voucher={next} featured />
              </Appear>
              {later.length > 0 ? (
                <View style={styles.list}>
                  <SectionHeader title={m.later} />
                  {later.map((voucher, index) => (
                    <Appear key={voucher.id} index={index + 1}>
                      <VoucherTicket
                        voucher={voucher}
                        block={LATER_BLOCKS[index % LATER_BLOCKS.length]}
                      />
                    </Appear>
                  ))}
                </View>
              ) : null}
            </>
          ) : (
            <EmptyState
              compact
              figure="pause"
              title={m.noActiveTitle}
              message={m.noActiveText}
              actionLabel={m.discover}
              onAction={() => router.navigate('/')}
            />
          )}
          {past.length > 0 ? (
            <View style={styles.list}>
              <SectionHeader
                title={m.past}
                detail={String(past.length)}
                expanded={showPast}
                onToggle={() => setShowPast((open) => !open)}
              />
              {showPast
                ? past.map((voucher, index) => (
                    <Appear key={voucher.id} index={index}>
                      <PastVoucherRow voucher={voucher} />
                    </Appear>
                  ))
                : null}
            </View>
          ) : null}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: space[4] },
});
