import React from 'react'
import { BASLIK, METIN, R } from '../tema'
import type { Son } from '../Video'
import { Zemin } from '../Zemin'
import { ARA, CIK, YAY, deger, giris, soz, useSaniye } from '../zaman'
import { LOGO } from './Cek'
import { sikC } from './Kitapcik'

const AC = 29.6
const VURUS = 30.0
const CAGRI = 32.0

const Satir: React.FC<{ an: number; ust: number; boy: number; renk: string; aile?: string; agirlik?: number; children: React.ReactNode }> = ({ an, ust, boy, renk, aile = BASLIK, agirlik = 700, children }) => {
  const t = useSaniye()
  const g = giris(t, an, 0.5, CIK)
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: ust, textAlign: 'center', fontFamily: aile, fontWeight: agirlik, fontSize: boy, lineHeight: 1.05, letterSpacing: aile === BASLIK ? '-0.025em' : 0, color: renk, opacity: g, translate: `0px ${(1 - g) * 46}px`, whiteSpace: 'nowrap' }}>
      {children}
    </div>
  )
}

export const Kapanis: React.FC<{ son: Son }> = ({ son }) => {
  const t = useSaniye()
  const c = sikC(AC)
  const pil = giris(t, CAGRI, 0.5, YAY)
  const mx = 540
  // Instagram ve TikTok'un alt yazıları 1550'nin altını kapatır: her şey üstünde biter.
  const my = 440
  return (
    <Zemin renk={R.mavi} an={AC} bitis={99} sure={0.42} merkez={{ x: c.x, y: c.y }} ilkR={0} easing={ARA}>
      <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
        {LOGO.map(([a, b], i) => {
          const g = giris(t, VURUS - 0.04 + i * 0.028, 0.44, YAY)
          // Bekleyiş hâlinde kısa bir dalga: uygulamanın yüklenme hareketi gibi.
          const z = [CAGRI + 0.02, 33.1].reduce((v, an) => v + deger(t, [an + i * 0.06, an + i * 0.06 + 0.16, an + i * 0.06 + 0.46], [0, 1, 0], ARA), 0)
          return <circle key={i} cx={mx + a * 156 * g} cy={my + b * 156 * g - 20 * z} r={69 * Math.max(0, g)} fill={i === 4 ? R.sari : '#fff'} />
        })}
      </svg>
      <Satir an={VURUS + 0.02} ust={706} boy={214} renk="#fff">Telafi</Satir>
      <Satir an={soz('son', 24.86) - 0.06} ust={974} boy={104} renk="#fff">Yanlışını çek,</Satir>
      <Satir an={soz('son', 25.92) - 0.06} ust={1088} boy={104} renk={R.sari}>tekrar çöz.</Satir>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 1250, display: 'flex', justifyContent: 'center' }}>
        <div style={{ background: '#fff', color: R.mavi, borderRadius: 80, padding: '34px 62px 36px', fontFamily: METIN, fontWeight: 700, fontSize: 56, lineHeight: 1, scale: String(0.7 + 0.3 * pil), opacity: Math.min(1, pil * 1.5), boxShadow: '0 24px 50px rgba(8,16,70,0.30)', whiteSpace: 'nowrap' }}>
          {son === 'appstore' ? 'iPhone için App Store’da' : 'Çok yakında App Store’da'}
        </div>
      </div>
      <Satir an={CAGRI + 0.2} ust={1418} boy={46} renk="#fff" aile={METIN} agirlik={600}>YKS, LGS, ALES ve KPSS için</Satir>
      <Satir an={CAGRI + 0.35} ust={1484} boy={30} renk="rgba(255,255,255,0.78)" aile={METIN} agirlik={400}>Bağımsız bir uygulamadır. ÖSYM ve MEB ile bağlantısı yoktur.</Satir>
    </Zemin>
  )
}
