import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { currentLocale, tr as translateNow } from '@/i18n';
import { planReminders, type ReminderTime } from '@/lib/reminder-plan';
import { kv } from './db';
import { getNotebook, onNotebookChange } from './notebook';
import { getMe, onSignOut } from './session';
import { createStore } from './store';

export const DEFAULT_TIME: ReminderTime = { hour: 19, minute: 0 };
const CHANNEL = 'tekrar';

const store = createStore<{ time: ReminderTime | 'off' }>({ time: kv.get('reminder') ?? DEFAULT_TIME });
export const useReminder = () => store.use().time;

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

let version = 0;
/** Kurulu hatırlatmaları defterin son haliyle değiştirir. İzin yoksa hiçbir şey kurmaz. */
export async function scheduleReminders() {
  const mine = ++version;
  const { granted } = await Notifications.getPermissionsAsync();
  if (mine !== version) return;
  await Notifications.cancelAllScheduledNotificationsAsync();
  const { time } = store.get();
  if (!granted || time === 'off' || !getMe()) return;
  if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync(CHANNEL, { name: translateNow('reminder.title'), importance: Notifications.AndroidImportance.DEFAULT });
  for (const r of planReminders(getNotebook().questions, time, new Date())) {
    if (mine !== version) return;
    await Notifications.scheduleNotificationAsync({
      content: { title: translateNow('reminder.push.title', { n: r.count }), body: translateNow('reminder.push.body'), data: { open: 'due' } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.at, channelId: CHANNEL },
    });
  }
}

export function setReminder(time: ReminderTime | 'off') {
  kv.set('reminder', time);
  store.set({ time });
  void scheduleReminders().catch(() => {});
}

/** İlk soru eklenince bir kez sorulur; reddedilirse uygulama bir daha sormaz. */
export async function askReminderPermission(): Promise<boolean> {
  const p = await Notifications.getPermissionsAsync();
  if (p.granted) return true;
  if (!p.canAskAgain) return false;
  const r = await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } });
  if (r.granted) await scheduleReminders().catch(() => {});
  return r.granted;
}

let timer: ReturnType<typeof setTimeout> | undefined;
let plannedFor: { questions: unknown; locale: string } | null = null;
onNotebookChange(() => {
  const now = { questions: getNotebook().questions, locale: currentLocale() };
  if (plannedFor?.questions === now.questions && plannedFor.locale === now.locale) return;
  plannedFor = now;
  clearTimeout(timer);
  timer = setTimeout(() => void scheduleReminders().catch(() => {}), 1500);
});
onSignOut(async () => {
  clearTimeout(timer);
  version++;
  store.set({ time: DEFAULT_TIME });
  await Notifications.cancelAllScheduledNotificationsAsync();
  await Notifications.dismissAllNotificationsAsync();
});
export const reminderAllowed = async () => {
  const p = await Notifications.getPermissionsAsync();
  return p.granted || p.canAskAgain;
};
