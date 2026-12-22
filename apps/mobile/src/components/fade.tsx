import { StyleSheet, View } from 'react-native';
import { C } from '@/theme';

const shade = (direction: string) => [{ type: 'linear-gradient' as const, direction, colorStops: [{ color: C.ground }, { color: C.groundClear }] }];

/** Sayfanın kenarına doğru zeminin içinde kaybolan alan. */
export const Fade = ({ edge, size }: { edge: 'top' | 'bottom'; size: number }) => (
  <View pointerEvents="none" style={[styles.fade, { [edge]: 0, height: size, experimental_backgroundImage: shade(edge === 'top' ? 'to bottom' : 'to top') }]} />
);

const styles = StyleSheet.create({ fade: { position: 'absolute', left: 0, right: 0 } });
