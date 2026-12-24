import React from 'react'
import { Audio } from '@remotion/media'
import { Sequence, staticFile, useVideoConfig } from 'remotion'
import { BASLIK, METIN, R, SORU } from '../tema'
import { ARA, CIK, YAY, deger, giris, useSaniye } from '../zaman'
import SOZ from './soz.json'

export const at = (left: number, top: number, more: React.CSSProperties = {}): React.CSSProperties => ({ position: 'absolute', left, top, ...more })

/** Kısa ses. `an` videonun saniyesi. */
export const Ses: React.FC<{ ad: string; an: number; ses?: number; sure?: number; dongu?: boolean }> = ({ ad, an, ses = 1, sure = 1.6, dongu }) => {
  const { fps } = useVideoConfig()
  return (
    <Sequence from={Math.max(0, Math.round(an * fps))} durationInFrames={Math.round(sure * fps)} layout="none">
      <Audio src={staticFile(`ses/efekt/${ad}.wav`)} volume={ses} loop={dongu} />
    </Sequence>
  )
}

const sozler = SOZ as Record<string, number>
/** Seslendirme parçasının süresi, saniye. Sahnelerin zamanı buradan hesaplanır (`seslendir.py` yazar). */
export const uzun = (ad: string) => {
  if (!(ad in sozler)) throw new Error(`seslendirme yok: ${ad}`)
  return sozler[ad]
}
/** Seslendirme parçası: `public/ses/soz/<ad>.wav`. Üstüne gelen efektler konuşmadan en az 5 dB kısık çalınır. */
export const Soz: React.FC<{ ad: string; an: number }> = ({ ad, an }) => {
  const { fps } = useVideoConfig()
  return (
    <Sequence from={Math.round(an * fps)} durationInFrames={Math.ceil(uzun(ad) * fps) + 2} layout="none">
      <Audio src={staticFile(`ses/soz/${ad}.wav`)} />
    </Sequence>
  )
}

type P = [number, number]
// Her çizgi: başlangıç noktası ve ardından üçer noktalı eğriler; kutunun yüzdesiyle.
const YOL: Record<'capraz' | 'halka' | 'cizgi', P[][]> = {
  capraz: [[[4, 8], [30, 30], [62, 64], [95, 90]], [[93, 3], [66, 30], [36, 62], [5, 95]]],
  halka: [[[3, 66], [-5, 20], [42, -4], [80, 10], [112, 26], [103, 92], [54, 100], [14, 106], [-7, 78], [0, 46], [5, 16], [30, -2], [60, -4]]],
  cizgi: [[[0, 78], [30, 62], [70, 38], [100, 20]]],
}
const ara = (a: P, b: P, k: number): P => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]
/** Eğrinin ilk `g` kadarı (0 → 1); son parça tam yerinden bölünür. */
const yarim = (n: P[], g: number) => {
  const say = (n.length - 1) / 3
  let d = `M${n[0]}`
  for (let i = 0; i < say; i++) {
    const k = Math.min(1, g * say - i)
    if (k <= 0) break
    const [a, b, c, e] = n.slice(i * 3, i * 3 + 4)
    const ab = ara(a, b, k), bc = ara(b, c, k), ce = ara(c, e, k), x = ara(ab, bc, k), y = ara(bc, ce, k)
    d += `C${ab} ${x} ${ara(x, y, k)}`
  }
  return d
}
/** Kırmızı kalem: içinde durduğu kutunun üstüne, `an` saniyesinde elle çizilir. */
export const Kalem: React.FC<{ tur: keyof typeof YOL; an: number; kalin?: number; tasma?: string; renk?: string; sure?: number }> = ({ tur, an, kalin = 14, tasma = '0', renk = R.kirmizi, sure = 0.38 }) => {
  const g = giris(useSaniye(), an, sure, ARA)
  if (g <= 0) return null
  return (
    <span style={{ position: 'absolute', inset: tasma, display: 'block' }}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" width="100%" height="100%" style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        {YOL[tur].map((n, i, hepsi) => {
          const p = Math.min(1, g * hepsi.length - i)
          return p > 0 ? <path key={i} d={yarim(n, p)} fill="none" stroke={renk} strokeWidth={kalin} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" /> : null
        })}
      </svg>
    </span>
  )
}

/** Çizginin gerçekten kutuyu doldurması için sarmalayıcı. */
const Kutulu: React.FC<{ children: React.ReactNode; ust: React.ReactNode }> = ({ children, ust }) => (
  <span style={{ position: 'relative', display: 'inline-block' }}>{children}{ust}</span>
)

export type Durak = { an: number; yazi: string; nokta?: 'halka' | 'dolu'; noktaRenk?: string }
/** Anlatan başlık: süre ilerledikçe söz değişir. `~72~` kalemle çizilir. */
export const Anlatici: React.FC<{ duraklar: Durak[]; boy: number; renk: string; ust?: number; cizAn?: number }> = ({ duraklar, boy, renk, ust = 250, cizAn = 0.25 }) => {
  const t = useSaniye()
  const i = duraklar.reduce((s, d, k) => (t >= d.an ? k : s), 0)
  const d = duraklar[i]
  const g = d.an <= 0 ? 1 : giris(t, d.an, 0.32, CIK)
  const satirlar = d.yazi.split('\n')
  return (
    <div style={at(84, ust, { fontFamily: BASLIK, fontWeight: 700, fontSize: boy, lineHeight: 1.04, letterSpacing: '-0.024em', color: renk, whiteSpace: 'nowrap', opacity: Math.max(0.3, g), translate: `0px ${(1 - g) * 44}px` })}>
      {satirlar.map((s, k) => (
        <div key={k}>
          {s.split('~').map((p, j) => (j % 2 ? <Kutulu key={j} ust={<Kalem tur="cizgi" an={d.an + cizAn} kalin={boy * 0.13} tasma="2% -14%" renk={renk === '#fff' ? '#FF4D6D' : R.kirmizi} />}>{p}</Kutulu> : <React.Fragment key={j}>{p}</React.Fragment>))}
          {k === satirlar.length - 1 && d.nokta ? <Nokta tur={d.nokta} renk={d.noktaRenk ?? renk} /> : null}
        </div>
      ))}
    </div>
  )
}

/** Halka açık soru, dolu telafi edilmiş soru. */
export const Nokta: React.FC<{ tur: 'halka' | 'dolu'; renk: string }> = ({ tur, renk }) => (
  <span style={{ display: 'inline-block', boxSizing: 'border-box', width: '0.44em', height: '0.44em', borderRadius: '50%', marginLeft: '0.13em', verticalAlign: '-0.01em', ...(tur === 'halka' ? { border: `0.095em solid ${renk}` } : { background: renk }) }} />
)

export const Balon: React.FC<{ harf: string; cap: number; renk: string; dolgu?: string; harfRenk?: string; stil?: React.CSSProperties; children?: React.ReactNode }> = ({ harf, cap, renk, dolgu, harfRenk, stil, children }) => (
  <div style={{ position: 'relative', flex: 'none', width: cap, height: cap, boxSizing: 'border-box', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: METIN, fontWeight: 600, lineHeight: 1, fontSize: cap * 0.43, border: `${cap * 0.05}px solid ${dolgu ?? renk}`, background: dolgu, color: harfRenk ?? renk, ...stil }}>
    {harf}
    {children}
  </div>
)

export const SANIYE = 5
/** Beş saniye, beş yuvarlak: şıklarla aynı hizada durur, her saniye biri boşalır. */
export const GeriSay: React.FC<{ bas: number; ust: number; renk: string; son: string; rakam: string }> = ({ bas, ust, renk, son, rakam }) => {
  const t = useSaniye()
  return (
    <>
      {Array.from({ length: SANIYE }, (_, i) => {
        const r = i >= 3 ? son : renk
        const kalan = 1 - deger(t, [bas + i, bas + i + 1], [0, 1], (x) => x * x)
        const vur = deger(t, [bas + i + 0.94, bas + i + 1.02, bas + i + 1.3], [0, 1, 0])
        return (
          <div key={i} style={at(84 + i * 170, ust, { width: 128, height: 128, boxSizing: 'border-box', borderRadius: '50%', border: `9px solid ${r}`, opacity: 0.35 + 0.65 * Math.min(1, kalan * 3 + vur), scale: String(1 + 0.18 * vur), display: 'flex', alignItems: 'center', justifyContent: 'center' })}>
            <div style={{ position: 'absolute', inset: -2, borderRadius: '50%', background: r, scale: String(kalan) }} />
            <span style={{ position: 'relative', fontFamily: BASLIK, fontWeight: 700, fontSize: 74, lineHeight: 1, letterSpacing: '-0.02em', color: rakam, opacity: Math.min(1, kalan * 2.2), scale: String(0.4 + 0.6 * Math.sqrt(kalan)) }}>{SANIYE - i}</span>
          </div>
        )
      })}
    </>
  )
}

/** Saniye tikleri ve altındaki yatak; yatak kapanışa (`son`) kadar sürer. */
export const SayacSesi: React.FC<{ bas: number; son: number }> = ({ bas, son }) => (
  <>
    <Ses ad="yatak" an={0} sure={son} dongu />
    {Array.from({ length: SANIYE }, (_, i) => <Ses key={i} ad={i >= 3 ? 'son' : i % 2 ? 'tak' : 'tik'} an={bas + i + 0.97} sure={0.2} />)}
  </>
)

export const GOLGE = '0 30px 70px rgba(8,12,40,0.24)'
/** Deneme kâğıdından şerit: hafif eğik, sağdan taşar. */
export const Serit: React.FC<{ ust: number; boy: number; egim?: number; sol?: number; children: React.ReactNode }> = ({ ust, boy, egim = -1.4, sol = 84, children }) => (
  <div style={at(sol, ust, { width: 1180, height: boy, background: '#fff', boxShadow: GOLGE, rotate: `${egim}deg`, transformOrigin: '0% 50%' })}>{children}</div>
)

export const Imza: React.FC<{ renk: string; son: string; ust?: number }> = ({ renk, son, ust = 1462 }) => (
  <div style={at(84, ust, { display: 'flex', alignItems: 'center', gap: 16, fontFamily: BASLIK, fontWeight: 700, fontSize: 48, lineHeight: 1, letterSpacing: '-0.025em', color: renk })}>
    <svg width={48} height={48} viewBox="-1.44 -1.44 2.88 2.88">{LOGO.map(([a, b], i) => <circle key={i} cx={a} cy={b} r={0.4} fill={i === 4 ? son : renk} />)}</svg>
    Telafi
  </div>
)
export const LOGO = [[-1, -1], [0, -1], [1, -1], [0, 0], [0, 1]] as const
export { BASLIK, METIN, SORU, R, YAY }
