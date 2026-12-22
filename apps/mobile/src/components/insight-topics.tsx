import type { InsightCharts, Question } from '@telafi/shared';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Path } from 'react-native-svg';
import { t } from '@/i18n';
import { phrases } from '@/i18n/phrases';
import { memoryLine, memorySummary, MIN_TOPIC, topicRates, topicsHead } from '@/lib/insight';
import { C, layer } from '@/theme';
import { LinkButton } from './buttons';
import { Card } from './card';
import { Drawing } from './icon';
import { Grow } from './motion';
import { StateView } from './state-view';
import { Head, Txt } from './txt';

/** İlk bakışta gösterilen konu sayısı; kalanı düğmeyle açılır. */
const FIRST = 6;

/** Konular: konu başına telafi oranı ve aradan geçen güne göre doğru oranı. */
export function Topics({ questions, memory }: { questions: Question[]; memory: InsightCharts['memory'] }) {
  const router = useRouter();
  // Uzun sözcük satır ortasında bölünmesin diye ad sütunu yazıyla birlikte genişler.
  const nameWidth = 102 * Math.min(1.4, Math.max(1, useWindowDimensions().fontScale));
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
      {head && <Head size={27} leading={1.2} style={styles.head}>{head}</Head>}
      <Card style={styles.rates}>
      <Txt weight={700} accessibilityRole="header" style={styles.title}>{t('insight.rate')}</Txt>
      {shown.map((k) => (
        <Pressable
          key={k.id} accessibilityRole="button" accessibilityLabel={t('insight.rate.label', { topic: k.name, total: k.total, part: phrases.part(k.filled), rate: k.rate })}
          onPress={() => router.push({ pathname: '/topic/[id]', params: { id: k.id } })} style={({ pressed }) => [styles.row, pressed && styles.pressed]}
        >
          <Txt weight={600} leading={1.2} maxFontSizeMultiplier={1.4} style={{ width: nameWidth }}>{k.name}</Txt>
          <View style={styles.track}>{k.rate > 0 && <Grow axis="x" duration={700} style={[styles.bar, { width: `${k.rate}%` }]} />}</View>
          <Txt weight={600} color={C.soft} style={styles.rate}>%{k.rate}</Txt>
        </Pressable>
      ))}
      {r.rows.length > shown.length && <LinkButton label={t('insight.rate.more', { n: r.rows.length - shown.length })} onPress={() => setAll(true)} />}
      {r.few > 0 && <Txt size={13} color={C.soft} style={styles.note}>{t('insight.rate.few', { n: r.few, min: MIN_TOPIC })}</Txt>}
      </Card>
      <Memory memory={memory} />
    </>
  );
}

const TOP = 32, BASE = 120;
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
    <Card style={styles.memory}>
      <Txt weight={700} accessibilityRole="header">{t('insight.memory', { days: line.last.days, rate: line.last.rate })}</Txt>
      <View accessible accessibilityRole="image" accessibilityLabel={memorySummary(line)} onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={styles.chart}>
        {width > 0 && (
          <>
            <Drawing width={width} height={BASE + 1} style={StyleSheet.absoluteFill}>
              <Path d={`M${dots[0]!.x} ${BASE}L${path.slice(1)}V${BASE}Z`} fill={C.curveFill} />
              <Path d={path} fill="none" stroke={C.curve} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />
            </Drawing>
            {dots.map((d, i) => (
              <View key={d.x} style={[styles.point, { left: d.x - 40, top: d.y - 31 }]}>
                <Txt size={15} weight={700} center maxFontSizeMultiplier={1.2} style={styles.pointRate}>{i === 0 || i === dots.length - 1 ? `%${d.rate}` : ''}</Txt>
                <View style={styles.dot} />
              </View>
            ))}
            {line.points.map((p, i) => <Txt key={p.days} size={13} color={C.soft} center maxFontSizeMultiplier={1.2} style={[styles.day, { left: step * i, width: step }]}>{t('insight.memory.day', { days: p.days })}</Txt>)}
          </>
        )}
      </View>
      <Txt size={13} color={C.soft}>{t('insight.memory.hint')}</Txt>
    </Card>
  );
}

const Few = ({ title, body }: { title: string; body: string }) => (
  <Card style={[styles.memory, styles.few]}>
    <Txt weight={700} accessibilityRole="header">{title}</Txt>
    <Txt leading={1.45} color={C.soft}>{body}</Txt>
  </Card>
);

const styles = StyleSheet.create({
  head: { marginTop: 20 },
  rates: { marginTop: 18, paddingTop: 16, paddingHorizontal: 20, paddingBottom: 10 },
  title: { marginBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 37, paddingVertical: 3 },
  track: { flex: 1, height: 10, borderRadius: 5, backgroundColor: C.barTrack },
  bar: { height: 10, borderRadius: 5, backgroundColor: C.made, boxShadow: [layer(C.barGlow, { blur: 12 })] },
  rate: { minWidth: 42, textAlign: 'right', fontVariant: ['tabular-nums'] },
  note: { marginTop: 4, marginBottom: 8 },
  memory: { marginTop: 12, paddingTop: 16, paddingHorizontal: 20, paddingBottom: 18 },
  few: { gap: 4 },
  chart: { height: 150, marginTop: 6 },
  point: { position: 'absolute', width: 80, alignItems: 'center' },
  pointRate: { height: 24 },
  dot: { width: 14, height: 14, borderRadius: 7, borderWidth: 3, borderColor: C.card, backgroundColor: C.curveDot },
  day: { position: 'absolute', top: 128 },
  pressed: { opacity: 0.7 },
});
