import { ActivityIndicator, Pressable, type PressableProps, StyleSheet, View, type ViewStyle } from 'react-native';
import { useT } from '@/i18n';
import { C } from '@/theme';
import { Icon } from './icon';
import { Txt } from './txt';

type ButtonProps = { label: string; onPress: () => void; busy?: boolean; disabled?: boolean; style?: ViewStyle; hint?: string };

export function Button({ label, onPress, busy, disabled, style, hint }: ButtonProps) {
  const off = busy || disabled;
  return (
    <Pressable
      accessibilityRole="button" accessibilityLabel={label} accessibilityHint={hint} accessibilityState={{ disabled: !!off, busy: !!busy }}
      disabled={off} onPress={onPress}
      style={({ pressed }) => [styles.primary, pressed && styles.pressed, disabled && !busy && styles.disabled, style]}
    >
      {busy ? <ActivityIndicator color={C.white} /> : <Txt size={17} weight={700} color={C.white} center>{label}</Txt>}
    </Pressable>
  );
}

export function LinkButton({ label, onPress, disabled, style, color = C.blue }: ButtonProps & { color?: string }) {
  return (
    <Pressable
      accessibilityRole="button" accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.link, pressed && styles.pressed, style]}
    >
      <Txt weight={600} color={disabled ? C.muted : color} center>{label}</Txt>
    </Pressable>
  );
}

export function BackLink({ label, onPress }: { label?: string; onPress: () => void }) {
  const { t } = useT();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label ?? t('back')} onPress={onPress} hitSlop={8} style={({ pressed }) => [styles.back, pressed && styles.pressed]}>
      <Icon name="back" size={22} color={C.muted} />
      <Txt weight={600} color={C.muted} style={styles.shrink}>{label ?? t('back')}</Txt>
    </Pressable>
  );
}

export function TextLink({ label, onPress, size = 15, color = C.blue, about }: { label: string; onPress: () => void; size?: number; color?: string; about?: string }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={about ? `${about}: ${label}` : label} onPress={onPress} hitSlop={6} style={({ pressed }) => [styles.textLink, pressed && styles.pressed]}>
      <Txt size={size} weight={600} color={color}>{label}</Txt>
    </Pressable>
  );
}

export function RoundButton({ label, onPress, children, selected }: { label: string; onPress: PressableProps['onPress']; children: React.ReactNode; selected?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: !!selected }} onPress={onPress} style={({ pressed }) => [styles.round, pressed && styles.pressed]}>
      <View pointerEvents="none">{children}</View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  primary: { minHeight: 56, borderRadius: 28, backgroundColor: C.blue, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20, paddingVertical: 10 },
  pressed: { opacity: 0.7 },
  disabled: { backgroundColor: C.border },
  link: { minHeight: 48, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12, paddingVertical: 8 },
  back: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, marginStart: -6, alignSelf: 'flex-start', maxWidth: '100%' },
  shrink: { flexShrink: 1 },
  textLink: { minHeight: 44, justifyContent: 'center' },
  round: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' },
});
