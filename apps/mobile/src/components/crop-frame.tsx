import { useMemo, useRef } from 'react';
import { type ColorValue, PanResponder, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { t } from '@/i18n';
import { type Corner, dragCorner, type Rect } from '@/lib/crop';
import { C } from '@/theme';
import { Enter, useMotion } from './motion';

const TOUCH = 48;
const ARM = 30;
const LINE = 5;
/** VoiceOver ile bir kaydırmada köşenin gideceği yol. */
const STEP = 24;
const CORNERS: Corner[] = ['tl', 'tr', 'bl', 'br'];
const sides = (c: Corner) => ({ left: c[1] === 'l', top: c[0] === 't' });

function Shade({ rect: { x, y, w, h }, color, moving }: { rect: Rect; color: ColorValue; moving?: boolean }) {
  const parts = [{ top: 0, left: 0, right: 0, height: y }, { top: y + h, left: 0, right: 0, bottom: 0 }, { top: y, left: 0, width: x, height: h }, { top: y, left: x + w, right: 0, height: h }];
  return parts.map((p, i) => <Animated.View key={i} pointerEvents="none" style={[styles.at, p, { backgroundColor: color }, moving && styles.moving]} />);
}

/**
 * Elle kesme çerçevesi. `guide`: kamerada soru bulunamayınca duran beyaz köşeler. `edit`: çekilmiş fotoğrafta yuvarlak tutamaklı sarı kutu.
 */
export function CropFrame({ rect, bounds, onChange, kind }: { rect: Rect; bounds: Rect; onChange: (r: Rect) => void; kind: 'guide' | 'edit' }) {
  const edit = kind === 'edit';
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none" accessibilityElementsHidden={!edit} importantForAccessibility={edit ? 'auto' : 'no-hide-descendants'}>
      <Shade rect={rect} color={edit ? C.shadeDeep : C.shade} />
      {edit && <View pointerEvents="none" style={[styles.at, styles.box, { left: rect.x, top: rect.y, width: rect.w, height: rect.h }]} />}
      {CORNERS.map((c) => <Handle key={c} corner={c} rect={rect} bounds={bounds} onChange={onChange} edit={edit} />)}
    </View>
  );
}

function Handle({ corner, rect, bounds, onChange, edit }: { corner: Corner; rect: Rect; bounds: Rect; onChange: (r: Rect) => void; edit: boolean }) {
  const live = useRef({ rect, bounds, onChange, start: rect });
  live.current = { ...live.current, rect, bounds, onChange };
  const pan = useMemo(() => PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderGrant: () => { live.current.start = live.current.rect; },
    onPanResponderMove: (_, g) => live.current.onChange(dragCorner(live.current.start, corner, g.dx, g.dy, live.current.bounds)),
  }), [corner]);
  const { left, top } = sides(corner);
  const inset = edit ? TOUCH / 2 : 0;
  const nudge = (out: number) => onChange(dragCorner(rect, corner, (left ? -1 : 1) * out * STEP, (top ? -1 : 1) * out * STEP, bounds));
  return (
    <View
      {...pan.panHandlers}
      accessible={edit} accessibilityRole="adjustable" accessibilityLabel={t(`crop.corner.${corner}`)}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={(e) => nudge(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
      style={[styles.touch, { left: left ? rect.x - inset : rect.x + rect.w - TOUCH + inset, top: top ? rect.y - inset : rect.y + rect.h - TOUCH + inset }, edit ? styles.middle : { alignItems: left ? 'flex-start' : 'flex-end', justifyContent: top ? 'flex-start' : 'flex-end' }]}
    >
      {edit ? <View style={styles.knob} /> : <Arm corner={corner} color={C.onCamera} />}
    </View>
  );
}

const Arm = ({ corner, color }: { corner: Corner; color: ColorValue }) => {
  const { left, top } = sides(corner);
  return <View style={[styles.arm, { borderColor: color, [left ? 'borderLeftWidth' : 'borderRightWidth']: LINE, [top ? 'borderTopWidth' : 'borderBottomWidth']: LINE, [`border${top ? 'Top' : 'Bottom'}${left ? 'Left' : 'Right'}Radius`]: 14 }]} />;
};

/** Bulunan sorunun sarı köşeleri: dışarıdan gelip oturur, soru kaydıkça onu izler. */
export function FoundFrame({ rect }: { rect: Rect }) {
  const motion = useMotion();
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Shade rect={rect} color={C.shade} moving={motion} />
      {CORNERS.map((c) => {
        const { left, top } = sides(c);
        return (
          <Animated.View key={c} style={[styles.at, { left: left ? rect.x - 3 : rect.x + rect.w - ARM + 3, top: top ? rect.y - 3 : rect.y + rect.h - ARM + 3 }, motion && styles.moving]}>
            <Enter x={left ? -16 : 16} y={top ? -70 : 90} fade={false} duration={700}><Arm corner={c} color={C.marker} /></Enter>
          </Animated.View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  at: { position: 'absolute' },
  moving: { transitionProperty: ['left', 'top', 'width', 'height'], transitionDuration: 160, transitionTimingFunction: 'ease-out' } as object,
  box: { borderWidth: 3, borderColor: C.marker },
  touch: { position: 'absolute', width: TOUCH, height: TOUCH },
  middle: { alignItems: 'center', justifyContent: 'center' },
  knob: { width: 26, height: 26, borderRadius: 13, borderWidth: 3, borderColor: C.camera, backgroundColor: C.marker },
  arm: { width: ARM, height: ARM },
});
