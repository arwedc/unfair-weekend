import { useEffect, useState } from 'react';
import { BackHandler, Keyboard, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

import { Button, Text } from '@/components/ui';
import { provideCaptcha } from '@/features/auth/captcha';
import { createCaptchaRunner, type CaptchaRun } from '@/features/auth/captcha-logic';
import { env } from '@/lib/env';
import { useT } from '@/lib/i18n/context';
import { openWebsite } from '@/lib/open-external';
import { arc, colors, layout, space } from '@/theme';

import { INTRO_WIDTH } from './AuthStage';

/** Maße des Kästchens von Turnstile. Auf schmalen Geräten passt nur die hohe Fassung. */
const BOX = { minWidth: 300, height: 65, compactHeight: 140 } as const;

/**
 * Bot-Schutz für Bildschirme, die jemanden anmelden oder einen Code verschicken. Meist ist davon
 * nichts zu sehen. Nur wenn Cloudflare zweifelt, erscheint unten ein Kästchen zum Antippen.
 *
 * Bewusst kein `Sheet`: Darin müsste die Seite neu laden, und die Prüfung begänne von vorn.
 */
export function CaptchaCheck() {
  return env.captchaPage ? <Check page={env.captchaPage} /> : null;
}

function Check({ page }: { page: string }) {
  const { t, locale } = useT();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [run, setRun] = useState<CaptchaRun | null>(null);
  const [runner] = useState(() => createCaptchaRunner(setRun));

  useEffect(() => {
    const remove = provideCaptcha(runner.start);
    return () => {
      remove();
      runner.cancel();
    };
  }, [runner]);

  const visible = run?.visible === true;
  useEffect(() => {
    if (!visible) return;
    // Die Tastatur läge sonst über dem Kästchen.
    Keyboard.dismiss();
    // Android: Zurück schließt nur das Kästchen, nicht die Seite dahinter.
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      runner.cancel();
      return true;
    });
    return () => back.remove();
  }, [visible, runner]);

  if (!run) return null;

  const wide = width - 2 * layout.screenPaddingX >= BOX.minWidth;
  return (
    <View
      style={[styles.layer, visible ? null : styles.hidden]}
      pointerEvents={visible ? 'auto' : 'none'}
      accessibilityViewIsModal={visible}
      accessibilityElementsHidden={!visible}
      importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'}
    >
      <View style={[styles.panel, { paddingBottom: insets.bottom + space[4] }]}>
        <View style={styles.intro}>
          <Text variant="title2" accessibilityRole="header">
            {t.common.auth.captchaTitle}
          </Text>
          <Text variant="body" color="secondary">
            {t.common.auth.captchaText}
          </Text>
        </View>
        <View style={{ height: wide ? BOX.height : BOX.compactHeight }}>
          <WebView
            key={run.id}
            source={{ uri: `${page}?sprache=${locale}` }}
            // Das verlangt Cloudflare. `about:` brauchen die Rahmen, in denen Turnstile läuft.
            javaScriptEnabled
            domStorageEnabled
            originWhitelist={['https://*', 'http://*', 'about:*']}
            onMessage={(event) => runner.receive(event.nativeEvent.data)}
            onError={runner.fail}
            onHttpError={({ nativeEvent }) => {
              // Turnstile fragt nebenbei Adressen ab, die absichtlich einen Fehler melden.
              if (nativeEvent.url.startsWith(page)) runner.fail();
            }}
            onContentProcessDidTerminate={runner.fail}
            onRenderProcessGone={runner.fail}
            // Links im Kästchen (Datenschutz, Hilfe) gehören nicht in diese kleine Fläche.
            onOpenWindow={({ nativeEvent }) => void openWebsite(nativeEvent.targetUrl)}
            scrollEnabled={false}
            style={styles.page}
          />
        </View>
        <Button label={t.common.cancel} variant="ghost" onPress={runner.cancel} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  layer: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'flex-end',
    backgroundColor: colors.surface.overlay,
  },
  hidden: { opacity: 0 },
  panel: {
    gap: space[3],
    paddingTop: space[8],
    paddingHorizontal: layout.screenPaddingX,
    backgroundColor: colors.surface.raised,
    borderTopRightRadius: arc.xl,
  },
  intro: { maxWidth: INTRO_WIDTH, gap: space[2] },
  page: { flex: 1, backgroundColor: 'transparent' },
});
