import { type ColorValue, DynamicColorIOS, Platform } from 'react-native';
import { type ColorName, PALETTE } from './lib/palette';

/** Renkler. iOS'ta her biri iki temanın değerini birlikte taşır; tema değişince ekran yeniden çizilmeden değişir. */
export const C = Object.fromEntries(
  Object.entries(PALETTE).map(([name, c]) => [name, Platform.OS === 'ios' ? DynamicColorIOS(c) : c.light]),
) as Record<ColorName, ColorValue>;

type Layer = { x?: number; y?: number; blur?: number; spread?: number; inset?: boolean };
/** Gölge ve ışık katmanı. */
export const layer = (color: ColorValue, { x = 0, y = 0, blur = 0, spread = 0, inset }: Layer) => ({ offsetX: x, offsetY: y, blurRadius: blur, spreadDistance: spread, color, inset });
export const SHADE = {
  card: [layer(C.cardEdge, { y: 1, inset: true })],
  button: [layer(C.accentEdge, { y: 1, inset: true })],
  sheet: [layer(C.sheetEdge, { spread: 1 }), layer(C.shadow, { y: 14, blur: 34 })],
  paper: [layer(C.paperShadow, { y: 14, blur: 40 })],
};

/** Ekran kenar boşluğu. */
export const EDGE = 20;

export const FONT = {
  400: 'Figtree_400Regular',
  500: 'Figtree_500Medium',
  600: 'Figtree_600SemiBold',
  700: 'Figtree_700Bold',
  head: 'BricolageGrotesque_700Bold',
  question: 'STIXTwoText_400Regular',
  questionBold: 'STIXTwoText_700Bold',
} as const;
export type Weight = 400 | 500 | 600 | 700;
