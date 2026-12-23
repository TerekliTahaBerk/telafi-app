import { type Letter, lettersFor, type Question } from '@telafi/shared';
import { Image, type ImageSource } from 'expo-image';
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Alert, StyleSheet, View } from 'react-native';
import { BackLink, Button, LinkButton, TextLink } from '@/components/buttons';
import { Cropper } from '@/components/cropper';
import { ErrorText } from '@/components/field';
import { Enter } from '@/components/motion';
import { Paper, Steps, stepsOf } from '@/components/reading';
import { Screen } from '@/components/screen';
import { StateView } from '@/components/state-view';
import { Head, Lead, Txt } from '@/components/txt';
import { api } from '@/data/api';
import type { QueueItem } from '@/data/db';
import { useDark } from '@/data/appearance';
import { getDraft } from '@/data/drafts';
import { useOnline } from '@/data/network';
import { putQuestions, sync, useNotebook } from '@/data/notebook';
import { cropPhoto, fullPhoto, keepFull } from '@/data/photos';
import { drop, queueFile, recrop, useQueue } from '@/data/queue';
import { useMe } from '@/data/session';
import { useAction } from '@/hooks/use-action';
import { type Key, t } from '@/i18n';
import { letterList, photoSource, stepsDone } from '@/lib/reading';
import { C } from '@/theme';
import { ReviewScreen } from './review-screen';

/** Okuma sürerken sunucuya bakma aralığı. */
const LOOK = 800;
/** Ekran kapandıktan sonra siler; yoksa kapanırken "bu soru artık yok" görünür. Silinemeyen soru sırada görünmeyi sürdürür. */
const dropLater = (clientId: string) => void setTimeout(() => void drop(clientId).catch(() => {}), 600);
const pending = (q: Question | undefined) => q?.status === 'queued' || q?.status === 'reading';

/** Çekilen fotoğrafın yüklenmesinden onaya kadar olan her hali. `id`, telefonda verilen numara ya da soru numarasıdır. */
export function CaptureScreen() {
  const router = useRouter();
  const { id, from } = useLocalSearchParams<{ id: string; from?: string }>();
  const item = useQueue().find((i) => i.clientId === id);
  const { questions, loaded, syncing } = useNotebook();
  const question = questions.find((q) => q.clientId === id || q.id === id);
  const clientId = question?.clientId ?? id;
  // Elle yazılıp yarım bırakılan soru yazıldığı yerden açılır.
  const [manual, setManual] = useState(() => question?.status === 'failed' && !!getDraft(question.id));
  const [cropping, setCropping] = useState(false);
  /** Okunuşu izlenen soru bitince kendiliğinden onaya geçmez; sonucu görüp düğmeye basar. */
  const [watching, setWatching] = useState(false);
  const { run, busy, error } = useAction();
  const navigation = useNavigation();
  const dark = useDark();
  // Kadraj koyu zeminde açılır; köşesi sürüklenirken ekran geri kaymasın.
  useEffect(() => navigation.setOptions({ statusBarStyle: cropping || dark ? 'light' : 'dark' }), [navigation, cropping, dark]);
  useEffect(() => navigation.setOptions({ gestureEnabled: !cropping }), [navigation, cropping]);
  const running = !!item || pending(question);
  if (running && !watching) setWatching(true);

  const readId = pending(question) ? question!.id : null;
  useEffect(() => {
    if (!readId) return;
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    const look = async () => {
      await api.question(readId).then((q) => { if (!stopped) putQuestions([q]); }, () => {});
      if (!stopped) timer = setTimeout(() => void look(), LOOK);
    };
    timer = setTimeout(() => void look(), LOOK);
    return () => { stopped = true; clearTimeout(timer); };
  }, [readId]);

  const camera = () => router.dismissTo('/camera');
  const home = () => router.dismissTo('/');
  const later = () => (from === 'queue' ? router.back() : home());
  const retake = () => router.push({ pathname: '/camera', params: { again: clientId } });
  const full = fullPhoto(clientId);
  const fix = full && { label: t('crop.fix'), onPress: () => setCropping(true) };

  if (cropping && full)
    return (
      <Cropper
        uri={full.uri} size={full.size} part={full.part} busy={busy} error={error} onBack={() => setCropping(false)}
        onUse={(view, rect) => void run(async () => {
          const cut = await cropPhoto(full.uri, view, rect, 'contain');
          await recrop(clientId, cut.uri);
          keepFull(clientId, cut.full);
          setManual(false);
          setCropping(false);
        })}
      />
    );
  if (item && item.state !== 'waiting') return <Blocked item={item} onRetake={retake} />;
  if (question?.status === 'failed' && !manual) {
    const props = { question, fix, onManual: () => setManual(true), onRetake: retake };
    return question.missing?.length ? <CutOff {...props} /> : <Failed {...props} />;
  }
  if (watching && (item || (question && question.status !== 'failed')))
    return <Reading key={clientId} item={item} question={question} fix={fix} onNext={camera} onHome={home} onCheck={() => setWatching(false)} />;
  if (question)
    return (
      <ReviewScreen
        key={question.id} question={question} onLater={later} onBack={() => setManual(false)} onRetake={retake}
        onDiscard={() => { later(); dropLater(clientId); }}
      />
    );
  if (!loaded || syncing) return <Screen><StateView title={t('loading')} tone="later" main={{ label: t('to.notebook'), onPress: home }} /></Screen>;
  return <Screen><StateView title={t('read.gone.title')} body={t('read.gone.body')} tone="later" main={{ label: t('to.notebook'), onPress: home }} /></Screen>;
}

type Fix = { label: string; onPress: () => void } | undefined;

/** Fotoğraf yüklenirken ve okunurken. Adımlar yalnızca sunucudan gelen bilgiyle ilerler. */
function Reading({ item, question, fix, onNext, onHome, onCheck }: { item?: QueueItem; question?: Question; fix: Fix; onNext: () => void; onHome: () => void; onCheck: () => void }) {
  const online = useOnline();
  const me = useMe();
  const [lines, setLines] = useState(0);
  const [early, setEarly] = useState(false);
  const done = stepsDone(question);
  const ready = done > 3;
  const offline = !question && (!online || item?.reason === 'offline');
  if (question?.text && !ready && !early) setEarly(true);
  const letters = lettersFor(question?.exam ?? me?.exam ?? 'YKS');
  const steps = stepsOf(done, !offline, question, lines, letters.at(-1) as Letter);
  const image: ImageSource | null = item ? { uri: queueFile(item).uri } : question ? photoSource(question) : null;

  const news = ready ? t('read.ready') : done ? steps[done - 1]!.label : null;
  useEffect(() => { if (news) AccessibilityInfo.announceForAccessibility(news); }, [news]);

  const leave = () => Alert.alert(t('read.leave.title'), t(ready ? 'read.leave.ready' : 'read.leave.body'), [
    { text: t(ready ? 'read.leave.later' : 'read.leave.keep'), onPress: onHome },
    { text: t('read.discard'), style: 'destructive', onPress: () => { onHome(); dropLater(question?.clientId ?? item!.clientId); } },
    { text: t('close'), style: 'cancel' },
  ]);
  return (
    <Screen footer={ready
      ? <Enter key="hazir" y={10} duration={300}><Button label={t('read.check')} onPress={onCheck} /></Enter>
      : <>
          <Txt size={15} leading={1.4} color={C.soft} center style={styles.wait}>{t(offline ? 'read.offline.body' : 'read.background')}</Txt>
          <Button kind="quiet" label={t('read.next')} onPress={onNext} />
        </>}
    >
      <View style={styles.top}>
        <TextLink size={16} color={C.soft} label={t('read.leave')} onPress={leave} />
        {fix && <TextLink size={16} color={C.link} label={fix.label} onPress={fix.onPress} />}
      </View>
      <Head size={34} style={styles.title}>{t(ready ? 'read.ready' : offline ? 'read.offline.title' : 'read.wait.title')}</Head>
      <Paper image={image} text={question?.text ?? ''} math={question?.math ?? {}} options={question?.options ?? []} letters={letters} grow={!(early && ready)} onLines={setLines} />
      <Steps steps={steps} />
    </Screen>
  );
}

/** Yüklenemeyen fotoğraf: izin ya da hak bekliyordur, ya da dosya açılmıyordur. */
function Blocked({ item, onRetake }: { item: QueueItem; onRetake: () => void }) {
  const router = useRouter();
  const home = () => router.dismissTo('/');
  const why: { title: Key; body: Key; label: Key; go: () => void } =
    item.state === 'rejected' ? { title: 'read.rejected.title', body: 'read.rejected.body', label: 'read.again', go: onRetake }
    : item.reason === 'quota_questions' ? { title: 'queue.quota', body: 'error.quota_questions', label: 'limit.see', go: () => router.push('/limit') }
    : item.reason === 'ai_consent_required' ? { title: 'queue.permission', body: 'error.ai_consent_required', label: 'continue', go: () => router.push('/ai-consent') }
    : { title: 'queue.permission', body: 'error.guardian_required', label: 'continue', go: () => router.push('/guardian-status') };
  return (
    <Screen>
      <BackLink label={t('to.notebook')} onPress={home} />
      <Photo source={{ uri: queueFile(item).uri }} />
      <StateView
        title={t(why.title)} body={t(why.body)} main={{ label: t(why.label), onPress: why.go }}
        others={item.state === 'rejected' ? [] : [{ label: t('read.discard'), onPress: () => { home(); dropLater(item.clientId); } }]}
      />
    </Screen>
  );
}

type FailedProps = { question: Question; fix: Fix; onManual: () => void; onRetake: () => void };

/** Şıkların bir kısmı fotoğrafta yok; okunan kısım elle yazma ekranında dolu gelir. */
function CutOff({ question, fix, onManual, onRetake }: FailedProps) {
  const router = useRouter();
  const letters = lettersFor(question.exam ?? 'YKS');
  const missing = letterList(question.missing);
  return (
    <Screen footer={<>
      <Button label={t('read.again')} onPress={onRetake} />
      {fix && <LinkButton label={fix.label} onPress={fix.onPress} />}
      <LinkButton label={t('read.missing.manual')} onPress={onManual} />
    </>}>
      <BackLink label={t('to.notebook')} onPress={() => router.dismissTo('/')} />
      <View style={styles.cut}>
        <View style={styles.shot}><Image source={photoSource(question)} style={styles.image} contentFit="contain" cachePolicy="disk" accessibilityLabel={t('review.photo')} /></View>
        <View style={styles.letters} accessible accessibilityLabel={t('read.missing.seen', { letters: missing })}>
          {letters.map((l) => {
            const gone = question.missing.includes(l);
            return <View key={l} style={[styles.letter, gone && styles.gone]}><Txt size={14} weight={700} color={gone ? C.wrong : C.onText} maxFontSizeMultiplier={1.2}>{l}</Txt></View>;
          })}
        </View>
      </View>
      <Head style={styles.cutTitle}>{t('read.missing.title')}</Head>
      <Lead style={styles.cutBody}>{t('read.missing.body', { letters: missing })}</Lead>
      <Txt weight={600} style={styles.cutBody}>{t('read.free')}</Txt>
    </Screen>
  );
}

function Failed({ question, fix, onManual, onRetake }: FailedProps) {
  const router = useRouter();
  const { run, busy, error } = useAction();
  const why = question.failure ?? 'temporary';
  const home = () => router.dismissTo('/');
  const retake = { label: t('read.again'), onPress: onRetake };
  const retry = { label: t('read.retry'), busy, onPress: () => void run(async () => { putQuestions([await api.retry(question.id)]); void sync(); }) };
  const discard = { label: t('read.discard'), onPress: () => { home(); dropLater(question.clientId); } };
  const manual = { label: t('read.manual'), onPress: onManual };
  // Kadraj düzeltilebiliyorsa aynı fotoğrafı olduğu gibi yeniden okutmaktan iyidir.
  const again = fix ?? retry;
  return (
    <Screen>
      <BackLink label={t('to.notebook')} onPress={home} />
      <Photo source={photoSource(question)} />
      <StateView
        title={t(`read.${why}.title`)} body={t(`read.${why}.body`)}
        main={why === 'temporary' ? retry : retake}
        others={why === 'temporary' ? [retake, manual, discard] : why === 'not_question' ? [...(fix ? [fix] : []), discard] : [again, manual, discard]}
      >
        <Txt size={15} color={C.soft}>{t('read.free')}</Txt>
        <ErrorText text={error} />
      </StateView>
    </Screen>
  );
}

const Photo = ({ source }: { source: ImageSource | null }) =>
  source && <View style={styles.photo}><Image source={source} style={styles.image} contentFit="contain" cachePolicy="disk" accessibilityElementsHidden /></View>;

const styles = StyleSheet.create({
  photo: { marginTop: 8, height: 176, padding: 8, borderRadius: 24, overflow: 'hidden', backgroundColor: C.photo },
  image: { flex: 1 },
  top: { flexDirection: 'row', justifyContent: 'space-between', gap: 16 },
  title: { marginTop: 6 },
  wait: { marginBottom: 6 },
  cut: { alignItems: 'center', gap: 18, marginTop: 16 },
  shot: { width: 300, height: 176, borderRadius: 24, overflow: 'hidden', backgroundColor: C.photo },
  letters: { flexDirection: 'row', gap: 12 },
  letter: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: C.text, backgroundColor: C.text },
  gone: { borderColor: C.wrongLine, borderStyle: 'dashed', backgroundColor: C.ground },
  cutTitle: { marginTop: 28 },
  cutBody: { marginTop: 14 },
});
