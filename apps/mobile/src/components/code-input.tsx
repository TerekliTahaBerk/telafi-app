import { useState } from 'react';
import { StyleSheet, TextInput, useWindowDimensions, View } from 'react-native';
import { C, EDGE } from '@/theme';
import { ErrorText } from './field';
import { Txt } from './txt';

const DIGITS = 6;
/** İnceleme hesabının kodu daha uzun olabilir; altıdan sonra yuvarlaklar küçülüp çoğalır. */
const MAX = 12;

/** Her hane bir yuvarlak; yazılınca dolar. Yazıyı üstteki görünmez alan alır, böylece maildeki kod önerisi de çalışır. */
export function CodeInput({ label, value, onChange, error }: { label: string; value: string; onChange: (v: string) => void; error?: string | null }) {
  const [focused, setFocused] = useState(false);
  const { width } = useWindowDimensions();
  const count = Math.max(DIGITS, value.length);
  const size = Math.min(52, (width - EDGE * 2 - (count - 1) * 6) / count);
  return (
    <View style={styles.box}>
      <Txt weight={600}>{label}</Txt>
      <View>
        <View style={[styles.row, { height: 52 }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {Array.from({ length: count }, (_, i) => {
            const digit = value[i];
            const now = focused && i === value.length;
            return (
              <View key={i} style={[styles.circle, { width: size, height: size, borderRadius: size / 2 }, digit ? styles.full : now ? styles.now : null]}>
                {digit ? <Txt size={size > 40 ? 23 : 15} weight={700} color={C.white} maxFontSizeMultiplier={1.2}>{digit}</Txt> : null}
              </View>
            );
          })}
        </View>
        <TextInput
          accessibilityLabel={label} accessibilityHint={error ?? undefined} value={value} onChangeText={(v) => onChange(v.replace(/\D/g, ''))} style={styles.input} caretHidden autoFocus
          keyboardType="number-pad" textContentType="oneTimeCode" autoComplete="one-time-code" maxLength={MAX} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        />
      </View>
      <ErrorText text={error} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  circle: { alignItems: 'center', justifyContent: 'center', borderWidth: 2.5, borderColor: C.red, backgroundColor: C.white },
  full: { borderColor: C.ink, backgroundColor: C.ink },
  now: { borderColor: C.blue, boxShadow: `0 0 0 4px ${C.halo}` },
  input: { ...StyleSheet.absoluteFill, color: 'transparent', fontSize: 23, textAlign: 'left' },
});
