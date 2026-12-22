import { Image, StyleSheet } from 'react-native';
import { useDark } from '@/data/appearance';
import { C } from '@/theme';

const REACH = 278 / 96;
/** Karanlıkta telafi edilen sorunun çevresine vuran ışık. Yuvarlak başına gölge çizdirmek kaydırmayı yavaşlatacağı için hazır görseldir. */
export function Glow({ size }: { size: number }) {
  if (!useDark()) return null;
  const side = size * REACH;
  return <Image source={require('../../assets/glow.png')} tintColor={C.glow} fadeDuration={0} style={[styles.glow, { left: (size - side) / 2, top: (size - side) / 2, width: side, height: side }]} />;
}

const styles = StyleSheet.create({ glow: { position: 'absolute' } });
