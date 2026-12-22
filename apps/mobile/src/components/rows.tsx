import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { C, layer, SHADE } from '@/theme';
import { useMotion } from './motion';
import { Txt } from './txt';

const HALO = [layer(C.halo, { spread: 5 })];
// Reanimated iki temalı rengi canlandıramaz; dolu katman saydamlıktan gelir.
const FILL = { transitionProperty: 'opacity', transitionDuration: 200 } as object;

/** Seçilince dolan yuvarlak. */
export function PickDot({ on, size = 24 }: { on: boolean; size?: number }) {
  const motion = useMotion();
  const round = { width: size, height: size, borderRadius: size / 2 };
  return <View style={[round, styles.dot]}><Animated.View style={[round, styles.dotOn, { opacity: on ? 1 : 0 }, motion && FILL]} /></View>;
}

type PickProps = { selected: boolean; onPress: () => void; label: string; height: number; radio?: boolean; children: ReactNode };
/** Tek başına duran seçenek. */
export function Choice({ selected, onPress, label, height, children }: PickProps) {
  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ selected }} accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [styles.choice, { minHeight: height }, selected && styles.choiceOn, pressed && styles.pressed]}>
      <PickDot on={selected} />
      {children}
    </Pressable>
  );
}

/** Kart içindeki seçenek satırı. */
export function PickRow({ selected, onPress, label, height, radio = true, children }: PickProps) {
  return (
    <Pressable
      accessibilityRole={radio ? 'radio' : 'checkbox'} accessibilityState={radio ? { selected } : { checked: selected }} accessibilityLabel={label} onPress={onPress}
      style={({ pressed }) => [styles.pick, { minHeight: height }, pressed && styles.pressed]}
    >
      <PickDot on={selected} size={22} />
      {children}
    </Pressable>
  );
}

/** Kısa seçenekler: alan, saat. */
export function Chip({ label, on, onPress, size = 16, height = 46, wide }: { label: string; on: boolean; onPress: () => void; size?: number; height?: number; wide?: boolean }) {
  return (
    <Pressable
      accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={onPress}
      style={({ pressed }) => [styles.chip, { minHeight: height, borderRadius: height / 2 }, wide && styles.wide, on && styles.chipOn, pressed && styles.pressed]}
    >
      <Txt size={size} weight={size > 16 ? 700 : 600} color={on ? C.onText : C.text} maxFontSizeMultiplier={1.4}>{label}</Txt>
    </Pressable>
  );
}

/** Yan yana iki ya da üç parça; seçili olan yükselir. */
export function Segments<T extends string>({ items, value, onChange }: { items: { id: T; label: string }[]; value: T; onChange: (id: T) => void }) {
  return (
    <View accessibilityRole="tablist" style={styles.segments}>
      {items.map(({ id, label }) => (
        <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected: id === value }} onPress={() => onChange(id)} style={[styles.segment, id === value && styles.segmentOn]}>
          <Txt size={15} weight={600} color={id === value ? C.text : C.soft} center maxFontSizeMultiplier={1.4}>{label}</Txt>
        </Pressable>
      ))}
    </View>
  );
}

const SLIDE = { transitionProperty: 'transform', transitionDuration: 200 } as object;
/** Açılıp kapanan satır. */
export function SwitchRow({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  const motion = useMotion();
  return (
    <Pressable accessibilityRole="switch" accessibilityState={{ checked: value }} onPress={() => onChange(!value)} style={styles.switchRow}>
      <Txt weight={600} style={styles.fill}>{label}</Txt>
      <View style={styles.track}>
        <Animated.View style={[styles.track, styles.trackOn, { opacity: value ? 1 : 0 }, motion && FILL]} />
        <Animated.View style={[styles.thumb, { transform: [{ translateX: value ? 20 : 0 }] }, motion && SLIDE]} />
      </View>
    </Pressable>
  );
}

/** Hesap satırı: solda ad, sağda değer. */
export function SettingRow({ label, value, onPress, danger }: { label: string; value?: string; onPress?: () => void; danger?: boolean }) {
  const body = (
    <>
      <Txt weight={600} color={danger ? C.wrong : C.text} style={styles.shrink}>{label}</Txt>
      {value ? <Txt size={15} color={C.soft} style={styles.shrink}>{value}</Txt> : null}
    </>
  );
  if (!onPress) return <View accessible style={styles.setting}>{body}</View>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={value ? `${label}, ${value}` : label} onPress={onPress} style={({ pressed }) => [styles.setting, pressed && styles.pressed]}>
      {body}
    </Pressable>
  );
}

/** Defterin altındaki kısa haber: solda ne olduğu, sağda yapılacak iş. */
export function NoticeRow({ text, action, onPress }: { text: string; action?: string; onPress?: () => void }) {
  if (!onPress) return <View accessibilityLiveRegion="polite" style={styles.notice}><Txt size={15} leading={1.4} color={C.soft} style={styles.shrink}>{text}</Txt></View>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${text}. ${action}`} onPress={onPress} style={({ pressed }) => [styles.notice, pressed && styles.pressed]}>
      <Txt weight={600} style={styles.shrink}>{text}</Txt>
      <Txt weight={700} color={C.link}>{action}</Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  dot: { borderWidth: 2, borderColor: C.openRing, backgroundColor: C.open },
  dotOn: { position: 'absolute', left: -2, top: -2, backgroundColor: C.text, boxShadow: HALO },
  choice: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 20, paddingVertical: 8, borderRadius: 30, backgroundColor: C.card },
  choiceOn: { backgroundColor: C.chosen },
  pick: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 6 },
  chip: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, backgroundColor: C.card },
  chipOn: { backgroundColor: C.text },
  wide: { flex: 1, paddingHorizontal: 8 },
  segments: { flexDirection: 'row', padding: 4, borderRadius: 24, backgroundColor: C.card, boxShadow: SHADE.card },
  segment: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 20 },
  segmentOn: { backgroundColor: C.knob },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingVertical: 8 },
  fill: { flex: 1 },
  track: { width: 50, height: 30, borderRadius: 15, paddingHorizontal: 3, justifyContent: 'center', backgroundColor: C.later },
  trackOn: { position: 'absolute', left: 0, top: 0, backgroundColor: C.accent },
  thumb: { width: 24, height: 24, borderRadius: 12, backgroundColor: C.onAccent },
  setting: { flexDirection: 'row', flexWrap: 'wrap', alignContent: 'center', alignItems: 'center', justifyContent: 'space-between', columnGap: 12, minHeight: 46, paddingVertical: 8 },
  notice: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 48, paddingVertical: 8 },
  shrink: { flexShrink: 1 },
  pressed: { opacity: 0.7 },
});
