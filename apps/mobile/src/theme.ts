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
  shade: 'rgba(16,22,48,0.58)',
  shadeDeep: 'rgba(16,22,48,0.62)',
  /** Kameranın üstündeki düğmeler. */
  glass: 'rgba(22,32,74,0.82)',
  ring: '#4A5688',
  /** Sorunun üstünde durduğu kâğıt. */
  paper: '#F7F5F0',
  paperLine: '#E2DDD0',
  /** Yüklenirken yazıların yerini tutan çubuk. */
  bone: '#E9ECF5',
  off: '#E3E7F2',
  tabOn: '#E6EBFD',
  tabFill: '#C6D0FA',
  /** Yanlış cevabın kartı ve seçili hafta. */
  pinkDeep: '#FBDDE3',
  /** Sırası gelmemiş yuvarlak. */
  faint: '#A9B1CC',
  halo: '#D5DDFB',
  /** Çalışılan gün: azdan çoğa. */
  days: ['#FFFFFF', '#C3CBEF', '#7388E8', '#2743D6'],
  /** Seçili hafta ve telafi edilmemiş pay. */
  weekOn: '#FBE3E8',
  rest: '#F6D5DB',
  blueLine: '#5A72E6',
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
