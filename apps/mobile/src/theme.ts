export const C = {
  ink: '#16204A',
  muted: '#5A648A',
  blue: '#2743D6',
  red: '#D3284A',
  redText: '#B51F3D',
  pink: '#FDF1F3',
  pinkLine: '#EFB6C1',
  line: '#D5DBEA',
  border: '#7C86A8',
  yellow: '#FFE55A',
  white: '#FFFFFF',
  photo: '#DAD7D0',
  shade: 'rgba(16,22,48,0.55)',
} as const;

/** Ekran kenar boşluğu. Pembe bantlar kenardan kenara uzansın diye eksi kenar boşluğu olarak da kullanılır. */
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
