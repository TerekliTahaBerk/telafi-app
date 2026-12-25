// Gönderileri gün gün klasörlere ayırır: sosyal/gunler/2026-12-25 Cuma/… Çalıştırma: node sosyal/gunler.mjs
// Kopyalar diskte yer tutmaz (APFS). Yalnızca kendi yazdığı dosyaları siler, klasöre sonradan konana dokunmaz.
import { constants, copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, rmdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { ACILIS, ACILIS_FILMI, ACILIS_REELS, GUN, ONE_ALINAN, YERINE, baslik, cevap, ekler, gunler, paylasim, saat, sabit } from './takvim.mjs'

const yol = (f) => fileURLToPath(new URL(f, import.meta.url))
const METIN = JSON.parse(readFileSync(yol('./metinler.json'), 'utf8'))
const KOK = yol('./gunler/')
const LISTE = `${KOK}.liste.json`
/** Çarşambaları videonun yanında Instagram'a giden kaydırmalılar (PLAN.md, "Haftanın ritmi"). */
const CARSAMBA = {
  1: { ad: 'Neden yanlış', kareler: ['neden-1', 'neden-2', 'neden-3', 'neden-4', 'neden-5'], yazi: METIN['neden-1'], plan: '21.00', tiktokPlan: '21.00' },
  2: { ad: 'Yazım sorusu', kareler: ['soru-lgs', 'soru-lgs-2', 'soru-lgs-3'], yazi: METIN['soru-lgs'] },
  3: { ad: 'Tekrar takvimi', kareler: ['takvim'], yazi: METIN.takvim },
  4: { ad: 'Kumaş sorusu, yeniden', kareler: ['soru-1', 'soru-2', 'soru-3', 'soru-4'], yazi: 'Bunu açılışta sormuştuk. Şimdi yapabiliyor musun?' },
}

const HESAP = 'Instagram, Facebook ve TikTok'
const gunu = new Map()
const ekle = (tarih, gun, is) => { const k = `${tarih} ${GUN[gun]}`; gunu.set(k, [...(gunu.get(k) ?? []), is]) }
const gorsel = (a, nerede = HESAP) => ({ ad: a.ad, saat: a.plan, zamanli: a.plan, nerede, adres: a.adres, tiktok: a.tiktok, tiktokPlan: a.tiktokPlan, yazi: a.yazi ?? METIN[a.metin], dosyalar: a.kareler.map((k) => `./gonderi/${k}.png`) })
const reels = (r, x, nerede = HESAP) => ({
  ad: `Reels, ${baslik(r)}`, saat: x.plan, nerede, adres: x.adres, tiktok: x.tiktok, tiktokPlan: x.tiktokPlan, yazi: paylasim(r), yorum: sabit(r),
  bilgi: [r.kalip === 'sure' ? `Soru: ${r.soru}` : '', cevap(r) && `Cevap: ${cevap(r)}`].filter(Boolean).join('\n'), dosyalar: [`../video/out/reels/${r.id}.mp4`],
})
const bul = (id) => gunler.find((r) => r.id === id)
const ikinci = (gun, nerede) => { for (const e of ekler.filter((x) => x.tarih === gun)) ekle(e.tarih, e.gun, { ...reels(e, { plan: saat(e), adres: e.adres, tiktok: e.tiktok, tiktokPlan: e.tiktokPlan }, nerede), zamanli: e.plan }) }

for (const a of ACILIS) {
  ekle(a.tarih, a.gun, gorsel(a))
  if (a.tarih === ACILIS_REELS.tarih) {
    ekle(a.tarih, a.gun, reels(bul(ACILIS_REELS.id), ACILIS_REELS))
    ekle(a.tarih, a.gun, { ad: 'Reels, Açılış filmi', nerede: HESAP, adres: ACILIS_FILMI.adres, tiktok: ACILIS_FILMI.tiktok, yazi: METIN[ACILIS_FILMI.metin], dosyalar: [`../video/out/reels/${ACILIS_FILMI.dosya}.mp4`] })
  }
  for (const o of ONE_ALINAN.filter((x) => x.tarih === a.tarih)) ekle(a.tarih, a.gun, { ...reels(bul(o.id), { plan: '18.30', ...o }), zamanli: o.plan })
  ikinci(a.tarih, HESAP)
}
const bos = [...Object.values(YERINE), ...ONE_ALINAN.map((o) => o.id)]
for (const r of gunler) {
  ikinci(r.tarih, HESAP)
  if (bos.includes(r.id)) { ekle(r.tarih, r.gun, { eksik: true }); continue }
  ekle(r.tarih, r.gun, { ...reels(YERINE[r.id] ? bul(YERINE[r.id]) : r, { plan: saat(r), adres: r.adres, tiktok: r.tiktok, tiktokPlan: r.tiktokPlan }, HESAP), zamanli: r.plan })
  if (r.gun === 'Çar') ekle(r.tarih, r.gun, gorsel(CARSAMBA[r.hafta], CARSAMBA[r.hafta].plan ? 'Instagram, Facebook (TikTok\'ta fotoğraf gönderisi)' : 'Instagram (TikTok\'ta fotoğraf gönderisi)'))
}

if (existsSync(LISTE)) for (const f of JSON.parse(readFileSync(LISTE, 'utf8'))) rmSync(KOK + f, { force: true })
const yazilan = []
for (const [gun, isler] of gunu) {
  mkdirSync(KOK + gun, { recursive: true })
  isler.forEach((is, i) => {
    const koy = (ad) => { yazilan.push(`${gun}/${ad}`); return `${KOK}${gun}/${ad}` }
    if (is.eksik) return writeFileSync(koy('Yeni video gerekiyor.txt'), 'Bu günün videosu öne alındı, yerine yenisi yapılacak.\n')
    const on = `${i + 1} ${is.ad.replaceAll('/', ' bölü ')}${is.saat ? ` (${is.saat})` : ''}`
    is.dosyalar.forEach((d, n) => copyFileSync(yol(d), koy(`${on}${is.dosyalar.length > 1 ? ` - ${n + 1}` : ''}.${d.split('.').at(-1)}`), constants.COPYFILE_FICLONE))
    const tt = is.tiktok ? `\nTikTok: ${is.tiktok}` : is.tiktokPlan ? `\nTikTok: ${is.tiktokPlan} için zamanlandı` : ''
    const durum = is.adres ? `Paylaşıldı: ${is.adres}${tt}` : is.saat ? `Saat ${is.saat}${is.zamanli ? ", Instagram ve Facebook'ta zamanlandı" : ''}${tt}` : 'Saati belli değil'
    writeFileSync(koy(`${on} - metin.txt`), [`${durum}\nNerede: ${is.nerede}`, `ALTINA YAZILACAK METİN\n\n${is.yazi}`, is.yorum && `İLK YORUM\n\n${is.yorum}`, is.bilgi].filter(Boolean).join('\n\n---\n\n') + '\n')
  })
}
writeFileSync(LISTE, JSON.stringify(yazilan))
for (const g of readdirSync(KOK)) if (!g.startsWith('.') && !gunu.has(g)) try { rmdirSync(KOK + g) } catch { /* içinde başkasının dosyası var */ }
console.log('sosyal/gunler', gunu.size, 'gün,', yazilan.length, 'dosya')
