import { LIMITS, type Me } from '@telafi/shared';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, LinkButton } from '@/components/buttons';
import { Icon } from '@/components/icon';
import { LogoDots } from '@/components/motion';
import { Screen } from '@/components/screen';
import { Head, Txt } from '@/components/txt';
import { phrases } from '@/i18n/phrases';
import { type Key, t } from '@/i18n';
import { C } from '@/theme';

/** Satın alma ya da geri yükleme biter bitmez bir kez görünür. */
export function PlusOpened({ me, onCapture, onInsight }: { me: Me; onCapture: () => void; onInsight: () => void }) {
  const insets = useSafeAreaInsets();
  const { questionsPerMonth: n, pdfPerDay: day, pdfPerMonth: pdf } = LIMITS.plus;
  const rows: [Key, string][] = [['plus.add', t('plus.month', { n })], ['plus.insight', t('plus.insight.plus')], ['plus.pdf', t('plus.pdf.plus', { day, n: pdf })]];
  return (
    <View style={styles.fill}>
      <Screen sheet clear footer={<>
        <Button kind="white" label={t('tab.camera')} onPress={onCapture} />
        <LinkButton label={t('plus.opened.insight')} onPress={onInsight} color={C.white} />
      </>}>
        <View style={[styles.logo, { height: 200 + Math.min(insets.top, 50) }]}><LogoDots size={42} step={50} color={C.white} last={C.yellow} play="once" duration={900} /></View>
        <Head size={38} color={C.white}>{t('plus.opened.title')}</Head>
        <View style={styles.list}>
          {rows.map(([name, value]) => (
            <View key={name} accessible style={styles.row}>
              <View style={styles.check}><Icon name="check" size={16} width={3} /></View>
              <Txt size={18} weight={600} color={C.white} style={styles.name}>{t(name)}</Txt>
              <Txt weight={500} color={C.white}>{value}</Txt>
            </View>
          ))}
        </View>
        {me.planUntil && <Txt size={15} leading={1.45} color={C.white} style={styles.renews}>{t(me.planAutoRenew ? 'plus.opened.renews' : 'account.ends', { date: phrases.full(me.planUntil) })}</Txt>}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.blue },
  logo: { alignItems: 'center', justifyContent: 'center' },
  list: { marginTop: 24, borderTopWidth: 1, borderTopColor: C.blueLine },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 58, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: C.blueLine },
  check: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: C.yellow },
  name: { flex: 1 },
  renews: { marginTop: 18 },
});
