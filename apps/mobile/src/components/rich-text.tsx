import type { MathSvg } from '@telafi/shared';
import { memo, useMemo, useRef, useState } from 'react';
import { type ColorValue, type LayoutChangeEvent, StyleSheet, Text, useWindowDimensions, View, type ViewStyle } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { useDark } from '@/data/appearance';
import { type Line, linesOf, MARK_PAD } from '@/lib/mark-lines';
import { type Atom, mathFlow, runs } from '@/lib/math-flow';
import { plain } from '@/lib/plain';
import { C, EDGE, FONT } from '@/theme';
import { MarkLines } from './marked';

type Props = {
  text: string;
  math: Record<string, MathSvg>;
  size?: number;
  leading?: number;
  color?: ColorValue;
  /** Açıklama gibi arayüz diliyle yazılan metinler Figtree ile. */
  ui?: boolean;
  marked?: boolean;
  /** Vurgu satır satır çizilerek gelir. */
  grow?: boolean;
  /** Emin olunmayan yerler, metinde geçtiği gibi; yalnızca onların arkası sarı olur. */
  unsure?: string[];
  /** Metnin ekranda kaç satır tuttuğu. */
  onLines?: (n: number) => void;
  /** Metnin sığacağı genişlik; geniş formüller buna göre küçülür. */
  width?: number;
  style?: ViewStyle;
};
const MAX_SCALE = 2;

/** Soru metni ve formülleri. */
export const RichText = memo(function RichText({ text, math, size = 20, leading = 1.45, color = C.text, ui, marked, grow, unsure, onLines, width, style }: Props) {
  const { width: screen, fontScale } = useWindowDimensions();
  const dark = useDark();
  const flow = useMemo(() => mathFlow(text, math, unsure), [text, math, unsure]);
  const em = size * Math.min(fontScale, MAX_SCALE);
  const max = width ?? screen - EDGE * 2;
  const hasSvg = flow.some((x) => 'word' in x && x.word.some((a) => 'svg' in a));
  const font = [styles.text, { fontFamily: ui ? FONT[500] : FONT.question, fontSize: size, lineHeight: size * leading, color }, marked && !hasSvg && styles.inset];

  const [lines, setLines] = useState<Line[]>([]);
  const show = (found: Line[]) => { setLines(found); onLines?.(found.length); };
  const words = useRef(new Map<number, Line>());
  const measure = (i: number) => (e: LayoutChangeEvent) => {
    words.current.set(i, e.nativeEvent.layout);
    const all = flow.flatMap((x, n) => ('break' in x ? [] : words.current.get(n) ?? [null]));
    if (all.every((l) => l !== null)) show(linesOf(all).map((l) => ({ ...l, x: l.x - MARK_PAD })));
  };

  if (!hasSvg)
    return (
      <View style={style}>
        {marked && <MarkLines lines={lines} size={em} grow={grow} />}
        <Text maxFontSizeMultiplier={MAX_SCALE} style={font} onTextLayout={marked ? (e) => show(e.nativeEvent.lines) : undefined}>
          {unsure?.length ? runs(flow).map((r, i) => (r.unsure ? <Text key={i} style={styles.unsure}>{r.text}</Text> : r.text)) : withoutMarks(text)}
        </Text>
      </View>
    );

  const atom = (a: Atom, i: number) => {
    if ('text' in a) return <Text key={i} maxFontSizeMultiplier={MAX_SCALE} style={[font, a.unsure && styles.unsure]}>{a.text}</Text>;
    const k = em * Math.min(1, max / (a.svg.width * em));
    const depth = a.svg.depth * k;
    // Kutunun altı taban çizgisidir; formülün altta kalan kısmına alt boşluk yer açar. Çizim akışta olsaydı taban çizgisi onun altından alınırdı.
    return (
      <View key={i} style={[{ width: a.svg.width * k, height: a.svg.height * k - depth, marginBottom: depth }, a.unsure && styles.unsureBox]}>
        <SvgXml key={dark ? 'karanlik' : 'acik'} xml={a.svg.svg} width={a.svg.width * k} height={a.svg.height * k} color={a.unsure ? C.doubtText : color} style={styles.svg} />
      </View>
    );
  };
  return (
    <View accessible accessibilityRole="text" accessibilityLabel={plain(text)} style={[styles.flow, { columnGap: em * 0.25, rowGap: em * 0.12 }, marked && styles.padded, style]}>
      {marked && <MarkLines lines={lines} grow={grow} />}
      {flow.map((x, i) => ('break' in x ? <View key={i} style={styles.break} /> : <View key={i} style={styles.word} onLayout={marked ? measure(i) : undefined}>{x.word.map(atom)}</View>))}
    </View>
  );
});

/** Çizimi olmayan formülde $ işaretleri gösterilmez, satır sonları kalır. */
const withoutMarks = (text: string) => text.split('\n').map(plain).join('\n');

/** Liste satırında soru tek satıra iner. */
export function QuestionLine({ text }: { text: string }) {
  return <View><Text numberOfLines={1} maxFontSizeMultiplier={MAX_SCALE} style={[styles.text, { fontFamily: FONT.question, fontSize: 17, color: C.text }]}>{plain(text)}</Text></View>;
}

const styles = StyleSheet.create({
  text: { textAlign: 'left', writingDirection: 'ltr' },
  flow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline' },
  word: { flexDirection: 'row', alignItems: 'baseline', flexShrink: 1 },
  svg: { position: 'absolute', top: 0, left: 0 },
  break: { width: '100%', height: 0 },
  unsure: { backgroundColor: C.doubt, color: C.doubtText },
  unsureBox: { backgroundColor: C.doubt, borderRadius: 4 },
  inset: { marginHorizontal: MARK_PAD },
  padded: { paddingHorizontal: MARK_PAD },
});
