import { findTopic, hasMath, lettersFor, LOW_CONFIDENCE, type Question } from '@telafi/shared';
import { useIsFocused, useNavigation, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { BackLink, Button, TextLink } from '@/components/buttons';
import { Rows } from '@/components/card';
import { EditableText } from '@/components/editable-text';
import { ErrorText } from '@/components/field';
import { LetterRow } from '@/components/letter-row';
import { QuestionPhoto } from '@/components/question-photo';
import { Screen } from '@/components/screen';
import { type Level, TopicPicker } from '@/components/topic-picker';
import { Marked } from '@/components/marked';
import { Head, Txt } from '@/components/txt';
import { api } from '@/data/api';
import { dropDraft, getDraft, setDraft as saveDraft } from '@/data/drafts';
import { getNotebook } from '@/data/notebook';
import { useMe } from '@/data/session';
import { type Key, t } from '@/i18n';
import { blankOptions, type Draft, draftOf, type DraftProblem, draftProblem, sameDraft, withExam } from '@/lib/options';
import { letterList } from '@/lib/reading';
import { C, EDGE } from '@/theme';

/** Okunan soruyu denetleme, okunamayanı elle yazma ve defterdeki soruyu düzeltme aynı ekran. */
export function ReviewScreen({ question, onLater, onBack, onRetake, onDiscard }: { question: Question; onLater: () => void; onBack: () => void; onRetake: () => void; onDiscard: () => void }) {
  const router = useRouter();
  const navigation = useNavigation();
  const focused = useIsFocused();
  const me = useMe();
  const active = question.status === 'active';
  const kept = getDraft(question.id);
  // Başka bir cihazda deftere eklendiyse eski taslak onun düzeltmesi sayılmaz.
  const saved = kept?.wasActive === active ? kept : undefined;
  const [draft, setDraft] = useState<Draft>(() => saved?.draft ?? draftOf(question, me?.exam ?? 'YKS'));
  const [math, setMath] = useState(saved?.math ?? question.math);
  const [picking, setPicking] = useState<Level | null>(null);
  const [problem, setProblem] = useState<DraftProblem | null>(null);
  const unsure = question.unsure ?? [];
  /** Düzeltilen yer metinden çıkınca uyarısı da kalkar. */
  const doubt = unsure.some((u) => [draft.text, ...draft.options.map((o) => o.text)].some((x) => x.includes(u)));
  const path = findTopic(draft.topicId);
  const letters = lettersFor(draft.exam);

  const change = (d: Partial<Draft>) => { setDraft((old) => ({ ...old, ...d })); setProblem(null); };
  const redraw = async () => {
    const texts = [draft.text, ...draft.options.map((o) => o.text)];
    if (!texts.some(hasMath)) return;
    // Bağlantı yoksa formül kendi metniyle görünür; kaydedince sunucu yine çizer.
    await api.math(texts).then((r) => setMath((old) => ({ ...old, ...r.math })), () => {});
  };
  const keep = () => saveDraft(question.id, { draft, math, reason: saved?.reason ?? question.reason, note: saved?.note ?? question.note, wasActive: active });
  const next = () => {
    const p = draftProblem(draft, question);
    if (p) return setProblem(p);
    keep();
    router.push({ pathname: '/reason/[id]', params: { id: question.id } });
  };

  // Defterdeki soruda kaydedilmemiş değişiklik sorulmadan gitmez; kenardan kaydırma da o sırada kapanır.
  const changed = active && (!sameDraft(draft, draftOf(question, draft.exam)) || (!!saved && (saved.reason !== question.reason || saved.note !== question.note)));
  useEffect(() => { if (focused) navigation.setOptions({ gestureEnabled: !changed }); }, [navigation, focused, changed]);
  // Eklenmemiş soru hangi yoldan bırakılırsa bırakılsın yarım hali durur, sıradan açılınca kaldığı yerden sürer.
  // Fotoğrafı değişen soru yeniden okunuyordur; eski metni saklanmaz.
  const closing = useRef(() => {});
  useEffect(() => {
    closing.current = () => {
      const now = getNotebook().questions.find((q) => q.id === question.id)?.status;
      if (active) dropDraft(question.id);
      else if (now === 'review' || now === 'failed') keep();
    };
  });
  useEffect(() => () => closing.current(), []);
  const later = () => { keep(); onLater(); };
  const leave = () => {
    if (!changed) return router.back();
    Alert.alert(t('review.leave.title'), t('review.leave.body'), [
      { text: t('review.leave.no'), style: 'cancel' },
      { text: t('review.leave.yes'), style: 'destructive', onPress: () => router.back() },
    ]);
  };
  const discard = () => Alert.alert(t('question.delete.title'), t('read.discard.body'), [
    { text: t('cancel'), style: 'cancel' },
    { text: t('question.delete.yes'), style: 'destructive', onPress: onDiscard },
  ]);
  const review = question.status === 'review';

  const meta: { level: Level; label: Key; value: string }[] = [
    { level: 'exam', label: 'review.exam', value: path && path.section.name !== path.exam ? `${draft.exam}, ${path.section.name}` : draft.exam },
    { level: 'subject', label: 'review.subject', value: path?.subject.name ?? t('review.none') },
    { level: 'topic', label: 'review.topic', value: path?.topic.name ?? t('review.none') },
  ];

  return (
    <Screen footer={<>
      <ErrorText text={problem && t(`review.problem.${problem}`, { letters: letterList(blankOptions(draft, question)) })} />
      <Button label={t('continue')} onPress={next} />
    </>}>
      <BackLink label={t(review ? 'read.leave.later' : 'back')} onPress={active ? leave : review ? later : () => { keep(); onBack(); }} />
      <Head size={30} style={styles.title}>{t(active ? 'review.title.edit' : question.status !== 'failed' ? 'review.title' : question.missing?.length ? 'review.title.missing' : 'review.title.manual')}</Head>
      {/* Baştan elle yazarken okunmuş bir metin yok, denetlenecek rakam da. */}
      {!!question.text && <Txt leading={1.45} color={C.soft} style={styles.body}>{t(doubt ? 'review.unsure' : 'review.body')}</Txt>}
      {!active && !doubt && question.confidence !== null && question.confidence < LOW_CONFIDENCE && <Marked size={16} leading={1.6} weight={600} style={styles.body}>{t('review.low')}</Marked>}
      {question.photoUrl && <View style={styles.photo}><QuestionPhoto question={question} height={132} /></View>}
      {review && (
        <View style={styles.photoLinks}>
          <TextLink label={t('read.again')} onPress={onRetake} />
          <TextLink label={t('read.discard')} onPress={discard} color={C.wrong} />
        </View>
      )}
      {question.photoUrl && question.hasFigure && <Txt size={14} color={C.soft} style={styles.figure}>{t('review.figure')}</Txt>}

      <View style={styles.text}>
        <EditableText label={t('review.text')} placeholder={t('review.text')} value={draft.text} math={math} size={18} unsure={unsure} onChange={(text) => change({ text })} onDone={() => void redraw()} />
      </View>
      {draft.options.map((o, i) => (
        <View key={o.letter} style={styles.option}>
          <Txt weight={700} color={C.soft} style={styles.letter}>{o.letter}</Txt>
          <View style={styles.fill}>
            <EditableText
              label={t('review.option', { letter: o.letter })} placeholder={t('review.option.empty')} value={o.text} math={math} size={17} width={280} unsure={unsure}
              onChange={(text) => change({ options: draft.options.map((x, k) => (k === i ? { ...x, text } : x)) })} onDone={() => void redraw()}
            />
          </View>
        </View>
      ))}

      <Rows style={styles.meta}>
        {meta.map((m) => (
          <View key={m.level} style={styles.metaRow}>
            <Txt color={C.soft} style={styles.metaLabel}>{t(m.label)}</Txt>
            <Txt weight={600} style={styles.fill} color={m.value === t('review.none') ? C.wrong : C.text}>{m.value}</Txt>
            <TextLink label={t(m.value === t('review.none') ? 'review.choose' : 'change')} about={t(m.label)} onPress={() => setPicking(m.level)} />
          </View>
        ))}
      </Rows>
      <View style={styles.letters}>
        <LetterRow label={t('review.you')} letters={letters} value={draft.yourAnswer} tone="wrong" onChange={(yourAnswer) => change({ yourAnswer })} />
        <LetterRow label={t('review.right')} letters={letters} value={draft.correctAnswer} tone="right" onChange={(correctAnswer) => change({ correctAnswer })} />
        <Txt size={14} color={C.soft}>{t('review.blank')}</Txt>
        {/* Yer sabit kalır; şık işaretlenince sayfa parmağın altında kaymaz. */}
        {!active && <View style={styles.later}>{!draft.correctAnswer && <TextLink label={t('review.later')} onPress={later} />}</View>}
      </View>

      {picking && (
        <TopicPicker
          level={picking} exam={draft.exam} topicId={draft.topicId} onClose={() => setPicking(null)}
          onExam={(e) => { setDraft((d) => withExam(d, e)); setProblem(null); }}
          onTopic={(topicId) => { change({ topicId }); setPicking(null); }}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: 2 },
  body: { marginTop: 8 },
  photo: { marginTop: 14 },
  photoLinks: { flexDirection: 'row', justifyContent: 'space-between', gap: 16 },
  figure: { marginTop: 8 },
  text: { marginTop: 14, marginBottom: 6 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  letter: { width: 18 },
  fill: { flex: 1 },
  meta: { marginTop: 12 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 46 },
  metaLabel: { minWidth: 48 },
  later: { minHeight: 44, alignItems: 'flex-start' },
  letters: { marginTop: 6, marginHorizontal: 4, paddingBottom: EDGE / 2 },
});
