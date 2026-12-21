import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { type Line, MARK_PAD, markRects } from '@/lib/mark-lines';
import { C } from '@/theme';
import { Head, Txt, type TxtProps } from './txt';

/** Sarı fosforlu kalem: her satırın arkası yalnızca o satırın genişliği kadar boyanır. `size` ekrandaki yazı boyudur; verilmezse satırın tam yüksekliği boyanır. */
export const MarkLines = ({ lines, size }: { lines: Line[]; size?: number }) => (
  <View pointerEvents="none" style={styles.layer}>
    {markRects(lines, size).map((r, i) => <View key={i} style={[styles.mark, r]} />)}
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
  // Satır yerleri soldan ölçülür; Arapçada da öyle kalsın.
  layer: { ...StyleSheet.absoluteFill, direction: 'ltr' },
  mark: { position: 'absolute', backgroundColor: C.yellow },
  text: { marginHorizontal: MARK_PAD },
});
