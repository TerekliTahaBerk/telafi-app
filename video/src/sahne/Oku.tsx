import React from 'react'
import { AbsoluteFill, Easing, Img, staticFile } from 'remotion'
import { R } from '../tema'
import { EN, Ekran, Klip, Telefon, type Kamera } from '../Telefon'
import { Yazi } from '../Yazi'
import { ARA, CIK, YAY, deger, giris, soz, useSaniye } from '../zaman'
import { cekKamera } from './Cek'

const ITIS = Easing.bezier(0.32, 0.72, 0, 1)
const NEDEN = 14.34

const kamera = (t: number): Kamera => {
  const c = cekKamera(Math.min(t, 12.1))
  return {
    olcek: deger(t, [12.1, 14.3, 14.95, 17.1], [c.olcek, 2.08, 1.62, 1.6], CIK),
    x: 540,
    y: deger(t, [12.1, 14.3, 14.95], [c.y, 512, 500], CIK),
  }
}

/** Uygulamadaki gerçek "Ne oldu?" kartı, ekrandan öne çıkar. */
const NedenKart: React.FC = () => {
  const t = useSaniye()
  const g = giris(t, 14.95, 0.5, YAY)
  if (t < 14.95) return null
  const k = kamera(t)
  const olcek = k.olcek + (2.46 - k.olcek) * g
  const en = 400 * olcek
  const ust0 = k.y + 512.3 * k.olcek
  const fosfor = deger(t, [15.35, 16.0], [0, 1], ARA)
  return (
    <div
      style={{
        position: 'absolute', left: 540 - en / 2, top: ust0 + (1268 - ust0) * g, width: en, height: 104 * olcek, borderRadius: 28 * olcek, overflow: 'hidden',
        boxShadow: `0 ${34 * g}px ${80 * g}px rgba(22,32,74,${0.3 * g}), 0 ${6 * g}px ${16 * g}px rgba(22,32,74,${0.14 * g})`,
      }}
    >
      <Img src={staticFile('kare/neden-kart.png')} style={{ width: '100%', height: '100%' }} />
      <div
        style={{
          position: 'absolute', left: 19 * olcek, top: 43.6 * olcek, width: 273 * olcek * fosfor, height: 20.5 * olcek, background: R.sari,
          mixBlendMode: 'multiply', borderRadius: 4 * olcek,
        }}
      />
    </div>
  )
}

export const Oku: React.FC = () => {
  const t = useSaniye()
  if (t < 12.05 || t > 17.4) return null
  const it = giris(t, 12.08, 0.55, ITIS)
  const itN = giris(t, NEDEN, 0.45, ITIS)
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: R.buz, translate: `${1080 * (1 - it)}px 0px` }} />
      <Telefon kamera={kamera(t)}>
        <Klip dosya="oku" an={12.05} bitis={12.65} kaynak={0.14} />
        <Klip dosya="oku" an={12.65} bitis={14.9} kaynak={2.25} hiz={1.45} />
        {t >= NEDEN ? (
          <div style={{ position: 'absolute', inset: 0, translate: `${EN * (1 - itN)}px 0px`, boxShadow: '0 0 40px rgba(12,18,52,0.25)' }}>
            <Ekran dosya="neden" />
          </div>
        ) : null}
      </Telefon>
      <NedenKart />
      <Yazi
        boy={112} renk={R.lacivert} cikis={14.12}
        satirlar={[
          [{ yazi: 'Metnini', an: soz('oku', 11.38) + 0.1, fosfor: R.sari }, { yazi: 'okur,', an: soz('oku', 11.86) }],
          [{ yazi: 'konusunu', an: soz('oku', 12.46), fosfor: R.sari }, { yazi: 'bulur,', an: soz('oku', 12.96) }],
        ]}
      />
      <Yazi
        boy={110} renk={R.lacivert} cikis={16.78}
        satirlar={[
          [{ yazi: 'nerede', an: soz('oku', 13.48) + 0.08 }],
          [{ yazi: 'takıldığını', an: soz('oku', 13.82), renk: R.kirmizi }, { yazi: 'anlatır.', an: soz('oku', 14.4) }],
        ]}
      />
    </AbsoluteFill>
  )
}
