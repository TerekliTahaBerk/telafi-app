import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { t } from '@/i18n';
import { C } from '@/theme';
import { KoktenMark } from './kokten-mark';
import { Enter, LogoDots, useMotion } from './motion';
import { Head, Txt } from './txt';

const SIZE = 46;
const STEP = 54;
const LETTERS = 53;
/** Alttaki imza, amblem kurulurken başlar. */
const BY = 250;
/** Amblem 1,24 saniyede kurulur, ad 1,35'te oturur. İmzanın okunması için perde biraz daha durur. */
const LASTS = 2100;

/**
 * Soğuk açılışta bir kez oynar. İlk karesi iOS'un açılış görüntüsüyle (assets/splash-ios.png) aynı yerde duran beş yuvarlaktır.
 * Uygulama bu sırada arkada açılmaya devam eder. Hareketi Azalt açıkken hiç görünmez.
 */
export function Opening({ onDone }: { onDone: () => void }) {
  const motion = useMotion();
  const insets = useSafeAreaInsets();
  const [on, setOn] = useState(motion);
  useEffect(() => {
    const id = setTimeout(() => { setOn(false); onDone(); }, motion ? LASTS : 0);
    return () => clearTimeout(id);
  }, [motion, onDone]);
  if (!on) return null;
  return (
    <Animated.View exiting={FadeOut.duration(220)} style={styles.fill} accessible accessibilityRole="progressbar" accessibilityLabel={t('opening.by')}>
      <LogoDots size={SIZE} step={STEP} color={C.splashText} last={C.splashLast} glow="last" play="once" />
      <Enter y={10} duration={400} delay={950}>
        <View style={styles.name}><Head size={44} color={C.splashText} accessibilityRole="text" maxFontSizeMultiplier={1}>Telafi</Head></View>
      </Enter>
      <View style={[styles.by, { bottom: Math.max(insets.bottom, 20) + 22 }]}>
        <KoktenMark delay={BY} />
        <Enter y={8} duration={450} delay={BY + 150}>
          <Txt size={15} weight={500} color={C.splashText} center maxFontSizeMultiplier={1}>{t('opening.by')}</Txt>
        </Enter>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fill: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center', gap: 34, backgroundColor: C.splash },
  by: { position: 'absolute', left: 0, right: 0, alignItems: 'center', gap: 12 },
  name: { height: LETTERS, justifyContent: 'center' },
});
