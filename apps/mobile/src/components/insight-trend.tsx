import { type Insight, type InsightCharts, REASONS } from '@telafi/shared';
import { useState } from 'react';
import { type ColorValue, Pressable, StyleSheet, View } from 'react-native';
import { t } from '@/i18n';
import { phrases } from '@/i18n/phrases';
import { deviceDay } from '@/lib/dates';
import { barHeight, calendar, calendarSummary, WEEKDAYS, weekHead, weekName, weeksSummary } from '@/lib/insight';
import { C, layer } from '@/theme';
import { Card } from './card';
import { Glow } from './glow';
import { Grow } from './motion';
import { Head, Txt } from './txt';

const HEIGHT = 146, UNDER = 28;
const DAYS = [C.day0, C.day1, C.day2, C.day3];

/** Gidişat: haftaların eklenen ve telafi edilen sorusu, çalışılan günler ve haftanın notu. */
export function Trend({ insight, charts }: { insight: Insight; charts: InsightCharts }) {
  const { weeks } = charts;
  const head = weekHead(weeks);
  return (
    <>
      <Head size={27} leading={1.2} style={styles.head}>{t(head.key, { n: head.n })}</Head>
      <Weeks weeks={weeks} />
      <Days days={charts.days} />
      <Note insight={insight} />
    </>
  );
}

function Weeks({ weeks }: { weeks: InsightCharts['weeks'] }) {
  const [at, setAt] = useState(weeks.length - 1);
  const most = Math.max(...weeks.flatMap((w) => [w.added, w.filled]));
  const now = weeks[at] ?? weeks.at(-1)!;
  const bar = (n: number, i: number, color: ColorValue, lit = false) => (
    <Grow axis="y" duration={600} delay={i * 40} style={[styles.bar, { height: barHeight(n, most, HEIGHT), backgroundColor: color }, lit && styles.lit]} />
  );
  return (
    <Card style={styles.weeksCard}>
      <View accessible accessibilityLiveRegion="polite" accessibilityLabel={t('insight.bar', { week: weekName(at, weeks.length), added: now.added, filled: now.filled })} style={styles.legend}>
        <Count color={C.fixed} label={t('insight.filled')} n={now.filled} />
        <Count color={C.added} label={t('insight.added')} n={now.added} />
        <Txt size={14} color={C.soft} style={styles.end}>{weekName(at, weeks.length)}</Txt>
      </View>
      <View style={styles.chart}>
        <View accessible accessibilityRole="image" accessibilityLabel={weeksSummary(weeks)} style={StyleSheet.absoluteFill} />
        {weeks.map((w, i) => {
          const on = i === at;
          return (
            <Pressable
              key={w.start} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={t('insight.bar', { week: weekName(i, weeks.length), added: w.added, filled: w.filled })}
              onPress={() => setAt(i)} style={styles.week}
            >
              <View style={styles.bars}>{bar(w.added, i, on ? C.weekAdded : C.weekAddedRest)}{bar(w.filled, i, on ? C.weekMade : C.weekMadeRest, on)}</View>
              <Txt size={13} weight={600} color={on ? C.text : C.soft} center maxFontSizeMultiplier={1.2} style={styles.weekNo}>{i + 1}</Txt>
            </Pressable>
          );
        })}
      </View>
    </Card>
  );
}

const Count = ({ color, label, n }: { color: ColorValue; label: string; n: number }) => (
  <View><Head size={38} leading={1} color={color} accessibilityRole="text">{n}</Head><Txt size={14} color={C.soft}>{label}</Txt></View>
);

function Days({ days }: { days: InsightCharts['days'] }) {
  const month = calendar(days, deviceDay());
  return (
    <Card style={styles.daysCard}>
      <View style={styles.title}>
        <Txt weight={700} accessibilityRole="header" style={styles.shrink}>{t('insight.days')}</Txt>
        <Txt size={14} color={C.soft}>{t('insight.days.count', { total: month.passed, part: phrases.part(month.active) })}</Txt>
      </View>
      <View accessible accessibilityRole="image" accessibilityLabel={calendarSummary(month)} style={styles.month}>
        {WEEKDAYS.map((d) => <View key={d} style={styles.day}><Txt size={13} color={C.soft} maxFontSizeMultiplier={1.2}>{t(`weekday.short.${d}`)}</Txt></View>)}
        {month.cells.map((c) => (
          <View key={c.day} style={styles.day}>
            <View style={styles.dot}>
              {c.level === 3 && <Glow size={DOT} />}
              {c.level !== null && <View style={[styles.dot, { backgroundColor: DAYS[c.level] }]} />}
            </View>
          </View>
        ))}
      </View>
    </Card>
  );
}

/** Cümle modelden, sayılar koddan gelir; model yoksa sayılı şablon gösterilir. */
function Note({ insight }: { insight: Insight }) {
  if (!insight.enough || !insight.charts) return null;
  const { stats } = insight;
  const top = [...REASONS].sort((a, b) => stats.reasons[b] - stats.reasons[a])[0]!;
  return (
    <Card style={styles.note}>
      <Txt weight={700} accessibilityRole="header">{t(insight.weekStart < insight.charts.weeks.at(-1)!.start ? 'insight.note.last' : 'insight.note')}</Txt>
      <Txt leading={1.45} color={C.soft}>{insight.sentence ?? t(`insight.${top}`, { total: stats.total, part: phrases.part(stats.reasons[top]) })}</Txt>
    </Card>
  );
}

const DOT = 20;
const styles = StyleSheet.create({
  head: { marginTop: 20 },
  weeksCard: { marginTop: 18, paddingTop: 18, paddingHorizontal: 20, paddingBottom: 6 },
  legend: { flexDirection: 'row', alignItems: 'flex-end', gap: 26 },
  end: { marginLeft: 'auto' },
  chart: { marginTop: 10, height: HEIGHT + UNDER, flexDirection: 'row', marginHorizontal: -6 },
  week: { flex: 1, justifyContent: 'flex-end' },
  bars: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 3 },
  bar: { width: 11, borderRadius: 5.5 },
  lit: { boxShadow: [layer(C.barGlow, { blur: 16 })] },
  weekNo: { height: UNDER, lineHeight: UNDER },
  daysCard: { marginTop: 12, paddingTop: 16, paddingHorizontal: 12, paddingBottom: 18 },
  title: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, marginHorizontal: 8, marginBottom: 10 },
  shrink: { flexShrink: 1 },
  month: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 8 },
  day: { width: '14.28%', alignItems: 'center' },
  dot: { width: DOT, height: DOT, borderRadius: DOT / 2 },
  note: { marginTop: 12, paddingVertical: 16, paddingHorizontal: 20, gap: 4 },
});
