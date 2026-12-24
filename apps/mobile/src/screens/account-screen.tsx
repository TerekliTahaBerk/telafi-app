import { useFocusEffect, useRouter } from 'expo-router';
import { openBrowserAsync } from 'expo-web-browser';
import { useCallback, useState } from 'react';
import { Alert, AppState, Pressable, StyleSheet, View } from 'react-native';
import { Card, Rows } from '@/components/card';
import { Dot } from '@/components/circles';
import { SettingRow } from '@/components/rows';
import { Screen } from '@/components/screen';
import { Head, Txt } from '@/components/txt';
import { pageUrl } from '@/data/api';
import { useLook } from '@/data/appearance';
import { useNotebook } from '@/data/notebook';
import { manageSubscription } from '@/data/purchases';
import { useQueue } from '@/data/queue';
import { readPermission, useReminder, useReminderStatus } from '@/data/reminders';
import { signOut, useMe } from '@/data/session';
import { phrases } from '@/i18n/phrases';
import { t } from '@/i18n';
import { clock } from '@/lib/dates';
import { C } from '@/theme';

/** Ücretsiz hak yuvarlaklarla, Plus'ınki çubukla gösterilir. */
const MAX_DOTS = 20;

export function AccountScreen() {
  const router = useRouter();
  const me = useMe();
  const reminder = useReminder();
  const status = useReminderStatus();
  const look = useLook();
  const unsent = useQueue().length + useNotebook().pending.length;
  const [leaving, setLeaving] = useState(false);
  // Bildirim izni uygulamanın dışında, Ayarlar'da değişmiş olabilir.
  useFocusEffect(useCallback(() => {
    const look = () => void readPermission().catch(() => {});
    look();
    const s = AppState.addEventListener('change', (state) => { if (state === 'active') look(); });
    return () => s.remove();
  }, []));
  if (!me) return null;

  const plus = me.plan === 'plus';
  const { questionLimit: limit, questions: used } = me.usage;
  const leave = () => Alert.alert(t('account.signout.title'), unsent ? t('account.signout.pending', { n: unsent }) : t('account.signout.body'), [
    { text: t('cancel'), style: 'cancel' },
    { text: t('account.signout'), style: 'destructive', onPress: () => { setLeaving(true); void signOut(); } },
  ]);
  const guardian = me.guardian.status;
  const reminding = status === 'on' && reminder !== 'off' ? t('account.reminder.at', { time: clock(reminder.hour, reminder.minute) }) : status === 'blocked' ? t('account.reminder.blocked') : status ? t('account.off') : undefined;

  return (
    <Screen tabs>
      <View style={styles.top}>
        <Head size={34}>{t('tab.account')}</Head>
        <Txt size={15} color={C.soft} numberOfLines={1} ellipsizeMode="middle" style={styles.shrink}>{me.email}</Txt>
      </View>
      <Pressable accessibilityRole="button" onPress={() => (plus ? void manageSubscription() : router.push('/plus'))} style={({ pressed }) => pressed && styles.pressed}>
        <Card style={styles.plan}>
          <View style={styles.planTop}>
            <Txt size={17} weight={700}>{t(plus ? 'account.plus' : 'account.free')}</Txt>
            <Txt weight={700} color={C.link}>{t(plus ? 'account.manage' : 'account.upgrade')}</Txt>
          </View>
          {limit <= MAX_DOTS
            ? <View style={styles.dots}>{Array.from({ length: limit }, (_, i) => <Dot key={i} size={11} tone={i < used ? 'used' : 'later'} />)}</View>
            : <View style={styles.track}><View style={[styles.fill, { width: `${Math.min(100, (used / limit) * 100)}%` }]} /></View>}
          <Txt size={15} color={C.soft}>{t('account.used', { limit, used: phrases.part(used) })}</Txt>
          {plus && me.planUntil && <Txt size={15} color={C.soft}>{t(me.planAutoRenew ? 'account.renews' : 'account.ends', { date: phrases.full(me.planUntil) })}</Txt>}
        </Card>
      </Pressable>
      <Rows style={styles.rows}>
        <SettingRow label={t('account.exam')} value={phrases.exam(me)} onPress={() => router.push('/exam')} />
        <SettingRow label={t('account.reminder')} value={reminding} onPress={() => router.push('/reminder')} />
        <SettingRow label={t('look.title')} value={t(`look.${look}`)} onPress={() => router.push('/appearance')} />
        <SettingRow label={t('account.pdf')} value={me.email} />
      </Rows>
      <Rows style={styles.rows}>
        {guardian !== 'not_needed' && <SettingRow label={t('account.guardian')} value={t(`account.guardian.${guardian}`)} onPress={() => router.push('/guardian-status')} />}
        <SettingRow label={t('account.ai')} value={t(me.aiConsent ? 'account.on' : 'account.off')} onPress={() => router.push({ pathname: '/ai-consent', params: { from: 'account' } })} />
        <SettingRow label={t('account.data')} onPress={() => router.push('/data')} />
        <SettingRow label={t('account.help')} onPress={() => void openBrowserAsync(pageUrl('support'))} />
      </Rows>
      <Rows style={styles.rows}>
        <SettingRow label={t('account.signout')} onPress={leaving ? undefined : leave} />
        <SettingRow label={t('account.delete')} danger onPress={() => router.push('/delete-account')} />
      </Rows>
    </Screen>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'baseline', gap: 12, marginTop: 4 },
  shrink: { flexShrink: 1 },
  plan: { marginTop: 14, paddingVertical: 18, paddingHorizontal: 20 },
  planTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  dots: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 14, marginBottom: 12 },
  track: { height: 11, borderRadius: 5.5, marginTop: 14, marginBottom: 12, backgroundColor: C.later, overflow: 'hidden' },
  fill: { height: 11, borderRadius: 5.5, backgroundColor: C.used },
  rows: { marginTop: 12 },
  pressed: { opacity: 0.7 },
});
