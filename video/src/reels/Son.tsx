import React from 'react'
import { Zemin } from '../Zemin'
import { ARA, CIK, YAY, deger, giris, useSaniye } from '../zaman'
import { BASLIK, Kalem, LOGO, METIN, Nokta, R, Ses, Soz, at, uzun } from './parca'

const HARF = 'ABCDE'
export type Kapanis = 'yanlis' | 'kacirdin' | 'takildin' | 'bakmadiysan' | 'edegilsen' | 'netin' | 'tatil' | 'siradaki' | 'acilis'
/** "Telafi et" sözünün kapanış içindeki yeri; soru bitmeden toplanma başlamaz. */
const soyle = (ad: Kapanis) => Math.max(1.45, 0.2 + uzun(`son-${ad}-soru`) + 0.12)
/** Açılış filmi çağrısını kendi söyler, günlük videolar aynı cümleyi. */
const cagriSozu = (ad: Kapanis) => (ad === 'acilis' ? 'son-acilis-cagri' : 'son-cagri')
const cagri = (ad: Kapanis) => soyle(ad) + uzun(`son-${ad}-telafi`) + 0.18
export const sonBoyu = (ad: Kapanis) => cagri(ad) + uzun(cagriSozu(ad)) + 0.7

/** Ortak kapanış: çizilen cevap satırı toplanır, Telafi'nin T'si olur, yanlış sarıya döner. */
export const Son: React.FC<{ an: number; ad: Kapanis; zemin: string; soru: string; merkez?: { x: number; y: number }; metin?: string; dugme?: string; alt?: string[] }> = ({ an, ad, zemin, soru, merkez, metin = 'Soruyu çek,\nyarın yeniden sorsun.', dugme = 'App Store’da: Telafi', alt = [] }) => {
  const t = useSaniye()
  if (t < an) return null
  const s = soyle(ad)
  const c = cagri(ad)
  const topla = giris(t, an + s - 0.25, 0.6, ARA)
  const git = giris(t, an + s - 0.3, 0.22, ARA)
  const gel = (k: number, sure = 0.42) => giris(t, an + k, sure, CIK)
  const satir = soru.split('\n')
  const pil = giris(t, an + c + 0.75, 0.45, YAY)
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
          const sari = i === 4 ? giris(t, an + s + 0.15, 0.3, CIK) : 0
          return (
            <div key={i} style={at(x - cap / 2, y - cap / 2, { width: cap, height: cap, borderRadius: '50%', background: '#fff', scale: String(g * (1 + (i === 4 ? 0.18 * deger(t, [an + s + 0.15, an + s + 0.3, an + s + 0.6], [0, 1, 0]) : 0))), display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: METIN, fontWeight: 600, fontSize: 64, color: R.lacivert })}>
              <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: R.sari, scale: String(sari) }} />
              <span style={{ opacity: 1 - topla * 2 }}>{HARF[i]}</span>
              {i === 4 && topla < 0.5 ? <div style={{ position: 'absolute', inset: 0, opacity: 1 - topla * 2 }}><Kalem tur="capraz" an={an + 0.55} kalin={18} tasma="-6%" sure={0.32} /></div> : null}
            </div>
          )
        })}
        <div style={at(84, 790, { fontFamily: BASLIK, fontWeight: 700, fontSize: 212, lineHeight: 1, letterSpacing: '-0.03em', color: '#fff', whiteSpace: 'nowrap', opacity: gel(s), translate: `0px ${(1 - gel(s)) * 60}px` })}>
          Telafi et<Nokta tur="dolu" renk={R.sari} />
        </div>
        <div style={at(84, 1052, { fontFamily: METIN, fontWeight: 600, fontSize: 62, lineHeight: 1.28, color: '#fff', whiteSpace: 'pre', opacity: gel(c), translate: `0px ${(1 - gel(c)) * 40}px` })}>{metin}</div>
        <div style={at(84, 1278, { background: '#fff', color: R.lacivert, borderRadius: 80, padding: '30px 50px 32px', fontFamily: METIN, fontWeight: 700, fontSize: 52, lineHeight: 1, whiteSpace: 'nowrap', scale: String(0.75 + 0.25 * pil), transformOrigin: '0% 50%', opacity: Math.min(1, pil * 1.6) })}>{dugme}</div>
        {alt.map((s, i) => (
          <div key={s} style={at(84, 1424 + i * 58, { fontFamily: METIN, fontWeight: i ? 400 : 600, fontSize: i ? 32 : 40, lineHeight: 1, color: '#fff', whiteSpace: 'nowrap', opacity: gel(c + 0.95 + i * 0.1) * (i ? 0.8 : 1) })}>{s}</div>
        ))}
      </Zemin>
      <Ses ad="gecis" an={an - 0.1} sure={0.6} />
      <Ses ad="kalem" an={an + 0.55} sure={0.5} ses={0.4} />
      <Ses ad="darbe" an={an + s + 0.12} ses={0.25} />
      <Ses ad="dogru" an={an + s + 0.15} ses={0.3} />
      <Soz ad={`son-${ad}-soru`} an={an + 0.2} />
      <Soz ad={`son-${ad}-telafi`} an={an + s} />
      <Soz ad={cagriSozu(ad)} an={an + c} />
    </>
  )
}
