import { useRouter } from 'expo-router';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, LinkButton } from '@/components/buttons';
import { Dot, FILLED, OPEN } from '@/components/circles';
import { Bleed, Screen } from '@/components/screen';
import { Head, Lead } from '@/components/txt';
import { useT } from '@/i18n';
import { C } from '@/theme';

/** Tasarımdaki dizilim: dolu yuvarlaklar telafi edilen sorular. */
const PATTERN = '..X.........X....X...........X.....X..........X...X.........X...........';
const COLUMNS = 8;
const ROW = 45;

export function WelcomeScreen() {
  const router = useRouter();
  const { t } = useT();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const rows = Math.max(4, Math.min(PATTERN.length / COLUMNS, Math.floor((height * 0.55 - insets.top) / ROW)));
  return (
    <Screen
      bleed
      footer={<>
        <Button label={t('welcome.start')} onPress={() => router.push('/sign-in')} />
        <LinkButton label={t('welcome.have')} onPress={() => router.push('/sign-in')} />
      </>}
    >
      <Bleed style={[styles.header, { paddingTop: insets.top }]}>
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {Array.from({ length: rows }, (_, r) => (
            <View key={r} style={[styles.row, r % 2 ? styles.white : null]}>
              {[...PATTERN.slice(r * COLUMNS, (r + 1) * COLUMNS)].map((c, i) => <Dot key={i} size={34} border={2.5} tone={c === 'X' ? FILLED : OPEN} />)}
            </View>
          ))}
        </View>
      </Bleed>
      <Head size={38} style={styles.title}>{t('welcome.title')}</Head>
      <Lead style={styles.body}>{t('welcome.body')}</Lead>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { backgroundColor: C.pink, borderBottomWidth: 1, borderBottomColor: C.pinkLine },
  row: { height: ROW, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  white: { backgroundColor: C.white },
  title: { marginTop: 28 },
  body: { marginTop: 12 },
});
