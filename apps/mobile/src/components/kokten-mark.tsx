import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { Path } from 'react-native-svg';
import { C } from '@/theme';
import { Drawing } from './icon';
import { EASE, useMotion } from './motion';

const BOX = '0 -1 65.5 56';
const RATIO = 56 / 65.5;
const ROOT = 'M6 36 L14 32 L23 50 L35 14 L54 14';
/** Kök çizgisinin boyu 86,02; ucu açıkta kalmasın diye yukarı yuvarlanır. */
const LONG = 87;
const LEAF = 'M53 14 C 51 5, 57 -1, 63 1 C 64 8, 60 14, 53 14 Z';
const Line = Animated.createAnimatedComponent(Path);

const DRAW = 620;
const OPEN = { '0%': { opacity: 0, transform: [{ rotate: '-40deg' }, { scale: 0.3 }] }, '100%': { opacity: 1, transform: [{ rotate: '0deg' }, { scale: 1 }] } };

/** Kökten Matematik'in işareti: önce kök çizgisi soldan sağa çizilir, sonra ucunda yaprak açılır. */
export function KoktenMark({ width = 34, delay = 0 }: { width?: number; delay?: number }) {
  const motion = useMotion();
  const part = useSharedValue(motion ? 0 : 1);
  useEffect(() => {
    part.set(motion ? withDelay(delay, withTiming(1, { duration: DRAW, easing: Easing.bezier(0.6, 0, 0.3, 1) })) : 1);
  }, [delay, motion, part]);
  // Yuvarlak uç, boyu sıfırken de nokta bırakır; çizim başlayana kadar görünmez.
  const line = useAnimatedProps(() => ({ strokeDashoffset: LONG * (1 - part.get()), strokeOpacity: part.get() > 0 ? 1 : 0 }));
  const size = { width, height: width * RATIO };
  return (
    <View style={size}>
      <Drawing {...size} viewBox={BOX}>
        <Line animatedProps={line} d={ROOT} fill="none" stroke={C.splashText} strokeWidth={7.5} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={LONG} />
      </Drawing>
      <Animated.View style={[styles.leaf, motion && { animationName: OPEN, animationDuration: 380, animationDelay: delay + DRAW - 120, animationTimingFunction: EASE.spring, animationFillMode: 'backwards' }]}>
        <Drawing {...size} viewBox={BOX}><Path d={LEAF} fill={C.splashLeaf} /></Drawing>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  /** Yaprak sapından açılır: işaretin içinde (53, 14) noktası. */
  leaf: { ...StyleSheet.absoluteFill, transformOrigin: ['80.9%', '26.8%', 0] },
});
