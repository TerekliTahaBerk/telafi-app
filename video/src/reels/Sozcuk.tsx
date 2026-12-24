import React from 'react'
import { AbsoluteFill } from 'remotion'
import { CIK, YAY, deger, giris, useSaniye } from '../zaman'
import { SON, Son } from './Son'
import { Anlatici, Balon, Imza, Kalem, R, SORU, Serit, Ses, at } from './parca'
import { ZEMIN, type SozcukVeri } from './veri'

const DUSUN = 2.7
const TUR = 3.8
const LISTE = 3
export const sozcukBoyu = (v: SozcukVeri) => v.ciftler.length * TUR + LISTE + SON

/** Beş tur, iki yazım: yanlış çizilir, doğru dolar. Sonda beş doğru yazım birlikte durur. */
export const Sozcuk: React.FC<{ v: SozcukVeri }> = ({ v }) => {
  const t = useSaniye()
  const r = ZEMIN[v.zemin]
  const n = v.ciftler.length
  const bitti = n * TUR
  const tur = Math.min(n - 1, Math.floor(t / TUR))
  const an = tur * TUR
  const [a, b, dogru] = v.ciftler[tur]
  const cevapladi = t >= an + DUSUN
  const gir = tur === 0 ? 1 : giris(t, an, 0.3, CIK)
  return (
    <AbsoluteFill style={{ background: r.zemin, overflow: 'hidden' }}>
      <Anlatici
        boy={122} renk={r.yazi} ust={250}
        duraklar={[
          { an: 0, yazi: v.kanca, nokta: 'halka', noktaRenk: R.kirmizi },
          { an: TUR, yazi: 'Doğrularını\nsay', nokta: 'halka', noktaRenk: R.kirmizi },
          { an: bitti, yazi: 'Kaç doğrun\nvar, yaz', nokta: 'dolu' },
        ]}
      />
      {v.ciftler.map((_, i) => {
        const dolu = deger(t, [i * TUR, i * TUR + DUSUN], [0, 1], (x) => x)
        const vur = deger(t, [i * TUR + DUSUN, i * TUR + DUSUN + 0.1, i * TUR + DUSUN + 0.4], [0, 1, 0])
        return (
          <div key={i} style={at(84 + i * 104, 532, { width: 76, height: 76, boxSizing: 'border-box', borderRadius: '50%', border: `7px solid ${r.yazi}`, scale: String(1 + 0.2 * vur) })}>
            <div style={{ position: 'absolute', inset: -2, borderRadius: '50%', background: r.yazi, scale: String(dolu) }} />
          </div>
        )
      })}
      {t < bitti
        ? [a, b].map((s, i) => {
            const h = 'AB'[i]
            const iyi = h === dogru
            const boy = s.length <= 9 ? 138 : s.length <= 11 ? 116 : 100
            return (
              <Serit key={`${tur}${h}`} ust={690 + i * 300} boy={250} egim={i ? 1 : -1.4}>
                <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', gap: 40, paddingLeft: 44, opacity: gir * (cevapladi && !iyi ? 0.75 : 1), translate: `${(1 - gir) * 120}px 0px` }}>
                  <Balon harf={h} cap={136} renk={R.lacivert} dolgu={cevapladi && iyi ? R.lacivert : undefined} harfRenk={cevapladi && iyi ? '#fff' : undefined} stil={{ scale: String(1 + (iyi ? 0.14 * deger(t, [an + DUSUN, an + DUSUN + 0.12, an + DUSUN + 0.4], [0, 1, 0]) : 0)) }} />
                  <span style={{ position: 'relative', fontFamily: SORU, fontSize: boy, lineHeight: 1.1, color: R.lacivert, whiteSpace: 'nowrap' }}>
                    {s}
                    {iyi ? null : <Kalem tur="cizgi" an={an + DUSUN + 0.05} kalin={16} tasma="8% -4%" sure={0.3} />}
                  </span>
                </div>
              </Serit>
            )
          })
        : (
          <Serit ust={690} boy={690} egim={-1.2}>
            {v.ciftler.map((c, i) => {
              const g = giris(t, bitti + 0.1 + i * 0.09, 0.35, YAY)
              return <div key={i} style={at(56, 30 + i * 125, { fontFamily: SORU, fontSize: 106, lineHeight: 1.2, color: R.lacivert, opacity: Math.min(1, g * 1.5), translate: `${(1 - g) * 60}px 0px`, whiteSpace: 'nowrap' })}>{c[c[2] === 'A' ? 0 : 1]}</div>
            })}
          </Serit>
        )}
      <Imza renk={r.yazi} son={R.mavi} />
      <Son an={bitti + LISTE} zemin={r.kapanis} soru={'Takıldığın\noldu mu?'} merkez={{ x: 538, y: 570 }} />

      <Ses ad="yatak" an={0} sure={bitti + LISTE} dongu />
      {v.ciftler.map((_, i) => (
        <React.Fragment key={i}>
          {[0.9, 1.8].map((k) => <Ses key={k} ad="tik" an={i * TUR + k} sure={0.2} />)}
          <Ses ad="kalem" an={i * TUR + DUSUN + 0.05} sure={0.45} />
          <Ses ad="nota" an={i * TUR + DUSUN} />
        </React.Fragment>
      ))}
      <Ses ad="dogru" an={bitti} />
    </AbsoluteFill>
  )
}
