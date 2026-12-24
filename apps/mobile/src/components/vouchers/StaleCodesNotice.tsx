import { CloudOff } from 'lucide-react-native';
import { formatDateTime } from '@repo/shared';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui';
import { isOffline } from '@/lib/api-error';
import { useT } from '@/lib/i18n/context';
import { colors, radius, space } from '@/theme';

export interface StaleCodesNoticeProps {
  error: unknown;
  /** Von wann die gezeigten Codes sind (Millisekunden). */
  since: number;
  /** Was das für die Person bedeutet, z. B. dass der Code trotzdem gezeigt werden kann. */
  hint?: string;
}

/** Hinweis an den Codes, wenn der Server gerade nicht antwortet und ein älterer Stand zu sehen ist. */
export function StaleCodesNotice({ error, since, hint }: StaleCodesNoticeProps) {
  const { t, locale } = useT();
  const m = t.screens.codes;
  const when = formatDateTime(since, undefined, locale);

  return (
    <View style={styles.notice} accessible accessibilityLiveRegion="polite">
      <CloudOff size={20} color={colors.text.secondary} />
      <Text variant="footnote" color="secondary" style={styles.text}>
        {isOffline(error) ? m.staleOffline(when) : m.staleFailed(when)}
        {hint ? ` ${hint}` : ''}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  notice: {
    flexDirection: 'row',
    gap: space[3],
    padding: space[4],
    borderRadius: radius.card,
    backgroundColor: colors.background.subtle,
  },
  text: { flex: 1 },
});
