import type { Question } from '@telafi/shared';
import { Pressable, StyleSheet, View } from 'react-native';
import { t } from '@/i18n';
import { plain } from '@/lib/plain';
import { C } from '@/theme';
import { Dot } from './circles';
import { QuestionLine } from './rich-text';
import { Txt } from './txt';

/** Listede bir soru: açık mı telafi edilmiş mi, ilk satırı ve altında kısa bilgi. */
export function QuestionRow({ question: q, detail, onPress }: { question: Question; detail: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={`${t(q.filled ? 'topic.filled' : 'topic.open')}. ${plain(q.text)}. ${detail}`}
      onPress={onPress} style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Dot size={14} tone={q.filled ? 'made' : 'open'} />
      <View style={styles.text}>
        <QuestionLine text={q.text} />
        <Txt size={14} color={C.soft}>{detail}</Txt>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 60, paddingVertical: 8 },
  text: { flex: 1, gap: 3 },
  pressed: { opacity: 0.7 },
});
