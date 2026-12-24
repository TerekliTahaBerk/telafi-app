import React from 'react'
import { AbsoluteFill } from 'remotion'
import { ARA, CIK, YAY, deger, giris, useSaniye } from '../zaman'
import { Son, sonBoyu } from './Son'
import { Anlatici, Balon, GeriSay, Imza, Kalem, METIN, R, SANIYE, SORU, SayacSesi, Serit, Ses, Soz, at, uzun } from './parca'
import { ZEMIN, type SureVeri } from './veri'

/** Seslendirme süreyi belirler: kanca biter bitmez beş saniye başlar. */
const zaman = (v: SureVeri) => {
  const bas = 0.1 + uzun(`${v.id}-kanca`) + 0.1
  const bit = bas + SANIYE
  const cevap = bit + 0.15 + uzun(`${v.id}-tuzak`) + 0.3
  const adim = Math.max(0.55, (uzun(`${v.id}-cevap`) - 0.9) / v.cozum.length)
  const son = cevap + Math.max(uzun(`${v.id}-cevap`) + 0.45, 0.35 + v.cozum.length * adim + 0.9)
  return { bas, bit, cevap, adim, son }
}
export const sureBoyu = (v: SureVeri) => zaman(v).son + sonBoyu('yanlis')

/** "5 saniyen var": beş yuvarlak boşalır, tuzak şık çizilir, doğrusu dolar. */
export const Sure: React.FC<{ v: SureVeri }> = ({ v }) => {
  const t = useSaniye()
  const r = ZEMIN[v.zemin]
  const { bas, bit, cevap, adim, son } = zaman(v)
  const n = v.siklar.length
  const cap = n === 5 ? 128 : 150
  const aralik = n === 5 ? 170 : 290
  const x = (h: string) => 84 + 'ABCDE'.indexOf(h) * aralik
  const harf = v.soru.length
  const sozlu = /[a-zıİ]/
  const islem = !sozlu.test(v.soru)
  const boy = islem ? Math.min(190, 1640 / harf) : harf < 45 ? 86 : harf < 68 ? 78 : 70
  const satir = islem ? 1 : Math.ceil((harf * boy * 0.455) / 800 + 0.25)
  const serit = Math.min(424, Math.max(384, satir * boy * 1.32 + 84))
  const seritUst = 722 + (1162 - 722 - serit) / 2
  const soruG = 1 - giris(t, bit + 0.55, 0.18, ARA)
  const nedenG = giris(t, bit + 0.65, 0.35, CIK) * (1 - giris(t, cevap - 0.12, 0.15, ARA))
  const doldu = giris(t, cevap + 0.05, 0.35, YAY)
  const metin: React.CSSProperties = at(48, 0, { height: '100%', width: 800, display: 'flex', flexDirection: 'column', justifyContent: 'center', color: R.lacivert })
  return (
    <AbsoluteFill style={{ background: r.zemin, overflow: 'hidden' }}>
      <Anlatici
        boy={108} renk={r.yazi} ust={250}
        duraklar={[
          { an: 0, yazi: v.kanca, nokta: 'halka', noktaRenk: r.nokta },
          { an: bas + 1.6, yazi: 'Şıkkını\nyoruma yaz', nokta: 'halka', noktaRenk: r.nokta },
          { an: bit, yazi: v.tuzakSoru.replace(' dedin', '\ndedin') },
          { an: cevap, yazi: `Cevap ${v.dogru},\n${v.siklar['ABCDE'.indexOf(v.dogru)].toLocaleLowerCase('tr')}`, nokta: 'dolu', noktaRenk: r.nokta },
        ]}
      />
      <GeriSay bas={bas} ust={526} renk={r.nokta} son={r.son} rakam={r.zemin} />
      <Serit ust={seritUst} boy={serit}>
        <div style={{ ...metin, opacity: soruG, fontFamily: SORU, fontSize: boy, lineHeight: 1.32, whiteSpace: islem ? 'nowrap' : undefined }}>{v.soru}</div>
        <div style={{ ...metin, opacity: nedenG, fontFamily: METIN, fontWeight: 600, fontSize: 60, lineHeight: 1.3 }}>{v.neden}</div>
        <div style={{ ...metin, fontFamily: SORU, lineHeight: 1.36, whiteSpace: 'nowrap', fontSize: Math.min(80, 1700 / Math.max(...v.cozum.map((c) => c.length))) }}>
          {v.cozum.map((c, i) => {
            const g = giris(t, cevap + 0.35 + i * adim, 0.35, CIK)
            return <div key={i} style={{ opacity: g, translate: `${(1 - g) * 40}px 0px` }}>{c}</div>
          })}
        </div>
      </Serit>
      {v.siklar.map((s, i) => {
        const h = 'ABCDE'[i]
        const tuzak = h === v.tuzak && t >= bit
        const dogru = h === v.dogru && doldu > 0
        const sonuk = t >= bit && !tuzak && !dogru ? 1 - 0.5 * giris(t, bit, 0.3) : 1
        return (
          <div key={h} style={at(x(h), 1212, { width: cap, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, opacity: sonuk, scale: String(1 + (dogru ? 0.16 * deger(t, [cevap, cevap + 0.12, cevap + 0.5], [0, 1, 0.35]) : 0)) })}>
            <Balon harf={h} cap={cap} renk={r.yazi} dolgu={dogru ? R.sari : tuzak ? (r.yazi === '#fff' ? '#fff' : R.lacivert) : undefined} harfRenk={dogru ? R.lacivert : tuzak ? (r.yazi === '#fff' ? R.lacivert : '#fff') : undefined}>
              {h === v.tuzak ? <Kalem tur="capraz" an={bit + 0.12} kalin={18} tasma="-8%" /> : null}
            </Balon>
            <div style={{ fontFamily: sozlu.test(s) ? METIN : SORU, fontWeight: sozlu.test(s) ? 600 : 400, fontSize: sozlu.test(s) ? 46 : 62, lineHeight: 1, color: r.yazi, whiteSpace: 'nowrap' }}>{s}</div>
          </div>
        )
      })}
      <Imza renk={r.yazi} son={r.nokta} />
      <Son an={son} ad="yanlis" zemin={r.kapanis} soru={'Yanlış mı\nyaptın?'} merkez={{ x: x(v.dogru) + cap / 2, y: 1212 + cap / 2 }} />

      <SayacSesi bas={bas} son={son} />
      <Soz ad={`${v.id}-kanca`} an={0.1} />
      <Soz ad={`${v.id}-tuzak`} an={bit + 0.15} />
      <Soz ad={`${v.id}-cevap`} an={cevap} />
      <Ses ad="kalem" an={0.22} sure={0.5} ses={0.35} />
      <Ses ad="darbe" an={bit} ses={0.25} />
      <Ses ad="kalem" an={bit + 0.12} sure={0.5} ses={0.35} />
      {v.cozum.map((_, i) => <Ses key={i} ad="nota" an={cevap + 0.35 + i * adim} ses={0.25} />)}
      <Ses ad="dogru" an={cevap} ses={0.3} />
    </AbsoluteFill>
  )
}
