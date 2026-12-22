import * as Haptics from 'expo-haptics';
import { type ReactNode, useEffect } from 'react';
import { AccessibilityInfo, type ColorValue, type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { cubicBezier, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { createStore } from '@/data/store';
import { scatterOf, SPOTS, TIME, waveDelay } from '@/lib/motion';
import { C } from '@/theme';
import { Glow } from './glow';

/** Hareketi Azalt ayarı uygulama açıkken de değişebilir. */
const setting = createStore<{ reduced: boolean | null }>({ reduced: null });
void AccessibilityInfo.isReduceMotionEnabled().then((reduced) => setting.set({ reduced }), () => {});
AccessibilityInfo.addEventListener('reduceMotionChanged', (reduced) => setting.set({ reduced }));

/** Hareketi Azalt açıksa false: ekranlar son hâliyle gelir, titreşim de olmaz. */
export function useMotion() {
  const atStart = useReducedMotion();
  return !(setting.use().reduced ?? atStart);
}

const allowed = () => setting.get().reduced !== true;
/** Titreşim hareketin parçasıdır; onunla birlikte açılıp kapanır. */
export const buzz = {
  light: () => { if (allowed()) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); },
  success: () => { if (allowed()) void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}); },
};

export const EASE = { out: cubicBezier(0.2, 0.9, 0.3, 1), loop: cubicBezier(0.6, 0, 0.3, 1), assemble: cubicBezier(0.6, 0, 0.2, 1.2), spring: cubicBezier(0.2, 0.9, 0.3, 1.3) };

type Play = 'loop' | 'once' | 'still';
/** Beş yuvarlak. `loop`: dağılır, T olur, yine dağılır. `once`: sıradan T'ye bir kez geçer. */
export function LogoDots({ size = 29, step = 34, color = C.logo, last = C.logoLast, play = 'loop', duration = 1000, glow }: { size?: number; step?: number; color?: ColorValue; last?: ColorValue; play?: Play; duration?: number; /** Karanlıkta çevresine ışık vuran yuvarlaklar. */ glow?: 'last' | 'all' }) {
  const motion = useMotion();
  return (
    <View style={{ width: step * 4 + size, height: step * 2 + size }}>
      {SPOTS.map(([x, y], i) => {
        const [dx, dy] = scatterOf(i);
        const apart = { transform: [{ translateX: dx * step }, { translateY: dy * step }] };
        const home = { transform: [{ translateX: 0 }, { translateY: 0 }] };
        const loop = play === 'loop';
        return (
          <Animated.View
            key={i}
            style={[styles.spot, { left: (x + 1) * step, top: y * step, width: size, height: size }, motion && play !== 'still' && {
              animationName: loop ? { '0%': apart, '12%': apart, '42%': home, '70%': home, '100%': apart } : { '0%': apart, '25%': apart, '100%': home },
              animationDuration: loop ? TIME.loader : duration, animationIterationCount: loop ? 'infinite' : 1, animationTimingFunction: loop ? EASE.loop : EASE.assemble,
              animationDelay: i * TIME.loaderStep, animationFillMode: 'backwards',
            }]}
          >
            {(glow === 'all' || (glow && i === 4)) && <Glow size={size} />}
            <View style={[StyleSheet.absoluteFill, { borderRadius: size / 2, backgroundColor: i === 4 ? last : color }]} />
          </Animated.View>
        );
      })}
    </View>
  );
}

const HOP = { '0%': { transform: [{ translateY: 0 }] }, '35%': { transform: [{ translateY: -8 }] }, '100%': { transform: [{ translateY: 0 }] } };
/** Düğmenin yazısının yerine geçen beş şık. */
export function WaitDots({ color = C.onAccent, size = 11, gap = 9 }: { color?: ColorValue; size?: number; gap?: number }) {
  const motion = useMotion();
  return (
    <View style={[styles.row, { gap }]}>
      {SPOTS.map((_, i) => (
        <Animated.View
          key={i}
          style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }, motion && { animationName: HOP, animationDuration: TIME.wait, animationDelay: i * TIME.waitStep, animationIterationCount: 'infinite', animationTimingFunction: 'ease-in-out' }]}
        />
      ))}
    </View>
  );
}

const WAVE = { '0%': { opacity: 0 }, '45%': { opacity: 1 }, '100%': { opacity: 0 } };
/** Gelecek soruların yerini tutan yuvarlaklar; üstlerinden bir dalga geçer. */
export function WaveDots({ count, row, size = 10, gap = 4, spread }: { count: number; row: number; size?: number; gap?: number; spread?: boolean }) {
  const motion = useMotion();
  return (
    <View style={[styles.row, spread ? styles.spread : { gap }]}>
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={[styles.empty, { width: size, height: size, borderRadius: size / 2 }]}>
          {motion && <Animated.View style={[styles.wave, { borderRadius: size / 2, animationName: WAVE, animationDuration: TIME.wave, animationDelay: waveDelay(row, i), animationIterationCount: 'infinite', animationTimingFunction: 'ease-in-out' }]} />}
        </View>
      ))}
    </View>
  );
}

/** Yukarıdan düşer, bir kez seker. Titreşim yere değdiği karede gelir. */
export function Drop({ from = 110, delay = 0, onLand, children, style }: { from?: number; delay?: number; onLand?: () => void; children: ReactNode; style?: ViewStyle }) {
  const motion = useMotion();
  const y = useSharedValue(motion ? -from : 0);
  useEffect(() => {
    if (!motion) return y.set(0);
    const land = () => { buzz.light(); onLand?.(); };
    y.set(withDelay(delay, withSequence(
      withTiming(0, { duration: TIME.drop * 0.6, easing: Easing.in(Easing.quad) }, (done) => { if (done) scheduleOnRN(land); }),
      withTiming(-12, { duration: TIME.drop * 0.15, easing: Easing.out(Easing.quad) }),
      withTiming(0, { duration: TIME.drop * 0.25, easing: Easing.in(Easing.quad) }),
    )));
    // Yalnızca ilk açılışta düşer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const fall = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }));
  return <Animated.View style={[style, fall]}>{children}</Animated.View>;
}

const POP = { '0%': { transform: [{ scale: 0.3 }] }, '60%': { transform: [{ scale: 1.18 }] }, '100%': { transform: [{ scale: 1 }] } };
/** Seçilince ya da dolunca kısa bir büyüyüp oturma. `on` açıldığında oynar. */
export function Pop({ on = true, duration = 280, delay = 0, children, style }: { on?: boolean; duration?: number; delay?: number; children: ReactNode; style?: ViewStyle }) {
  const motion = useMotion();
  return <Animated.View style={[style, on && motion && { animationName: POP, animationDuration: duration, animationDelay: delay, animationTimingFunction: EASE.out, animationFillMode: 'backwards' }]}>{children}</Animated.View>;
}

const LIGHT = { '0%': { opacity: 0 }, '100%': { opacity: 1 } };
/** Telafi edilen sorunun yanması: altındaki açık yuvarlağın üstüne dolusu gelir. */
export function Light({ delay = 0, children, style }: { delay?: number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const motion = useMotion();
  return <Animated.View style={[style, motion && { animationName: LIGHT, animationDuration: TIME.light, animationDelay: delay, animationTimingFunction: 'ease-out', animationFillMode: 'backwards' }]}>{children}</Animated.View>;
}

type EnterProps = { children: ReactNode; style?: ViewStyle | (ViewStyle | false | null | undefined)[]; y?: number; x?: number; scale?: number; rotate?: number; fade?: boolean; duration?: number; delay?: number };
/** Yerine kayarak gelen kart ya da yazı. */
export function Enter({ children, style, y = 0, x = 0, scale = 1, rotate = 0, fade = true, duration = 500, delay = 0 }: EnterProps) {
  const motion = useMotion();
  const from = { opacity: fade ? 0 : 1, transform: [{ translateX: x }, { translateY: y }, { scale }, { rotate: `${rotate}deg` }] };
  const to = { opacity: 1, transform: [{ translateX: 0 }, { translateY: 0 }, { scale: 1 }, { rotate: '0deg' }] };
  return <Animated.View style={[style, motion && { animationName: { '0%': from, '100%': to }, animationDuration: duration, animationDelay: delay, animationTimingFunction: EASE.out, animationFillMode: 'backwards' }]}>{children}</Animated.View>;
}

/** Tabanından büyüyen çubuk ya da soldan dolan çizgi. İçi boş olmalı: ölçek köşeleri de esnetir. */
export function Grow({ axis, style, duration = 500, delay = 0, linear }: { axis: 'x' | 'y'; style: ViewStyle | (ViewStyle | false)[]; duration?: number; delay?: number; linear?: boolean }) {
  const motion = useMotion();
  const at = (n: number) => ({ transform: axis === 'x' ? [{ scaleX: n }] : [{ scaleY: n }] });
  return <Animated.View style={[{ transformOrigin: axis === 'x' ? 'left' : 'bottom' }, style, motion && { animationName: { '0%': at(0), '100%': at(1) }, animationDuration: duration, animationDelay: delay, animationTimingFunction: linear ? 'linear' : EASE.out, animationFillMode: 'backwards' }]} />;
}

const TURN = { '0%': { transform: [{ rotate: '0deg' }] }, '100%': { transform: [{ rotate: '360deg' }] } };
/** Süren adımın halkası. Hareketi Azalt açıkken yarısı dolu durur. */
export function Spinner({ size = 24 }: { size?: number }) {
  const motion = useMotion();
  return <Animated.View style={[{ width: size, height: size, borderRadius: size / 2, borderWidth: 3, borderColor: C.spinTrack, borderTopColor: C.spin }, motion && { animationName: TURN, animationDuration: 900, animationIterationCount: 'infinite', animationTimingFunction: 'linear' }]} />;
}

const styles = StyleSheet.create({
  spot: { position: 'absolute' },
  row: { flexDirection: 'row', alignItems: 'center' },
  spread: { justifyContent: 'space-between' },
  empty: { backgroundColor: C.bone },
  wave: { flex: 1, opacity: 0, backgroundColor: C.wave },
});
