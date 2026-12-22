import { findTopic, hasMath, type Letter, type MathSvg, type Option, type Question } from '@telafi/shared';
import { Image, type ImageSource } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { t } from '@/i18n';
import { TIME } from '@/lib/motion';
import { plain } from '@/lib/plain';
import { C } from '@/theme';
import { Icon } from './icon';
import { Enter, Pop, Spinner, useMotion } from './motion';
import { RichText } from './rich-text';
import { Txt } from './txt';

/** Şıkların yazısı yalnızca hepsi yan yana sığacak kadar kısa ve formülsüzse görünür. */
const SHORT = 6;

/** Harfi boş yuvarlakta duran şık; okununca sırayla dolar. */
function Letters({ letters, options, read }: { letters: readonly Letter[]; options: Option[]; read: boolean }) {
  const motion = useMotion();
  const texts = letters.map((l) => plain(options.find((o) => o.letter === l)?.text ?? ''));
  const short = read && !options.some((o) => hasMath(o.text)) && texts.every((x) => x.length <= SHORT);
  return (
    <View style={styles.letters}>
      {letters.map((l, i) => {
        const full = read && !!texts[i];
        return (
          <View key={l} style={styles.option}>
            <View style={[styles.circle, styles.empty]}>
              <Txt size={12} weight={700} color={C.redText} maxFontSizeMultiplier={1.2}>{l}</Txt>
              <Animated.View style={[styles.circle, styles.full, { opacity: full ? 1 : 0 }, motion && { transitionProperty: 'opacity', transitionDuration: 200, transitionDelay: i * TIME.option }]}>
                <Txt size={12} weight={700} color={C.white} maxFontSizeMultiplier={1.2}>{l}</Txt>
              </Animated.View>
            </View>
            {short && <Txt size={15} maxFontSizeMultiplier={1.2}>{texts[i]}</Txt>}
          </View>
        );
      })}
    </View>
  );
}

/** Kâğıt: metin sunucudan gelene kadar çekilen fotoğraf durur, gelince okunan yazı kalemle çizilir. */
export function Paper({ image, text, math, options, letters, grow, onLines }: {
  image: ImageSource | null; text: string; math: Record<string, MathSvg>; options: Option[]; letters: readonly Letter[]; grow: boolean; onLines: (n: number) => void;
}) {
  return (
    <Enter y={70} rotate={-1.5} fade={false} duration={550} style={styles.paper}>
      <View style={styles.window}>
        {text
          ? <RichText text={text} math={math} size={16.5} leading={1.6} marked grow={grow} onLines={onLines} width={300} />
          : image && <Image source={image} style={styles.photo} contentFit="contain" cachePolicy="disk" accessibilityLabel={t('review.photo')} />}
      </View>
      <Letters letters={letters} options={options} read={options.length > 0} />
    </Enter>
  );
}

type Step = { state: 'done' | 'active' | 'waiting' | 'missing'; label: string; note?: string };
/** `done` sunucudan gelen gerçek ilerlemedir; hiçbir adım zamanla ilerlemez. */
export function stepsOf(done: number, running: boolean, q: Question | undefined, lines: number, last: Letter): Step[] {
  const topic = findTopic(q?.topicId ?? null)?.topic.name;
  const notes = [undefined, lines ? t('read.lines', { n: lines }) : undefined, t('read.options', { letter: last }), topic];
  return ([0, 1, 2, 3] as const).map((i) => {
    if (i === 3 && done > 3 && !topic) return { state: 'missing', label: t('read.step.3.missing'), note: t('read.step.3.choose') };
    if (i < done) return { state: 'done', label: t(`read.step.${i}.done`), note: notes[i] };
    return { state: i === done && running ? 'active' : 'waiting', label: t(`read.step.${i}`) };
  });
}

export function Steps({ steps }: { steps: Step[] }) {
  return (
    <View style={styles.steps}>
      {steps.map((s, i) => (
        <View key={i} accessible accessibilityLabel={[s.label, s.note].filter(Boolean).join(', ')} accessibilityState={{ busy: s.state === 'active' }} style={styles.step}>
          {s.state === 'done' ? <Pop duration={350} style={styles.check}><Icon name="check" size={14} color={C.white} width={3.4} /></Pop> : s.state === 'active' ? <Spinner /> : <View style={[styles.circle, styles.later]} />}
          <Txt size={17} weight={600} color={s.state === 'waiting' ? C.muted : C.ink} style={styles.fill}>{s.label}</Txt>
          {!!s.note && <Txt size={15} color={C.muted} style={styles.note}>{s.note}</Txt>}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  paper: { marginTop: 22, paddingTop: 22, paddingHorizontal: 18, paddingBottom: 20, backgroundColor: C.paper, borderWidth: 1, borderColor: C.paperLine, borderRadius: 4, boxShadow: '0 16px 34px rgba(22,32,74,0.14)' },
  window: { minHeight: 106, maxHeight: 214, overflow: 'hidden' },
  photo: { height: 150 },
  letters: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 6, marginTop: 14 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  circle: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  empty: { borderWidth: 2, borderColor: C.red, backgroundColor: C.white },
  full: { position: 'absolute', left: -2, top: -2, backgroundColor: C.ink },
  steps: { marginTop: 22, borderTopWidth: 1, borderTopColor: C.line },
  step: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 50, borderBottomWidth: 1, borderBottomColor: C.line },
  check: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: C.ink },
  later: { borderWidth: 2, borderColor: C.pinkLine },
  note: { flexShrink: 1, textAlign: 'right' },
});
