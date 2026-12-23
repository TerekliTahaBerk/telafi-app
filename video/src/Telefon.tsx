import React from 'react'
import { Video } from '@remotion/media'
import { Img, Sequence, staticFile, useVideoConfig } from 'remotion'
import { deger, useSaniye } from './zaman'

export const EN = 440
export const BOY = 956

export type Kamera = { olcek: number; x: number; y: number; egim?: number; donus?: number }

/** Ekranın üst orta noktasını (x, y) tuvaline koyan telefon. İçerik 440×956 nokta ölçüsünde çizilir. */
export const Telefon: React.FC<{ kamera: Kamera; koyu?: boolean; children: React.ReactNode }> = ({
  kamera,
  koyu,
  children,
}) => (
  <div
    style={{
      position: 'absolute',
      left: kamera.x - EN / 2,
      top: kamera.y,
      width: EN,
      height: BOY,
      transformOrigin: '50% 0%',
      transform: `perspective(2600px) scale(${kamera.olcek}) rotateX(${kamera.egim ?? 0}deg) rotateY(${kamera.donus ?? 0}deg)`,
    }}
  >
    <div
      style={{
        position: 'absolute',
        inset: -13,
        borderRadius: 75,
        background: 'linear-gradient(135deg, #5a6078 0%, #262b3f 22%, #171b2b 60%, #454b63 100%)',
        boxShadow: koyu
          ? '0 0 0 0.6px #55608a, 0 40px 90px rgba(0,0,0,0.6)'
          : '0 0 0 0.6px rgba(10,14,34,0.7), 0 44px 80px rgba(12,18,52,0.30), 0 10px 22px rgba(12,18,52,0.18)',
      }}
    />
    <div style={{ position: 'absolute', inset: -10.5, borderRadius: 72.5, background: '#05060b' }} />
    <div style={{ position: 'absolute', inset: 0, borderRadius: 62, overflow: 'hidden', background: koyu ? '#0B0D13' : '#fff' }}>
      {children}
    </div>
  </div>
)

/** Gerçek ekran kaydından bir parça: videonun `an` saniyesinde, kaydın `kaynak` saniyesinden başlar. */
export const Klip: React.FC<{ dosya: string; an: number; bitis: number; kaynak: number; hiz?: number }> = ({
  dosya,
  an,
  bitis,
  kaynak,
  hiz = 1,
}) => {
  const { fps } = useVideoConfig()
  const bas = Math.round(an * fps)
  return (
    <Sequence from={bas} durationInFrames={Math.round(bitis * fps) - bas} layout="none">
      <Video
        muted
        src={staticFile(`kayit/${dosya}.mp4`)}
        trimBefore={Math.round(kaynak * fps)}
        playbackRate={hiz}
        style={{ position: 'absolute', inset: 0, width: EN, height: BOY }}
      />
    </Sequence>
  )
}

export const Ekran: React.FC<{ dosya: string }> = ({ dosya }) => (
  <Img src={staticFile(`kare/${dosya}.png`)} style={{ position: 'absolute', inset: 0, width: EN, height: BOY }} />
)

/** Parmak izi: basmadan hemen önce belirir, `an` saniyesinde basar. */
export const Dokunus: React.FC<{ an: number; x: number; y: number; renk?: string }> = ({ an, x, y, renk = '22,32,74' }) => {
  const t = useSaniye()
  if (t < an - 0.3 || t > an + 0.5) return null
  const bas = deger(t, [an - 0.3, an - 0.05, an + 0.05, an + 0.35], [1.7, 1, 0.82, 1.15])
  const g = deger(t, [an - 0.3, an - 0.1, an + 0.1, an + 0.35], [0, 1, 1, 0])
  const dalga = deger(t, [an, an + 0.5], [0.4, 2.2])
  const dg = deger(t, [an, an + 0.05, an + 0.5], [0, 0.45, 0])
  return (
    <>
      <div style={{ position: 'absolute', left: x - 26, top: y - 26, width: 52, height: 52, borderRadius: 26, border: `2px solid rgba(${renk},1)`, scale: String(dalga), opacity: dg }} />
      <div style={{ position: 'absolute', left: x - 23, top: y - 23, width: 46, height: 46, borderRadius: 23, background: `rgba(${renk},0.28)`, border: '2px solid rgba(255,255,255,0.85)', scale: String(bas), opacity: g }} />
    </>
  )
}
