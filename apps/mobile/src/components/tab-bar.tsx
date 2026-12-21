import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { type Key, useT } from '@/i18n';
import { useCapture } from '@/hooks/use-capture';
import { C } from '@/theme';
import { Icon, type IconName } from './icon';
import { Txt } from './txt';

const TABS: Record<string, { icon: IconName; label: Key }> = {
  index: { icon: 'notebook', label: 'tab.notebook' },
  insight: { icon: 'insight', label: 'tab.insight' },
  pdf: { icon: 'pdf', label: 'tab.pdf' },
  account: { icon: 'account', label: 'tab.account' },
};

export function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { t } = useT();
  const capture = useCapture();
  const tab = (name: string) => {
    const { icon, label } = TABS[name]!;
    const route = state.routes.find((r) => r.name === name)!;
    const focused = state.routes[state.index]!.name === name;
    const color = focused ? C.blue : C.muted;
    return (
      <Pressable
        key={name} accessibilityRole="tab" accessibilityLabel={t(label)} accessibilityState={{ selected: focused }} style={styles.tab}
        onPress={() => {
          const e = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!focused && !e.defaultPrevented) navigateToTab(route.key);
        }}
      >
        <Icon name={icon} color={color} />
        <Txt size={12} weight={600} color={color} maxFontSizeMultiplier={1.3} numberOfLines={1}>{t(label)}</Txt>
      </Pressable>
    );
  };
  return (
    <View accessibilityRole="tablist" style={[styles.bar, { paddingBottom: Math.max(insets.bottom - 14, 8) }]}>
      {tab('index')}
      {tab('insight')}
      <View style={styles.tab}>
        <Pressable accessibilityRole="button" accessibilityLabel={t('tab.camera')} onPress={capture} style={({ pressed }) => [styles.camera, pressed && styles.pressed]}>
          <Icon name="camera" size={28} color={C.white} />
        </Pressable>
      </View>
      {tab('pdf')}
      {tab('account')}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', paddingTop: 8, paddingHorizontal: 12, borderTopWidth: 1, borderTopColor: C.line, backgroundColor: C.white },
  tab: { flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', gap: 4 },
  camera: { width: 60, height: 60, borderRadius: 30, backgroundColor: C.blue, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.7 },
});
