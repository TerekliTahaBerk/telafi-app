import type { Letter } from '@telafi/shared';
import { Pressable, StyleSheet, View } from 'react-native';
import { C } from '@/theme';
import { Glow } from './glow';
import { Txt } from './txt';

const TONES = {
  plain: { box: { borderColor: C.letterRing, backgroundColor: C.open }, text: C.letter },
  picked: { box: { borderColor: C.text, backgroundColor: C.text }, text: C.onText },
  right: { box: { borderColor: C.made, backgroundColor: C.made }, text: C.onMade },
  wrong: { box: { borderColor: C.wrong, backgroundColor: C.wrong }, text: C.onWrong },
};
export type LetterTone = keyof typeof TONES;

/** "Sen" ve "Doğrusu" satırları. Seçili harfe bir daha basınca seçim kalkar. */
export function LetterRow({ label, letters, value, tone, onChange }: { label: string; letters: readonly Letter[]; value: Letter | null; tone: LetterTone; onChange: (l: Letter | null) => void }) {
  return (
    <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <Txt weight={600} style={styles.label}>{label}</Txt>
      <View style={styles.letters}>
        {letters.map((l) => {
          const on = l === value;
          return (
            <Pressable key={l} accessibilityRole="radio" accessibilityLabel={`${label}: ${l}`} accessibilityState={{ selected: on }} onPress={() => onChange(on ? null : l)} style={styles.touch}>
              <LetterCircle letter={l} size={34} tone={on ? tone : 'plain'} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function LetterCircle({ letter, size, tone }: { letter: string; size: number; tone: LetterTone }) {
  const { box, text } = TONES[tone];
  return (
    <View>
      {tone === 'right' && <Glow size={size} />}
      <View style={[styles.circle, { width: size, height: size, borderRadius: size / 2 }, box]}>
        <Txt size={size > 30 ? 15 : 14} weight={700} color={text} maxFontSizeMultiplier={1.3}>{letter}</Txt>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignContent: 'center', alignItems: 'center', justifyContent: 'space-between', minHeight: 46 },
  label: { flexShrink: 1 },
  letters: { flexDirection: 'row', gap: 2 },
  touch: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  circle: { borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
});
