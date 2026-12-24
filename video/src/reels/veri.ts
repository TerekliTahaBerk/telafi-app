import takvim from '../../../sosyal/takvim.json'
import { R } from '../tema'

// Günlük reels'lerin verisi `sosyal/takvim.json` içinde. Yeni soru oraya yazılır, sahne kendiliğinden çizer.
type Ortak = { id: string; zemin: keyof typeof ZEMIN; kanca: string; ses: Record<string, string> }
export type SureVeri = Ortak & { kalip: 'sure'; sure: number; soru: string; siklar: string[]; dogru: string; tuzak: string; tuzakSoru: string; neden: string; cozum: string[] }
export type HataVeri = Ortak & { kalip: 'hata'; sure: number; soru: string; satirlar: string[]; yer: string; dogru: string; neden: string; sonuc: string }
export type SozcukVeri = Ortak & { kalip: 'sozcuk'; ciftler: string[][] }
export type HangisiVeri = Ortak & { kalip: 'hangisi'; secenekler: string[][]; son: string }
export type DefterVeri = Ortak & { kalip: 'defter'; ekran: 'cek' | 'kitapcik' | 'tekrar' | 'icgoru' }
export type Veri = SureVeri | HataVeri | SozcukVeri | HangisiVeri | DefterVeri

export type Renkler = { zemin: string; yazi: string; nokta: string; son: string; kapanis: string }
export const ZEMIN = {
  lacivert: { zemin: R.lacivert, yazi: '#fff', nokta: R.sari, son: '#FF8FA3', kapanis: R.mavi },
  kirmizi: { zemin: R.kirmizi, yazi: '#fff', nokta: '#fff', son: R.sari, kapanis: R.mavi },
  sari: { zemin: R.sari, yazi: R.lacivert, nokta: R.lacivert, son: R.kirmizi, kapanis: R.mavi },
  mavi: { zemin: R.mavi, yazi: '#fff', nokta: R.sari, son: '#fff', kapanis: R.lacivert },
  gece: { zemin: R.gece, yazi: '#fff', nokta: R.isik, son: R.kirmizi, kapanis: R.mavi },
  buz: { zemin: '#DDE4FF', yazi: R.lacivert, nokta: R.lacivert, son: R.kirmizi, kapanis: R.mavi },
  gul: { zemin: '#F6D3DA', yazi: R.lacivert, nokta: R.lacivert, son: R.kirmizi, kapanis: R.mavi },
} satisfies Record<string, Renkler>

export const GUNLER = takvim as unknown as Veri[]
