type Pair = { light: string; dark: string };
const pair = (light: string, dark: string = light): Pair => ({ light, dark });
const NONE = 'rgba(255,255,255,0)';

/** Uygulamadaki bütün renkler. İki tema arasında yalnızca bunlar değişir; ekranlar renk kodu yazmaz. */
export const PALETTE = {
  /** Zemin. */
  ground: pair('#FFFFFF', '#0B0D13'),
  /** Kart ve karanlıkta üst kenarına vuran ışık. */
  card: pair('#FDF1F3', '#151926'),
  cardEdge: pair(NONE, 'rgba(255,255,255,0.06)'),
  /** Seçili satır, ikincil düğme, pasif düğme. */
  chosen: pair('#E6EBFD', '#232A3D'),
  /** Anahtarlı sekmenin seçili parçası. */
  knob: pair('#FFFFFF', '#363F58'),
  /** Sayfanın üstünde yüzen kart. */
  sheet: pair('#FFFFFF', '#232A3D'),
  sheetEdge: pair('#D5DBEA', 'rgba(255,255,255,0.08)'),
  shadow: pair('rgba(22,32,74,0.16)', 'rgba(0,0,0,0.5)'),
  /** Sayfa kenarda solarak biterken zeminin saydam hâli. */
  groundClear: pair('rgba(255,255,255,0)', 'rgba(11,13,19,0)'),
  /** Yazı kutusu. */
  field: pair('#FFFFFF', '#151926'),
  fieldLine: pair('#7C86A8', '#3A4460'),
  focus: pair('#2743D6', '#7D92FF'),
  focusHalo: pair('#D5DDFB', '#0B0D13'),

  /** Metin, gövde metni, ikincil metin. */
  text: pair('#16204A', '#F5F6FA'),
  body: pair('#3A4570', '#B8BFD1'),
  soft: pair('#5A648A', '#A0A8BE'),
  /** `text` renginde boyanmış yuvarlağın ve hapın üstündeki yazı. */
  onText: pair('#FFFFFF', '#15110A'),

  /** Açık soru: açıkta kırmızı halka, karanlıkta sönük nokta. */
  open: pair('#FFFFFF', '#2C3449'),
  openRing: pair('#D3284A', '#2C3449'),
  /** Günü bekleyen tekrar. */
  next: pair('#FFFFFF', '#56617F'),
  nextRing: pair('#D3284A', '#56617F'),
  /** İşaretlenmemiş şık. */
  letter: pair('#16204A', '#D5DAE8'),
  letterRing: pair('#5A648A', '#2C3449'),
  /** Telafi: açıkta lacivert, karanlıkta yanan ışık. */
  made: pair('#16204A', '#FFD75E'),
  onMade: pair('#FFFFFF', '#15110A'),
  /** Yalnızca karanlıkta görünen ışığın rengi. */
  glow: pair('#FFD566'),
  /** Aynı ışığın çubuk grafiklerdeki hâli. */
  barGlow: pair(NONE, 'rgba(255,205,80,0.45)'),
  /** Deftere az önce düşen soru: karanlıkta çevresinde beyaz halka. */
  fresh: pair('#FFE55A', '#2C3449'),
  freshGap: pair(NONE, '#151926'),
  freshHalo: pair(NONE, '#F5F6FA'),
  /** Kullanılan hak ve sırası gelmemiş yuvarlak. */
  used: pair('#16204A', '#D5DAE8'),
  later: pair('#DCE1EF', '#2C3449'),
  /** Tekrar turunda boş geçilen soru. */
  passed: pair('#9099BA', '#6B7794'),
  /** Seçili yuvarlağın çevresi. */
  halo: pair('rgba(22,32,74,0.12)', 'rgba(245,246,250,0.12)'),

  /** Vurgu: ana düğme, bağlantı, ilerleme. */
  accent: pair('#2743D6', '#4966F5'),
  accentEdge: pair(NONE, 'rgba(255,255,255,0.22)'),
  accentShadow: pair('rgba(39,67,214,0.36)', 'rgba(0,0,0,0.5)'),
  onAccent: pair('#FFFFFF'),
  link: pair('#2743D6', '#AEBBFF'),
  progress: pair('#2743D6', '#7D92FF'),

  /** Yanlış ve geri alınamayan iş. */
  wrong: pair('#D3284A', '#FF8A96'),
  onWrong: pair('#FFFFFF', '#15110A'),
  wrongLine: pair('#D3284A', '#F2546A'),
  danger: pair('#B51F3D', '#CC3350'),
  dangerText: pair('#B51F3D', '#FFB3BD'),
  dangerCard: pair('#FADBE1', '#351C28'),
  dangerBody: pair('#16204A', '#F3D3D9'),

  line: pair('rgba(22,32,74,0.1)', 'rgba(255,255,255,0.07)'),
  /** Yüklenirken yazıların ve yuvarlakların yerini tutan şekil, üstünden geçen dalga. */
  bone: pair('#F6D3DA', '#232A3D'),
  wave: pair('#E88DA0', '#56617F'),
  spin: pair('#D3284A', '#FFD75E'),
  spinTrack: pair('#EFB6C1', '#2C3449'),
  step: pair('#D5DBEA', '#232A3D'),

  /** Çubuk grafikler: en çok görülen neden ve diğerleri, dolmamış pay. */
  bar: pair('#D3284A', '#7D92FF'),
  barRest: pair('#E88DA0', '#56617F'),
  barTrack: pair('#F6D3DA', '#2C3449'),
  /** Haftalar: seçili olan ve diğerleri. */
  added: pair('#B51F3D', '#B8BFD1'),
  fixed: pair('#16204A', '#FFD75E'),
  weekAdded: pair('#D3284A', '#6B7794'),
  weekAddedRest: pair('#EFA6B3', '#39425A'),
  weekMade: pair('#16204A', '#FFD75E'),
  weekMadeRest: pair('#9099BA', '#A98A3A'),
  /** Çalışılan gün, azdan çoğa. */
  day0: pair('#F3DCE1', '#1E2435'),
  day1: pair('#C3CBEF', '#5C4E26'),
  day2: pair('#7388E8', '#B8922F'),
  day3: pair('#2743D6', '#FFD75E'),
  /** Ders ve neden tablosundaki yuvarlaklar. */
  count: pair('#D3284A', '#3E4863'),
  onCount: pair('#FFFFFF', '#D5DAE8'),
  countNone: pair('#E6C3CB', '#232A3D'),
  countHalo: pair('rgba(110,134,255,0.28)'),
  /** Hatırlama çizgisi. */
  curve: pair('#2743D6', '#8FA1FF'),
  curveDot: pair('#2743D6', '#B6C2FF'),
  curveFill: pair('rgba(39,67,214,0.13)', 'rgba(125,146,255,0.14)'),

  /** Fosforlu kalem ve üstündeki yazı. */
  marker: pair('#FFE55A', '#FFD75E'),
  onMarker: pair('#16204A', '#15110A'),
  /** Emin olunamayan yer, koyu zeminde yalnızca ince bir iz. */
  doubt: pair('#FFE55A', 'rgba(255,215,94,0.2)'),
  doubtText: pair('#16204A', '#FFD75E'),
  /** Kâğıt iki temada da kâğıttır: karanlıkta biraz loş. */
  paper: pair('#F7F5F0', '#E9E6DE'),
  paperLine: pair('#E0DCD2', '#CFCBC1'),
  paperRing: pair('#D3284A'),
  paperRingText: pair('#B51F3D'),
  paperOpen: pair('#FFFFFF'),
  paperHead: pair('#16204A'),
  paperShadow: pair('rgba(22,32,74,0.14)', 'rgba(255,235,190,0.12)'),
  ink: pair('#2B2B2B'),
  scrawl: pair('#6E6A61'),
  photo: pair('#DAD7D0', '#6F6C66'),
  onPhoto: pair('#16204A', '#FFFFFF'),
  thumb: pair('#FFFFFF', '#E9E6DE'),

  /** Kamera ve kadraj. */
  camera: pair('#16204A', '#0B0D13'),
  onCamera: pair('#FFFFFF'),
  glass: pair('rgba(22,32,74,0.82)', 'rgba(15,18,27,0.84)'),
  shade: pair('rgba(16,22,48,0.58)', 'rgba(5,7,12,0.7)'),
  shadeDeep: pair('rgba(16,22,48,0.62)', 'rgba(5,7,12,0.72)'),
  ring: pair('#4A5688', '#2C3449'),
  shutter: pair('#FFFFFF'),
  /** Kamera izni yokken boş duran çerçeve. */
  frame: pair('#D3284A', '#56617F'),

  /** Görünüm ekranındaki küçük örnek; bu boyda seçilsin diye karanlığı bir ton açık. */
  sampleCard: pair('#FDF1F3', '#1B2132'),
  sampleOpen: pair('#FFFFFF', '#3A4460'),
  sampleRing: pair('#D3284A', '#3A4460'),

  /** Alt çubuk. */
  navBack: pair('rgba(255,255,255,0.88)', 'rgba(30,36,53,0.86)'),
  navEdge: pair('#D5DBEA', 'rgba(255,255,255,0.06)'),
  navLight: pair(NONE, 'rgba(255,255,255,0.08)'),
  navShadow: pair('rgba(22,32,74,0.16)', 'rgba(0,0,0,0.5)'),
  navChosen: pair('#E6EBFD', '#363F58'),
  navOn: pair('#2743D6', '#F5F6FA'),
  navFill: pair('#C6D0FA', '#6A7596'),

  /** Amblem ve açılış. */
  logo: pair('#16204A', '#F5F6FA'),
  logoLast: pair('#2743D6', '#FFD75E'),
  splash: pair('#2743D6', '#0B0D13'),
  splashText: pair('#FFFFFF', '#F5F6FA'),
  splashLast: pair('#FFE55A', '#FFD75E'),
  /** Kökten Matematik işaretinin yaprağı. */
  splashLeaf: pair('#8FC9A9', '#8FC9A9'),
  /** Plus açılınca kurulan amblem. */
  plus: pair('#2743D6', '#FFD75E'),
  plusLast: pair('#FFE55A', '#FFD75E'),
} satisfies Record<string, Pair>;

export type ColorName = keyof typeof PALETTE;
