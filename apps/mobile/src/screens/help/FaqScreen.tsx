/** Häufige Fragen: Frage antippen klappt die Antwort auf. Mehrere dürfen offen sein. */
import { Plus } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  FadeIn,
  LinearTransition,
  useAnimatedStyle,
  useDerivedValue,
  withTiming,
} from 'react-native-reanimated';

import { Page, PressableScale, Text } from '@/components/ui';
import { haptics } from '@/lib/haptics';
import { useT } from '@/lib/i18n/context';
import { colors, duration, layout, space } from '@/theme';

function FaqItem({ question, answer }: { question: string; answer: string }) {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  // Aus dem Plus wird ein Kreuz. Bei „Bewegung reduzieren“ springt Reanimated direkt ans Ziel.
  const turn = useDerivedValue(() => withTiming(open ? 45 : 0, { duration: duration.base }));
  const iconStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.get()}deg` }] }));

  return (
    <Animated.View layout={LinearTransition.duration(duration.base)} style={styles.item}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={question}
        accessibilityHint={open ? t.profile.faq.close : t.profile.faq.open}
        accessibilityState={{ expanded: open }}
        pressedScale={0.99}
        onPress={() => {
          haptics.selection();
          setOpen((value) => !value);
        }}
        style={styles.question}
      >
        <Text variant="headline" style={styles.questionText}>
          {question}
        </Text>
        <Animated.View style={iconStyle}>
          <Plus size={22} color={colors.text.primary} strokeWidth={2} />
        </Animated.View>
      </PressableScale>
      {open ? (
        <Animated.View entering={FadeIn.duration(duration.base)}>
          <Text variant="body" color="secondary" style={styles.answer}>
            {answer}
          </Text>
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}

export function FaqScreen() {
  const { t } = useT();
  const m = t.profile.faq;
  return (
    <Page title={m.title}>
      <View style={styles.list}>
        {m.items.map((item) => (
          <FaqItem key={item.q} question={item.q} answer={item.a} />
        ))}
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  list: { borderTopWidth: 2, borderTopColor: colors.text.primary },
  item: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border.strong,
    overflow: 'hidden',
  },
  question: {
    minHeight: layout.minTouchTarget + 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
    paddingVertical: space[3],
  },
  questionText: { flex: 1 },
  answer: { paddingRight: space[8], paddingBottom: space[5] },
});
