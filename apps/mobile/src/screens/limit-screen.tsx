import { LIMITS } from '@telafi/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, LinkButton } from '@/components/buttons';
import { Dot, FILLED } from '@/components/circles';
import { Bleed, Screen } from '@/components/screen';
import { Head, Lead, Txt } from '@/components/txt';
import { loadOffers, usePurchases } from '@/data/purchases';
import { useMe } from '@/data/session';
import { usePhrases } from '@/hooks/use-phrases';
import { useT } from '@/i18n';
import { C } from '@/theme';

export function LimitScreen() {
  const router = useRouter();
  const { t } = useT();
  const me = useMe();
  const { on } = usePhrases();
  const { kind } = useLocalSearchParams<{ kind?: string }>();
  const { offers } = usePurchases();
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  useEffect(() => void loadOffers(), []);
  if (!me) return null;

  const pdf = kind === 'pdf';
  const plus = me.plan === 'plus';
  // Plus'ta aylık hak dururken gelen sınır günlük sınırdır.
  const daily = pdf && plus && me.usage.pdfs < me.usage.pdfLimit;
  const n = me.usage.questionLimit;
  const date = on(me.usage.resetsOn);
  const home = () => router.dismissTo('/');
  const size = height < 700 ? 32 : 44;
  return (
    <Screen bleed footer={plus ? <Button label={t('to.notebook')} onPress={home} /> : <>
      {offers && <Txt weight={600} center style={styles.offer}>{t(pdf ? 'limit.pdf.offer' : 'limit.offer', { n: pdf ? LIMITS.plus.pdfPerMonth : LIMITS.plus.questionsPerMonth, price: offers.monthly.displayPrice })}</Txt>}
      <Button label={t('limit.see')} onPress={() => router.push('/plus')} />
      <LinkButton label={t('to.notebook')} onPress={home} />
    </>}>
      <Bleed style={[styles.header, { paddingTop: insets.top + 36 }]}>
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.rows}>
          {Array.from({ length: 4 }, (_, r) => <View key={r} style={styles.row}>{Array.from({ length: 5 }, (_, i) => <Dot key={i} size={size} tone={FILLED} />)}</View>)}
        </View>
      </Bleed>
      <Head style={styles.title}>{daily ? t('limit.pdf.day.title') : pdf ? t('limit.pdf.title') : t(plus ? 'limit.title.plus' : 'limit.title', { n })}</Head>
      <Lead style={styles.body}>{daily ? t('limit.pdf.day.body', { n: LIMITS.plus.pdfPerDay }) : pdf ? t('limit.pdf.body', { date }) : t('limit.body', { date, n })}</Lead>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 28, backgroundColor: C.pink, borderBottomWidth: 1, borderBottomColor: C.pinkLine },
  rows: { gap: 18 },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  title: { marginTop: 32 },
  body: { marginTop: 14 },
  offer: { marginBottom: 10 },
});
