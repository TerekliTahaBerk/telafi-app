import { LIMITS } from '@telafi/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { Button, LinkButton } from '@/components/buttons';
import { Card } from '@/components/card';
import { Dot, Spread } from '@/components/circles';
import { Screen } from '@/components/screen';
import { Head, Lead, Txt } from '@/components/txt';
import { loadOffers, usePurchases } from '@/data/purchases';
import { useMe } from '@/data/session';
import { phrases } from '@/i18n/phrases';
import { t } from '@/i18n';

export function LimitScreen() {
  const router = useRouter();
  const me = useMe();
  const { on } = phrases;
  const { kind } = useLocalSearchParams<{ kind?: string }>();
  const { offers } = usePurchases();
  const { height } = useWindowDimensions();
  useEffect(() => void loadOffers(), []);
  if (!me) return null;

  const pdf = kind === 'pdf';
  const plus = me.plan === 'plus';
  // Plus'ta aylık hak dururken gelen sınır günlük sınırdır.
  const daily = pdf && plus && me.usage.pdfs < me.usage.pdfLimit;
  const n = me.usage.questionLimit;
  const date = on(me.usage.resetsOn);
  const home = () => router.dismissTo('/');
  const size = height < 700 ? 30 : 38;
  return (
    <Screen footer={plus ? <Button label={t('to.notebook')} onPress={home} /> : <>
      {offers && <Txt weight={600} center style={styles.offer}>{t(pdf ? 'limit.pdf.offer' : 'limit.offer', { n: pdf ? LIMITS.plus.pdfPerMonth : LIMITS.plus.questionsPerMonth, price: offers.monthly.displayPrice })}</Txt>}
      <Button label={t('limit.see')} onPress={() => router.push('/plus')} />
      <LinkButton label={t('to.notebook')} onPress={home} />
    </>}>
      <Card style={styles.card}>
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Spread columns={5} size={size} gap={20}>{Array.from({ length: 20 }, (_, i) => <Dot key={i} size={size} tone="used" />)}</Spread>
        </View>
      </Card>
      <Head style={styles.title}>{daily ? t('limit.pdf.day.title') : pdf ? t('limit.pdf.title') : t(plus ? 'limit.title.plus' : 'limit.title', { n })}</Head>
      <Lead style={styles.body}>{daily ? t('limit.pdf.day.body', { n: LIMITS.plus.pdfPerDay }) : pdf ? t('limit.pdf.body', { date }) : t('limit.body', { date, n })}</Lead>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: 24, paddingVertical: 34, paddingHorizontal: 28 },
  title: { marginTop: 34 },
  body: { marginTop: 14 },
  offer: { marginBottom: 10 },
});
