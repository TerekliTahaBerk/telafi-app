import { BlurView } from 'expo-blur';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDark } from '@/data/appearance';
import { useCapture } from '@/hooks/use-capture';
import { type Key, t } from '@/i18n';
import { BAR, barBottom } from '@/lib/navbar';
import { C, EDGE, layer } from '@/theme';
import { Icon, type IconName } from './icon';
import { EASE, useMotion } from './motion';
import { Txt } from './txt';

export const TABS = [
  { name: 'index', icon: 'notebook', label: 'tab.notebook' },
  { name: 'insight', icon: 'insight', label: 'tab.insight' },
  { name: 'pdf', icon: 'pdf', label: 'tab.pdf' },
  { name: 'account', icon: 'account', label: 'tab.account' },
] as const satisfies { name: string; icon: IconName; label: Key }[];
export type TabName = (typeof TABS)[number]['name'];

/** İçeriğin üstünde duran çubuk: dört sekme ve ayrı kamera düğmesi. Sayfa altta `barSpace` kadar yer bırakır. */
export function Navbar({ active, onTab }: { active: TabName; onTab: (name: TabName) => void }) {
  const insets = useSafeAreaInsets();
  const capture = useCapture();
  const motion = useMotion();
  const dark = useDark();
  const [width, setWidth] = useState(0);
  const slot = width / TABS.length;
  const index = TABS.findIndex((x) => x.name === active);
  return (
    <View pointerEvents="box-none" style={[styles.bar, { bottom: barBottom(insets.bottom) }]}>
      <View style={styles.pill}>
        <View style={styles.glass}>
          <BlurView tint={dark ? 'dark' : 'light'} intensity={40} style={StyleSheet.absoluteFill} />
          <View style={[StyleSheet.absoluteFill, styles.veil]} />
        </View>
        <View accessibilityRole="tablist" style={styles.tabs} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
          {slot > 0 && (
            <Animated.View
              style={[styles.chosen, { width: slot, transform: [{ translateX: index * slot }] }, motion && { transitionProperty: 'transform', transitionDuration: 280, transitionTimingFunction: EASE.out }]}
            />
          )}
          {TABS.map(({ name, icon, label }) => {
            const on = name === active;
            const color = on ? C.navOn : C.soft;
            return (
              <Pressable key={name} accessibilityRole="tab" accessibilityLabel={t(label)} accessibilityState={{ selected: on }} onPress={() => onTab(name)} style={({ pressed }) => [styles.tab, pressed && !on && styles.pressed]}>
                <Icon name={icon} color={color} fill={on ? C.navFill : 'none'} />
                <Txt size={12} weight={600} color={color} maxFontSizeMultiplier={1.3} numberOfLines={1}>{t(label)}</Txt>
              </Pressable>
            );
          })}
        </View>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel={t('tab.camera')} onPress={capture} style={({ pressed }) => [styles.camera, pressed && styles.pressed]}>
        <Icon name="camera" size={30} color={C.onAccent} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { position: 'absolute', left: EDGE, right: EDGE, flexDirection: 'row', gap: 10, height: BAR },
  pill: { flex: 1, borderRadius: BAR / 2, boxShadow: [layer(C.navShadow, { y: 10, blur: 28 })] },
  glass: { ...StyleSheet.absoluteFill, borderRadius: BAR / 2, overflow: 'hidden', borderWidth: 1, borderColor: C.navEdge },
  veil: { backgroundColor: C.navBack, borderRadius: BAR / 2, boxShadow: [layer(C.navLight, { y: 1, inset: true })] },
  tabs: { flex: 1, flexDirection: 'row', margin: 6 },
  chosen: { position: 'absolute', start: 0, top: 0, bottom: 0, borderRadius: 28, backgroundColor: C.navChosen },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 },
  camera: { width: BAR, height: BAR, borderRadius: BAR / 2, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center', boxShadow: [layer(C.accentEdge, { y: 1, inset: true }), layer(C.accentShadow, { y: 10, blur: 24 })] },
  pressed: { opacity: 0.7 },
});
