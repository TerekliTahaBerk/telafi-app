import { findTopic } from '@telafi/shared';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { t } from '@/i18n';
import { planReminders, type Reminder, type ReminderTime } from '@/lib/reminder-plan';
import { kv } from './db';
import { getNotebook, onNotebookChange } from './notebook';
import { getMe, onSignOut } from './session';
import { createStore } from './store';

export const DEFAULT_TIME: ReminderTime = { hour: 19, minute: 30 };
const CHANNEL = 'tekrar';

const store = createStore<{ time: ReminderTime | 'off' }>({ time: kv.get('reminder') ?? DEFAULT_TIME });
export const useReminder = () => store.use().time;

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

/** Bildirimde en çok üç konu adı geçer; uzarsa iOS zaten keser. */
export const reminderText = (r: Pick<Reminder, 'count' | 'topics'>) => ({
  title: t('reminder.push.title', { n: r.count }),
  body: t('reminder.push.body', { topics: r.topics.slice(0, 3).map((k) => `${findTopic(k.id)?.topic.name} ${k.n}`).join(', ') }),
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
  if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync(CHANNEL, { name: t('reminder.title'), importance: Notifications.AndroidImportance.DEFAULT });
  for (const r of planReminders(getNotebook().questions, time, new Date())) {
    if (mine !== version) return;
    await Notifications.scheduleNotificationAsync({
      content: { ...reminderText(r), data: { open: 'due' } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.at, channelId: CHANNEL },
    });
  }
}

export function setReminder(time: ReminderTime | 'off') {
  kv.set('reminder', time);
  store.set({ time });
  void scheduleReminders().catch(() => {});
}

/** iOS'un sorusu bir kez çıkar; reddedilirse yalnızca Ayarlar'dan açılır. */
export async function askReminderPermission(): Promise<boolean> {
  const p = await Notifications.getPermissionsAsync();
  if (p.granted) return true;
  if (!p.canAskAgain) return false;
  const r = await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } });
  if (r.granted) await scheduleReminders().catch(() => {});
  return r.granted;
}

let timer: ReturnType<typeof setTimeout> | undefined;
let plannedFor: unknown;
onNotebookChange(() => {
  const { questions } = getNotebook();
  if (plannedFor === questions) return;
  plannedFor = questions;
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
/** Sorulmadıysa ilk soru eklenince hatırlatma ekranı bir kez açılır. */
export const canAskReminder = async () => {
  const p = await Notifications.getPermissionsAsync();
  return !p.granted && p.canAskAgain;
};
export const reminderAllowed = async () => {
  const p = await Notifications.getPermissionsAsync();
  return p.granted || p.canAskAgain;
};
