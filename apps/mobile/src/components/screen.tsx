import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, EDGE } from '@/theme';

type Props = {
  children: ReactNode;
  /** Sayfanın altına yaslanan düğmeler. İçerik uzunsa onunla birlikte kayar. */
  footer?: ReactNode;
  /** Alt çubuğu olan ekranlarda alttaki boşluğu çubuk bırakır. */
  tabs?: boolean;
  /** Üstteki pembe alan durum çubuğunun altına uzanıyorsa. */
  bleed?: boolean;
  /** iOS'ta kart olarak açılır; durum çubuğu kartın dışında kalır. */
  sheet?: boolean;
  style?: ViewStyle;
};

export function Screen({ children, footer, tabs, bleed, sheet, style }: Props) {
  const insets = useSafeAreaInsets();
  const top = bleed ? 0 : sheet && Platform.OS === 'ios' ? 12 : insets.top;
  return (
    <KeyboardAvoidingView style={[styles.fill, { paddingTop: top }]} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <ScrollView
        style={styles.fill} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" contentInsetAdjustmentBehavior="never" alwaysBounceVertical={false}
        contentContainerStyle={[styles.content, { paddingTop: bleed ? 0 : 5, paddingBottom: tabs ? 16 : Math.max(insets.bottom, 20) + 4 }, style]}
      >
        {children}
        {footer ? <View style={styles.footer}>{footer}</View> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** Kenardan kenara uzanan alan. */
export const Bleed = ({ children, style }: { children?: ReactNode; style?: ViewStyle | (ViewStyle | false | undefined)[] }) => <View style={[styles.bleed, style]}>{children}</View>;

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.white },
  content: { flexGrow: 1, paddingHorizontal: EDGE },
  footer: { marginTop: 'auto', paddingTop: 24, gap: 6 },
  bleed: { marginHorizontal: -EDGE },
});
