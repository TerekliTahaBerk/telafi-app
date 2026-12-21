import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { C, EDGE } from '@/theme';
import { Dot, FILLED, OPEN } from './circles';
import { Txt } from './txt';

export const striped = (i: number) => ({ backgroundColor: i % 2 ? C.white : C.pink });

/** Pembe ve beyaz sıralı, yuvarlağı seçince dolan satır. */
export function ChoiceRow({ index, selected, onPress, label, height, dot = 30, radio = true, children }: {
  index: number; selected: boolean; onPress: () => void; label: string; height: number; dot?: number; radio?: boolean; children: ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole={radio ? 'radio' : 'checkbox'} accessibilityState={radio ? { selected } : { checked: selected }} accessibilityLabel={label} onPress={onPress}
      style={({ pressed }) => [styles.choice, striped(index), { minHeight: height }, pressed && styles.pressed]}
    >
      <Dot size={dot} tone={selected ? FILLED : OPEN} />
      {children}
    </Pressable>
  );
}

/** Hesap satırı: solda ad, sağda değer. */
export function SettingRow({ label, value, onPress, danger }: { label: string; value?: string; onPress?: () => void; danger?: boolean }) {
  const body = (
    <>
      <Txt size={17} weight={500} color={danger ? C.redText : C.ink} style={styles.shrink}>{label}</Txt>
      {value ? <Txt size={15} color={C.muted} style={styles.value}>{value}</Txt> : null}
    </>
  );
  if (!onPress) return <View accessible style={styles.setting}>{body}</View>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={value ? `${label}, ${value}` : label} onPress={onPress} style={({ pressed }) => [styles.setting, pressed && styles.pressed]}>
      {body}
    </Pressable>
  );
}

/** Defterin üstündeki kısa haber: solda ne olduğu, sağda yapılacak iş. */
export function NoticeRow({ text, action, onPress }: { text: string; action?: string; onPress?: () => void }) {
  if (!onPress) return <View accessibilityLiveRegion="polite" style={styles.notice}><Txt size={15} leading={1.4} color={C.muted} style={styles.shrink}>{text}</Txt></View>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${text}. ${action}`} onPress={onPress} style={({ pressed }) => [styles.notice, pressed && styles.pressed]}>
      <Txt weight={600} style={styles.shrink}>{text}</Txt>
      <Txt weight={700} color={C.blue}>{action}</Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  choice: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: EDGE, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.pinkLine },
  setting: { flexDirection: 'row', flexWrap: 'wrap', alignContent: 'center', alignItems: 'center', justifyContent: 'space-between', columnGap: 12, minHeight: 54, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: C.line },
  value: { flexShrink: 1, textAlign: 'auto' },
  notice: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 48, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.line },
  shrink: { flexShrink: 1 },
  pressed: { opacity: 0.7 },
});
