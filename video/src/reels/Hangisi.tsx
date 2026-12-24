import React from 'react'
import { AbsoluteFill } from 'remotion'
import { CIK, YAY, giris, useSaniye } from '../zaman'
import { Son, sonBoyu, type Kapanis } from './Son'
import { Anlatici, BASLIK, Balon, METIN, R, Serit, Ses, Soz, at, uzun } from './parca'
import { ZEMIN, type HangisiVeri } from './veri'

const KAPANIS: Record<string, Kapanis> = { Bakmadıysan: 'bakmadiysan', 'Şıkkın E değilse': 'edegilsen', 'Netin düştüyse': 'netin', 'Tatil bitmeden': 'tatil' }
/** Her satır iki söz: öğrencinin cümlesi, ardından optiğin cevabı. */
const zaman = (v: HangisiVeri) => {
  let t = 0.1 + uzun(`${v.id}-kanca`) + 0.3
  const satir = v.secenekler.map((_, i) => {
    const an = t
    const cevap = an + uzun(`${v.id}-soz${i}`) + 0.1
    t = cevap + uzun(`${v.id}-cevap${i}`) + 0.22
    return { an, cevap }
  })
  return { satir, bit: t + 0.1, son: t + 0.1 + Math.max(1.5, uzun(`${v.id}-liste`)) + 0.5 }
}
export const hangisiBoyu = (v: HangisiVeri) => zaman(v).son + sonBoyu(KAPANIS[v.son])

/** Deneme akşamı: beş cümle, her birine optik formun cevabı. İzleyen kendi harfini yazar. */
export const Hangisi: React.FC<{ v: HangisiVeri }> = ({ v }) => {
  const t = useSaniye()
  const r = ZEMIN[v.zemin]
  const { satir, bit, son } = zaman(v)
  return (
    <AbsoluteFill style={{ background: r.zemin, overflow: 'hidden' }}>
      <Anlatici
        boy={98} renk={r.yazi} ust={240}
        duraklar={[
          { an: 0, yazi: v.kanca, nokta: 'halka', noktaRenk: R.kirmizi },
          { an: bit, yazi: 'Harfini yaz,\nsaklamak yok', nokta: 'halka', noktaRenk: R.kirmizi },
        ]}
      />
      <Serit ust={516} boy={936} egim={-0.8}>
        {v.secenekler.map(([soz, cevap], i) => {
          const g = giris(t, satir[i].an, 0.3, YAY)
          const c = giris(t, satir[i].cevap, 0.35, CIK)
          return (
            <div key={i} style={at(44, 34 + i * 176, { height: 176, display: 'flex', alignItems: 'center', gap: 34 })}>
              <Balon harf={'ABCDE'[i]} cap={108} renk={R.lacivert} harfRenk={g > 0.4 ? '#fff' : undefined} stil={{ zIndex: 0 }}>
                <div style={{ position: 'absolute', inset: -4, borderRadius: '50%', background: R.lacivert, scale: String(g), zIndex: -1 }} />
              </Balon>
              <div style={{ position: 'relative', height: 60, whiteSpace: 'nowrap', translate: `0px ${-30 * giris(t, satir[i].cevap - 0.12, 0.3, CIK)}px` }}>
                <div style={{ fontFamily: METIN, fontWeight: 600, fontSize: 54, lineHeight: '60px', color: R.lacivert }}>{soz}</div>
                <div style={at(0, 66, { fontFamily: BASLIK, fontWeight: 700, fontSize: 52, lineHeight: '60px', letterSpacing: '-0.02em', color: R.kirmizi, opacity: c, translate: `${(1 - c) * 30}px 0px` })}>{cevap}</div>
              </div>
            </div>
          )
        })}
      </Serit>
      <Son an={son} ad={KAPANIS[v.son]} zemin={r.kapanis} soru={v.son.length > 11 ? v.son.replace(' ', '\n') : v.son} merkez={{ x: 182, y: 1340 }} />

      <Ses ad="yatak" an={0} sure={son} dongu />
      <Soz ad={`${v.id}-kanca`} an={0.1} />
      <Soz ad={`${v.id}-liste`} an={bit} />
      {v.secenekler.map((_, i) => (
        <React.Fragment key={i}>
          <Ses ad="kalem" an={satir[i].an - 0.05} sure={0.45} ses={0.3} />
          <Soz ad={`${v.id}-soz${i}`} an={satir[i].an} />
          <Soz ad={`${v.id}-cevap${i}`} an={satir[i].cevap} />
          <Ses ad="nota" an={satir[i].cevap} ses={0.2} />
        </React.Fragment>
      ))}
      <Ses ad="darbe" an={bit} ses={0.2} />
    </AbsoluteFill>
  )
}
