import { useMemo, useRef } from 'react';
import { PanResponder, StyleSheet, View } from 'react-native';
import { type Corner, dragCorner, type Rect } from '@/lib/crop';
import { C } from '@/theme';

const TOUCH = 56;
const ARM = 30;
const CORNERS: Corner[] = ['tl', 'tr', 'bl', 'br'];

/** Sarı köşeli çerçeve. Köşelerden çekilerek sorunun boyuna uydurulur, dışı karartılır. */
export function CropFrame({ rect, bounds, onChange }: { rect: Rect; bounds: Rect; onChange: (r: Rect) => void }) {
  const { x, y, w, h } = rect;
  return (
    // Fotoğraf dile göre dönmez: Arapçada da sol köşe soldadır.
    <View style={[StyleSheet.absoluteFill, styles.ltr]} pointerEvents="box-none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View pointerEvents="none" style={[styles.shade, { top: 0, left: 0, right: 0, height: y }]} />
      <View pointerEvents="none" style={[styles.shade, { top: y + h, left: 0, right: 0, bottom: 0 }]} />
      <View pointerEvents="none" style={[styles.shade, { top: y, left: 0, width: x, height: h }]} />
      <View pointerEvents="none" style={[styles.shade, { top: y, left: x + w, right: 0, height: h }]} />
      {CORNERS.map((c) => <Handle key={c} corner={c} rect={rect} bounds={bounds} onChange={onChange} />)}
    </View>
  );
}

function Handle({ corner, rect, bounds, onChange }: { corner: Corner; rect: Rect; bounds: Rect; onChange: (r: Rect) => void }) {
  const live = useRef({ rect, bounds, onChange, start: rect });
  live.current = { ...live.current, rect, bounds, onChange };
  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { live.current.start = live.current.rect; },
    onPanResponderMove: (_, g) => live.current.onChange(dragCorner(live.current.start, corner, g.dx, g.dy, live.current.bounds)),
  }), [corner]);
  const left = corner[1] === 'l';
  const top = corner[0] === 't';
  return (
    <View
      {...pan.panHandlers}
      style={[styles.touch, { left: (left ? rect.x : rect.x + rect.w - TOUCH), top: top ? rect.y : rect.y + rect.h - TOUCH, alignItems: left ? 'flex-start' : 'flex-end', justifyContent: top ? 'flex-start' : 'flex-end' }]}
    >
      <View style={[styles.arm, { [left ? 'borderLeftWidth' : 'borderRightWidth']: 5, [top ? 'borderTopWidth' : 'borderBottomWidth']: 5 }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  ltr: { direction: 'ltr' },
  shade: { position: 'absolute', backgroundColor: C.shade },
  touch: { position: 'absolute', width: TOUCH, height: TOUCH },
  arm: { width: ARM, height: ARM, borderColor: C.yellow },
});
