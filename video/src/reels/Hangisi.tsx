import React from 'react'
import { AbsoluteFill } from 'remotion'
import { CIK, YAY, giris, useSaniye } from '../zaman'
import { SON, Son } from './Son'
import { Anlatici, BASLIK, Balon, METIN, R, Serit, Ses, at } from './parca'
import { ZEMIN, type HangisiVeri } from './veri'

const BAS = 2.4
const TUR = 2.1
const BEKLE = 1.9
export const hangisiBoyu = (v: HangisiVeri) => BAS + v.secenekler.length * TUR + BEKLE + SON

/** Deneme akşamı: beş cümle, her birine optik formun cevabı. İzleyen kendi harfini yazar. */
export const Hangisi: React.FC<{ v: HangisiVeri }> = ({ v }) => {
  const t = useSaniye()
  const r = ZEMIN[v.zemin]
  const n = v.secenekler.length
  const bit = BAS + n * TUR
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
          const an = BAS + i * TUR
          const g = giris(t, an, 0.3, YAY)
          const c = giris(t, an + 0.35, 0.35, CIK)
          return (
            <div key={i} style={at(44, 34 + i * 176, { height: 176, display: 'flex', alignItems: 'center', gap: 34 })}>
              <Balon harf={'ABCDE'[i]} cap={108} renk={R.lacivert} harfRenk={g > 0.4 ? '#fff' : undefined} stil={{ zIndex: 0 }}>
                <div style={{ position: 'absolute', inset: -4, borderRadius: '50%', background: R.lacivert, scale: String(g), zIndex: -1 }} />
              </Balon>
              <div style={{ position: 'relative', height: 60, whiteSpace: 'nowrap', translate: `0px ${-30 * giris(t, an + 0.2, 0.3, CIK)}px` }}>
                <div style={{ fontFamily: METIN, fontWeight: 600, fontSize: 54, lineHeight: '60px', color: R.lacivert }}>{soz}</div>
                <div style={at(0, 66, { fontFamily: BASLIK, fontWeight: 700, fontSize: 52, lineHeight: '60px', letterSpacing: '-0.02em', color: R.kirmizi, opacity: c, translate: `${(1 - c) * 30}px 0px` })}>{cevap}</div>
              </div>
            </div>
          )
        })}
      </Serit>
      <Son an={bit + BEKLE} zemin={r.kapanis} soru={v.son.length > 11 ? v.son.replace(' ', '\n') : v.son} merkez={{ x: 182, y: 1340 }} />

      <Ses ad="yatak" an={0} sure={bit + BEKLE} dongu />
      {v.secenekler.map((_, i) => (
        <React.Fragment key={i}>
          <Ses ad="kalem" an={BAS + i * TUR - 0.05} sure={0.45} />
          <Ses ad="nota" an={BAS + i * TUR + 0.35} ses={0.8} />
        </React.Fragment>
      ))}
      <Ses ad="darbe" an={bit} ses={0.7} />
    </AbsoluteFill>
  )
}
