import type { MathSvg } from '@telafi/shared';
import { memo, useMemo } from 'react';
import { StyleSheet, Text, useWindowDimensions, View, type ViewStyle } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { type Atom, mathFlow } from '@/lib/math-flow';
import { plain } from '@/lib/plain';
import { C, EDGE, FONT } from '@/theme';

type Props = {
  text: string;
  math: Record<string, MathSvg>;
  size?: number;
  leading?: number;
  color?: string;
  /** Açıklama gibi arayüz diliyle yazılan metinler Figtree ile. */
  ui?: boolean;
  marked?: boolean;
  /** Metnin sığacağı genişlik; geniş formüller buna göre küçülür. */
  width?: number;
  style?: ViewStyle;
};
const MAX_SCALE = 2;

/** Soru metni ve formülleri. Arayüz dili ne olursa olsun soldan sağa akar. */
export const RichText = memo(function RichText({ text, math, size = 20, leading = 1.45, color = C.ink, ui, marked, width, style }: Props) {
  const { width: screen, fontScale } = useWindowDimensions();
  const flow = useMemo(() => mathFlow(text, math), [text, math]);
  const em = size * Math.min(fontScale, MAX_SCALE);
  const max = width ?? screen - EDGE * 2;
  const font = [styles.text, { fontFamily: ui ? FONT[500] : FONT.question, fontSize: size, lineHeight: size * leading, color }, marked && styles.marked];

  const hasSvg = flow.some((x) => 'word' in x && x.word.some((a) => 'svg' in a));
  if (!hasSvg)
    return <View style={[styles.ltr, style]}><Text maxFontSizeMultiplier={MAX_SCALE} style={font}>{withoutMarks(text)}</Text></View>;

  const atom = (a: Atom, i: number) => {
    if ('text' in a) return <Text key={i} maxFontSizeMultiplier={MAX_SCALE} style={font}>{a.text}</Text>;
    const k = em * Math.min(1, max / (a.svg.width * em));
    const depth = a.svg.depth * k;
    // Kutunun altı taban çizgisidir; formülün altta kalan kısmına alt boşluk yer açar. Çizim akışta olsaydı taban çizgisi onun altından alınırdı.
    return (
      <View key={i} style={{ width: a.svg.width * k, height: a.svg.height * k - depth, marginBottom: depth }}>
        <SvgXml xml={a.svg.svg} width={a.svg.width * k} height={a.svg.height * k} color={color} style={styles.svg} />
      </View>
    );
  };
  return (
    <View accessible accessibilityRole="text" accessibilityLabel={plain(text)} style={[styles.ltr, styles.flow, { columnGap: em * 0.25, rowGap: em * 0.12 }, marked && styles.marked, style]}>
      {flow.map((x, i) => ('break' in x ? <View key={i} style={styles.break} /> : <View key={i} style={styles.word}>{x.word.map(atom)}</View>))}
    </View>
  );
});

/** Çizimi olmayan formülde $ işaretleri gösterilmez, satır sonları kalır. */
const withoutMarks = (text: string) => text.split('\n').map(plain).join('\n');

/** Liste satırında soru tek satıra iner. */
export function QuestionLine({ text }: { text: string }) {
  return <View style={styles.ltr}><Text numberOfLines={1} maxFontSizeMultiplier={MAX_SCALE} style={[styles.text, { fontFamily: FONT.question, fontSize: 17, color: C.ink }]}>{plain(text)}</Text></View>;
}

const styles = StyleSheet.create({
  ltr: { direction: 'ltr' },
  text: { textAlign: 'left', writingDirection: 'ltr' },
  flow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline' },
  word: { flexDirection: 'row', alignItems: 'baseline', flexShrink: 1 },
  svg: { position: 'absolute', top: 0, left: 0 },
  break: { width: '100%', height: 0 },
  marked: { backgroundColor: C.yellow },
});
