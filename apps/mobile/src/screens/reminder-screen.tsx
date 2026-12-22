import { addDays } from '@telafi/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { AppState, Linking, StyleSheet, View } from 'react-native';
import { BackLink, Button, LinkButton, TextLink } from '@/components/buttons';
import { Card } from '@/components/card';
import { LogoMark } from '@/components/icon';
import { Enter } from '@/components/motion';
import { Chip, PickRow } from '@/components/rows';
import { Screen } from '@/components/screen';
import { Head, Lead, Title, Txt } from '@/components/txt';
import { useNotebook } from '@/data/notebook';
import { askReminderPermission, DEFAULT_TIME, reminderAllowed, reminderText, scheduleReminders, setReminder, useReminder } from '@/data/reminders';
import { phrases } from '@/i18n/phrases';
import { t } from '@/i18n';
import { clock, deviceDay } from '@/lib/dates';
import { planReminders, type ReminderTime } from '@/lib/reminder-plan';
import { C, layer } from '@/theme';

const OFFERED: ReminderTime[] = [{ hour: 17, minute: 30 }, { hour: 19, minute: 30 }, { hour: 21, minute: 30 }];
const HOURS: ReminderTime[] = Array.from({ length: 17 }, (_, i) => ({ hour: 7 + i, minute: 0 }));
const same = (a: ReminderTime, b: ReminderTime) => a.hour === b.hour && a.minute === b.minute;

/** İlk soru eklenince bir kez önerilir, Hesap ekranından her zaman açılır. */
export function ReminderScreen() {
  const router = useRouter();
  const fresh = useLocalSearchParams<{ from?: string }>().from === 'added';
  const saved = useReminder();
  const [time, setTime] = useState(saved === 'off' ? DEFAULT_TIME : saved);
  const [more, setMore] = useState(!OFFERED.some((o) => same(o, time)));
  const [denied, setDenied] = useState(false);
  const { questions } = useNotebook();
  // Örnek bildirim gerçek olanın metnidir: zamanı ilk gelecek sorular, yoksa eldeki defter.
  const sample = useMemo(() => planReminders(questions, DEFAULT_TIME, new Date(`${addDays(deviceDay(), -1)}T23:00:00`))[0], [questions]);

  useEffect(() => {
    const look = () => void reminderAllowed().then((ok) => { setDenied(!ok); if (ok) void scheduleReminders(); });
    look();
    const s = AppState.addEventListener('change', (state) => { if (state === 'active') look(); });
    return () => s.remove();
  }, []);

  const leave = () => (fresh ? router.dismissTo('/') : router.back());
  const save = async () => {
    setReminder(time);
    if (await askReminderPermission()) leave();
    else setDenied(true);
  };
  const stop = () => { setReminder('off'); leave(); };
  const text = sample && reminderText(sample);
  return (
    <Screen footer={<>
      {denied && <Txt accessibilityLiveRegion="assertive" size={15} leading={1.4} weight={600} color={C.wrong}>{t('reminder.denied')}</Txt>}
      {denied ? <Button label={t('camera.settings')} onPress={() => void Linking.openSettings()} /> : <Button label={t('reminder.set', { time: phrases.at(time.hour, time.minute) })} onPress={() => void save()} />}
      {fresh ? <LinkButton label={t('ai.later')} onPress={leave} /> : saved !== 'off' && <LinkButton label={t('reminder.stop')} onPress={stop} />}
    </>}>
      {!fresh && <BackLink onPress={leave} />}
      <View style={[styles.header, { height: fresh ? 258 : 214 }]}>
        <Head size={76} leading={1} center accessibilityRole="text" maxFontSizeMultiplier={1.1}>{clock(time.hour, time.minute)}</Head>
        {text && (
          <Enter y={-60} style={styles.note}>
            <View accessible style={styles.noteRow}>
              <View style={styles.app}><LogoMark size={26} color={C.splashText} last={C.splashLast} /></View>
              <View style={styles.noteText}>
                <View style={styles.noteTop}>
                  <Txt size={15} weight={700} style={styles.shrink}>{text.title}</Txt>
                  <Txt size={15} color={C.soft}>{t('reminder.now')}</Txt>
                </View>
                <Txt size={15} leading={1.35} color={C.body} numberOfLines={2}>{text.body}</Txt>
              </View>
            </View>
          </Enter>
        )}
      </View>
      <Head size={34} style={styles.title}>{t('reminder.ask')}</Head>
      <Lead style={styles.body}>{t('reminder.body')}</Lead>
      <Title style={styles.heading}>{t('reminder.when')}</Title>
      <View accessibilityRole="radiogroup" style={styles.times}>
        {OFFERED.map((o) => <Chip key={o.hour} wide size={18} height={52} label={clock(o.hour, o.minute)} on={same(o, time)} onPress={() => { setTime(o); setMore(false); }} />)}
      </View>
      {more ? (
        <Card style={styles.list}>
          {HOURS.map((h) => {
            const label = clock(h.hour, h.minute);
            return <PickRow key={h.hour} height={50} selected={same(h, time)} onPress={() => setTime(h)} label={label}><Txt size={17} weight={600}>{label}</Txt></PickRow>;
          })}
        </Card>
      ) : <TextLink label={t('reminder.other')} onPress={() => setMore(true)} size={16} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { justifyContent: 'flex-end', gap: 22 },
  note: { paddingVertical: 14, paddingHorizontal: 16, borderRadius: 26, backgroundColor: C.sheet, boxShadow: [layer(C.sheetEdge, { spread: 1 }), layer(C.shadow, { y: 20, blur: 44 })] },
  noteRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  app: { width: 46, height: 46, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: C.splash },
  noteText: { flex: 1, gap: 3 },
  noteTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  shrink: { flexShrink: 1 },
  title: { marginTop: 40 },
  body: { marginTop: 12 },
  heading: { marginBottom: 12 },
  times: { flexDirection: 'row', gap: 8 },
  list: { marginTop: 14, paddingVertical: 6, paddingHorizontal: 20 },
});
