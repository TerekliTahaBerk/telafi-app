import { StyleSheet, View } from 'react-native';
import { useT } from '@/i18n';
import { C } from '@/theme';
import { Txt } from './txt';

type Tone = { line: string; fill: string };
export const FILLED: Tone = { line: C.ink, fill: C.ink };
export const OPEN: Tone = { line: C.red, fill: C.white };
export const FAINT: Tone = { line: C.pinkLine, fill: C.white };

export function Dot({ size, tone, border = 2 }: { size: number; tone: Tone; border?: number }) {
  return <View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: border, borderColor: tone.line, backgroundColor: tone.fill }} />;
}

/** Bir yuvarlak bir soru: önce dolular, sonra açıklar. Çok uzun konularda kalan sayı yazılır. */
export function Circles({ filled, open, size = 17, gap = 6, max = 30 }: { filled: number; open: number; size?: number; gap?: number; max?: number }) {
  const { t } = useT();
  const total = filled + open;
  // Sınır aşılınca dolu ve açık oranı korunur.
  const shown = Math.min(total, max);
  const shownFilled = total > max ? Math.round((filled / total) * max) : filled;
  return (
    <View accessible accessibilityLabel={t('circles.label', { filled, open })} style={[styles.row, { gap }]}>
      {Array.from({ length: shown }, (_, i) => <Dot key={i} size={size} tone={i < shownFilled ? FILLED : OPEN} />)}
      {total > max && <Txt size={14} weight={600} color={C.muted}>+{total - max}</Txt>}
    </View>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' } });
