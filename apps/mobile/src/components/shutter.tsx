import { type ReactNode, useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import { Circle } from 'react-native-svg';
import { HOLD } from '@/lib/find-question';
import { C } from '@/theme';
import { Drawing } from './icon';
import { useMotion } from './motion';

const SIZE = 104;
const R = 48;
const AROUND = 2 * Math.PI * R;
const Ring = Animated.createAnimatedComponent(Circle);

/** Deklanşör. Soru bulunup sabit kalınca halka dolar ve fotoğraf çekilir. */
export function Shutter({ label, busy, filling, onPress, children }: { label: string; busy: boolean; filling: boolean; onPress: () => void; children?: ReactNode }) {
  const motion = useMotion();
  const part = useSharedValue(0);
  useEffect(() => {
    part.set(filling && motion ? withTiming(1, { duration: HOLD, easing: Easing.linear }) : 0);
  }, [filling, motion, part]);
  const ring = useAnimatedProps(() => ({ strokeDashoffset: AROUND * (1 - part.get()), strokeOpacity: part.get() > 0 ? 1 : 0 }));
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ busy }} disabled={busy} onPress={onPress} style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
      <Drawing width={SIZE} height={SIZE} style={styles.ring}>
        <Circle cx={SIZE / 2} cy={SIZE / 2} r={R} fill="none" stroke={C.ring} strokeWidth={5} />
        <Ring animatedProps={ring} cx={SIZE / 2} cy={SIZE / 2} r={R} fill="none" stroke={C.marker} strokeWidth={5} strokeLinecap="round" strokeDasharray={AROUND} />
      </Drawing>
      <View style={styles.fill}>{children}</View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { width: SIZE, height: SIZE },
  ring: { position: 'absolute', transform: [{ rotate: '-90deg' }] },
  fill: { position: 'absolute', left: 14, right: 14, top: 14, bottom: 14, borderRadius: SIZE, alignItems: 'center', justifyContent: 'center', backgroundColor: C.shutter },
  pressed: { opacity: 0.7 },
});
