import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, G, Polygon, Rect } from 'react-native-svg';
import { BackLink } from '@/components/buttons';
import { Card } from '@/components/card';
import { Dot } from '@/components/circles';
import { Screen } from '@/components/screen';
import { Head, Lead, Txt } from '@/components/txt';
import { chooseLook, LOOKS, useLook } from '@/data/appearance';
import { t } from '@/i18n';
import { PALETTE } from '@/lib/palette';
import { C, layer } from '@/theme';

export function AppearanceScreen() {
  const router = useRouter();
  const look = useLook();
  return (
    <Screen>
      <BackLink label={t('tab.account')} onPress={() => router.back()} />
      <Head style={styles.title}>{t('look.title')}</Head>
      <Lead style={styles.body}>{t('look.body')}</Lead>
      <View style={styles.looks} accessibilityRole="radiogroup">
        {LOOKS.map((l) => (
          <Pressable key={l} accessibilityRole="radio" accessibilityState={{ selected: l === look }} accessibilityLabel={t(`look.${l}`)} onPress={() => chooseLook(l)} style={styles.look}>
            <View style={[styles.frame, l === look && styles.frameOn]}>
              <Svg width={WIDTH} height={HEIGHT}>
                <Defs>
                  <ClipPath id="kose"><Rect width={WIDTH} height={HEIGHT} rx={20} /></ClipPath>
                  <ClipPath id="yari"><Polygon points={`${WIDTH},0 ${WIDTH},${HEIGHT} 0,${HEIGHT}`} /></ClipPath>
                </Defs>
                <G clipPath="url(#kose)">
                  {l !== 'dark' && <Page side="light" />}
                  {l !== 'light' && <G clipPath={l === 'auto' ? 'url(#yari)' : undefined}><Page side="dark" /></G>}
                </G>
              </Svg>
            </View>
            <Txt weight={600} maxFontSizeMultiplier={1.4}>{t(`look.${l}`)}</Txt>
            <Dot size={26} tone={l === look ? 'text' : 'later'} />
          </Pressable>
        ))}
      </View>
      <Card style={styles.note}><Txt leading={1.45} color={C.body}><Txt weight={700}>{t('look.pdf')}</Txt> {t('look.pdf.body')}</Txt></Card>
    </Screen>
  );
}

const WIDTH = 104;
const HEIGHT = 192;
/** Defterin küçük resmi. Örnek hangi temadaysa o temanın rengini kullanır, uygulamanınkini değil. */
function Page({ side }: { side: 'light' | 'dark' }) {
  const c = (name: keyof typeof PALETTE) => PALETTE[name][side];
  const row = (y: number, r: number, step: number, x: number, full: number, n: number) => Array.from({ length: n }, (_, i) => (
    <Circle
      key={`${y}-${i}`} cx={x + r + i * step} cy={y + r} r={i < full ? r : r - 0.75} fill={c(i < full ? 'made' : 'sampleOpen')}
      stroke={i < full ? undefined : c('sampleRing')} strokeWidth={i < full ? 0 : 1.5}
    />
  ));
  return (
    <>
      <Rect width={WIDTH} height={HEIGHT} fill={c('ground')} />
      <Rect x={8} y={18} width={88} height={64} rx={12} fill={c('sampleCard')} />
      {row(28, 3.5, 11, 16, 6, 7)}
      {row(39, 3.5, 11, 16, 0, 7)}
      {row(50, 3.5, 11, 16, 0, 7)}
      <Rect x={16} y={65} width={58} height={7} rx={3} fill={c('text')} />
      <Rect x={8} y={88} width={88} height={38} rx={12} fill={c('sampleCard')} />
      {row(97, 3, 9, 16, 3, 7)}
      {row(111, 3, 9, 16, 1, 5)}
      <Rect x={8} y={166} width={88} height={16} rx={8} fill={c('accent')} />
    </>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: 4 },
  body: { marginTop: 14 },
  looks: { marginTop: 32, flexDirection: 'row', justifyContent: 'space-between' },
  look: { alignItems: 'center', gap: 14 },
  frame: { width: WIDTH, height: HEIGHT, borderRadius: 20, boxShadow: [layer(C.later, { spread: 1 })] },
  frameOn: { boxShadow: [layer(C.ground, { spread: 3 }), layer(C.focus, { spread: 6 })] },
  note: { marginTop: 32, paddingVertical: 18, paddingHorizontal: 20 },
});
