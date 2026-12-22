import { EXAMS, type Insight, type Question, type Reason, subjectLabel, subjectsOf } from '@telafi/shared';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { t } from '@/i18n';
import { cellLabel, circleSize, columns, matrixHead, matrixOf, matrixSummary, MIN_OPEN, type Row } from '@/lib/insight';
import { C } from '@/theme';
import { Button } from './buttons';
import { Marked } from './marked';
import { Pop } from './motion';
import { striped } from './rows';
import { Bleed } from './screen';
import { StateView } from './state-view';
import { Txt } from './txt';

type At = { subject: string; reason: Reason };

/** Nedenler: açık soruların ders ve neden tablosu. Tablo telefondaki defterden çizilir, düğmesi aynı soruları açar. */
export function Reasons({ questions, insight }: { questions: Question[]; insight: Insight | null }) {
  const router = useRouter();
  const m = useMemo(() => matrixOf(questions), [questions]);
  const [picked, setPicked] = useState<At | null>(null);
  if (m.missing) {
    const clear = !m.total;
    return <StateView title={t(clear ? 'insight.reasons.clear' : 'insight.reasons.few', { n: m.missing })} body={t(clear ? 'insight.reasons.clear.body' : 'insight.reasons.few.body', { min: MIN_OPEN })} tone={clear ? 'filled' : 'open'} />;
  }
  // Seçili hücredeki son soru telafi edildiyse en büyük yuvarlağa dönülür.
  const at = picked && m.rows.find((r) => r.id === picked.subject)?.cells[picked.reason].n ? picked : { subject: m.top!.subject, reason: m.top!.reason };
  const row = m.rows.find((r) => r.id === at.subject)!;
  const { n, topic } = row.cells[at.reason];
  return (
    <>
      <Marked head size={26} leading={1.36} style={styles.head}>{matrixHead(m)}</Marked>
      <Matrix rows={m.rows} max={m.max} summary={matrixSummary(m)} at={at} onPick={setPicked} />
      <Txt size={13} color={C.muted} style={styles.hint}>{t('insight.matrix.hint')}</Txt>
      <View accessibilityLiveRegion="polite" style={styles.detail}>
        <Txt size={18} weight={700}>{t('insight.cell.title', { subject: row.label, reason: t(`insight.reason.${at.reason}`) })}</Txt>
        <Txt leading={1.4} color={C.muted}>{`${t(n === 1 ? 'insight.single' : 'insight.most', { topic: topic ?? '' })} ${t(`insight.advice.${at.reason}`)}`}</Txt>
      </View>
      <View style={styles.button}><Button label={t('insight.solve', { n })} onPress={() => router.push({ pathname: '/practice', params: { subject: at.subject, reason: at.reason } })} /></View>
      {!!insight?.subjects.length && <Subjects insight={insight} />}
    </>
  );
}

export function Matrix({ rows, max, summary, at, onPick }: { rows: Row[]; max: number; summary?: string; at?: At; onPick?: (at: At) => void }) {
  return (
    <Bleed style={styles.table}>
      <View accessible={!!summary} accessibilityRole="image" accessibilityLabel={summary} style={styles.columns}>
        <View style={styles.name} />
        {columns.map((c) => <Txt key={c} size={14} weight={600} color={C.muted} center maxFontSizeMultiplier={1.2} style={styles.column}>{t(`insight.column.${c}`)}</Txt>)}
      </View>
      <View style={styles.rows}>
        {rows.map((row, i) => (
          <View key={row.id} style={[styles.row, striped(i)]}>
            {/* Dersi her yuvarlak kendi etiketinde söyler. */}
            <Txt accessible={false} accessibilityElementsHidden importantForAccessibility="no" weight={600} leading={1.25} maxFontSizeMultiplier={1.15} style={styles.name}>{row.label}</Txt>
            {columns.map((reason) => {
              const { n } = row.cells[reason];
              const size = circleSize(n, max);
              const inside = n > 3 && size >= 24;
              const on = at?.subject === row.id && at.reason === reason;
              return (
                <Pressable
                  key={reason} accessibilityRole="button" accessibilityState={{ selected: on, disabled: !n }} accessibilityLabel={cellLabel(row, reason)} disabled={!n || !onPick}
                  onPress={() => onPick?.({ subject: row.id, reason })} style={styles.cell}
                >
                  <Pop duration={450} style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: n ? C.red : C.line, boxShadow: on ? `0 0 0 2px ${C.white}, 0 0 0 5px ${C.ink}` : undefined }}>
                    {inside && <Txt size={15} weight={700} color={C.white} maxFontSizeMultiplier={1.2}>{n}</Txt>}
                  </Pop>
                  {n > 0 && !inside && <Txt size={15} weight={700} maxFontSizeMultiplier={1.2} style={on && styles.beside}>{n}</Txt>}
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    </Bleed>
  );
}

function Subjects({ insight }: { insight: Insight }) {
  const names = useMemo(() => new Map(EXAMS.flatMap((exam) => subjectsOf(exam).map((s) => [s.subject.id, subjectLabel({ exam, ...s })] as const))), []);
  return (
    <>
      <Txt size={17} weight={700} accessibilityRole="header" style={styles.heading}>{t('insight.subjects')}</Txt>
      {insight.subjects.map((s) => (
        <View key={s.subjectId} style={styles.subject}>
          <Txt weight={700}>{names.get(s.subjectId)}</Txt>
          <Txt leading={1.45} color={C.muted}>{s.sentence}</Txt>
        </View>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  head: { marginTop: 18 },
  table: { marginTop: 22 },
  columns: { flexDirection: 'row', paddingLeft: 20, paddingRight: 12, paddingBottom: 8 },
  column: { flex: 1 },
  rows: { borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.pinkLine },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 63, paddingLeft: 20, paddingRight: 12 },
  name: { width: 98 },
  cell: { flex: 1, minHeight: 60, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 },
  beside: { marginLeft: 4 },
  hint: { marginTop: 10 },
  detail: { marginTop: 14, gap: 4 },
  button: { marginTop: 14 },
  heading: { marginTop: 26, marginBottom: 2 },
  subject: { gap: 4, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: C.line },
});
