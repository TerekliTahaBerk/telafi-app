import { type Insight, type InsightCharts, REASONS } from '@telafi/shared';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { t } from '@/i18n';
import { phrases } from '@/i18n/phrases';
import { deviceDay } from '@/lib/dates';
import { axisTop, calendar, calendarSummary, WEEKDAYS, weekHead, weekName, weeksSummary } from '@/lib/insight';
import { C } from '@/theme';
import { Marked } from './marked';
import { Grow } from './motion';
import { Txt } from './txt';

const HEIGHT = 140, UNDER = 24;

/** Gidişat: haftaların eklenen ve telafi edilen sorusu, çalışılan günler ve haftanın notu. */
export function Trend({ insight, charts }: { insight: Insight; charts: InsightCharts }) {
  const { weeks } = charts;
  const head = weekHead(weeks);
  return (
    <>
      <Marked head size={26} leading={1.36} style={styles.head}>{t(head.key, { n: head.n })}</Marked>
      <Weeks weeks={weeks} />
      <Days days={charts.days} />
      <Note insight={insight} />
    </>
  );
}

function Weeks({ weeks }: { weeks: InsightCharts['weeks'] }) {
  const [at, setAt] = useState(weeks.length - 1);
  const top = axisTop(Math.max(...weeks.flatMap((w) => [w.added, w.filled])));
  const now = weeks[at] ?? weeks.at(-1)!;
  const bar = (n: number, i: number, color: string) => <Grow axis="y" delay={i * 40} style={[styles.bar, { height: (n / top) * HEIGHT, backgroundColor: color }]} />;
  return (
    <>
      <View accessible accessibilityLiveRegion="polite" accessibilityLabel={t('insight.bar', { week: weekName(at, weeks.length), added: now.added, filled: now.filled })} style={styles.legend}>
        <Name color={C.red} label={t('insight.added')} n={now.added} />
        <Name color={C.ink} label={t('insight.filled')} n={now.filled} />
        <Txt size={15} color={C.muted} style={styles.end}>{weekName(at, weeks.length)}</Txt>
      </View>
      <View style={styles.chart}>
        <View accessible accessibilityRole="image" accessibilityLabel={weeksSummary(weeks)} style={styles.grid}>
          {[0, top / 2, top].map((n) => (
            <View key={n} style={[styles.level, { bottom: (n / top) * HEIGHT }]}><Txt size={13} color={C.muted} maxFontSizeMultiplier={1.2} style={styles.axis}>{n}</Txt></View>
          ))}
        </View>
        <View style={styles.weeks}>
          {weeks.map((w, i) => (
            <Pressable
              key={w.start} accessibilityRole="button" accessibilityState={{ selected: i === at }} accessibilityLabel={t('insight.bar', { week: weekName(i, weeks.length), added: w.added, filled: w.filled })}
              onPress={() => setAt(i)} style={[styles.week, i === at && styles.weekOn]}
            >
              <View style={styles.bars}>{bar(w.added, i, C.red)}{bar(w.filled, i, C.ink)}</View>
              <Txt size={13} weight={600} color={i === at ? C.ink : C.muted} center maxFontSizeMultiplier={1.2} style={styles.weekNo}>{i + 1}</Txt>
            </Pressable>
          ))}
        </View>
      </View>
      <Txt size={13} color={C.muted} style={styles.hint}>{t('insight.weeks.hint')}</Txt>
    </>
  );
}

const Name = ({ color, label, n }: { color: string; label: string; n: number }) => (
  <View style={styles.name}><View style={[styles.key, { backgroundColor: color }]} /><Txt size={15}>{label}</Txt><Txt size={18} weight={700}>{n}</Txt></View>
);

function Days({ days }: { days: InsightCharts['days'] }) {
  const month = calendar(days, deviceDay());
  return (
    <>
      <View style={styles.title}>
        <Txt size={17} weight={700} accessibilityRole="header" style={styles.shrink}>{t('insight.days')}</Txt>
        <View style={styles.scale} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Txt size={14} color={C.muted} maxFontSizeMultiplier={1.4}>{t('insight.days.less')}</Txt>
          {C.days.slice(1).map((c) => <View key={c} style={[styles.scaleDot, { backgroundColor: c }]} />)}
          <Txt size={14} color={C.muted} maxFontSizeMultiplier={1.4}>{t('insight.days.more')}</Txt>
        </View>
      </View>
      <View accessible accessibilityRole="image" accessibilityLabel={calendarSummary(month)} style={styles.month}>
        {WEEKDAYS.map((d) => <View key={d} style={styles.day}><Txt size={13} color={C.muted} maxFontSizeMultiplier={1.2}>{t(`weekday.short.${d}`)}</Txt></View>)}
        {month.cells.map((c) => (
          <View key={c.day} style={styles.day}>
            {c.level === null ? <View style={styles.dot} /> : <View style={[styles.dot, { backgroundColor: C.days[c.level], borderColor: c.level ? C.days[c.level] : C.line }]} />}
          </View>
        ))}
      </View>
    </>
  );
}

/** Cümle modelden, sayılar koddan gelir; model yoksa sayılı şablon gösterilir. */
function Note({ insight }: { insight: Insight }) {
  if (!insight.enough || !insight.charts) return null;
  const { stats } = insight;
  const top = [...REASONS].sort((a, b) => stats.reasons[b] - stats.reasons[a])[0]!;
  return (
    <>
      <Txt size={17} weight={700} accessibilityRole="header" style={styles.note}>{t(insight.weekStart < insight.charts.weeks.at(-1)!.start ? 'insight.note.last' : 'insight.note')}</Txt>
      <Txt leading={1.45} color={C.muted} style={styles.noteBody}>{insight.sentence ?? t(`insight.${top}`, { total: stats.total, part: phrases.part(stats.reasons[top]) })}</Txt>
    </>
  );
}

const styles = StyleSheet.create({
  head: { marginTop: 18 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 18, rowGap: 4, marginTop: 18 },
  name: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  key: { width: 12, height: 12, borderRadius: 6 },
  end: { marginLeft: 'auto' },
  chart: { marginTop: 26, height: HEIGHT + UNDER },
  grid: { position: 'absolute', left: 0, right: 0, top: 0, bottom: UNDER },
  level: { position: 'absolute', left: 0, right: 0, height: 1, backgroundColor: C.line },
  axis: { position: 'absolute', right: 0, bottom: 2 },
  weeks: { position: 'absolute', left: 0, right: 26, top: 0, bottom: 0, flexDirection: 'row' },
  week: { flex: 1, borderRadius: 8, justifyContent: 'flex-end' },
  weekOn: { backgroundColor: C.weekOn },
  bars: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: 2 },
  bar: { width: 13, borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  weekNo: { height: UNDER, lineHeight: UNDER - 2 },
  hint: { marginTop: 2 },
  title: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, marginTop: 18, marginBottom: 10 },
  shrink: { flexShrink: 1 },
  scale: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  scaleDot: { width: 11, height: 11, borderRadius: 6 },
  month: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 7 },
  day: { width: '14.28%', alignItems: 'center' },
  dot: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: 'transparent' },
  note: { marginTop: 24 },
  noteBody: { marginTop: 4 },
});
