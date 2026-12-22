import { Children, type ReactNode } from 'react';
import { type StyleProp, StyleSheet, View, type ViewStyle } from 'react-native';
import { C, SHADE } from '@/theme';

type Props = { children: ReactNode; style?: StyleProp<ViewStyle> };

export const Card = ({ children, style }: Props) => <View style={[styles.card, style]}>{children}</View>;

/** Satırları ince çizgiyle ayrılan kart. */
export const Rows = ({ children, style }: Props) => (
  <Card style={[styles.rows, style]}>{Children.toArray(children).map((row, i) => <View key={i} style={i > 0 && styles.ruled}>{row}</View>)}</Card>
);

const styles = StyleSheet.create({
  card: { borderRadius: 28, backgroundColor: C.card, boxShadow: SHADE.card },
  rows: { paddingVertical: 4, paddingHorizontal: 20 },
  ruled: { borderTopWidth: 1, borderTopColor: C.line },
});
