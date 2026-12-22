import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { t } from '@/i18n';
import type { Cell, Row } from '@/lib/insight';
import { C } from '@/theme';
import { Button } from './buttons';
import { Matrix } from './insight-reasons';
import { Head, Lead, Txt } from './txt';

const row = (label: string, [islem, dikkat, bilgi, sure]: [number, number, number, number]): Row => {
  const cell = (n: number): Cell => ({ n, topic: null });
  return { id: label, label, total: islem + dikkat + bilgi + sure, cells: { islem: cell(islem), dikkat: cell(dikkat), bilgi: cell(bilgi), sure: cell(sure) } };
};
/** Kullanıcının verisi değildir; altında "Örnek veri" yazar. */
const SAMPLE = [row('Matematik', [15, 6, 5, 3]), row('Türkçe', [0, 5, 3, 7]), row('Fizik', [3, 1, 6, 1]), row('Kimya', [2, 1, 3, 0])];

/** Ücretsiz planda Nedenler ve Konular. */
export function Locked() {
  const router = useRouter();
  return (
    <>
      <Head size={34} style={styles.title}>{t('insight.locked.title')}</Head>
      <Lead style={styles.body}>{t('insight.locked.body')}</Lead>
      <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.sample}><Matrix rows={SAMPLE} max={15} /></View>
      <Txt size={14} weight={600} color={C.muted} center style={styles.note}>{t('insight.sample')}</Txt>
      <View style={styles.button}><Button label={t('insight.see.plus')} onPress={() => router.push('/plus')} /></View>
    </>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: 20 },
  body: { marginTop: 10 },
  sample: { opacity: 0.38 },
  note: { marginTop: 10 },
  button: { marginTop: 18 },
});
