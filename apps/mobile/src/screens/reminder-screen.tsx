import { addDays } from '@telafi/shared';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { AppState, Linking, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackLink, Button, LinkButton, TextLink } from '@/components/buttons';
import { LogoMark } from '@/components/icon';
import { Enter } from '@/components/motion';
import { ChoiceRow, striped } from '@/components/rows';
import { Bleed, Screen } from '@/components/screen';
import { Head, Lead, Txt } from '@/components/txt';
import { useNotebook } from '@/data/notebook';
import { askReminderPermission, DEFAULT_TIME, reminderAllowed, reminderText, scheduleReminders, setReminder, useReminder } from '@/data/reminders';
import { phrases } from '@/i18n/phrases';
import { t } from '@/i18n';
import { clock, deviceDay } from '@/lib/dates';
import { planReminders, type ReminderTime } from '@/lib/reminder-plan';
import { C, EDGE } from '@/theme';

const OFFERED: ReminderTime[] = [{ hour: 17, minute: 30 }, { hour: 19, minute: 30 }, { hour: 21, minute: 30 }];
const HOURS: ReminderTime[] = Array.from({ length: 17 }, (_, i) => ({ hour: 7 + i, minute: 0 }));
const same = (a: ReminderTime, b: ReminderTime) => a.hour === b.hour && a.minute === b.minute;

/** İlk soru eklenince bir kez önerilir, Hesap ekranından her zaman açılır. */
export function ReminderScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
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
    <Screen bleed footer={<>
      {denied && <Txt accessibilityLiveRegion="assertive" size={15} leading={1.4} weight={600} color={C.redText}>{t('reminder.denied')}</Txt>}
      {denied ? <Button label={t('camera.settings')} onPress={() => void Linking.openSettings()} /> : <Button label={t('reminder.set', { time: phrases.at(time.hour, time.minute) })} onPress={() => void save()} />}
      {fresh ? <LinkButton label={t('ai.later')} onPress={leave} /> : saved !== 'off' && <LinkButton label={t('reminder.stop')} onPress={stop} />}
    </>}>
      <Bleed style={[styles.header, { height: 278 + insets.top }]}>
        <View style={[StyleSheet.absoluteFill, styles.clip]} pointerEvents="none">{Array.from({ length: 7 }, (_, i) => <View key={i} style={[styles.stripe, striped(i)]} />)}</View>
        {!fresh && <View style={[styles.back, { top: insets.top + 5 }]}><BackLink onPress={leave} /></View>}
        {text && (
          <Enter y={-120} style={styles.note}>
            <View accessible style={styles.noteRow}>
              <View style={styles.app}><LogoMark size={26} /></View>
              <View style={styles.noteText}>
                <View style={styles.noteTop}>
                  <Txt size={15} weight={700} style={styles.shrink}>{text.title}</Txt>
                  <Txt size={15} color={C.muted}>{t('reminder.now')}</Txt>
                </View>
                <Txt size={15} leading={1.35} numberOfLines={2}>{text.body}</Txt>
              </View>
            </View>
          </Enter>
        )}
      </Bleed>
      <Head size={34} style={styles.title}>{t('reminder.ask')}</Head>
      <Lead style={styles.body}>{t('reminder.body')}</Lead>
      <Txt size={17} weight={700} accessibilityRole="header" style={styles.heading}>{t('reminder.when')}</Txt>
      <View accessibilityRole="radiogroup" style={styles.times}>
        {OFFERED.map((o) => {
          const on = same(o, time);
          return (
            <Pressable key={o.hour} accessibilityRole="radio" accessibilityState={{ selected: on }} onPress={() => { setTime(o); setMore(false); }} style={[styles.time, on && styles.timeOn]}>
              <Txt size={18} weight={700} color={on ? C.white : C.ink} maxFontSizeMultiplier={1.4}>{clock(o.hour, o.minute)}</Txt>
            </Pressable>
          );
        })}
      </View>
      {more ? (
        <Bleed style={styles.list}>
          <View accessibilityRole="radiogroup">
            {HOURS.map((h, i) => {
              const label = clock(h.hour, h.minute);
              return <ChoiceRow key={h.hour} index={i} height={52} dot={26} selected={same(h, time)} onPress={() => setTime(h)} label={label}><Txt size={17} weight={600}>{label}</Txt></ChoiceRow>;
            })}
          </View>
        </Bleed>
      ) : <TextLink label={t('reminder.other')} onPress={() => setMore(true)} size={16} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { justifyContent: 'flex-end', paddingHorizontal: EDGE, paddingBottom: 40, borderBottomWidth: 1, borderBottomColor: C.pinkLine },
  clip: { overflow: 'hidden' },
  stripe: { height: 55 },
  back: { position: 'absolute', start: EDGE },
  note: { paddingVertical: 14, paddingHorizontal: 16, borderRadius: 22, backgroundColor: C.white, borderWidth: 1, borderColor: C.line, boxShadow: '0 14px 34px rgba(22,32,74,0.16)' },
  noteRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  app: { width: 44, height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: C.white, borderWidth: 1, borderColor: C.line },
  noteText: { flex: 1, gap: 3 },
  noteTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  shrink: { flexShrink: 1 },
  title: { marginTop: 28 },
  body: { marginTop: 12 },
  heading: { marginTop: 24, marginBottom: 10 },
  times: { flexDirection: 'row', gap: 8 },
  time: { flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: C.border, borderRadius: 26, backgroundColor: C.white },
  timeOn: { borderColor: C.ink, backgroundColor: C.ink },
  list: { marginTop: 14, borderTopWidth: 1, borderTopColor: C.pinkLine },
});
