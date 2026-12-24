import React from 'react'
import { AbsoluteFill } from 'remotion'
import { R } from '../tema'
import { Ekran, Telefon, type Kamera } from '../Telefon'
import { Yazi } from '../Yazi'
import { CIK, deger, giris, useSaniye } from '../zaman'
import { KAPAN } from './Tekrar'

// Uygulamanın karanlık defterindeki yuvarlaklar: [x, y, yarıçap] (nokta). Ekran görüntüsünde hepsi yanık,
// burada önce söndürülüp uygulamadaki sırayla tek tek yakılır.
const UST = Array.from({ length: 12 }, (_, i) => [49 + i * 28.52, 208, 9] as const)
const ALT = [
  [163, 337, 5], [177, 337, 5], [191, 337, 5], [205, 337, 5], [219, 337, 5],
  [163, 384, 5], [177, 384, 5], [191, 384, 5],
  [163, 440.3, 5], [163, 496.7, 5], [163, 543.7, 5], [163, 590.7, 5],
] as const

const ORTU = [[26, 184, 352, 48], [149, 322, 78, 30], [149, 369, 60, 30], [149, 425, 28, 30], [149, 482, 28, 30], [149, 529, 28, 30], [149, 576, 28, 30]] as const

export const YAK_UST = 23.75
export const YAK_ADIM = 0.0833
export const ISIKLAR = [
  ...UST.map(([x, y, r], i) => ({ x, y, r, an: YAK_UST + i * YAK_ADIM })),
  ...ALT.map(([x, y, r], i) => ({ x, y, r, an: YAK_UST + 0.12 + i * YAK_ADIM })),
]
export const SON_NOKTA = { x: 390.8, y: 208, r: 9, an: 25.0 }

export const karanlikKamera = (t: number): Kamera => ({
  olcek: deger(t, [KAPAN, 25.5], [2.05, 2.16], (n) => n),
  x: 540,
  y: 520,
})

/** `yazi` kapalıyken yalnız ekran çizilir; açılış filmi kendi başlığını koyar. */
export const Karanlik: React.FC<{ yazi?: boolean }> = ({ yazi = true }) => {
  const t = useSaniye()
  if (t < KAPAN || t > 25.95) return null
  const k = karanlikKamera(t)
  const parla = giris(t, YAK_UST, 1.2)
  const son = giris(t, SON_NOKTA.an, 0.22, CIK)
  return (
    <AbsoluteFill style={{ background: R.gece }}>
      <div style={{ position: 'absolute', left: -200, top: 480, width: 1480, height: 1000, background: 'radial-gradient(closest-side, rgba(255,215,94,0.17), rgba(255,215,94,0))', opacity: parla }} />
      <Telefon kamera={k} koyu>
        <Ekran dosya="koyu" />
        {/* Ekran görüntüsündeki yanık yuvarlakları kart rengiyle örter; aynı yerde sönük hâlleri durur, tek tek yanarlar. */}
        {ORTU.map(([x, y, w, h], i) => <div key={i} style={{ position: 'absolute', left: x, top: y, width: w, height: h, background: '#151926' }} />)}
        {ISIKLAR.map((n, i) => {
          const g = giris(t, n.an, 0.14)
          const vur = deger(t, [n.an, n.an + 0.08, n.an + 0.34], [0, 1, 0])
          return (
            <div key={i} style={{ position: 'absolute', left: n.x - n.r, top: n.y - n.r, width: n.r * 2, height: n.r * 2, borderRadius: n.r, background: R.sonuk }}>
              <div style={{ position: 'absolute', inset: 0, borderRadius: n.r, background: R.isik, opacity: g, scale: String(1 + 0.3 * vur), boxShadow: `0 0 ${n.r}px rgba(255,215,94,0.55)` }} />
              <div style={{ position: 'absolute', inset: -n.r * 3.4, borderRadius: '50%', background: 'radial-gradient(closest-side, rgba(255,236,170,0.9), rgba(255,215,94,0.3) 45%, rgba(255,215,94,0))', opacity: vur }} />
            </div>
          )
        })}
        <div style={{ position: 'absolute', left: SON_NOKTA.x - 9, top: SON_NOKTA.y - 9, width: 18, height: 18, borderRadius: 9, background: R.isik, opacity: son, scale: String(0.6 + 0.4 * son + deger(t, [25, 25.1, 25.3], [0, 0.35, 0])), boxShadow: '0 0 14px rgba(255,215,94,0.8)' }} />
      </Telefon>
      {yazi ? <Yazi
        boy={118} renk="#F3F5FC" cikis={27}
        satirlar={[
          [{ yazi: 'Gece', an: 23.62 }, { yazi: 'çalışırken', an: 23.8 }],
          [{ yazi: 'karanlık', an: 24.12, renk: R.isik }, { yazi: 'tema.', an: 24.4, renk: R.isik }],
        ]}
      /> : null}
    </AbsoluteFill>
  )
}
