import React from 'react'
import { AbsoluteFill } from 'remotion'
import { CIK, giris, useSaniye } from '../zaman'
import { SON, Son } from './Son'
import { Anlatici, BASLIK, Balon, Kalem, METIN, R, SORU, Sayac, SayacSesi, Serit, Ses, at, sayacBoyu } from './parca'
import { ZEMIN, type HataVeri } from './veri'

const BAS = 1
export const hataBoyu = (v: HataVeri) => BAS + v.sure + 6 + SON

/** "Bu çözümde bir hata var": izleyen satırın harfini yazar, kalem yerini gösterir. */
export const Hata: React.FC<{ v: HataVeri }> = ({ v }) => {
  const t = useSaniye()
  const r = ZEMIN[v.zemin]
  const bit = BAS + v.sure
  const kacta = 'ABCDE'.indexOf(v.yer)
  const kalan = Math.max(1, Math.ceil(bit - t))
  const ust = 520 + sayacBoyu(v.sure) + 48
  const satirBoyu = v.satirlar.length > 3 ? 144 : 160
  const boy = 176 + v.satirlar.length * satirBoyu
  const nedenG = giris(t, bit + 1.35, 0.4, CIK)
  return (
    <AbsoluteFill style={{ background: r.zemin, overflow: 'hidden' }}>
      <Anlatici
        boy={118} renk={r.yazi} ust={240}
        duraklar={[
          { an: 0, yazi: v.kanca, nokta: 'halka', noktaRenk: r.son },
          { an: BAS + 3.2, yazi: 'Hangi satır,\nharfini yaz', nokta: 'halka', noktaRenk: r.son },
          { an: bit - 5, yazi: `Son ${kalan} saniye,\nharfini yaz`, nokta: 'halka', noktaRenk: r.son },
          { an: bit, yazi: `${v.yer} satırında\nkaçtı`, nokta: 'halka', noktaRenk: r.son },
          { an: bit + 3.7, yazi: `Doğrusu\n${v.sonuc}`, nokta: 'dolu', noktaRenk: r.son },
        ]}
      />
      <Sayac n={v.sure} bas={BAS} ust={520} renk={r.nokta} son={r.son} />
      <Serit ust={ust} boy={boy} egim={-1}>
        <div style={at(48, 34, { fontFamily: SORU, fontWeight: 700, fontSize: 74, lineHeight: 1.25, color: R.lacivert, whiteSpace: 'nowrap' })}>{v.soru}</div>
        <div style={at(48, 138, { width: 1100, height: 4, background: R.lacivert })} />
        {v.satirlar.map((s, i) => {
          const [once, yanlis, sonra] = s.split(/[[\]]/)
          const sonuk = i > kacta ? 1 - 0.68 * giris(t, bit + 0.5, 0.4) : 1
          return (
            <div key={i} style={at(48, 156 + i * satirBoyu, { height: satirBoyu, display: 'flex', alignItems: 'center', gap: 28, opacity: sonuk })}>
              <Balon harf={'ABCDE'[i]} cap={88} renk={R.lacivert} dolgu={i === kacta && t >= bit ? R.lacivert : undefined} harfRenk={i === kacta && t >= bit ? '#fff' : undefined} />
              <div style={{ fontFamily: SORU, fontSize: 74, lineHeight: 1, color: R.lacivert, whiteSpace: 'pre' }}>
                {once}
                {yanlis ? (
                  <span style={{ position: 'relative', display: 'inline-block' }}>
                    {yanlis}
                    <Kalem tur="halka" an={bit + 0.2} kalin={10} tasma="-20px -18px" sure={0.5} />
                    <span style={{ position: 'absolute', left: '50%', bottom: '132%', translate: '-50% 0', fontFamily: BASLIK, fontWeight: 700, fontSize: /[<>]/.test(v.dogru) ? 88 : 54, lineHeight: /[<>]/.test(v.dogru) ? 0.55 : 0.9, whiteSpace: 'nowrap', color: R.kirmizi, opacity: giris(t, bit + 0.95, 0.2), scale: String(0.6 + 0.4 * giris(t, bit + 0.95, 0.3)) }}>{v.dogru}</span>
                  </span>
                ) : null}
                {sonra}
              </div>
            </div>
          )
        })}
      </Serit>
      <div style={at(84, ust + boy + 44, { width: 830, fontFamily: METIN, fontWeight: 600, fontSize: 52, lineHeight: 1.28, color: r.yazi, opacity: nedenG, translate: `0px ${(1 - nedenG) * 36}px` })}>{v.neden}</div>
      <Son an={bit + 6} zemin={r.kapanis} soru={'Sen de mi\nkaçırdın?'} merkez={{ x: 172, y: ust + 156 + kacta * satirBoyu + satirBoyu / 2 }} />

      <SayacSesi n={v.sure} bas={BAS} son={bit + 6} />
      <Ses ad="darbe" an={bit} />
      <Ses ad="kalem" an={bit + 0.2} sure={0.6} />
      <Ses ad="nota" an={bit + 0.95} />
      <Ses ad="dogru" an={bit + 3.7} />
    </AbsoluteFill>
  )
}
