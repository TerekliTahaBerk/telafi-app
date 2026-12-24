import { LIMITS, type Me } from '@telafi/shared';
import { StyleSheet, View } from 'react-native';
import { Button, LinkButton } from '@/components/buttons';
import { Rows } from '@/components/card';
import { Icon } from '@/components/icon';
import { LogoDots } from '@/components/motion';
import { Screen } from '@/components/screen';
import { Head, Txt } from '@/components/txt';
import { phrases } from '@/i18n/phrases';
import { type Key, t } from '@/i18n';
import { C } from '@/theme';

/** Satın alma ya da geri yükleme biter bitmez bir kez görünür. */
export function PlusOpened({ me, onCapture, onInsight }: { me: Me; onCapture: () => void; onInsight: () => void }) {
  const { pdfPerDay: day, pdfPerMonth: pdf } = LIMITS.plus;
  const n = me.usage.questionLimit;
  const rows: [Key, string][] = [['plus.add', t('plus.month', { n })], ['plus.insight', t('plus.insight.plus')], ['plus.pdf', t('plus.pdf.plus', { day, n: pdf })]];
  return (
    <Screen sheet footer={<>
        <Button label={t('tab.camera')} onPress={onCapture} />
        <LinkButton label={t('plus.opened.insight')} onPress={onInsight} />
      </>}>
        <View style={styles.logo}><LogoDots size={44} step={54} color={C.plus} last={C.plusLast} glow="all" play="once" /></View>
        <Head size={38}>{t('plus.opened.title')}</Head>
        <Rows style={styles.list}>
          {rows.map(([name, value]) => (
            <View key={name} accessible style={styles.row}>
              <View style={styles.check}><Icon name="check" size={16} width={3} color={C.onMade} /></View>
              <Txt size={17} weight={600} style={styles.name}>{t(name)}</Txt>
              <Txt weight={500} color={C.body}>{value}</Txt>
            </View>
          ))}
        </Rows>
        {me.planUntil && <Txt size={15} leading={1.45} color={C.soft} style={styles.renews}>{t(me.planAutoRenew ? 'plus.opened.renews' : 'account.ends', { date: phrases.full(me.planUntil) })}</Txt>}
    </Screen>
  );
}

const styles = StyleSheet.create({
  logo: { height: 250, alignItems: 'center', justifyContent: 'center' },
  list: { marginTop: 22 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 54, paddingVertical: 8 },
  check: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: C.made },
  name: { flex: 1 },
  renews: { marginTop: 14, marginHorizontal: 4 },
});
