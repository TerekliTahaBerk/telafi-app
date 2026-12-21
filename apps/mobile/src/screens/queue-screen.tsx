import type { Question } from '@telafi/shared';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { BackLink } from '@/components/buttons';
import { Bleed, Screen } from '@/components/screen';
import { striped } from '@/components/rows';
import { Head, Lead, Txt } from '@/components/txt';
import type { QueueItem } from '@/data/db';
import { useOnline } from '@/data/network';
import { useNotebook } from '@/data/notebook';
import { queueFile, useQueue } from '@/data/queue';
import { type Key, useT } from '@/i18n';
import { clock } from '@/lib/dates';
import { unfinished } from '@/lib/notebook';
import { C, EDGE } from '@/theme';

type Entry = { id: string; at: string; image: { uri: string; cacheKey?: string } | null; status: Key; ready: boolean };

function fromQueue(i: QueueItem, online: boolean): Entry {
  const status: Key = i.state === 'rejected' ? 'queue.rejected'
    : i.state === 'blocked' ? (i.reason === 'quota_questions' ? 'queue.quota' : 'queue.permission')
    : online ? 'queue.waiting' : 'queue.offline';
  return { id: i.clientId, at: i.createdAt, image: { uri: queueFile(i).uri }, status, ready: i.state !== 'waiting' };
}
const fromQuestion = (q: Question): Entry => ({
  id: q.clientId, at: q.createdAt, image: q.photoUrl ? { uri: q.photoUrl, cacheKey: `foto-${q.id}` } : null,
  status: q.status === 'review' ? 'queue.review' : q.status === 'failed' ? 'queue.failed' : 'queue.reading', ready: q.status === 'review' || q.status === 'failed',
});

export function QueueScreen() {
  const router = useRouter();
  const { t, locale } = useT();
  const online = useOnline();
  const items = useQueue().map((i) => fromQueue(i, online));
  const list = [...items, ...unfinished(useNotebook().questions).map(fromQuestion)].sort((a, b) => Number(b.ready) - Number(a.ready) || a.at.localeCompare(b.at));

  return (
    <Screen>
      <BackLink onPress={() => router.back()} />
      <Head size={34} style={styles.title}>{t('queue.title')}</Head>
      {!list.length && <Lead>{t('queue.empty')}</Lead>}
      <Bleed style={list.length ? styles.list : undefined}>
        {list.map((e, i) => {
          const at = new Date(e.at);
          const title = t('queue.item', { time: clock(at.getHours(), at.getMinutes(), locale) });
          return (
            <Pressable
              key={e.id} accessibilityRole="button" accessibilityLabel={`${title}, ${t(e.status)}`} onPress={() => router.push({ pathname: '/capture/[id]', params: { id: e.id } })}
              style={({ pressed }) => [styles.row, striped(i), pressed && styles.pressed]}
            >
              <Image source={e.image} style={styles.image} contentFit="cover" cachePolicy="disk" />
              <View style={styles.text}>
                <Txt size={17} weight={600}>{title}</Txt>
                <Txt size={15} weight={e.ready ? 600 : 400} color={e.ready ? C.blue : C.muted}>{t(e.status)}</Txt>
              </View>
            </Pressable>
          );
        })}
      </Bleed>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: 4, marginBottom: 20 },
  list: { borderTopWidth: 1, borderTopColor: C.pinkLine },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 84, paddingVertical: 10, paddingHorizontal: EDGE, borderBottomWidth: 1, borderBottomColor: C.pinkLine },
  image: { width: 88, height: 60, backgroundColor: C.photo },
  text: { flex: 1, gap: 3 },
  pressed: { opacity: 0.7 },
});
