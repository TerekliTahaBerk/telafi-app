import type { Question } from '@telafi/shared';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { BackLink, Button } from '@/components/buttons';
import { Icon } from '@/components/icon';
import { Navbar } from '@/components/navbar';
import { OfflineBand } from '@/components/offline-band';
import { Bleed, Screen } from '@/components/screen';
import { striped } from '@/components/rows';
import { Head, Lead, Txt } from '@/components/txt';
import type { QueueItem } from '@/data/db';
import { useOnline } from '@/data/network';
import { useNotebook } from '@/data/notebook';
import { queueFile, useQueue } from '@/data/queue';
import { useNow } from '@/hooks/use-now';
import { type Key, t } from '@/i18n';
import { clock, deviceDay, takenAgo } from '@/lib/dates';
import { dueQuestions, unfinished } from '@/lib/notebook';
import { C, EDGE } from '@/theme';

type Entry = { id: string; at: string; image: { uri: string; cacheKey?: string } | null; status: Key; ready: boolean; stored: boolean };

function fromQueue(i: QueueItem, online: boolean): Entry {
  const status: Key = i.state === 'rejected' ? 'queue.rejected'
    : i.state === 'blocked' ? (i.reason === 'quota_questions' ? 'queue.quota' : 'queue.permission')
    : online ? 'queue.waiting' : 'queue.offline';
  return { id: i.clientId, at: i.createdAt, image: { uri: queueFile(i).uri }, status, ready: i.state !== 'waiting', stored: true };
}
const fromQuestion = (q: Question): Entry => ({
  id: q.clientId, at: q.createdAt, image: q.photoUrl ? { uri: q.photoUrl, cacheKey: `foto-${q.id}` } : null,
  status: q.status === 'review' ? 'queue.review' : q.status === 'failed' ? 'queue.failed' : 'queue.reading', ready: q.status === 'review' || q.status === 'failed', stored: false,
});

/** Çekilip deftere girmemiş sorular. Bağlantı yokken telefonda bekleyenleri anlatır. */
export function QueueScreen() {
  const router = useRouter();
  const online = useOnline();
  const now = useNow();
  const { questions } = useNotebook();
  const items = useQueue().map((i) => fromQueue(i, online));
  const list = [...items, ...unfinished(questions).map(fromQuestion)].sort((a, b) => Number(b.ready) - Number(a.ready) || a.at.localeCompare(b.at));
  const stored = list.filter((e) => e.stored && !e.ready);
  const away = !online && stored.length > 0;
  const due = dueQuestions(questions, deviceDay()).length;

  const row = (e: Entry, i: number) => {
    const at = new Date(e.at);
    const photo = away ? stored.indexOf(e) + 1 : 0;
    const title = photo ? t('queue.photo', { n: photo }) : t('queue.item', { time: clock(at.getHours(), at.getMinutes()) });
    const ago = takenAgo(e.at, now);
    const status = photo ? t(ago.key, { n: ago.n }) : t(e.status);
    return (
      <Pressable
        key={e.id} accessibilityRole="button" accessibilityLabel={`${title}, ${status}`} onPress={() => router.push({ pathname: '/capture/[id]', params: { id: e.id } })}
        style={({ pressed }) => [styles.row, striped(i), pressed && styles.pressed]}
      >
        <Image source={e.image} style={styles.image} contentFit="cover" cachePolicy="disk" />
        <View style={styles.text}>
          <Txt size={17} weight={600}>{title}</Txt>
          <Txt size={15} weight={e.ready ? 600 : 400} color={e.ready ? C.blue : C.muted}>{status}</Txt>
        </View>
        {!e.ready && <Icon name="clock" size={22} color={C.muted} />}
      </Pressable>
    );
  };

  return (
    <View style={styles.fill}>
      <Screen tabs={away} band={away ? <OfflineBand /> : undefined}>
        {!away && <BackLink onPress={() => router.back()} />}
        <Head size={34} style={away ? styles.awayTitle : styles.title}>{away ? t('queue.offline.title', { n: stored.length }) : t('queue.title')}</Head>
        {away && <Lead style={styles.awayBody}>{t('queue.offline.body')}</Lead>}
        {!list.length && <Lead>{t('queue.empty')}</Lead>}
        <Bleed style={list.length ? styles.list : undefined}>{list.map(row)}</Bleed>
        {away && due > 0 && <Button label={t('main.solve', { n: due })} onPress={() => router.push({ pathname: '/practice', params: { due: '1' } })} style={styles.solve} />}
      </Screen>
      {away && <Navbar active="index" onTab={(name) => router.dismissTo(name === 'index' ? '/' : `/${name}`)} />}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  title: { marginTop: 4, marginBottom: 20 },
  awayTitle: { marginTop: 21 },
  awayBody: { marginTop: 14, marginBottom: 24 },
  solve: { marginTop: 24 },
  list: { borderTopWidth: 1, borderTopColor: C.pinkLine },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 84, paddingVertical: 10, paddingHorizontal: EDGE, borderBottomWidth: 1, borderBottomColor: C.pinkLine },
  image: { width: 56, height: 56, borderRadius: 10, borderWidth: 1, borderColor: C.pinkLine, backgroundColor: C.photo },
  text: { flex: 1, gap: 3 },
  pressed: { opacity: 0.7 },
});
