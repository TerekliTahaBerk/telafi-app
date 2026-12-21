import type { Question } from '@telafi/shared';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { BackLink } from '@/components/buttons';
import { ErrorText } from '@/components/field';
import { Bleed, Screen } from '@/components/screen';
import { StateView } from '@/components/state-view';
import { Txt } from '@/components/txt';
import { api } from '@/data/api';
import type { QueueItem } from '@/data/db';
import { useOnline } from '@/data/network';
import { dropQuestion, putQuestions, sync, useNotebook } from '@/data/notebook';
import { queueFile, removeFromQueue, useQueue } from '@/data/queue';
import { useAction } from '@/hooks/use-action';
import { type Key, useT } from '@/i18n';
import { C } from '@/theme';
import { ReviewScreen } from './review-screen';

/** Çekilen fotoğrafın yüklenmesinden onaya kadar olan her hali. `id`, telefonda verilen numara ya da soru numarasıdır. */
export function CaptureScreen() {
  const router = useRouter();
  const { t } = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const item = useQueue().find((i) => i.clientId === id);
  const { questions, loaded, syncing } = useNotebook();
  const question = questions.find((q) => q.clientId === id || q.id === id);
  const [manual, setManual] = useState(false);

  const again = () => router.dismissTo('/camera');
  if (question && (manual || question.status === 'review' || question.status === 'active'))
    return <ReviewScreen key={question.id} question={question} onRetake={async () => { await discard(question); again(); }} />;
  if (question?.status === 'failed') return <Failed question={question} onManual={() => setManual(true)} onAgain={again} />;
  if (question) return <Waiting title="read.wait.title" body={t('read.wait.body')} image={question.photoUrl && { uri: question.photoUrl, cacheKey: `foto-${question.id}` }} />;
  if (item) return <Upload item={item} onAgain={again} />;
  if (!loaded || syncing) return <Waiting title="read.upload.title" image={null} />;
  return (
    <Screen>
      <StateView title={t('read.gone.title')} body={t('read.gone.body')} tone="faint" main={{ label: t('to.notebook'), onPress: () => router.dismissTo('/') }} />
    </Screen>
  );
}

/** Sunucudan silinemezse bile çekime devam edilir; soru sırada görünmeyi sürdürür. */
async function discard(q: Question) {
  await api.deleteQuestion(q.id).then(() => dropQuestion(q.id), () => {});
}

function Photo({ source }: { source: { uri: string; cacheKey?: string } | null | '' }) {
  if (!source) return null;
  return <Bleed style={styles.photo}><Image source={source} style={styles.image} contentFit="contain" cachePolicy="disk" accessibilityElementsHidden /></Bleed>;
}

function Waiting({ title, body, image }: { title: Key; body?: string; image: { uri: string; cacheKey?: string } | null | '' }) {
  const router = useRouter();
  const { t } = useT();
  return (
    <Screen>
      <BackLink label={t('to.notebook')} onPress={() => router.dismissTo('/')} />
      <Photo source={image} />
      <StateView title={t(title)} body={body} tone="faint" main={{ label: t('read.next'), onPress: () => router.dismissTo('/camera') }} />
    </Screen>
  );
}

function Upload({ item, onAgain }: { item: QueueItem; onAgain: () => void }) {
  const router = useRouter();
  const { t } = useT();
  const online = useOnline();
  const image = { uri: queueFile(item).uri };
  if (item.state === 'waiting')
    return online && item.reason !== 'offline'
      ? <Waiting title="read.upload.title" body={t('read.wait.body')} image={image} />
      : <Waiting title="read.offline.title" body={t('read.offline.body')} image={image} />;

  const discardItem = () => { removeFromQueue(item.clientId); onAgain(); };
  const blocked: { title: Key; body: Key; label: Key; go: () => void } =
    item.state === 'rejected' ? { title: 'read.rejected.title', body: 'read.rejected.body', label: 'read.again', go: discardItem }
    : item.reason === 'quota_questions' ? { title: 'queue.quota', body: 'read.offline.body', label: 'limit.see', go: () => router.push('/limit') }
    : item.reason === 'ai_consent_required' ? { title: 'queue.permission', body: 'error.ai_consent_required', label: 'continue', go: () => router.push('/ai-consent') }
    : { title: 'queue.permission', body: 'error.guardian_required', label: 'continue', go: () => router.push('/guardian-status') };
  return (
    <Screen>
      <BackLink label={t('to.notebook')} onPress={() => router.dismissTo('/')} />
      <Photo source={image} />
      <StateView
        title={t(blocked.title)} body={item.reason === 'quota_questions' ? t('error.quota_questions') : t(blocked.body)} main={{ label: t(blocked.label), onPress: blocked.go }}
        others={item.state === 'rejected' ? [] : [{ label: t('read.discard'), onPress: () => { removeFromQueue(item.clientId); router.dismissTo('/'); } }]}
      />
    </Screen>
  );
}

function Failed({ question, onManual, onAgain }: { question: Question; onManual: () => void; onAgain: () => void }) {
  const router = useRouter();
  const { t } = useT();
  const { run, busy, error } = useAction();
  const why = question.failure ?? 'temporary';
  const retake = { label: t('read.again'), busy, onPress: () => void run(async () => { await discard(question); onAgain(); }) };
  const retry = { label: t('read.retry'), busy, onPress: () => void run(async () => { putQuestions([await api.retry(question.id)]); void sync(); }) };
  const discardOnly = { label: t('read.discard'), busy, onPress: () => void run(async () => { await api.deleteQuestion(question.id); dropQuestion(question.id); router.dismissTo('/'); }) };
  const manual = { label: t('read.manual'), onPress: onManual };
  return (
    <Screen>
      <BackLink label={t('to.notebook')} onPress={() => router.dismissTo('/')} />
      <Photo source={question.photoUrl && { uri: question.photoUrl, cacheKey: `foto-${question.id}` }} />
      <StateView
        title={t(`read.${why}.title`)} body={t(`read.${why}.body`)}
        main={why === 'temporary' ? retry : retake}
        others={why === 'temporary' ? [retake, manual, discardOnly] : why === 'not_question' ? [discardOnly] : [retry, manual, discardOnly]}
      >
        <Txt size={15} color={C.muted}>{t('read.free')}</Txt>
        <ErrorText text={error} />
      </StateView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  photo: { marginTop: 8, height: 180, padding: 8, backgroundColor: C.photo },
  image: { flex: 1 },
});
