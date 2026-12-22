import { EXAMS, type Insight, type Question, type Reason, subjectLabel, subjectsOf } from '@telafi/shared';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { t } from '@/i18n';
import { cellLabel, circleSize, columns, matrixHead, matrixOf, matrixSummary, MIN_OPEN, type Row } from '@/lib/insight';
import { C, layer } from '@/theme';
import { Button } from './buttons';
import { Card, Rows } from './card';
import { Pop } from './motion';
import { StateView } from './state-view';
import { Head, Title, Txt } from './txt';

type At = { subject: string; reason: Reason };

/** Nedenler: açık soruların ders ve neden tablosu. Tablo telefondaki defterden çizilir, düğmesi aynı soruları açar. */
export function Reasons({ questions, insight }: { questions: Question[]; insight: Insight | null }) {
  const router = useRouter();
  const m = useMemo(() => matrixOf(questions), [questions]);
  const [picked, setPicked] = useState<At | null>(null);
  if (m.missing) {
    const clear = !m.total;
    return <StateView title={t(clear ? 'insight.reasons.clear' : 'insight.reasons.few', { n: m.missing })} body={t(clear ? 'insight.reasons.clear.body' : 'insight.reasons.few.body', { min: MIN_OPEN })} tone={clear ? 'made' : 'open'} />;
  }
  // Seçili hücredeki son soru telafi edildiyse en büyük yuvarlağa dönülür.
  const at = picked && m.rows.find((r) => r.id === picked.subject)?.cells[picked.reason].n ? picked : { subject: m.top!.subject, reason: m.top!.reason };
  const row = m.rows.find((r) => r.id === at.subject)!;
  const { n, topic } = row.cells[at.reason];
  return (
    <>
      <Head size={27} leading={1.2} style={styles.head}>{matrixHead(m)}</Head>
      <Matrix rows={m.rows} max={m.max} summary={matrixSummary(m)} at={at} onPick={setPicked} />
      <Card style={styles.detail}>
        <View accessibilityLiveRegion="polite" style={styles.said}>
          <Txt size={18} weight={700}>{t('insight.cell.title', { subject: row.label, reason: t(`insight.reason.${at.reason}`) })}</Txt>
          <Txt leading={1.4} color={C.soft}>{`${t(n === 1 ? 'insight.single' : 'insight.most', { topic: topic ?? '' })} ${t(`insight.advice.${at.reason}`)}`}</Txt>
        </View>
        <Button label={t('insight.solve', { n })} onPress={() => router.push({ pathname: '/practice', params: { subject: at.subject, reason: at.reason } })} />
      </Card>
      {!!insight?.subjects.length && <Subjects insight={insight} />}
    </>
  );
}

const NAME_SCALE = 1.15;
export function Matrix({ rows, max, summary, at, onPick }: { rows: Row[]; max: number; summary?: string; at?: At; onPick?: (at: At) => void }) {
  // "Matematik" büyük yazıda da tek parça kalsın diye ad sütunu yazıyla birlikte genişler.
  const name = { width: 86 * Math.min(NAME_SCALE, Math.max(1, useWindowDimensions().fontScale)) };
  return (
    <Card style={styles.table}>
      <View accessible={!!summary} accessibilityRole="image" accessibilityLabel={summary} style={styles.columns}>
        <View style={name} />
        {columns.map((c) => <Txt key={c} size={14} weight={600} color={C.soft} center maxFontSizeMultiplier={1.2} style={styles.column}>{t(`insight.column.${c}`)}</Txt>)}
      </View>
      <View>
        {rows.map((row) => (
          <View key={row.id} style={styles.row}>
            {/* Dersi her yuvarlak kendi etiketinde söyler. */}
            <Txt accessible={false} accessibilityElementsHidden importantForAccessibility="no" weight={600} leading={1.25} maxFontSizeMultiplier={NAME_SCALE} style={name}>{row.label}</Txt>
            {columns.map((reason) => {
              const { n } = row.cells[reason];
              const size = circleSize(n, max);
              const inside = size >= 24;
              const on = at?.subject === row.id && at.reason === reason;
              return (
                <Pressable
                  key={reason} accessibilityRole="button" accessibilityState={{ selected: on, disabled: !n }} accessibilityLabel={cellLabel(row, reason)} disabled={!n || !onPick}
                  onPress={() => onPick?.({ subject: row.id, reason })} style={styles.cell}
                >
                  <Pop duration={450} style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? C.accent : n ? C.count : C.countNone, boxShadow: on ? [layer(C.countHalo, { spread: 4 })] : undefined }}>
                    {inside && <Txt size={15} weight={700} color={on ? C.onAccent : C.onCount} maxFontSizeMultiplier={1.2}>{n}</Txt>}
                  </Pop>
                  {n > 0 && !inside && <Txt size={15} weight={600} maxFontSizeMultiplier={1.2} style={on && styles.beside}>{n}</Txt>}
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    </Card>
  );
}

function Subjects({ insight }: { insight: Insight }) {
  const names = useMemo(() => new Map(EXAMS.flatMap((exam) => subjectsOf(exam).map((s) => [s.subject.id, subjectLabel({ exam, ...s })] as const))), []);
  return (
    <>
      <Title>{t('insight.subjects')}</Title>
      <Rows>
        {insight.subjects.map((s) => (
          <View key={s.subjectId} style={styles.subject}>
            <Txt weight={700}>{names.get(s.subjectId)}</Txt>
            <Txt leading={1.45} color={C.soft}>{s.sentence}</Txt>
          </View>
        ))}
      </Rows>
    </>
  );
}

const styles = StyleSheet.create({
  head: { marginTop: 20 },
  table: { marginTop: 18, paddingTop: 14, paddingRight: 8, paddingBottom: 8, paddingLeft: 20 },
  columns: { flexDirection: 'row' },
  column: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 60 },
  cell: { flex: 1, minHeight: 60, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
  beside: { marginLeft: 4 },
  detail: { marginTop: 12, paddingTop: 18, paddingHorizontal: 20, paddingBottom: 16, gap: 14 },
  said: { gap: 4 },
  subject: { gap: 4, paddingVertical: 14 },
});
