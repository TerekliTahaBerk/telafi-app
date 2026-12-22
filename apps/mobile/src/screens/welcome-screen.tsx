import { useRouter } from 'expo-router';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Button, LinkButton } from '@/components/buttons';
import { Dot, Spread } from '@/components/circles';
import { Fade } from '@/components/fade';
import { Bleed, Screen } from '@/components/screen';
import { Head, Lead } from '@/components/txt';
import { t } from '@/i18n';
import { lightDelay } from '@/lib/motion';

/** Tasarımdaki dizilim: dolu yuvarlaklar telafi edilen sorular. */
const PATTERN = '...........X....X....X.X....X....X.X...X...X.X...X......X...X.X.X...X......X..............';
const COLUMNS = 9;
const SIZE = 24;
const GAP = 21;

export function WelcomeScreen() {
  const router = useRouter();
  const { height } = useWindowDimensions();
  const area = Math.min(462, Math.floor(height * 0.52));
  let lit = 0;
  return (
    <Screen
      bleed
      footer={<>
        <Button label={t('welcome.start')} onPress={() => router.push('/sign-in')} />
        <LinkButton label={t('welcome.have')} onPress={() => router.push('/sign-in')} />
      </>}
    >
      <Bleed style={[styles.header, { height: area }]}>
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Spread columns={COLUMNS} size={SIZE} gap={GAP}>
            {[...PATTERN].map((c, i) => (c === 'X' ? <Dot key={i} size={SIZE} tone="made" light={lightDelay(lit++)} /> : <Dot key={i} size={SIZE} tone="open" />))}
          </Spread>
        </View>
        <Fade edge="top" size={area * 0.26} />
        <Fade edge="bottom" size={area * 0.26} />
      </Bleed>
      <Head size={38} style={styles.title}>{t('welcome.title')}</Head>
      <Lead style={styles.body}>{t('welcome.body')}</Lead>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { paddingTop: 8, paddingHorizontal: 24, overflow: 'hidden' },
  title: { marginTop: 14 },
  body: { marginTop: 12 },
});
