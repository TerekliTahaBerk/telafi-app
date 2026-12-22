import { LIMITS } from '@telafi/shared';
import { useRouter } from 'expo-router';
import { openBrowserAsync } from 'expo-web-browser';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Button, LinkButton, TextLink } from '@/components/buttons';
import { Dot, FILLED, OPEN } from '@/components/circles';
import { Icon } from '@/components/icon';
import { WaitDots } from '@/components/motion';
import { Bleed, Screen } from '@/components/screen';
import { StateView } from '@/components/state-view';
import { Head, Txt } from '@/components/txt';
import { pageUrl } from '@/data/api';
import { buy, clearPurchaseMessage, loadOffers, manageSubscription, type Offer, type Period, restore, usePurchases } from '@/data/purchases';
import { useMe } from '@/data/session';
import { useCapture } from '@/hooks/use-capture';
import { type Key, t } from '@/i18n';
import { perMonth } from '@/lib/dates';
import { C, EDGE } from '@/theme';
import { PlusOpened } from './plus-opened';

export function PlusScreen() {
  const router = useRouter();
  const me = useMe();
  const { offers, loading, step, message } = usePurchases();
  const [period, setPeriod] = useState<Period>('yearly');
  useEffect(() => { clearPurchaseMessage(); void loadOffers(); }, []);
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const capture = useCapture('dismissTo');
  const [had] = useState(me?.plan === 'plus');

  if (me?.plan === 'plus' && !had) return <PlusOpened me={me} onCapture={capture} onInsight={() => router.dismissTo({ pathname: '/insight', params: { part: 'reasons' } })} />;
  if (me?.plan === 'plus')
    return (
      <Screen sheet>
        <StateView
          tone="filled" title={t('plus.active.title')} body={t('plus.active.body', { n: LIMITS.plus.questionsPerMonth, day: LIMITS.plus.pdfPerDay, pdf: LIMITS.plus.pdfPerMonth })}
          main={{ label: t('done'), onPress: close }} others={[{ label: t('delete.manage'), onPress: () => void manageSubscription() }]}
        />
      </Screen>
    );

  const month = (n: number) => t('plus.month', { n });
  const table: [Key, string, string][] = [
    ['plus.add', month(LIMITS.free.questionsPerMonth), month(LIMITS.plus.questionsPerMonth)],
    ['plus.insight', t('plus.insight.free'), t('plus.insight.plus')],
    ['plus.pdf', month(LIMITS.free.pdfPerMonth), t('plus.pdf.plus', { day: LIMITS.plus.pdfPerDay, n: LIMITS.plus.pdfPerMonth })],
    ['plus.solve', t('plus.yes'), t('plus.yes')],
  ];
  const offer = offers?.[period];
  return (
    <Screen sheet footer={<>
      {message && <Txt accessibilityLiveRegion="assertive" size={15} leading={1.45} weight={600} center style={styles.message}>{t(message)}</Txt>}
      {offer ? (
        <>
          <Button label={step === 'checking' ? t('plus.checking') : t(`plus.buy.${period}`)} onPress={() => void buy(period)} busy={step !== 'idle'} />
          <Txt size={14} leading={1.45} color={C.muted} center style={styles.legal}>{t(`plus.legal.${period}`, { price: offer.displayPrice })}</Txt>
        </>
      ) : loading ? <View accessible accessibilityRole="progressbar" accessibilityLabel={t('loading')} style={styles.loading}><WaitDots color={C.ink} /></View> : (
        <View style={styles.store}>
          <Txt size={17} weight={700}>{t('plus.store.title')}</Txt>
          <Txt leading={1.45} color={C.muted}>{t('plus.store.body')}</Txt>
          <LinkButton label={t('retry')} onPress={() => void loadOffers()} />
        </View>
      )}
      <View style={styles.links}>
        <TextLink size={14} label={t('plus.restore')} onPress={() => void restore()} />
        <TextLink size={14} label={t('plus.terms')} onPress={() => void openBrowserAsync(pageUrl('terms'))} />
        <TextLink size={14} label={t('plus.privacy')} onPress={() => void openBrowserAsync(pageUrl('privacy'))} />
      </View>
    </>}>
      <Pressable accessibilityRole="button" accessibilityLabel={t('close')} onPress={close} style={styles.close}><Icon name="close" /></Pressable>
      <Head style={styles.title}>{t('plus.title')}</Head>
      <View style={styles.table}>
        <View style={styles.line} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <View style={styles.name} />
          <Txt weight={600} color={C.muted} style={styles.cell}>{t('plus.free')}</Txt>
          <Txt weight={700} style={styles.cell}>{t('plus.plus')}</Txt>
        </View>
        {table.map(([name, free, plus]) => (
          <View key={name} accessible accessibilityLabel={`${t(name)}. ${t('plus.free')}: ${free}. ${t('plus.plus')}: ${plus}.`} style={[styles.line, styles.ruled]}>
            <Txt weight={500} style={styles.name}>{t(name)}</Txt>
            <Txt color={C.muted} style={styles.cell}>{free}</Txt>
            <Txt weight={700} style={styles.cell}>{plus}</Txt>
          </View>
        ))}
      </View>
      {offers && (
        <Bleed style={styles.plans}>
          <View accessibilityRole="radiogroup">
            <PlanRow offer={offers.yearly} name={t('plus.yearly')} body={yearlyBody(offers.yearly)} selected={period === 'yearly'} onPress={() => setPeriod('yearly')} />
            <PlanRow offer={offers.monthly} name={t('plus.monthly')} body={t('plus.monthly.body')} selected={period === 'monthly'} onPress={() => setPeriod('monthly')} />
          </View>
        </Bleed>
      )}
    </Screen>
  );

  function yearlyBody(o: Offer) {
    return o.price ? t('plus.yearly.body', { price: perMonth(o.price, o.displayPrice, o.currency) }) : '';
  }
}

function PlanRow({ offer, name, body, selected, onPress }: { offer: Offer; name: string; body: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ selected }} accessibilityLabel={`${name}, ${offer.displayPrice}. ${body}`} onPress={onPress} style={[styles.plan, selected && styles.planOn]}>
      <Dot size={30} tone={selected ? FILLED : OPEN} />
      <View style={styles.planText}>
        <Txt size={19} weight={700}>{name}</Txt>
        {body ? <Txt size={15} color={C.muted}>{body}</Txt> : null}
      </View>
      <Head size={25} accessibilityRole="text">{offer.displayPrice}</Head>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  close: { width: 44, height: 44, marginStart: -10, alignItems: 'center', justifyContent: 'center' },
  title: { marginTop: 4 },
  table: { marginTop: 20 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 11 },
  ruled: { borderBottomWidth: 1, borderBottomColor: C.line },
  name: { flex: 1.25 },
  cell: { flex: 1 },
  plans: { marginTop: 24, borderTopWidth: 1, borderTopColor: C.pinkLine },
  plan: { flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 88, paddingHorizontal: EDGE, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: C.pinkLine },
  planOn: { backgroundColor: C.pink },
  planText: { flex: 1, gap: 3 },
  message: { marginBottom: 6 },
  legal: { marginTop: 8 },
  loading: { minHeight: 56, alignItems: 'center', justifyContent: 'center' },
  store: { gap: 6, padding: 16, borderWidth: 1, borderColor: C.line, borderRadius: 6 },
  links: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 16 },
});
