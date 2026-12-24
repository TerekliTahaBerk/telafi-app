import type { Question } from '@telafi/shared';
import { Image } from 'expo-image';
import { useIsFocused, useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { BackLink, Button } from '@/components/buttons';
import { Rows } from '@/components/card';
import { Icon } from '@/components/icon';
import { Navbar } from '@/components/navbar';
import { OfflinePill } from '@/components/offline-pill';
import { Screen } from '@/components/screen';
import { Head, Lead, Txt } from '@/components/txt';
import type { QueueItem } from '@/data/db';
import { getDraft } from '@/data/drafts';
import { useOnline } from '@/data/network';
import { useNotebook } from '@/data/notebook';
import { queueFile, useWaiting } from '@/data/queue';
import { useNow } from '@/hooks/use-now';
import { type Key, t } from '@/i18n';
import { clock, deviceDay, takenAgo } from '@/lib/dates';
import { dueQuestions } from '@/lib/notebook';
import { queueOrder } from '@/lib/queue-order';
import { photoSource } from '@/lib/reading';
import { C } from '@/theme';

type Entry = { id: string; at: string; image: { uri: string; cacheKey?: string } | null; status: Key; ready: boolean; stored: boolean };

function fromQueue(i: QueueItem, online: boolean): Entry {
  const status: Key = i.state === 'rejected' ? 'queue.rejected'
    : i.state === 'blocked' ? (i.reason === 'quota_questions' ? 'queue.quota' : 'queue.permission')
    : online ? 'queue.waiting' : 'queue.offline';
  return { id: i.clientId, at: i.createdAt, image: { uri: queueFile(i).uri }, status, ready: i.state !== 'waiting', stored: true };
}
const fromQuestion = (q: Question): Entry => ({
  id: q.clientId, at: q.createdAt, image: photoSource(q),
  status: getDraft(q.id)?.draft.correctAnswer === null ? 'queue.answer' : q.status === 'review' ? 'queue.review' : q.status === 'failed' ? 'queue.failed' : 'queue.reading', ready: q.status === 'review' || q.status === 'failed', stored: false,
});

/** Çekilip deftere girmemiş sorular. Bağlantı yokken telefonda bekleyenleri anlatır. */
export function QueueScreen() {
  const router = useRouter();
  const online = useOnline();
  const now = useNow();
  // Kontrol ekranından dönünce satırların durumu yenilenir.
  useIsFocused();
  const { questions } = useNotebook();
  const waiting = useWaiting();
  const items = waiting.items.map((i) => fromQueue(i, online));
  const away = !online && items.some((e) => !e.ready);
  const list = queueOrder([...items, ...waiting.open.map(fromQuestion)], away);
  const stored = list.filter((e) => e.stored && !e.ready);
  const due = dueQuestions(questions, deviceDay()).length;

  const row = (e: Entry) => {
    const at = new Date(e.at);
    const photo = away ? stored.indexOf(e) + 1 : 0;
    const title = photo ? t('queue.photo', { n: photo }) : t('queue.item', { time: clock(at.getHours(), at.getMinutes()) });
    const ago = takenAgo(e.at, now);
    const status = photo ? t(ago.key, { n: ago.n }) : t(e.status);
    return (
      <Pressable
        key={e.id} accessibilityRole="button" accessibilityLabel={`${title}, ${status}`} onPress={() => router.push({ pathname: '/capture/[id]', params: { id: e.id, from: 'queue' } })}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      >
        <Image source={e.image} style={styles.image} contentFit="cover" cachePolicy="disk" />
        <View style={styles.text}>
          <Txt size={17} weight={600}>{title}</Txt>
          <Txt size={15} weight={e.ready ? 600 : 400} color={e.ready ? C.link : C.soft}>{status}</Txt>
        </View>
        {!e.ready && <Icon name="clock" size={22} color={C.soft} />}
      </Pressable>
    );
  };

  return (
    <View style={styles.fill}>
      <Screen tabs={away}>
        {away ? <OfflinePill /> : <BackLink onPress={() => router.back()} />}
        <Head style={away ? styles.awayTitle : styles.title}>{away ? t('queue.offline.title', { n: stored.length }) : t('queue.title')}</Head>
        {away && <Lead style={styles.awayBody}>{t('queue.offline.body')}</Lead>}
        {!list.length && <Lead>{t('queue.empty')}</Lead>}
        {list.length > 0 && <Rows>{list.map(row)}</Rows>}
        {away && due > 0 && <Button label={t('main.solve', { n: due })} onPress={() => router.push({ pathname: '/practice', params: { due: '1' } })} style={styles.solve} />}
      </Screen>
      {away && <Navbar active="index" onTab={(name) => router.dismissTo(name === 'index' ? '/' : `/${name}`)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  title: { marginTop: 4, marginBottom: 20 },
  awayTitle: { marginTop: 22 },
  awayBody: { marginTop: 12, marginBottom: 22 },
  solve: { marginTop: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 80, paddingVertical: 10 },
  image: { width: 52, height: 52, borderRadius: 14, backgroundColor: C.photo },
  text: { flex: 1, gap: 4 },
  pressed: { opacity: 0.7 },
});
