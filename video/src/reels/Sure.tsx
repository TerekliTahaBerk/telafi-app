import React from 'react'
import { AbsoluteFill } from 'remotion'
import { ARA, CIK, YAY, deger, giris, useSaniye } from '../zaman'
import { SON, Son } from './Son'
import { Anlatici, Balon, Imza, Kalem, METIN, R, SORU, Sayac, SayacSesi, Serit, Ses, at, sayacBoyu } from './parca'
import { ZEMIN, type SureVeri } from './veri'

const BAS = 1
const NEDEN = 0.95
const COZUM = 3.35
const ADIM = 1.0
const cevapAn = (v: SureVeri) => BAS + v.sure + COZUM + v.cozum.length * ADIM + 0.15
export const sureBoyu = (v: SureVeri) => cevapAn(v) + 1.75 + SON

/** "30 saniyen var": süre akar, tuzak şık çizilir, doğrusu dolar. */
export const Sure: React.FC<{ v: SureVeri }> = ({ v }) => {
  const t = useSaniye()
  const r = ZEMIN[v.zemin]
  const bit = BAS + v.sure
  const cevap = cevapAn(v)
  const kalan = Math.max(1, Math.ceil(bit - t))
  const n = v.siklar.length
  const cap = n === 5 ? 128 : 150
  const adim = n === 5 ? 170 : 290
  const x = (h: string) => 84 + 'ABCDE'.indexOf(h) * adim
  const ust = 514 + sayacBoyu(v.sure) + 34
  const uzun = v.soru.length
  const boy = uzun < 20 ? 124 : uzun < 60 ? 78 : uzun < 92 ? 70 : 62
  const satir = Math.ceil((uzun * boy * 0.455) / 800 + 0.25)
  const serit = Math.min(1138 - ust, Math.max(384, satir * boy * 1.32 + 84))
  const seritUst = ust + (1138 - ust - serit) / 2
  const soruG = 1 - giris(t, bit + NEDEN, 0.18, ARA)
  const nedenG = giris(t, bit + NEDEN + 0.1, 0.35, CIK) * (1 - giris(t, bit + COZUM - 0.15, 0.18, ARA))
  const doldu = giris(t, cevap, 0.35, YAY)
  const metin: React.CSSProperties = at(48, 0, { height: '100%', width: 800, display: 'flex', flexDirection: 'column', justifyContent: 'center', color: R.lacivert })
  return (
    <AbsoluteFill style={{ background: r.zemin, overflow: 'hidden' }}>
      <Anlatici
        boy={108} renk={r.yazi} ust={250}
        duraklar={[
          { an: 0, yazi: v.kanca, nokta: 'halka', noktaRenk: r.nokta },
          { an: BAS + (v.sure > 10 ? v.sure / 2 : 2.2), yazi: v.ipucu, nokta: 'halka', noktaRenk: r.nokta },
          { an: bit - 5, yazi: `Son ${kalan} saniye,\nşıkkını yaz`, nokta: 'halka', noktaRenk: r.nokta },
          { an: bit, yazi: v.tuzakSoru.replace(' dedin', '\ndedin') },
          { an: bit + COZUM - 0.1, yazi: 'Bir daha\nbakalım', nokta: 'halka', noktaRenk: r.nokta },
          { an: cevap, yazi: `Cevap ${v.dogru},\n${v.siklar['ABCDE'.indexOf(v.dogru)].toLocaleLowerCase('tr')}`, nokta: 'dolu', noktaRenk: r.nokta },
        ]}
      />
      <Sayac n={v.sure} bas={BAS} ust={514} renk={r.nokta} son={r.son} />
      <Serit ust={seritUst} boy={serit}>
        <div style={{ ...metin, opacity: soruG, fontFamily: SORU, fontSize: boy, lineHeight: 1.32 }}>{v.soru}</div>
        <div style={{ ...metin, opacity: nedenG, fontFamily: METIN, fontWeight: 600, fontSize: 60, lineHeight: 1.3 }}>{v.neden}</div>
        <div style={{ ...metin, fontFamily: SORU, fontSize: 74, lineHeight: 1.36, whiteSpace: 'nowrap' }}>
          {v.cozum.map((c, i) => {
            const g = giris(t, bit + COZUM + i * ADIM, 0.35, CIK)
            return <div key={i} style={{ opacity: g, translate: `${(1 - g) * 40}px 0px`, fontSize: Math.min(74, 1700 / Math.max(...v.cozum.map((x) => x.length))) }}>{c}</div>
          })}
        </div>
      </Serit>
      {v.siklar.map((s, i) => {
        const h = 'ABCDE'[i]
        const tuzak = h === v.tuzak && t >= bit
        const dogru = h === v.dogru && doldu > 0
        const sonuk = t >= bit && !tuzak && !dogru ? 1 - 0.5 * giris(t, bit, 0.3) : 1
        return (
          <div key={h} style={at(x(h), 1186, { width: cap, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, opacity: sonuk, scale: String(1 + (dogru ? 0.16 * deger(t, [cevap, cevap + 0.12, cevap + 0.5], [0, 1, 0.35]) : 0)) })}>
            <Balon harf={h} cap={cap} renk={r.yazi} dolgu={dogru ? R.sari : tuzak ? (r.yazi === '#fff' ? '#fff' : R.lacivert) : undefined} harfRenk={dogru ? R.lacivert : tuzak ? (r.yazi === '#fff' ? R.lacivert : '#fff') : undefined}>
              {h === v.tuzak ? <Kalem tur="capraz" an={bit + 0.12} kalin={18} tasma="-8%" /> : null}
            </Balon>
            <div style={{ fontFamily: /[a-zıİ]/.test(s) ? METIN : SORU, fontWeight: /[a-zıİ]/.test(s) ? 600 : 400, fontSize: /[a-zıİ]/.test(s) ? 46 : 62, lineHeight: 1, color: r.yazi, whiteSpace: 'nowrap' }}>{s}</div>
          </div>
        )
      })}
      <Imza renk={r.yazi} son={r.nokta} />
      <Son an={cevap + 1.75} zemin={r.kapanis} soru={'Yanlış mı\nyaptın?'} merkez={{ x: x(v.dogru) + cap / 2, y: 1186 + cap / 2 }} />

      <SayacSesi n={v.sure} bas={BAS} son={cevap + 1.75} />
      <Ses ad="kalem" an={0.22} sure={0.5} ses={0.8} />
      <Ses ad="darbe" an={bit} />
      <Ses ad="kalem" an={bit + 0.12} sure={0.5} />
      {v.cozum.map((_, i) => <Ses key={i} ad="nota" an={bit + COZUM + i * ADIM} />)}
      <Ses ad="dogru" an={cevap} />
    </AbsoluteFill>
  )
}
