import type { InsightCharts, Question } from '@telafi/shared';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { t } from '@/i18n';
import { phrases } from '@/i18n/phrases';
import { memoryLine, memorySummary, MIN_TOPIC, topicRates, topicsHead } from '@/lib/insight';
import { C } from '@/theme';
import { LinkButton } from './buttons';
import { Marked } from './marked';
import { Grow } from './motion';
import { StateView } from './state-view';
import { Txt } from './txt';

/** İlk bakışta gösterilen konu sayısı; kalanı düğmeyle açılır. */
const FIRST = 6;

/** Konular: konu başına telafi oranı ve aradan geçen güne göre doğru oranı. */
export function Topics({ questions, memory }: { questions: Question[]; memory: InsightCharts['memory'] }) {
  const router = useRouter();
  // Uzun sözcük satır ortasında bölünmesin diye ad sütunu yazıyla birlikte genişler.
  const nameWidth = 104 * Math.min(1.4, Math.max(1, useWindowDimensions().fontScale));
  const [all, setAll] = useState(false);
  const r = useMemo(() => topicRates(questions), [questions]);
  const head = topicsHead(r);
  if (!r.rows.length)
    return (
      <>
        <StateView title={r.next ? t('insight.topics.few', { topic: r.next.name, n: r.next.missing }) : t('insight.topics.none', { min: MIN_TOPIC })} body={t('insight.topics.few.body', { min: MIN_TOPIC })} />
        <Memory memory={memory} />
      </>
    );
  const shown = all ? r.rows : r.rows.slice(0, FIRST);
  return (
    <>
      {head && <Marked head size={26} leading={1.36} style={styles.head}>{head}</Marked>}
      <Txt size={17} weight={700} accessibilityRole="header" style={styles.title}>{t('insight.rate')}</Txt>
      {shown.map((k) => (
        <Pressable
          key={k.id} accessibilityRole="button" accessibilityLabel={t('insight.rate.label', { topic: k.name, total: k.total, part: phrases.part(k.filled), rate: k.rate })}
          onPress={() => router.push({ pathname: '/topic/[id]', params: { id: k.id } })} style={({ pressed }) => [styles.row, pressed && styles.pressed]}
        >
          <Txt weight={600} leading={1.2} maxFontSizeMultiplier={1.4} style={{ width: nameWidth }}>{k.name}</Txt>
          <View style={styles.track}>{k.rate > 0 && <Grow axis="x" duration={600} style={[styles.bar, { width: `${k.rate}%` }]} />}</View>
          <Txt weight={600} style={styles.rate}>%{k.rate}</Txt>
        </Pressable>
      ))}
      {r.rows.length > shown.length && <LinkButton label={t('insight.rate.more', { n: r.rows.length - shown.length })} onPress={() => setAll(true)} />}
      {r.few > 0 && <Txt size={13} color={C.muted} style={styles.few}>{t('insight.rate.few', { n: r.few, min: MIN_TOPIC })}</Txt>}
      <Memory memory={memory} />
    </>
  );
}

const TOP = 10, BASE = 120;
const y = (rate: number) => BASE - (rate / 100) * (BASE - TOP);

function Memory({ memory }: { memory: InsightCharts['memory'] }) {
  const [width, setWidth] = useState(0);
  if (!memory) return <Few title={t('insight.memory.title')} body={t('insight.memory.later')} />;
  const line = memoryLine(memory);
  if (line.missing || !line.last) return <Few title={t('insight.memory.title')} body={t('insight.memory.few', { n: line.missing })} />;
  const step = width / line.points.length;
  const dots = line.points.flatMap((p, i) => (p.rate === null ? [] : [{ x: step * (i + 0.5), y: y(p.rate), rate: p.rate }]));
  const path = dots.map((d, i) => `${i ? 'L' : 'M'}${d.x} ${d.y}`).join('');
  return (
    <>
      <Txt size={17} weight={700} accessibilityRole="header" style={styles.memory}>{t('insight.memory', { days: line.last.days, rate: line.last.rate })}</Txt>
      <View accessible accessibilityRole="image" accessibilityLabel={memorySummary(line)} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={styles.chart}>
        {width > 0 && (
          <>
            <Svg width={width} height={BASE + 1} style={StyleSheet.absoluteFill}>
              {[0, 50, 100].map((n) => <Path key={n} d={`M0 ${y(n)}H${width}`} stroke={C.line} strokeWidth={1} />)}
              <Path d={`M${dots[0]!.x} ${BASE}L${path.slice(1)}V${BASE}Z`} fill={C.blue} fillOpacity={0.1} />
              <Path d={path} fill="none" stroke={C.blue} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
            {dots.map((d, i) => (
              <View key={d.x} style={[styles.point, { left: d.x - 40, top: d.y - 31 }]}>
                <Txt size={15} weight={700} center maxFontSizeMultiplier={1.2} style={styles.pointRate}>{i === 0 || i === dots.length - 1 ? `%${d.rate}` : ''}</Txt>
                <View style={styles.dot} />
              </View>
            ))}
            {line.points.map((p, i) => <Txt key={p.days} size={13} color={p.rate === null ? C.faint : C.muted} center maxFontSizeMultiplier={1.2} style={[styles.day, { left: step * i, width: step }]}>{t('insight.memory.day', { days: p.days })}</Txt>)}
          </>
        )}
      </View>
      <Txt size={13} color={C.muted}>{t('insight.memory.hint')}</Txt>
    </>
  );
}

const Few = ({ title, body }: { title: string; body: string }) => (
  <>
    <Txt size={17} weight={700} accessibilityRole="header" style={styles.memory}>{title}</Txt>
    <Txt leading={1.45} color={C.muted}>{body}</Txt>
  </>
);

const styles = StyleSheet.create({
  head: { marginTop: 18 },
  title: { marginTop: 20, marginBottom: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44, paddingVertical: 3 },
  track: { flex: 1, height: 12, borderRadius: 6, backgroundColor: C.rest, overflow: 'hidden' },
  bar: { height: 12, borderRadius: 6, backgroundColor: C.ink },
  rate: { minWidth: 44, textAlign: 'right', fontVariant: ['tabular-nums'] },
  few: { marginTop: 8 },
  memory: { marginTop: 26, marginBottom: 8 },
  chart: { height: 150, marginTop: 14 },
  point: { position: 'absolute', width: 80, alignItems: 'center' },
  pointRate: { height: 24 },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: C.white, backgroundColor: C.blue },
  day: { position: 'absolute', top: 128 },
  pressed: { opacity: 0.7 },
});
