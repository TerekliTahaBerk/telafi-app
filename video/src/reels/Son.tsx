import React from 'react'
import { Zemin } from '../Zemin'
import { ARA, CIK, YAY, deger, giris, useSaniye } from '../zaman'
import { BASLIK, Kalem, LOGO, METIN, Nokta, R, Ses, at } from './parca'

export const SON = 4.6
const HARF = 'ABCDE'

/** Ortak kapanış: çizilen cevap satırı toplanır, Telafi'nin T'si olur, yanlış sarıya döner. */
export const Son: React.FC<{ an: number; zemin: string; soru: string; alt?: string; merkez?: { x: number; y: number } }> = ({ an, zemin, soru, alt = 'Soruyu çek, kaydet.\nYarın yeniden sorsun.', merkez }) => {
  const t = useSaniye()
  if (t < an) return null
  const topla = giris(t, an + 1.35, 0.6, ARA)
  const git = giris(t, an + 1.3, 0.22, ARA)
  const gel = (k: number, s = 0.42) => giris(t, an + k, s, CIK)
  const satir = soru.split('\n')
  const pil = giris(t, an + 2.45, 0.45, YAY)
  return (
    <>
      <Zemin renk={zemin} an={an} bitis={an + 60} sure={0.4} merkez={merkez}>
        <div style={at(84, satir.length > 1 ? 330 : 520, { fontFamily: BASLIK, fontWeight: 700, fontSize: Math.min(190, 1560 / Math.max(...satir.map((s) => s.length))), lineHeight: 1.02, letterSpacing: '-0.025em', color: '#fff', whiteSpace: 'nowrap', opacity: gel(0.12) * (1 - git), translate: `0px ${(1 - gel(0.12)) * 50 - git * 40}px` })}>
          {satir.map((s, i) => <div key={i}>{s}</div>)}
        </div>
        {LOGO.map(([a, b], i) => {
          const g = giris(t, an + 0.22 + i * 0.04, 0.4, YAY)
          const x = 159 + i * 176 + (292 + a * 146 - (159 + i * 176)) * topla
          const y = 880 + (490 + b * 146 - 880) * topla - Math.sin(topla * Math.PI) * 60
          const cap = 150 + (124 - 150) * topla
          const sari = i === 4 ? giris(t, an + 1.75, 0.3, CIK) : 0
          return (
            <div key={i} style={at(x - cap / 2, y - cap / 2, { width: cap, height: cap, borderRadius: '50%', background: '#fff', scale: String(g * (1 + (i === 4 ? 0.18 * deger(t, [an + 1.75, an + 1.9, an + 2.2], [0, 1, 0]) : 0))), display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: METIN, fontWeight: 600, fontSize: 64, color: R.lacivert })}>
              <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: R.sari, scale: String(sari) }} />
              <span style={{ opacity: 1 - topla * 2 }}>{HARF[i]}</span>
              {i === 4 && topla < 0.5 ? <div style={{ position: 'absolute', inset: 0, opacity: 1 - topla * 2 }}><Kalem tur="capraz" an={an + 0.55} kalin={18} tasma="-6%" sure={0.32} /></div> : null}
            </div>
          )
        })}
        <div style={at(84, 790, { fontFamily: BASLIK, fontWeight: 700, fontSize: 212, lineHeight: 1, letterSpacing: '-0.03em', color: '#fff', whiteSpace: 'nowrap', opacity: gel(1.6), translate: `0px ${(1 - gel(1.6)) * 60}px` })}>
          Telafi et<Nokta tur="dolu" renk={R.sari} />
        </div>
        <div style={at(84, 1052, { fontFamily: METIN, fontWeight: 600, fontSize: 62, lineHeight: 1.28, color: '#fff', whiteSpace: 'pre', opacity: gel(2.0), translate: `0px ${(1 - gel(2.0)) * 40}px` })}>{alt}</div>
        <div style={at(84, 1278, { background: '#fff', color: R.lacivert, borderRadius: 80, padding: '30px 50px 32px', fontFamily: METIN, fontWeight: 700, fontSize: 52, lineHeight: 1, whiteSpace: 'nowrap', scale: String(0.75 + 0.25 * pil), transformOrigin: '0% 50%', opacity: Math.min(1, pil * 1.6) })}>App Store’da: Telafi</div>
      </Zemin>
      <Ses ad="gecis" an={an - 0.1} sure={0.6} />
      <Ses ad="kalem" an={an + 0.55} sure={0.5} />
      <Ses ad="darbe" an={an + 1.72} ses={0.8} />
      <Ses ad="dogru" an={an + 1.75} />
    </>
  )
}
