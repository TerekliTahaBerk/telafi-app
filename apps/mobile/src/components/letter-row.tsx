import type { Letter } from '@telafi/shared';
import { Pressable, StyleSheet, View } from 'react-native';
import { C } from '@/theme';
import { Txt } from './txt';

/** "Sen" ve "Doğrusu" satırları. Seçili harfe bir daha basınca seçim kalkar. */
export function LetterRow({ label, letters, value, color, onChange }: { label: string; letters: readonly Letter[]; value: Letter | null; color: string; onChange: (l: Letter | null) => void }) {
  return (
    <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <Txt weight={600} style={styles.label}>{label}</Txt>
      <View style={styles.letters}>
        {letters.map((l) => {
          const on = l === value;
          return (
            <Pressable key={l} accessibilityRole="radio" accessibilityLabel={`${label}: ${l}`} accessibilityState={{ selected: on }} onPress={() => onChange(on ? null : l)} style={styles.touch}>
              <LetterCircle letter={l} size={34} line={on ? color : C.muted} fill={on ? color : C.white} text={on ? C.white : C.ink} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function LetterCircle({ letter, size, line, fill, text }: { letter: string; size: number; line: string; fill: string; text: string }) {
  return (
    <View style={[styles.circle, { width: size, height: size, borderRadius: size / 2, borderColor: line, backgroundColor: fill }]}>
      <Txt size={size > 34 ? 15 : 14} weight={700} color={text} maxFontSizeMultiplier={1.3}>{letter}</Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignContent: 'center', alignItems: 'center', justifyContent: 'space-between', minHeight: 50 },
  label: { flexShrink: 1 },
  letters: { flexDirection: 'row', gap: 2, direction: 'ltr' },
  touch: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  circle: { borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
