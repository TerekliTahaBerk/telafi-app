import { useRouter } from 'expo-router';
import { openBrowserAsync } from 'expo-web-browser';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { SettingRow } from '@/components/rows';
import { Bleed, Screen } from '@/components/screen';
import { Head, Txt } from '@/components/txt';
import { pageUrl } from '@/data/api';
import { useNotebook } from '@/data/notebook';
import { manageSubscription } from '@/data/purchases';
import { useQueue } from '@/data/queue';
import { useReminder } from '@/data/reminders';
import { signOut, useMe } from '@/data/session';
import { usePhrases } from '@/hooks/use-phrases';
import { useT } from '@/i18n';
import { clock } from '@/lib/dates';
import { LANGUAGE_NAMES } from '@/lib/languages';
import { C, EDGE } from '@/theme';

export function AccountScreen() {
  const router = useRouter();
  const { t, locale } = useT();
  const me = useMe();
  const phrases = usePhrases();
  const reminder = useReminder();
  const unsent = useQueue().length + useNotebook().pending.length;
  const [leaving, setLeaving] = useState(false);
  if (!me) return null;

  const plus = me.plan === 'plus';
  const { questionLimit: limit, questions: used } = me.usage;
  const leave = () => Alert.alert(t('account.signout.title'), unsent ? t('account.signout.pending', { n: unsent }) : t('account.signout.body'), [
    { text: t('cancel'), style: 'cancel' },
    { text: t('account.signout'), style: 'destructive', onPress: () => { setLeaving(true); void signOut(); } },
  ]);
  const guardian = me.guardian.status;

  return (
    <Screen tabs>
      <Head size={me.email.length > 22 ? 24 : 30} style={styles.title} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.6}>{me.email}</Head>
      <Bleed style={styles.band}>
        <Pressable accessibilityRole="button" onPress={() => (plus ? void manageSubscription() : router.push('/plus'))} style={({ pressed }) => [styles.plan, pressed && styles.pressed]}>
          <View style={styles.planText}>
            <Txt size={18} weight={700}>{t(plus ? 'account.plus' : 'account.free')}</Txt>
            <Txt size={15} color={C.muted}>{t('account.used', { limit, used: phrases.part(used) })}</Txt>
            {plus && me.planUntil && <Txt size={15} color={C.muted}>{t(me.planAutoRenew ? 'account.renews' : 'account.ends', { date: phrases.full(me.planUntil) })}</Txt>}
          </View>
          <Txt weight={700} color={C.blue}>{t(plus ? 'account.manage' : 'account.upgrade')}</Txt>
        </Pressable>
      </Bleed>
      <View style={styles.rows}>
        <SettingRow label={t('account.exam')} value={phrases.exam(me)} onPress={() => router.push('/exam')} />
        <SettingRow label={t('account.reminder')} value={reminder === 'off' ? t('account.off') : t('account.reminder.at', { time: clock(reminder.hour, reminder.minute, locale) })} onPress={() => router.push('/reminder')} />
        <SettingRow label={t('account.pdf')} value={me.email} />
        {guardian !== 'not_needed' && <SettingRow label={t('account.guardian')} value={t(`account.guardian.${guardian}`)} onPress={() => router.push('/guardian-status')} />}
        <SettingRow label={t('account.ai')} value={t(me.aiConsent ? 'account.on' : 'account.off')} onPress={() => router.push({ pathname: '/ai-consent', params: { from: 'account' } })} />
        <SettingRow label={t('account.language')} value={LANGUAGE_NAMES[locale]} onPress={() => router.push('/language')} />
        <SettingRow label={t('account.data')} onPress={() => router.push('/data')} />
        <SettingRow label={t('account.help')} onPress={() => void openBrowserAsync(pageUrl('support', locale))} />
        <SettingRow label={t('account.signout')} onPress={leaving ? undefined : leave} />
        <SettingRow label={t('account.delete')} danger onPress={() => router.push('/delete-account')} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: 12 },
  band: { marginTop: 22, backgroundColor: C.pink, borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.pinkLine },
  plan: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingVertical: 18, paddingHorizontal: EDGE },
  planText: { flexShrink: 1, gap: 4 },
  rows: { marginTop: 10 },
  pressed: { opacity: 0.7 },
});
