import { findTopic, hasMath, lettersFor, LOW_CONFIDENCE, type Question } from '@telafi/shared';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BackLink, Button, TextLink } from '@/components/buttons';
import { EditableText } from '@/components/editable-text';
import { ErrorText } from '@/components/field';
import { LetterRow } from '@/components/letter-row';
import { QuestionPhoto } from '@/components/question-photo';
import { Bleed, Screen } from '@/components/screen';
import { type Level, TopicPicker } from '@/components/topic-picker';
import { Marked } from '@/components/marked';
import { Head, Txt } from '@/components/txt';
import { api } from '@/data/api';
import { getDraft, setDraft as saveDraft } from '@/data/drafts';
import { useMe } from '@/data/session';
import { type Key, t } from '@/i18n';
import { type Draft, draftOf, draftProblem, withExam } from '@/lib/options';
import { C, EDGE } from '@/theme';

/** Okunan soruyu denetleme, okunamayanı elle yazma ve defterdeki soruyu düzeltme aynı ekran. */
export function ReviewScreen({ question, onRetake }: { question: Question; onRetake: () => void }) {
  const router = useRouter();
  const me = useMe();
  const saved = getDraft(question.id);
  const [draft, setDraft] = useState<Draft>(() => saved?.draft ?? draftOf(question, me?.exam ?? 'YKS'));
  const [math, setMath] = useState(saved?.math ?? question.math);
  const [picking, setPicking] = useState<Level | null>(null);
  const [problem, setProblem] = useState<Key | null>(null);
  const active = question.status === 'active';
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
  const next = () => {
    const p = draftProblem(draft);
    if (p) return setProblem(`review.problem.${p}`);
    saveDraft(question.id, { draft, math, reason: saved?.reason ?? question.reason, note: saved?.note ?? question.note, wasActive: active });
    router.push({ pathname: '/reason/[id]', params: { id: question.id } });
  };

  const meta: { level: Level; label: Key; value: string }[] = [
    { level: 'exam', label: 'review.exam', value: path && path.section.name !== path.exam ? `${draft.exam}, ${path.section.name}` : draft.exam },
    { level: 'subject', label: 'review.subject', value: path?.subject.name ?? t('review.none') },
    { level: 'topic', label: 'review.topic', value: path?.topic.name ?? t('review.none') },
  ];

  return (
    <Screen footer={<><ErrorText text={problem && t(problem)} /><Button label={t('continue')} onPress={next} /></>}>
      <BackLink label={t(active ? 'back' : 'read.again')} onPress={() => (active ? router.back() : onRetake())} />
      <Head size={30} style={styles.title}>{t(active ? 'review.title.edit' : question.status !== 'failed' ? 'review.title' : question.missing?.length ? 'review.title.missing' : 'review.title.manual')}</Head>
      {/* Baştan elle yazarken okunmuş bir metin yok, denetlenecek rakam da. */}
      {!!question.text && <Txt leading={1.45} color={C.muted} style={styles.body}>{t(doubt ? 'review.unsure' : 'review.body')}</Txt>}
      {!active && !doubt && question.confidence !== null && question.confidence < LOW_CONFIDENCE && <Marked size={16} leading={1.6} weight={600} style={styles.body}>{t('review.low')}</Marked>}
      {question.photoUrl && <Bleed style={styles.photo}><QuestionPhoto question={question} height={150} /></Bleed>}
      {question.photoUrl && question.hasFigure && <Txt size={14} color={C.muted} style={styles.figure}>{t('review.figure')}</Txt>}

      <View style={styles.text}>
        <EditableText label={t('review.text')} placeholder={t('review.text')} value={draft.text} math={math} size={18} unsure={unsure} onChange={(text) => change({ text })} onDone={() => void redraw()} />
      </View>
      {draft.options.map((o, i) => (
        <View key={o.letter} style={styles.option}>
          <Txt weight={700} color={C.muted} style={styles.letter}>{o.letter}</Txt>
          <View style={styles.fill}>
            <EditableText
              label={t('review.option', { letter: o.letter })} placeholder={t('review.option.empty')} value={o.text} math={math} size={17} width={280} unsure={unsure}
              onChange={(text) => change({ options: draft.options.map((x, k) => (k === i ? { ...x, text } : x)) })} onDone={() => void redraw()}
            />
          </View>
        </View>
      ))}

      <View style={styles.meta}>
        {meta.map((m) => (
          <View key={m.level} style={styles.metaRow}>
            <Txt color={C.muted} style={styles.metaLabel}>{t(m.label)}</Txt>
            <Txt weight={600} style={styles.fill} color={m.value === t('review.none') ? C.redText : C.ink}>{m.value}</Txt>
            <TextLink label={t(m.value === t('review.none') ? 'review.choose' : 'change')} about={t(m.label)} onPress={() => setPicking(m.level)} />
          </View>
        ))}
      </View>
      <View style={styles.letters}>
        <LetterRow label={t('review.you')} letters={letters} value={draft.yourAnswer} color={C.red} onChange={(yourAnswer) => change({ yourAnswer })} />
        <LetterRow label={t('review.right')} letters={letters} value={draft.correctAnswer} color={C.ink} onChange={(correctAnswer) => change({ correctAnswer })} />
        <Txt size={14} color={C.muted}>{t('review.blank')}</Txt>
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
  photo: { marginTop: 16 },
  figure: { marginTop: 8 },
  text: { marginTop: 14, marginBottom: 6 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  letter: { width: 18 },
  fill: { flex: 1 },
  meta: { marginTop: 10, borderTopWidth: 1, borderTopColor: C.line },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, borderBottomWidth: 1, borderBottomColor: C.line },
  metaLabel: { minWidth: 54 },
  letters: { marginTop: 8, marginHorizontal: 0, paddingBottom: EDGE / 2 },
});
