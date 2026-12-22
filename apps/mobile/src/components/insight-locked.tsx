import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { t } from '@/i18n';
import type { Cell, Row } from '@/lib/insight';
import { C, SHADE } from '@/theme';
import { Button } from './buttons';
import { Icon } from './icon';
import { Matrix } from './insight-reasons';
import { Head, Lead, Txt } from './txt';

const row = (label: string, [islem, dikkat, bilgi, sure]: [number, number, number, number]): Row => {
  const cell = (n: number): Cell => ({ n, topic: null });
  return { id: label, label, total: islem + dikkat + bilgi + sure, cells: { islem: cell(islem), dikkat: cell(dikkat), bilgi: cell(bilgi), sure: cell(sure) } };
};
/** Kullanıcının verisi değildir; üstünde "Örnek veri" yazar. */
const SAMPLE = [row('Matematik', [15, 6, 5, 3]), row('Türkçe', [0, 5, 3, 7]), row('Fizik', [3, 1, 6, 1]), row('Kimya', [2, 1, 3, 0])];

/** Ücretsiz planda Nedenler ve Konular. */
export function Locked() {
  const router = useRouter();
  return (
    <>
      <Head size={32} style={styles.title}>{t('insight.locked.title')}</Head>
      <Lead style={styles.body}>{t('insight.locked.body')}</Lead>
      <View pointerEvents="none">
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.sample}><Matrix rows={SAMPLE} max={15} /></View>
        <View style={styles.over}>
          <View style={styles.pill}><Icon name="lock" size={18} color={C.text} /><Txt weight={600}>{t('insight.sample')}</Txt></View>
        </View>
      </View>
      <View style={styles.button}><Button label={t('insight.see.plus')} onPress={() => router.push('/plus')} /></View>
    </>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: 20 },
  body: { marginTop: 10 },
  sample: { opacity: 0.32 },
  over: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingHorizontal: 20, borderRadius: 24, backgroundColor: C.sheet, boxShadow: SHADE.sheet },
  button: { marginTop: 14 },
});
