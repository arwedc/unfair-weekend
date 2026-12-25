import { formatPrice, STORAGE_BUCKETS, storageImageUrl } from '@repo/shared';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ArrowLeft, Pointer } from 'lucide-react-native';
import { useEffect, useState, type ReactNode } from 'react';
import { Modal, StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  Easing,
  FadeInDown,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Brand } from '@/components/brand/LogoMark';
import { Button, IconButton, Text } from '@/components/ui';
import { useAuth } from '@/features/auth/auth-context';
import { getCity, offersInCity } from '@/features/offers/cities';
import { useOfferFilters } from '@/features/offers/filters-context';
import { useOffers } from '@/features/offers/queries';
import type { FeedOffer } from '@/features/offers/types';
import { useOnboarding } from '@/features/onboarding/onboarding-context';
import { nearestTurn, pinOffers, wheelOffers } from '@/features/onboarding/onboarding-logic';
import { clamp01, lerp } from '@/features/onboarding/stage-math';
import { env } from '@/lib/env';
import { haptics } from '@/lib/haptics';
import { useT } from '@/lib/i18n/context';
import { colors, layout, radii, space, textStyle } from '@/theme';

import { FOOTER } from './footer';
import { OnboardingStage } from './OnboardingStage';
import { WelcomeScene } from './WelcomeScene';

const STEP_COUNT = 3;
const STEP_EASING = Easing.bezier(0.2, 0, 0, 1);
/** So lange geht der Kiepenkerl aus dem Bild, während aus der Fläche der Stadtplan wird. */
const START_MS = 1100;
/** Kopfzeile mit Logo oder Zurück und dem Fortschritt. */
const TOP_BAR = layout.minTouchTarget + space[3];
/** So viele volle Umdrehungen macht der Kreis beim Erscheinen. */
const INTRO_TURNS = 3;
/** Beim Schließen wirbelt der Kreis wieder los: so viele Umdrehungen in so vielen ms. */
const EXIT_TURNS = 3;
const EXIT_MS = 1300;
const EXIT_FADE_MS = 420;

/** Vollbild-Onboarding: Willkommen, Stadtplan mit echten Angeboten, ein Angebot groß, Angebotskreis. */
export function OnboardingExperience() {
  const { finish, runId, visible } = useOnboarding();
  return (
    // Durchsichtig, damit das Onboarding am Ende in die App überblenden kann.
    <Modal visible={visible} animationType="none" transparent onRequestClose={() => undefined}>
      {visible ? (
        <GestureHandlerRootView style={styles.root}>
          <SafeAreaProvider style={styles.root}>
            <OnboardingFlow key={runId} onFinish={finish} />
          </SafeAreaProvider>
        </GestureHandlerRootView>
      ) : null}
    </Modal>
  );
}

function OnboardingFlow({ onFinish }: { onFinish: () => void }) {
  const router = useRouter();
  const { t, locale } = useT();
  const copy = t.parts.onboarding;
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const reduceMotion = useReducedMotion() ?? false;
  const { cityId } = useOfferFilters();
  const { ready: authReady, userId } = useAuth();
  const { data: offers, error } = useOffers();
  const [started, setStarted] = useState(false);
  const [welcomeGone, setWelcomeGone] = useState(false);
  const [step, setStep] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);

  /** 0 = Willkommen, 1 = der Stadtplan steht. */
  const start = useSharedValue(0);
  // Ablauf der ganzen Szene: 0 = Karte, 1 = Ort, 2 = Kreis (mit Zwischenwerten beim Übergang).
  const progress = useSharedValue(0);
  const rotation = useSharedValue(0);
  const heroIntro = useSharedValue(1);
  const exit = useSharedValue(0);

  const available = offersInCity(offers ?? [], cityId).filter((offer) => offer.free_seats > 0);
  const pins = pinOffers(available);
  // Ohne eigene Wahl zeigt das Onboarding ab Schritt 2 das erste Angebot, auch wenn es erst
  // nach dem Weitertippen geladen wurde.
  const selected =
    pins.find((offer) => offer.id === selectedId) ?? (step > 0 ? pins[0] : undefined);
  const wheel = wheelOffers(selected, available);

  // Fotos vorladen, damit Pins und Kreis sofort Bilder zeigen.
  const imageKey = available
    .slice(0, 12)
    .map((offer) => offer.cover_image_path)
    .filter((path): path is string => Boolean(path))
    .join('|');
  useEffect(() => {
    if (!imageKey) return;
    const urls = imageKey
      .split('|')
      .map((path) => storageImageUrl(env.supabaseUrl, STORAGE_BUCKETS.offerImages, path));
    void Image.prefetch(urls).catch(() => undefined);
  }, [imageKey]);

  /** Der Kiepenkerl geht los und aus der goldenen Fläche wird der Stadtplan. */
  const begin = () => {
    if (started) return;
    setStarted(true);
    if (reduceMotion) {
      start.set(1);
      setWelcomeGone(true);
      return;
    }
    start.set(
      withTiming(1, { duration: START_MS, easing: Easing.inOut(Easing.cubic) }, (finished) => {
        if (finished) scheduleOnRN(setWelcomeGone, true);
      }),
    );
  };

  const selectPin = (offer: FeedOffer) => {
    if (step === 0 && !leaving) setSelectedId(offer.id);
  };

  const goTo = (next: number) => {
    if (leaving || next === step || next < 0 || next >= STEP_COUNT) return;
    const forward = next > step;
    if (next > 0 && !selectedId && pins[0]) setSelectedId(pins[0].id);
    setStep(next);
    haptics.selection();

    if (reduceMotion) {
      progress.set(next);
      heroIntro.set(1);
      rotation.set(nearestTurn(rotation.get()));
      return;
    }

    progress.set(
      withTiming(next, {
        duration: forward ? (next === 2 ? 1250 : 900) : 650,
        easing: STEP_EASING,
      }),
    );
    if (next === 1) {
      // Das Preisschild klappt auf, sobald das Angebot groß ist.
      heroIntro.set(0);
      heroIntro.set(withDelay(forward ? 560 : 260, withSpring(1, { damping: 16, stiffness: 130 })));
      if (!forward) rotation.set(withTiming(nearestTurn(rotation.get()), { duration: 550 }));
    }
    if (next === 2) {
      // Das Angebot wird zur vorderen Karte, dann wirbelt der Kreis los und läuft aus.
      const base = nearestTurn(rotation.get());
      rotation.set(base);
      rotation.set(
        withDelay(
          340,
          withTiming(base - 360 * INTRO_TURNS, {
            duration: 3000,
            easing: Easing.out(Easing.cubic),
          }),
        ),
      );
    }
  };

  const finishExploring = () => {
    // Aus „Hilfe“ gestartet liegen noch Seiten über den Tabs: erst dorthin zurück.
    if (router.canDismiss()) router.dismissTo('/');
    else router.navigate('/');
    onFinish();
  };

  const startExploring = () => {
    if (leaving) return;
    if (reduceMotion || wheel.length === 0) {
      finishExploring();
      return;
    }
    // Abschied: Der Kreis dreht immer schneller, dann blendet alles in die App über.
    setLeaving(true);
    haptics.tap();
    cancelAnimation(rotation);
    rotation.set(
      withTiming(rotation.get() - 360 * EXIT_TURNS, {
        duration: EXIT_MS,
        easing: Easing.in(Easing.cubic),
      }),
    );
    exit.set(
      withDelay(
        EXIT_MS - EXIT_FADE_MS,
        withTiming(1, { duration: EXIT_FADE_MS }, () => {
          scheduleOnRN(finishExploring);
        }),
      ),
    );
  };

  const signIn = () => {
    router.push('/anmelden');
    onFinish();
  };

  const exitStyle = useAnimatedStyle(() => ({ opacity: 1 - exit.get() }));

  const signedOut = authReady && userId === null;
  const nothingFound = pins.length === 0 && (offers !== undefined || error !== null);
  const saving = selected ? selected.original_price_cents - selected.deal_price_cents : 0;
  const steps = [
    {
      title: copy.mapTitle(getCity(cityId).name),
      body:
        pins.length > 0
          ? copy.mapBody
          : offers !== undefined
            ? copy.noOffers
            : error
              ? copy.notLoaded
              : copy.loading,
    },
    {
      title:
        saving > 0
          ? copy.offerTitle(formatPrice(saving, { omitZeroCents: true, locale }))
          : (selected?.title ?? ''),
      body: copy.offerBody,
    },
    { title: copy.wheelTitle, body: copy.wheelBody },
  ];
  const current = steps[step];
  const topSpace = insets.top + TOP_BAR;
  const bottomSpace = Math.max(insets.bottom, space[4]) + space[2];
  // Beim ersten Mal wartet der Text, bis die Fläche hochgefahren ist.
  const appear = (delay: number) =>
    reduceMotion
      ? undefined
      : FadeInDown.delay(step === 0 && !welcomeGone ? 520 + delay : delay)
          .duration(380)
          .reduceMotion(ReduceMotion.System);

  let actions: ReactNode;
  if (step === 0 && pins.length > 0) {
    const hint = selectedId ? copy.tapOffer : copy.tapPin;
    actions = (
      <View
        accessible
        accessibilityLabel={hint}
        accessibilityLiveRegion="polite"
        style={styles.coachHint}
      >
        <Pointer size={20} color={colors.text.primary} strokeWidth={2.25} />
        <Text variant="bodyStrong">{hint}</Text>
      </View>
    );
  } else if (step === 0) {
    actions = <Button label={copy.finish} size="lg" fullWidth haptic onPress={finishExploring} />;
  } else if (step === 1) {
    actions = <Button label={copy.next} size="lg" fullWidth haptic onPress={() => goTo(2)} />;
  } else if (signedOut) {
    actions = (
      <>
        <Button label={t.common.signIn} size="lg" fullWidth haptic onPress={signIn} />
        <Button
          label={copy.continueWithoutAccount}
          variant="ghost"
          fullWidth
          onPress={startExploring}
        />
      </>
    );
  } else {
    actions = <Button label={copy.finish} size="lg" fullWidth haptic onPress={startExploring} />;
  }

  return (
    <Animated.View style={[styles.fullScreen, exitStyle]} accessibilityViewIsModal>
      <StatusBar style="dark" />
      <View style={[styles.column, { paddingTop: topSpace, paddingBottom: bottomSpace }]}>
        <OnboardingStage
          step={step}
          started={started}
          start={start}
          bleedTop={topSpace}
          screenHeight={height}
          pins={pins}
          nothingFound={nothingFound}
          wheel={wheel}
          selectedId={selected?.id ?? null}
          reduceMotion={reduceMotion}
          interactive={started && !leaving}
          progress={progress}
          rotation={rotation}
          heroIntro={heroIntro}
          onSelect={selectPin}
          onOpen={() => goTo(1)}
        />
        {/* Text und Knöpfe behalten immer ihre Höhe, damit die Bühne nie springt. */}
        <View style={styles.copy}>
          {started ? (
            <>
              <Animated.View key={'title-' + step} entering={appear(0)}>
                <Text
                  variant="title1"
                  accessibilityRole="header"
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.7}
                >
                  {current?.title}
                </Text>
              </Animated.View>
              <Animated.View key={'body-' + step} entering={appear(90)}>
                <Text variant="body" color="secondary" numberOfLines={2}>
                  {current?.body}
                </Text>
              </Animated.View>
            </>
          ) : null}
        </View>
        <View style={styles.footer}>
          {started ? (
            <Animated.View key={'actions-' + step} entering={appear(160)} style={styles.actions}>
              {actions}
            </Animated.View>
          ) : null}
        </View>
      </View>

      {welcomeGone ? null : (
        <WelcomeScene
          start={start}
          topSpace={topSpace + space[4]}
          bottomSpace={bottomSpace}
          onStart={begin}
          onSignIn={signedOut ? signIn : undefined}
        />
      )}

      <View style={[styles.topBar, { top: insets.top }]} pointerEvents="box-none">
        {step === 0 ? (
          <Brand />
        ) : (
          <IconButton
            icon={ArrowLeft}
            variant="plain"
            accessibilityLabel={copy.previous}
            onPress={() => goTo(step - 1)}
            style={styles.back}
          />
        )}
        {started ? (
          <Animated.View
            entering={appear(0)}
            style={styles.progress}
            accessible
            accessibilityLabel={copy.stepOf(step + 1, STEP_COUNT)}
          >
            {Array.from({ length: STEP_COUNT }, (_, index) => (
              <ProgressPill key={index} index={index} progress={progress} />
            ))}
          </Animated.View>
        ) : null}
      </View>
    </Animated.View>
  );
}

/** Fortschritt oben rechts: der erreichte Schritt wird breit und dunkel. */
function ProgressPill({ index, progress }: { index: number; progress: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const reached = clamp01(progress.get() - index + 1);
    return { width: lerp(space[2], space[6], reached), opacity: lerp(0.28, 1, reached) };
  });
  return <Animated.View style={[styles.progressTrack, style]} />;
}

const title = textStyle('title1');
const body = textStyle('body');

const styles = StyleSheet.create({
  root: { flex: 1 },
  fullScreen: { flex: 1, backgroundColor: colors.background.default },
  column: { flex: 1 },
  topBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: TOP_BAR,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: layout.screenPaddingX,
  },
  back: { marginLeft: -space[3] },
  progress: { flexDirection: 'row', alignItems: 'center', gap: space[1] },
  progressTrack: {
    height: space[1.5],
    borderRadius: radii.full,
    backgroundColor: colors.background.inverse,
  },
  copy: {
    gap: space[1],
    minHeight: (title.lineHeight ?? 0) + (body.lineHeight ?? 0) * 2 + space[6] + space[4],
    paddingTop: space[6],
    paddingBottom: space[3],
    paddingHorizontal: layout.screenPaddingX,
  },
  footer: { minHeight: FOOTER.height, paddingHorizontal: layout.screenPaddingX },
  actions: { gap: FOOTER.gap },
  coachHint: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[2],
  },
});
