import { Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion'

/** Bütün sahneler tek bir saatle çalışır: videonun başından itibaren geçen saniye. */
export const useSaniye = () => {
  const kare = useCurrentFrame()
  const { fps } = useVideoConfig()
  return kare / fps
}

export const CIK = Easing.bezier(0.16, 1, 0.3, 1)
export const GIR = Easing.bezier(0.7, 0, 0.84, 0)
export const ARA = Easing.bezier(0.65, 0, 0.35, 1)
export const YAY = Easing.bezier(0.34, 1.56, 0.64, 1)
export const DUZ = Easing.linear

/** Anahtar kareler arasında değer; uçlarda sabit kalır. */
export const deger = (t: number, anlar: number[], degerler: number[], easing = CIK) =>
  interpolate(t, anlar, degerler, { easing, extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })

/** `an` saniyesinde başlayıp `sure` kadar süren 0 → 1. */
export const giris = (t: number, an: number, sure = 0.4, easing = CIK) => deger(t, [an, an + sure], [0, 1], easing)

// Seslendirmenin (kaynak/ses-b.mp3) cümleleri: [videodaki başlangıç, kayıttaki başlangıç, kayıttaki bitiş]
export const SES = {
  kanca: [0.2, 0.0, 2.5],
  cunku: [3.25, 3.02, 5.27],
  telafi: [6.98, 5.88, 8.62],
  cek: [9.92, 9.09, 10.97],
  oku: [12.15, 11.32, 14.9],
  gunu: [17.0, 15.15, 17.7],
  dolar: [20.2, 17.95, 20.15],
  pdf: [25.75, 20.43, 23.48],
  son: [29.96, 23.9, 26.7],
} as const

/** Kayıttaki kelime anını videodaki ana çevirir. */
export const soz = (cumle: keyof typeof SES, kayittaki: number) => SES[cumle][0] + (kayittaki - SES[cumle][1])
