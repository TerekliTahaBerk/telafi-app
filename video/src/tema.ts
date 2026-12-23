import { loadFont } from '@remotion/fonts'
import { staticFile } from 'remotion'

// Uygulamanın kendi renkleri (apps/mobile/src/lib/theme.ts ile aynı).
export const R = {
  mavi: '#2743D6',
  lacivert: '#16204A',
  kirmizi: '#D3284A',
  sari: '#FFE55A',
  isik: '#FFD75E',
  pembe: '#FDF1F3',
  pembeKoyu: '#F8D3DB',
  buz: '#E6EBFD',
  kagit: '#F7F5F0',
  gece: '#0B0D13',
  geceKart: '#171B27',
  sonuk: '#2C3449',
  beyaz: '#FFFFFF',
}

export const BASLIK = 'Bricolage'
export const METIN = 'Figtree'
export const SORU = 'STIX'

const yazi = (family: string, dosya: string, weight: string) =>
  loadFont({ family, weight, url: staticFile(`yazi/${dosya}.ttf`) })

yazi(BASLIK, 'BricolageGrotesque_700Bold', '700')
yazi(METIN, 'Figtree_400Regular', '400')
yazi(METIN, 'Figtree_600SemiBold', '600')
yazi(METIN, 'Figtree_700Bold', '700')
yazi(SORU, 'STIXTwoText_400Regular', '400')
yazi(SORU, 'STIXTwoText_700Bold', '700')
