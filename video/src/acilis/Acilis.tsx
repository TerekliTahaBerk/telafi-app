import React from 'react'
import { Audio } from '@remotion/media'
import { AbsoluteFill, Easing, Img, Sequence, staticFile, useVideoConfig } from 'remotion'
import { Dokunus, EN, Ekran, Klip, Telefon, type Kamera } from '../Telefon'
import { Zemin } from '../Zemin'
import { BASLA, halkalar } from '../halkalar'
import { KitapcikSayfa } from '../reels/DefterDiger'
import { Son, sonBoyu } from '../reels/Son'
import { Anlatici, Balon, GOLGE, Kalem, Serit, Ses, Soz, at, uzun, type Durak } from '../reels/parca'
import { Kesir } from '../sahne/Kanca'
import { Karanlik, SON_NOKTA, karanlikKamera } from '../sahne/Karanlik'
import { KAPAN } from '../sahne/Tekrar'
import { BASLIK, METIN, R, SORU } from '../tema'
import { ARA, CIK, YAY, deger, giris, useSaniye } from '../zaman'
import Z from './zaman.json'

// Açılış filmi: aynı soru üç ay üst üste D işaretlenir, Telafi onu geri getirir, dördüncüde C olur.
// Sahne geçişleri müziğin vuruşlarında (120 tempo), sözlerin yeri zaman.json içinde.
export const ACILIS_BOYU = Z.son + sonBoyu('acilis') + 1
const GUL = '#F6D3DA'
const ITIS = Easing.bezier(0.32, 0.72, 0, 1)
const NEDEN = Z.soyler - 0.15
// Tekrar sahnesinin iki dokunuşu ve C şıkkının telefondaki yeri
const BASTI = Z.gunu + 0.8
const SECTI = Z.dogru - 0.38
const C_YERI = { x: 150, y: 451 }

const SIRA = ['Ekim', 'Kasım', 'Aralık'] as const
/** Bir denemenin cevap satırı: işaretlenen D, üstünde kırmızı kalem. */
const Satir: React.FC<{ ad: string; ust: number; boy: number; cap: number; ara: number; egim: number; sol: number; dolu: number; ciz: number; yazi: number }> = ({ ad, ust, boy, cap, ara, egim, sol, dolu, ciz, yazi }) => {
  const t = useSaniye()
  const d = t >= dolu
  return (
    <Serit ust={ust} boy={boy} egim={egim}>
      <div style={at(44, 0, { height: '100%', display: 'flex', alignItems: 'center', fontFamily: BASLIK, fontWeight: 700, fontSize: yazi, letterSpacing: '-0.02em', color: R.lacivert })}>{ad}</div>
      {[...'ABCDE'].map((h, i) => (
        <div key={h} style={at(sol + i * ara, (boy - cap) / 2)}>
          <Balon harf={h} cap={cap} renk={R.lacivert} dolgu={h === 'D' && d ? R.lacivert : undefined} harfRenk={h === 'D' && d ? '#fff' : undefined} stil={h === 'D' ? { scale: String(1 + 0.14 * deger(t, [dolu, dolu + 0.08, dolu + 0.3], [0, 1, 0])) } : undefined}>
            {h === 'D' ? <Kalem tur="capraz" an={ciz} kalin={cap * 0.15} tasma="-14%" sure={0.26} /> : null}
          </Balon>
        </div>
      ))}
    </Serit>
  )
}

const Sahne: React.FC<{ an: number; bitis: number; children: React.ReactNode }> = ({ an, bitis, children }) => {
  const t = useSaniye()
  return t >= an && t < bitis ? <>{children}</> : null
}

const Baslik: React.FC<{ an: number; bitis: number; boy: number; renk: string; nokta: string; duraklar: Durak[] }> = ({ an, bitis, boy, renk, nokta, duraklar }) => (
  <Sahne an={an} bitis={bitis}>
    <Anlatici boy={boy} renk={renk} ust={250} duraklar={duraklar.map((d) => ({ nokta: 'halka' as const, noktaRenk: nokta, ...d }))} />
  </Sahne>
)

/** 1. Aynı soru, üç deneme, üç D. */
const UcAy: React.FC = () => {
  const t = useSaniye()
  const an = [Z.ekim, Z.kasim, Z.aralik]
  const vurus = an.map((a, i) => a + (i === 2 ? 0.94 : 0.5))
  const sars = vurus.reduce((v, a, i) => v + deger(t, [a, a + 0.05, a + 0.3], [0, i === 2 ? 1 : 0.45, 0]), 0)
  return (
    <AbsoluteFill style={{ background: R.kirmizi, overflow: 'hidden' }}>
      <AbsoluteFill style={{ scale: String(1 + 0.012 * sars), rotate: `${-0.35 * sars}deg` }}>
        <Serit ust={628} boy={322} egim={-1.2}>
          <div style={at(44, 28, { width: 900, fontFamily: SORU, fontSize: 50, lineHeight: 1.34, color: R.lacivert })}>
            <b style={{ position: 'absolute', left: 0 }}>7.</b>
            <div style={{ marginLeft: 62, width: 850 }}>Bir top kumaşın önce <Kesir />’ü, sonra kalanın yarısı satılıyor. Geriye 12 metre kumaş kaldığına göre kumaşın tamamı kaç metredir?</div>
          </div>
        </Serit>
        {SIRA.map((ad, i) => {
          const g = i ? giris(t, an[i] - 0.22, 0.4, CIK) : 1
          return g > 0 ? (
            <div key={ad} style={{ position: 'absolute', inset: 0, translate: `${(1 - g) * 1150}px 0px` }}>
              <Satir ad={ad} ust={984 + i * 186} boy={156} cap={106} ara={138} sol={284} egim={i % 2 ? 0.5 : -1} yazi={62} dolu={i ? an[i] + 0.12 : -1} ciz={vurus[i]} />
            </div>
          ) : null
        })}
      </AbsoluteFill>
      {vurus.map((a, i) => <Ses key={a} ad="kalem" an={a} sure={0.4} ses={i === 2 ? 0.7 : 0.55} />)}
      {an.slice(1).map((a) => <Ses key={a} ad="gecis" an={a - 0.35} sure={0.6} ses={0.5} />)}
      <Ses ad="darbe" an={vurus[2]} ses={0.4} />
    </AbsoluteFill>
  )
}

// Uygulamadaki defterin on iki yuvarlağı: ilki 49. noktada, aralık 28.52, satır 208. noktada, yarıçap 9.
const YUVARLAK = 12
const yuvarlak = (k: number) => ({ x: 49 + k * 28.52, y: 208, r: 9 })
const HIZ = 1.6
const UCUS = 0.5
const ucar = (i: number, y: number) => Z.telafi + 0.1 + 0.85 * deger(y, [600, 1900], [0, 1], (n) => n) + (i % 7) * 0.03
const simKare = (t: number, boy: number) => Math.max(0, Math.min(boy - 1, Math.round((t - Z.yagmur) * HIZ * 60)))
let inisBellek: number[] | null = null
/** Her yuvarlağa ilk halkanın değdiği saniye. */
const inisler = () => {
  if (inisBellek) return inisBellek
  const s = Array<number>(YUVARLAK).fill(99)
  halkalar().forEach((h, i) => {
    if (i) s[i % YUVARLAK] = Math.min(s[i % YUVARLAK], ucar(i, h.yol[simKare(Z.telafi, h.yol.length)].y) + UCUS)
  })
  return (inisBellek = s)
}

const kamera = (t: number): Kamera => ({
  olcek: deger(t, [Z.telafi, Z.telafi + 0.8, Z.tik - 0.15, Z.tik + 0.5, Z.cekti + 0.1, Z.cekti + 0.8, NEDEN, NEDEN + 0.6], [1.7, 1.94, 1.98, 2.06, 2.06, 1.76, 1.76, 1.62], CIK),
  x: 540,
  y: deger(t, [Z.telafi, Z.telafi + 0.7, Z.cekti, Z.cekti + 0.7, NEDEN, NEDEN + 0.6], [2000, 596, 596, 570, 570, 520], CIK),
  egim: deger(t, [Z.telafi, Z.telafi + 0.8], [22, 0]),
})
const kamera2 = (t: number): Kamera => ({
  olcek: deger(t, [Z.gunu, BASTI + 0.2, BASTI + 0.8, Z.dogru + 0.3], [1.62, 1.62, 1.86, 1.94], CIK),
  x: 540,
  y: deger(t, [Z.gunu, Z.gunu + 0.6], [680, 596], CIK),
})

/** 2 ve 3. Dönüp bakılmayan her yanlış açık bir halka; Telafi gelince hepsi defterdeki yerine uçar. */
const Halkalar: React.FC = () => {
  const t = useSaniye()
  if (t < Z.yagmur || t > Z.telafi + 2.2) return null
  const k = kamera(t)
  const sim = BASLA + (t - Z.yagmur) * HIZ
  return (
    <svg width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>
      {halkalar().map((h, i) => {
        if (i === 0 || sim < h.dogus) return null
        const f = ucar(i, h.yol[simKare(Z.telafi, h.yol.length)].y)
        const p = h.yol[simKare(Math.min(t, f), h.yol.length)]
        const g = giris(t, f, UCUS, ARA)
        if (g >= 1) return null
        const d = yuvarlak(i % YUVARLAK)
        const hx = k.x + (d.x - EN / 2) * k.olcek, hy = k.y + d.y * k.olcek
        const x = p.x + (hx - p.x) * g + Math.sin(g * Math.PI) * (p.x < 540 ? -70 : 70)
        const y = p.y + (hy - p.y) * g - Math.sin(g * Math.PI) * 90
        // Başlığın arkasından geçerken soluk kalır, yazı hep okunur.
        const gorunur = g > 0 ? 1 : deger(p.y, [470, 600], [0.12, 1], (v) => v)
        return (
          <g key={i} transform={`translate(${x} ${y}) rotate(${(p.a * (1 - g) * 180) / Math.PI}) scale(${1 + ((d.r * k.olcek) / h.r - 1) * g})`} opacity={gorunur}>
            <circle r={h.r - 6} fill="#fff" stroke={R.kirmizi} strokeWidth={11} />
            <text textAnchor="middle" dy="0.35em" fontFamily={METIN} fontWeight={700} fontSize={h.r * 0.82} fill={R.kirmizi}>{h.no}</text>
          </g>
        )
      })}
    </svg>
  )
}

/** Telefondaki yuvarlaklar, halkası inene kadar kart rengiyle örtülü. */
const Ortu: React.FC = () => {
  const t = useSaniye()
  return (
    <>
      {inisler().map((an, i) => {
        const d = yuvarlak(i)
        const vur = deger(t, [an, an + 0.09, an + 0.4], [0, 1, 0])
        return (
          <React.Fragment key={i}>
            {t < an ? <div style={{ position: 'absolute', left: d.x - 11, top: d.y - 11, width: 22, height: 22, background: 'rgb(250,239,242)' }} /> : null}
            {vur > 0 ? <div style={{ position: 'absolute', left: d.x - 9, top: d.y - 9, width: 18, height: 18, boxSizing: 'border-box', borderRadius: 9, background: i < 7 ? '#131E49' : '#fff', border: i < 7 ? undefined : `2px solid ${R.kirmizi}`, scale: String(1 + 0.45 * vur) }} /> : null}
          </React.Fragment>
        )
      })}
    </>
  )
}

/** 3, 4 ve 5. Tek telefon, kesintisiz: defter, kamera, okuma, "Ne oldu?". Hepsi gerçek ekran kaydı. */
const Uygulama: React.FC = () => {
  const t = useSaniye()
  const it = giris(t, Z.cekti + 0.03, 0.5, ITIS)
  const n = giris(t, NEDEN - 0.1, 0.45, ITIS)
  const kart = giris(t, NEDEN + 0.3, 0.45, YAY)
  const serit = giris(t, NEDEN + 0.1, 0.45, CIK)
  return (
    <Sahne an={Z.telafi - 0.03} bitis={Z.gunu + 0.5}>
      <Zemin renk={R.mavi} an={Z.telafi - 0.03} bitis={Z.gunu + 0.5} sure={0.32} merkez={{ x: 540, y: 1300 }} easing={CIK}>
        <AbsoluteFill style={{ background: '#DDE4FF', translate: `${1080 * (1 - it)}px 0px` }} />
        <Telefon kamera={kamera(t)} koyu>
          <Klip dosya="cekim" an={Z.telafi - 0.03} bitis={Z.tik} kaynak={3.95 - (Z.tik - Z.telafi + 0.03)} />
          <Klip dosya="cekim" an={Z.tik} bitis={Z.cekti} kaynak={3.95} hiz={1.88 / (Z.cekti - Z.tik)} />
          <Klip dosya="oku" an={Z.cekti} bitis={Z.cekti + 0.6} kaynak={0.14} />
          <Klip dosya="oku" an={Z.cekti + 0.6} bitis={NEDEN + 0.6} kaynak={2.1} hiz={1.4} />
          {t < Z.tik ? <Ortu /> : null}
          <Dokunus an={Z.tik} x={386} y={888} renk="255,255,255" />
          {n > 0 ? (
            <div style={{ position: 'absolute', inset: 0, translate: `${EN * (1 - n)}px 0px` }}>
              <Ekran dosya="neden" />
              <div style={{ position: 'absolute', inset: 0, background: '#DDE4FF', opacity: 0.3 * serit }} />
            </div>
          ) : null}
        </Telefon>
        {serit > 0 ? (
          <div style={{ position: 'absolute', inset: 0, translate: `${(1 - serit) * 1150}px 0px` }}>
            <Serit ust={612} boy={238} egim={-1.4}>
              <div style={at(48, 0, { height: '100%', display: 'flex', alignItems: 'center', fontFamily: SORU, fontSize: 92, lineHeight: 1, color: R.lacivert, whiteSpace: 'nowrap' })}>
                sonra<span style={{ position: 'relative', display: 'inline-block', margin: '0 0.46em' }}>kalanın<Kalem tur="halka" an={Z.soyler + 0.42} kalin={13} tasma="-14% -8% -26% -8%" sure={0.5} /></span>yarısı
              </div>
            </Serit>
          </div>
        ) : null}
        {kart > 0 ? (
          <div style={{ position: 'absolute', left: 60, top: 1306 + (1 - kart) * 600, width: 960, height: 249.6, borderRadius: 67, overflow: 'hidden', boxShadow: GOLGE }}>
            <Img src={staticFile('kare/neden-kart.png')} style={{ width: '100%', height: '100%' }} />
          </div>
        ) : null}
        <AbsoluteFill style={{ background: '#fff', opacity: deger(t, [Z.cekti - 0.04, Z.cekti, Z.cekti + 0.38], [0, 0.65, 0]) }} />
      </Zemin>
      <Ses ad="darbe" an={Z.telafi} ses={0.45} />
      {inisler().map((an, i) => (i % 2 ? null : <Ses key={i} ad="nota" an={an} ses={0.16} />))}
      <Ses ad="tik" an={Z.tik} ses={1.2} sure={0.2} />
      <Ses ad="son" an={Z.cekti} sure={0.2} />
      <Ses ad="gecis" an={NEDEN - 0.15} sure={0.6} ses={0.6} />
      <Ses ad="kalem" an={Z.soyler + 0.42} sure={0.5} ses={0.5} />
    </Sahne>
  )
}

/** 6. Günü gelince aynı soru; bu sefer C'ye basılır. */
const Tekrar: React.FC = () => {
  const t = useSaniye()
  return (
    <Zemin renk={GUL} an={Z.gunu} bitis={Z.dogru + 0.5} merkez={{ x: 540, y: 1500 }}>
      <Telefon kamera={kamera2(t)} koyu>
        <Klip dosya="tekrar" an={Z.gunu} bitis={BASTI + 0.85} kaynak={2.5} />
        <Klip dosya="tekrar" an={BASTI + 0.85} bitis={Z.dogru + 0.5} kaynak={8.74 - (SECTI - BASTI - 0.85)} />
        <Dokunus an={BASTI} x={220} y={716} renk="255,255,255" />
        <Dokunus an={SECTI} x={C_YERI.x} y={C_YERI.y} />
      </Telefon>
      <Ses ad="gecis" an={Z.gunu - 0.15} sure={0.6} ses={0.6} />
      <Ses ad="tik" an={BASTI} ses={1.2} sure={0.2} />
      <Ses ad="tik" an={SECTI} ses={1.2} sure={0.2} />
    </Zemin>
  )
}

/** 7. Üç D'nin altına dördüncü satır: C, sarı. */
const BuSefer: React.FC = () => {
  const t = useSaniye()
  const k = kamera2(Z.dogru)
  const g = (i: number) => giris(t, Z.dogru + 0.02 + i * 0.05, 0.4, CIK)
  const yarin = giris(t, Z.dogru + 0.24, 0.45, CIK)
  const oldu = Z.dogru + 0.72
  const dolu = giris(t, oldu, 0.3, YAY)
  const vur = deger(t, [oldu, oldu + 0.12, oldu + 0.5], [0, 1, 0.3])
  const dalga = giris(t, oldu, 0.7, CIK)
  return (
    <Zemin renk={R.mavi} an={Z.dogru} bitis={Z.gece} sure={0.4} merkez={{ x: k.x + (C_YERI.x - EN / 2) * k.olcek, y: k.y + C_YERI.y * k.olcek }}>
      {SIRA.map((ad, i) => (
        <div key={ad} style={{ position: 'absolute', inset: 0, translate: `${(1 - g(i)) * 1150}px 0px` }}>
          <Satir ad={ad} ust={664 + i * 152} boy={130} cap={88} ara={116} sol={330} egim={i % 2 ? 0.4 : -0.8} yazi={52} dolu={-1} ciz={-1} />
        </div>
      ))}
      <div style={at(84, 1152, { width: 1180, height: 262, background: R.lacivert, boxShadow: GOLGE, rotate: '-1.4deg', transformOrigin: '0% 50%', translate: `${(1 - yarin) * 1150}px 0px`, scale: String(1 + 0.02 * vur) })}>
        <div style={at(44, 0, { height: '100%', display: 'flex', alignItems: 'center', fontFamily: BASLIK, fontWeight: 700, fontSize: 74, letterSpacing: '-0.02em', color: '#fff' })}>Yarın</div>
        {[...'ABCDE'].map((h, i) => (
          <div key={h} style={at(250 + i * 140, (262 - 126) / 2)}>
            {h === 'C' ? <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: `8px solid ${R.sari}`, scale: String(1 + 1.1 * dalga), opacity: dalga > 0 ? 0.7 * (1 - dalga) : 0 }} /> : null}
            <Balon harf={h} cap={126} renk="#fff" dolgu={h === 'C' && dolu > 0.4 ? R.sari : undefined} harfRenk={h === 'C' && dolu > 0.4 ? R.lacivert : undefined} stil={h === 'C' ? { scale: String(1 + 0.22 * vur) } : { opacity: 1 - 0.45 * giris(t, oldu, 0.3) }} />
          </div>
        ))}
      </div>
      <Ses ad="gecis" an={Z.dogru - 0.1} sure={0.6} ses={0.6} />
      <Ses ad="dogru" an={oldu} ses={0.5} />
    </Zemin>
  )
}

/** Müzik konuşurken kısılır, vuruşlarda ve son akorda açılır. */
const Muzik: React.FC = () => {
  const { fps } = useVideoConfig()
  const c = Z.son + sonBoyu('acilis') - 0.7
  const sozler = SOZLER.map(([ad, an]) => [an, an + uzun(ad)] as const)
  const ses = (kare: number) => {
    const t = kare / fps
    const kapali = sozler.reduce((v, [a, b]) => Math.max(v, deger(t, [a - 0.1, a, b, b + 0.25], [0, 1, 1, 0], (n) => n)), 0)
    const giriste = t < Z.telafi
    const acik = giriste ? 0.62 : t > c - 0.1 ? 0.42 : 0.3
    const kisik = giriste ? 0.36 : t > Z.son ? 0.075 : 0.11
    return (acik + (kisik - acik) * kapali) * deger(t, [ACILIS_BOYU - 0.5, ACILIS_BOYU - 0.05], [1, 0], (n) => n)
  }
  return <Audio src={staticFile('ses/muzik-acilis.wav')} volume={ses} />
}

const c = Z.son
const SOZLER: [string, number][] = [
  ['acilis-ekim', Z.ekim], ['acilis-kasim', Z.kasim], ['acilis-aralik', Z.aralik], ['acilis-cunku', Z.cunku], ['acilis-tutar', Z.tutar], ['acilis-cek', Z.cek], ['acilis-okur', Z.okur], ['acilis-soyler', Z.soyler],
  ['acilis-sorar', Z.sorar], ['acilis-dogru', Z.dogru + 0.12], ['acilis-gece', Z.gece + 0.15], ['acilis-kitapcik', Z.kitapcik + 0.15],
  // Kapanışın sözlerini `Son` çalar; buradaki yerleri müziğin kısılması için.
  ['son-acilis-soru', c + 0.2], ['son-acilis-telafi', c + 1.45], ['son-acilis-cagri', c + 1.45 + uzun('son-acilis-telafi') + 0.18],
]

export const Acilis: React.FC = () => {
  const { fps } = useVideoConfig()
  const kk = karanlikKamera(Z.kitapcik - Z.gece + KAPAN)
  const kaydir = Math.round((Z.gece - KAPAN) * fps)
  return (
    <AbsoluteFill style={{ background: R.kirmizi }}>
      <Sahne an={0} bitis={Z.yagmur + 0.5}><UcAy /></Sahne>
      <Baslik an={0} bitis={Z.yagmur} boy={150} renk="#fff" nokta="#fff" duraklar={[{ an: 0, yazi: 'Ekimde\nyanlış' }, { an: Z.kasim - 0.05, yazi: 'Kasımda\nyanlış' }, { an: Z.aralik - 0.05, yazi: 'Aralıkta\nyine yanlış' }]} />

      <Zemin renk="#fff" an={Z.yagmur} bitis={Z.telafi + 0.4} merkez={{ x: 820, y: 1420 }} sure={0.34}><></></Zemin>
      <Uygulama />
      <Halkalar />
      <Baslik an={Z.yagmur + 0.2} bitis={Z.telafi} boy={140} renk={R.lacivert} nokta={R.kirmizi} duraklar={[{ an: Z.yagmur + 0.2, yazi: 'Çünkü dönüp\nbakmadın' }]} />
      <Baslik an={Z.telafi} bitis={Z.cek - 0.1} boy={136} renk="#fff" nokta={R.sari} duraklar={[{ an: Z.telafi + 0.05, yazi: 'Yanlışlarını\nTelafi tutar', nokta: 'dolu' }]} />
      <Baslik an={Z.cek - 0.1} bitis={Z.cekti + 0.12} boy={136} renk="#fff" nokta={R.sari} duraklar={[{ an: Z.cek - 0.1, yazi: 'Soruyu\nçek' }]} />
      <Baslik an={Z.cekti + 0.34} bitis={NEDEN} boy={124} renk={R.lacivert} nokta={R.kirmizi} duraklar={[{ an: Z.cekti + 0.34, yazi: 'Okur, konusunu\nbulur' }]} />
      <Baslik an={NEDEN} bitis={Z.gunu + 0.24} boy={108} renk={R.lacivert} nokta={R.kirmizi} duraklar={[{ an: NEDEN, yazi: 'Nerede takıldığını\nsöyler' }]} />
      <Tekrar />
      <Baslik an={Z.gunu + 0.24} bitis={Z.dogru + 0.2} boy={130} renk={R.lacivert} nokta={R.kirmizi} duraklar={[{ an: Z.gunu + 0.24, yazi: 'Günü gelince\nyeniden sorar' }]} />
      <BuSefer />
      <Baslik an={Z.dogru + 0.2} bitis={Z.gece} boy={176} renk="#fff" nokta={R.sari} duraklar={[{ an: Z.dogru + 0.2, yazi: 'Bu sefer\ndoğru', nokta: 'dolu' }]} />

      <Sequence from={kaydir} durationInFrames={Math.round((Z.kitapcik + 0.4) * fps) - kaydir} layout="none"><Karanlik yazi={false} /></Sequence>
      <Baslik an={Z.gece} bitis={Z.kitapcik} boy={134} renk="#fff" nokta={R.isik} duraklar={[{ an: Z.gece + 0.05, yazi: 'Gece de açık', nokta: 'dolu' }]} />
      <Ses ad="nota" an={Z.gece + 1.5} ses={0.3} />

      <Zemin renk={R.kirmizi} an={Z.kitapcik} bitis={Z.son + 0.6} merkez={{ x: kk.x + (SON_NOKTA.x - EN / 2) * kk.olcek, y: kk.y + SON_NOKTA.y * kk.olcek }}>
        <KitapcikSayfa an={Z.kitapcik + 0.05} />
      </Zemin>
      <Baslik an={Z.kitapcik + 0.1} bitis={Z.son + 0.15} boy={112} renk="#fff" nokta="#fff" duraklar={[{ an: Z.kitapcik + 0.12, yazi: 'Kitapçığını yapar,\nkâğıtta çözersin', nokta: 'dolu' }]} />
      <Ses ad="gecis" an={Z.kitapcik - 0.1} sure={0.6} ses={0.6} />
      {[1.55, 2.15, 3.05].map((k) => <Ses key={k} ad="kalem" an={Z.kitapcik + k} sure={0.45} ses={0.4} />)}

      <Son an={Z.son} ad="acilis" zemin={R.mavi} soru={'Yanlış mı\nyaptın?'} merkez={{ x: 511, y: 1193 }} metin={'App Store’dan indir,\nilk yanlışını çek.'} dugme="Ara: telafi yanlış defteri" alt={['iPhone için. YKS, LGS, ALES ve KPSS.', 'Bağımsız bir uygulamadır. ÖSYM ve MEB ile bağlantısı yoktur.']} />
      {SOZLER.slice(0, -3).map(([ad, an]) => <Soz key={ad} ad={ad} an={an} />)}
      <Muzik />
    </AbsoluteFill>
  )
}
