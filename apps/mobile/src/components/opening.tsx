import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeOut } from 'react-native-reanimated';
import { C } from '@/theme';
import { Enter, LogoDots, useMotion } from './motion';
import { Head } from './txt';

const SIZE = 46;
const STEP = 54;
const LETTERS = 53;
/** Amblem 1,24 saniyede kurulur, yazı 1,35'te oturur; sonra perde kalkar. */
const LASTS = 1500;

/**
 * Soğuk açılışta bir kez oynar. İlk karesi iOS'un açılış görüntüsüyle (assets/splash-ios.png) aynı yerde duran beş yuvarlaktır.
 * Uygulama bu sırada arkada açılmaya devam eder. Hareketi Azalt açıkken hiç görünmez.
 */
export function Opening({ onDone }: { onDone: () => void }) {
  const motion = useMotion();
  const [on, setOn] = useState(motion);
  useEffect(() => {
    const id = setTimeout(() => { setOn(false); onDone(); }, motion ? LASTS : 0);
    return () => clearTimeout(id);
  }, [motion, onDone]);
  if (!on) return null;
  return (
    <Animated.View exiting={FadeOut.duration(220)} style={styles.fill} accessible accessibilityRole="progressbar" accessibilityLabel="Telafi">
      <LogoDots size={SIZE} step={STEP} color={C.splashText} last={C.splashLast} glow="last" play="once" />
      <Enter y={10} duration={400} delay={950}>
        <View style={styles.name}><Head size={44} color={C.splashText} accessibilityRole="text" maxFontSizeMultiplier={1}>Telafi</Head></View>
      </Enter>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fill: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', gap: 34, backgroundColor: C.splash },
  name: { height: LETTERS, justifyContent: 'center' },
});
