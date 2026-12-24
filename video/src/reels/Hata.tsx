import React from 'react'
import { AbsoluteFill } from 'remotion'
import { CIK, giris, useSaniye } from '../zaman'
import { Son, sonBoyu } from './Son'
import { Anlatici, BASLIK, Balon, GeriSay, Kalem, METIN, R, SANIYE, SORU, SayacSesi, Serit, Ses, Soz, at, uzun } from './parca'
import { ZEMIN, type HataVeri } from './veri'

const zaman = (v: HataVeri) => {
  const bas = 0.1 + uzun(`${v.id}-kanca`) + 0.1
  const bit = bas + SANIYE
  const dogrusu = bit + 0.2 + uzun(`${v.id}-tuzak`) + 0.3
  return { bas, bit, dogrusu, son: dogrusu + Math.max(1.5, uzun(`${v.id}-cevap`)) + 0.6 }
}
export const hataBoyu = (v: HataVeri) => zaman(v).son + sonBoyu('kacirdin')

/** "Bu çözümde bir hata var": izleyen satırın harfini yazar, kalem yerini gösterir. */
export const Hata: React.FC<{ v: HataVeri }> = ({ v }) => {
  const t = useSaniye()
  const r = ZEMIN[v.zemin]
  const { bas, bit, dogrusu, son } = zaman(v)
  const kacta = 'ABCDE'.indexOf(v.yer)
  const ust = 700
  // Hata ilk satırdaysa düzeltme başlık çizgisine binmesin diye satırlar biraz aşağıdan başlar.
  const ilk = kacta ? 156 : 190
  const satirBoyu = kacta ? 156 : 146
  const boy = ilk + 20 + v.satirlar.length * satirBoyu
  const nedenG = giris(t, bit + 1.0, 0.4, CIK)
  return (
    <AbsoluteFill style={{ background: r.zemin, overflow: 'hidden' }}>
      <Anlatici
        boy={118} renk={r.yazi} ust={240}
        duraklar={[
          { an: 0, yazi: v.kanca, nokta: 'halka', noktaRenk: r.son },
          { an: 0.1 + uzun(`${v.id}-kanca`) * 0.58, yazi: '5 saniyede\nbul', nokta: 'halka', noktaRenk: r.son },
          { an: bas + 1.8, yazi: 'Satırın harfini\nyoruma yaz', nokta: 'halka', noktaRenk: r.son },
          { an: bit, yazi: `${v.yer} satırında\nkaçtı`, nokta: 'halka', noktaRenk: r.son },
          { an: dogrusu, yazi: `Doğrusu\n${v.sonuc}`, nokta: 'dolu', noktaRenk: r.son },
        ]}
      />
      <GeriSay bas={bas} ust={526} renk={r.nokta} son={r.son} rakam={r.zemin} />
      <Serit ust={ust} boy={boy} egim={-1}>
        <div style={at(48, 34, { fontFamily: SORU, fontWeight: 700, fontSize: 74, lineHeight: 1.25, color: R.lacivert, whiteSpace: 'nowrap' })}>{v.soru}</div>
        <div style={at(48, 138, { width: 1100, height: 4, background: R.lacivert })} />
        {v.satirlar.map((s, i) => {
          const [once, yanlis, sonra] = s.split(/[[\]]/)
          const sonuk = i > kacta ? 1 - 0.68 * giris(t, bit + 0.5, 0.4) : 1
          return (
            <div key={i} style={at(48, ilk + i * satirBoyu, { height: satirBoyu, display: 'flex', alignItems: 'center', gap: 28, opacity: sonuk })}>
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
      <Son an={son} ad="kacirdin" zemin={r.kapanis} soru={'Sen de mi\nkaçırdın?'} merkez={{ x: 172, y: ust + ilk + kacta * satirBoyu + satirBoyu / 2 }} />

      <SayacSesi bas={bas} son={son} />
      <Soz ad={`${v.id}-kanca`} an={0.1} />
      <Soz ad={`${v.id}-tuzak`} an={bit + 0.2} />
      <Soz ad={`${v.id}-cevap`} an={dogrusu} />
      <Ses ad="darbe" an={bit} ses={0.25} />
      <Ses ad="kalem" an={bit + 0.2} sure={0.6} ses={0.35} />
      <Ses ad="nota" an={bit + 0.95} ses={0.25} />
      <Ses ad="dogru" an={dogrusu} ses={0.3} />
    </AbsoluteFill>
  )
}
