import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { type Line, MARK_PAD, markRects } from '@/lib/mark-lines';
import { TIME } from '@/lib/motion';
import { C } from '@/theme';
import { Grow } from './motion';
import { Head, Txt, type TxtProps } from './txt';

/** Sarı fosforlu kalem: her satırın arkası yalnızca o satırın genişliği kadar boyanır. `size` ekrandaki yazı boyudur; verilmezse satırın tam yüksekliği boyanır. `grow`: kalem satırları sırayla çizer. */
export const MarkLines = ({ lines, size, grow }: { lines: Line[]; size?: number; grow?: boolean }) => (
  <View pointerEvents="none" style={StyleSheet.absoluteFill}>
    {markRects(lines, size).map((r, i) => (grow ? <Grow key={i} axis="x" linear duration={TIME.line} delay={i * TIME.line} style={[styles.mark, r]} /> : <View key={i} style={[styles.mark, r]} />))}
  </View>
);

export function Marked({ head, size = 17, style, ...rest }: TxtProps & { head?: boolean; size?: number }) {
  const [lines, setLines] = useState<Line[]>([]);
  const { fontScale } = useWindowDimensions();
  const T = head ? Head : Txt;
  return (
    <View style={style}>
      <MarkLines lines={lines} size={size * Math.min(fontScale, head ? 1.5 : 2)} />
      <T size={size} {...rest} style={styles.text} onTextLayout={(e) => setLines(e.nativeEvent.lines)} />
    </View>
  );
}

const styles = StyleSheet.create({
  mark: { position: 'absolute', backgroundColor: C.yellow },
  text: { marginHorizontal: MARK_PAD },
});
