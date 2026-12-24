import React from 'react'
import { AbsoluteFill } from 'remotion'
import { CIK, YAY, deger, giris, useSaniye } from '../zaman'
import { Son, sonBoyu } from './Son'
import { Anlatici, Balon, Imza, Kalem, R, SORU, Serit, Ses, Soz, at, uzun } from './parca'
import { ZEMIN, type SozcukVeri } from './veri'

const DUSUN = 1.9
const CEVAP = 0.95
/** İlk tur seslendirme bitene kadar bekler, ötekiler ikişer saniye. */
const zaman = (v: SozcukVeri) => {
  const dusun = v.ciftler.map((_, i) => (i ? DUSUN : Math.max(DUSUN, 0.1 + uzun(`${v.id}-kanca`) + 0.25)))
  const baslar = dusun.map((_, i) => dusun.slice(0, i).reduce((s, d) => s + d + CEVAP, 0))
  const bitti = dusun.reduce((s, d) => s + d + CEVAP, 0)
  return { dusun, baslar, bitti, son: bitti + 0.15 + Math.max(2, uzun(`${v.id}-liste`)) + 0.6 }
}
export const sozcukBoyu = (v: SozcukVeri) => zaman(v).son + sonBoyu('takildin')

/** Beş tur, iki yazım: yanlış çizilir, doğru dolar. Sonda beş doğru yazım birlikte durur. */
export const Sozcuk: React.FC<{ v: SozcukVeri }> = ({ v }) => {
  const t = useSaniye()
  const r = ZEMIN[v.zemin]
  const n = v.ciftler.length
  const { dusun, baslar, bitti, son } = zaman(v)
  const tur = baslar.reduce((s, b, i) => (t >= b ? i : s), 0)
  const an = baslar[tur]
  const ac = an + dusun[tur]
  const [a, b, dogru] = v.ciftler[tur]
  const cevapladi = t >= ac
  const gir = tur === 0 ? 1 : giris(t, an, 0.3, CIK)
  return (
    <AbsoluteFill style={{ background: r.zemin, overflow: 'hidden' }}>
      <Anlatici
        boy={122} renk={r.yazi} ust={250}
        duraklar={[
          { an: 0, yazi: v.kanca, nokta: 'halka', noktaRenk: R.kirmizi },
          { an: baslar[1], yazi: 'Doğrularını\nsay', nokta: 'halka', noktaRenk: R.kirmizi },
          { an: bitti, yazi: 'Kaç doğrun\nvar, yaz', nokta: 'dolu' },
        ]}
      />
      {v.ciftler.map((_, i) => {
        const dolu = deger(t, [baslar[i], baslar[i] + dusun[i]], [0, 1], (x) => x)
        const vur = deger(t, [baslar[i] + dusun[i], baslar[i] + dusun[i] + 0.1, baslar[i] + dusun[i] + 0.4], [0, 1, 0])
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
                  <Balon harf={h} cap={136} renk={R.lacivert} dolgu={cevapladi && iyi ? R.lacivert : undefined} harfRenk={cevapladi && iyi ? '#fff' : undefined} stil={{ scale: String(1 + (iyi ? 0.14 * deger(t, [ac, ac + 0.12, ac + 0.4], [0, 1, 0]) : 0)) }} />
                  <span style={{ position: 'relative', fontFamily: SORU, fontSize: boy, lineHeight: 1.1, color: R.lacivert, whiteSpace: 'nowrap' }}>
                    {s}
                    {iyi ? null : <Kalem tur="cizgi" an={ac + 0.05} kalin={16} tasma="8% -4%" sure={0.3} />}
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
      <Son an={son} ad="takildin" zemin={r.kapanis} soru={'Takıldığın\noldu mu?'} merkez={{ x: 538, y: 570 }} />

      <Ses ad="yatak" an={0} sure={son} dongu />
      <Soz ad={`${v.id}-kanca`} an={0.1} />
      <Soz ad={`${v.id}-liste`} an={bitti + 0.15} />
      {v.ciftler.map((_, i) => (
        <React.Fragment key={i}>
          {(i ? [0.6, 1.25] : []).map((k) => <Ses key={k} ad="tik" an={baslar[i] + k} sure={0.2} />)}
          <Ses ad="kalem" an={baslar[i] + dusun[i] + 0.05} sure={0.45} ses={0.8} />
          <Ses ad="nota" an={baslar[i] + dusun[i]} ses={0.9} />
        </React.Fragment>
      ))}
      <Ses ad="dogru" an={bitti} ses={0.3} />
    </AbsoluteFill>
  )
}
