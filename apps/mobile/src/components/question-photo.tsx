import type { Question } from '@telafi/shared';
import { Image } from 'expo-image';
import { useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '@/data/api';
import { putQuestions } from '@/data/notebook';
import { t } from '@/i18n';
import { photoSource } from '@/lib/reading';
import { C, EDGE } from '@/theme';
import { RoundButton } from './buttons';
import { Icon } from './icon';
import { Txt } from './txt';

/** Sorunun fotoğrafı; dokununca büyür. Adresi kısa ömürlü olduğu için açılmazsa bir kez yenilenir, resim telefonda imzasız adresiyle saklanır. */
export function QuestionPhoto({ question, height }: { question: Question; height: number }) {
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const renewed = useRef(false);
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const source = photoSource(question);

  const renew = () => {
    if (renewed.current) return setFailed(true);
    renewed.current = true;
    api.question(question.id).then((q) => putQuestions([q]), () => setFailed(true));
  };
  if (!source || failed) return <View style={[styles.box, { height }]}><Txt size={15} color={C.onPhoto} center>{t('question.photo.missing')}</Txt></View>;
  return (
    <>
      <Pressable accessibilityRole="imagebutton" accessibilityLabel={t('review.photo')} accessibilityHint={t('review.photo.open')} onPress={() => setOpen(true)} style={[styles.box, { height }]}>
        <Image source={source} style={styles.image} contentFit="contain" cachePolicy="disk" onError={renew} transition={120} />
      </Pressable>
      <Modal visible={open} animationType="fade" onRequestClose={() => setOpen(false)} statusBarTranslucent>
        <View style={styles.full}>
          <ScrollView maximumZoomScale={5} minimumZoomScale={1} centerContent contentContainerStyle={styles.zoom}>
            <Image source={source} style={{ width: window.width, height: window.height }} contentFit="contain" cachePolicy="disk" accessibilityLabel={t('review.photo')} />
          </ScrollView>
          <View style={[styles.close, { top: insets.top + 1 }]}><RoundButton label={t('close')} onPress={() => setOpen(false)}><Icon name="close" color={C.onCamera} /></RoundButton></View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: C.photo, borderRadius: 24, alignItems: 'center', justifyContent: 'center', padding: 8, overflow: 'hidden' },
  image: { width: '100%', height: '100%' },
  full: { flex: 1, backgroundColor: C.camera },
  zoom: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
  close: { position: 'absolute', left: EDGE },
});
