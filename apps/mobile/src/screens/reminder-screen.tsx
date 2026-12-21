import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState, Linking, StyleSheet, View } from 'react-native';
import { BackLink, TextLink } from '@/components/buttons';
import { ChoiceRow } from '@/components/rows';
import { Bleed, Screen } from '@/components/screen';
import { Head, Lead, Txt } from '@/components/txt';
import { askReminderPermission, reminderAllowed, scheduleReminders, setReminder, useReminder } from '@/data/reminders';
import { useT } from '@/i18n';
import { clock } from '@/lib/dates';
import { C } from '@/theme';

const HOURS = Array.from({ length: 17 }, (_, i) => 7 + i);

export function ReminderScreen() {
  const router = useRouter();
  const { t, locale } = useT();
  const time = useReminder();
  const [allowed, setAllowed] = useState(true);

  useEffect(() => {
    const look = () => void reminderAllowed().then((ok) => { setAllowed(ok); if (ok) void scheduleReminders(); });
    look();
    const s = AppState.addEventListener('change', (state) => { if (state === 'active') look(); });
    return () => s.remove();
  }, []);
  const choose = async (hour: number | 'off') => {
    setReminder(hour === 'off' ? 'off' : { hour, minute: 0 });
    if (hour !== 'off') setAllowed(await askReminderPermission());
  };

  return (
    <Screen>
      <BackLink onPress={() => router.back()} />
      <Head style={styles.title}>{t('reminder.title')}</Head>
      <Lead style={styles.body}>{t('reminder.body')}</Lead>
      {!allowed && time !== 'off' && (
        <View style={styles.denied}>
          <Txt size={15} leading={1.4} weight={600} color={C.redText}>{t('reminder.denied')}</Txt>
          <TextLink label={t('camera.settings')} onPress={() => void Linking.openSettings()} />
        </View>
      )}
      <Bleed style={styles.list}>
        <View accessibilityRole="radiogroup">
          <ChoiceRow index={0} height={56} dot={26} selected={time === 'off'} onPress={() => void choose('off')} label={t('account.off')}><Txt size={17} weight={600}>{t('account.off')}</Txt></ChoiceRow>
          {HOURS.map((h, i) => {
            const label = clock(h, 0, locale);
            return <ChoiceRow key={h} index={i + 1} height={56} dot={26} selected={time !== 'off' && time.hour === h} onPress={() => void choose(h)} label={label}><Txt size={17} weight={600}>{label}</Txt></ChoiceRow>;
          })}
        </View>
      </Bleed>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: 4 },
  body: { marginTop: 14 },
  denied: { marginTop: 14 },
  list: { marginTop: 22, borderTopWidth: 1, borderTopColor: C.pinkLine },
});
