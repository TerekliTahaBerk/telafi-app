import React from 'react'
import { AbsoluteFill } from 'remotion'
import { BASLIK, R } from '../tema'
import { Dokunus, Klip, Telefon, type Kamera } from '../Telefon'
import { Yazi } from '../Yazi'
import { Zemin } from '../Zemin'
import { ARA, CIK, DUZ, YAY, deger, giris, soz, useSaniye } from '../zaman'
import { MERKEZ } from './Kanca'

const VURUS = 7.0
// Logonun beş yuvarlağı: üstte üç, altta iki (tasarim/marka/icon.svg ölçüleri).
export const LOGO = [[-1, -1], [0, -1], [1, -1], [0, 0], [0, 1]] as const

export const cekKamera = (t: number): Kamera => {
  const a = [7.9, 8.75, 9.66, 10.45, 12.1]
  return {
    olcek: deger(t, a, [1.5, 1.5, 1.52, 1.98, 2.04], CIK),
    x: 540,
    y: deger(t, a, [2060, 520, 516, 520, 512], CIK),
    egim: deger(t, [7.9, 8.8], [26, 0]),
  }
}

/** 7. saniyedeki vuruşla logo doğar, sonra uygulamanın başlığındaki yerine uçar. */
const Logo: React.FC = () => {
  const t = useSaniye()
  if (t > 8.75) return null
  const k = cekKamera(Math.max(t, 8.6))
  const uc = giris(t, 7.92, 0.72, ARA)
  // Uygulama ekranındaki logonun yeri (nokta): merkez 31.9, 89.4; aralık 8; yarıçap 3.9
  const hedef = { x: k.x + (31.9 - 220) * k.olcek, y: k.y + 89.4 * k.olcek }
  const mx = MERKEZ.x + (hedef.x - MERKEZ.x) * uc
  const my = MERKEZ.y - 90 + (hedef.y - (MERKEZ.y - 90)) * uc - Math.sin(uc * Math.PI) * 120
  const aralik = 196 + (8 * k.olcek - 196) * uc
  const r = 86 + (3.9 * k.olcek - 86) * uc
  const soluk = 1 - giris(t, 8.58, 0.14, DUZ)
  const yaziG = giris(t, VURUS + 0.04, 0.42, CIK)
  const yaziC = giris(t, 7.8, 0.2, ARA)
  return (
    <>
      <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0, opacity: soluk }}>
        {LOGO.map(([a, b], i) => {
          const g = giris(t, VURUS + i * 0.028, 0.42, YAY)
          const x = mx + a * aralik * g
          const y = my + b * aralik * g
          return <circle key={i} cx={x} cy={y} r={Math.max(0, r * (0.4 + 0.6 * g))} fill={i === 4 ? R.sari : '#fff'} />
        })}
      </svg>
      <div
        style={{
          position: 'absolute', left: 0, right: 0, top: 1096, textAlign: 'center', fontFamily: BASLIK, fontWeight: 700, fontSize: 232,
          letterSpacing: '-0.035em', lineHeight: 1, color: '#fff', opacity: yaziG * (1 - yaziC),
          translate: `0px ${(1 - yaziG) * 70 - yaziC * 30}px`,
        }}
      >
        Telafi
      </div>
    </>
  )
}

export const Cek: React.FC = () => {
  const t = useSaniye()
  if (t < VURUS - 0.03 || t > 12.75) return null
  const parla = deger(t, [11.6, 11.64, 12.08], [0, 0.6, 0], DUZ)
  const k = cekKamera(t)
  const tepki = deger(t, [11.6, 11.66, 12.04], [0, 0.035, 0])
  return (
    <Zemin renk={R.mavi} an={VURUS - 0.03} bitis={12.75} sure={0.3} merkez={{ x: MERKEZ.x, y: MERKEZ.y - 90 }} easing={CIK}>
      <AbsoluteFill>
        <Telefon kamera={{ ...k, olcek: k.olcek * (1 - tepki) }}>
          {/* 7.9 ile 12.6 arası tek parça, kesintisiz gerçek kayıt */}
          <Klip dosya="cekim" an={7.85} bitis={12.05} kaynak={2.08} />
          <Klip dosya="oku" an={12.05} bitis={12.75} kaynak={0.14} />
          <Dokunus an={9.72} x={386} y={888} renk="255,255,255" />
        </Telefon>
        <Logo />
        <Yazi
          boy={112} renk="#fff" cikis={9.72}
          satirlar={[
            [{ yazi: 'Yanlış', an: soz('telafi', 6.74) + 0.25 }, { yazi: 'defterini', an: soz('telafi', 7.1) + 0.2 }],
            [{ yazi: 'senin', an: soz('telafi', 7.6) }, { yazi: 'yerine', an: soz('telafi', 7.86) }, { yazi: 'tutar.', an: soz('telafi', 8.18), renk: R.sari }],
          ]}
        />
        <Yazi
          boy={90} renk="#fff" cikis={11.95} ust={236}
          satirlar={[
            [{ yazi: 'Yapamadığın', an: soz('cek', 9.14) }, { yazi: 'sorunun', an: soz('cek', 9.74) }],
            [{ yazi: 'fotoğrafını', an: soz('cek', 10.1) }, { yazi: 'çek.', an: soz('cek', 10.72), renk: R.sari }],
          ]}
        />
        <AbsoluteFill style={{ background: '#fff', opacity: parla }} />
      </AbsoluteFill>
    </Zemin>
  )
}
