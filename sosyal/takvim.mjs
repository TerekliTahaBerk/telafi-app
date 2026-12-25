// Günlük takvimi okunur hâle getirir: takvim.json -> TAKVIM.md. Çalıştırma: node sosyal/takvim.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const yol = (f) => fileURLToPath(new URL(f, import.meta.url))
/** Bütün videolar. `ek: true` olanlar aynı günün ikinci videosu (öğle), saati kendi `saat` alanında. Business Suite'te zamanlanınca `plan` (saat), paylaşılınca `adres` (Instagram), TikTok Studio'da zamanlanınca `tiktokPlan` (saat), orada çıkınca `tiktok` yazılır. */
export const hepsi = JSON.parse(readFileSync(yol('./takvim.json'), 'utf8'))
export const gunler = hepsi.filter((r) => !r.ek)
export const ekler = hepsi.filter((r) => r.ek)
export const GUN = { Pzt: 'Pazartesi', Sal: 'Salı', Çar: 'Çarşamba', Per: 'Perşembe', Cum: 'Cuma', Cmt: 'Cumartesi', Paz: 'Pazar' }
const AY = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık']
export const tarih = (s) => `${Number(s.slice(8))} ${AY[Number(s.slice(5, 7)) - 1]}`
const duz = (s) => s.replaceAll('~', '').replace('\n', ' ')

const KAPANIS = {
  sure: 'Yanlış yaptıysan kaydet, yarın yeniden sorsun: Telafi, App Store’da.',
  hata: 'Yanlış yaptıysan kaydet, yarın yeniden sorsun: Telafi, App Store’da.',
  sozcuk: 'Takıldığın sözcüğü deftere yaz: Telafi, App Store’da.',
  hangisi: 'Yanlışların denemede kalmasın: Telafi, App Store’da.',
  defter: 'App Store’da “telafi yanlış defteri” diye ara. Şimdilik iPhone’da.',
}
const SABIT = {
  sure: 'Kaç dedin? Harfini yaz, takıldığın satırı buradan anlatayım.',
  hata: 'Hangi satır dedin? Hatayı bulan, doğrusunu da yazsın.',
  sozcuk: 'Kaç doğrun var? 5’te 5 yapan, karıştırdığı başka bir sözcüğü yazsın.',
  hangisi: 'Harfini yaz. Listede yoksa F şıkkını sen ekle.',
  defter: 'Aklına takılanı sor. Ücretsizde ayda 20 soru var, kart istemiyor.',
}
export const paylasim = (r) => `${r.metin}\n\n${KAPANIS[r.kalip]}\n\n${r.etiket.join(' ')}`
export const sabit = (r) => SABIT[r.kalip]
export const saat = (r) => r.saat ?? (r.hafta % 2 ? '18.30' : '21.00')
export const baslik = (r) => duz(r.kanca)
export const cevap = (r) =>
  r.kalip === 'sure' ? `${r.dogru}) ${r.siklar['ABCDE'.indexOf(r.dogru)]}. Tuzak ${r.tuzak}: ${r.neden}`
    : r.kalip === 'hata' ? `${r.yer} satırı. ${r.neden} Doğrusu ${r.sonuc}.`
      : r.kalip === 'sozcuk' ? r.ciftler.map((c) => c[c[2] === 'A' ? 0 : 1]).join(', ') : ''
const SOZ = JSON.parse(readFileSync(yol('../video/src/reels/soz.json'), 'utf8'))
const KAPANIS_ADI = { sure: 'yanlis', hata: 'kacirdin', sozcuk: 'takildin', defter: 'siradaki' }
const PAZAR = { Bakmadıysan: 'bakmadiysan', 'Şıkkın E değilse': 'edegilsen', 'Netin düştüyse': 'netin', 'Tatil bitmeden': 'tatil' }
/** Videodaki anlar, saniye: geri sayım biter, cevap gelir, kapanış başlar, video biter. `video/src/reels` içindeki hesabın aynısı. */
export const anlar = (r) => {
  const u = (a) => SOZ[`${r.id}-${a}`]
  let bit, cvp, son
  if (r.kalip === 'sure' || r.kalip === 'hata') {
    bit = 0.2 + u('kanca') + 5
    cvp = bit + (r.kalip === 'sure' ? 0.45 : 0.5) + u('tuzak')
    const n = r.kalip === 'sure' ? r.cozum.length : 0
    son = r.kalip === 'sure' ? cvp + Math.max(u('cevap') + 0.45, 1.25 + n * Math.max(0.55, (u('cevap') - 0.9) / n)) : cvp + Math.max(1.5, u('cevap')) + 0.6
  } else if (r.kalip === 'sozcuk') son = Math.max(1.9, u('kanca') + 0.35) + 1.9 * (r.ciftler.length - 1) + 0.95 * r.ciftler.length + 0.75 + Math.max(2, u('liste'))
  else if (r.kalip === 'hangisi') son = 0.4 + u('kanca') + r.secenekler.reduce((t, _, i) => t + u(`soz${i}`) + u(`cevap${i}`) + 0.32, 0) + 0.6 + Math.max(1.5, u('liste'))
  else son = { cek: 13.2, kitapcik: 12, tekrar: 12.4, icgoru: 11.6 }[r.ekran]
  const k = `son-${r.kalip === 'hangisi' ? PAZAR[r.son] : KAPANIS_ADI[r.kalip]}`
  return { bit, cevap: cvp, son, boy: son + Math.max(1.45, 0.32 + SOZ[`${k}-soru`]) + SOZ[`${k}-telafi`] + 0.88 + SOZ['son-cagri'] }
}
export const sure = (r) => Math.round(anlar(r).boy)

/** Videolardan önceki dört gün: hazır gönderiler, bir de ilk günün reels'i. Gönderi metinleri `metinler.json` içinde. */
export const ACILIS_REELS = { id: 'h1-per', tarih: '2026-12-24', gun: 'Per', adres: 'https://www.instagram.com/reel/DhVPKg4zdKP/', tiktok: 'https://www.tiktok.com/@telafidefteri/video/7723200811051797767' }
/** Tanıtım filmi (`video/src/acilis/`), ilk günün ikinci reels'i. */
export const ACILIS_FILMI = { ad: 'Açılış filmi, 31 saniye', dosya: 'acilis', metin: 'acilis', adres: 'https://www.instagram.com/reel/DhVWtqkTjPn/', tiktok: 'https://www.tiktok.com/@telafidefteri/video/7723201236870237448' }
/** Açılışta kullanılan videonun yerine geçen; onun günü boşalır. */
export const YERINE = { 'h1-per': 'h4-per' }
/** Açılış günlerine öne alınan soru reels'leri. Paylaşılınca `adres`, Business Suite'te zamanlanınca `plan` (saat) yazılır; videonun kendi günü boşalır. */
export const ONE_ALINAN = [
  { tarih: '2026-12-25', id: 'h2-per', adres: 'https://www.instagram.com/reel/DhYGqgqhVx5/', tiktok: 'https://www.tiktok.com/@telafidefteri/video/7723203091822120210' },
  { tarih: '2026-12-26', id: 'h3-per', plan: '18.30', tiktokPlan: '18.30' },
  { tarih: '2026-12-27', id: 'h4-cmt', plan: '18.30', tiktokPlan: '18.30' },
]
const durum = (x) => (x.adres ? ` [Paylaşıldı](${x.adres}).` : x.plan ? ` Business Suite'te ${x.plan} için zamanlandı.` : '') + (x.tiktok ? ` [TikTok](${x.tiktok}).` : x.tiktokPlan ? ` TikTok'ta ${x.tiktokPlan} için zamanlandı.` : '')
export const ACILIS = [
  { tarih: '2026-12-24', gun: 'Per', ad: 'App Store duyurusu', metin: 'appstore', kareler: ['appstore'], adres: 'https://www.instagram.com/p/DhVON8UzkGh/', tiktok: 'https://www.tiktok.com/@telafidefteri/photo/7723200270691306759' },
  { tarih: '2026-12-25', gun: 'Cum', ad: 'Kumaş sorusu', metin: 'soru-1', kareler: ['soru-1', 'soru-2', 'soru-3', 'soru-4'], adres: 'https://www.instagram.com/p/DhXdZgVjb_j/', tiktok: 'https://www.tiktok.com/@telafidefteri/photo/7723201470157344020' },
  { tarih: '2026-12-26', gun: 'Cmt', ad: 'Aynı soru, aynı D', metin: 'ayni-d', kareler: ['ayni-d'], plan: '12.30', tiktokPlan: '12.30' },
  { tarih: '2026-12-27', gun: 'Paz', ad: 'Bunu biliyordum', metin: 'biliyordum', kareler: ['biliyordum'], plan: '12.30', tiktokPlan: '12.30' },
]

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const ikinci = (gun) => ekler.filter((x) => x.tarih === gun).map((x) => `\n${x.saat < '15' ? 'Öğlen' : 'Akşam'}, saat ${saat(x)}, \`${x.id}.mp4\`, ${sure(x)} saniye: ${baslik(x)}.${durum(x)} ${x.soru}\n\nCevap: ${cevap(x)}\n\n\`\`\`text\n${paylasim(x)}\n\`\`\`\n\nSabit yorum: ${sabit(x)}\n`).join('')
  const METIN = JSON.parse(readFileSync(yol('./metinler.json'), 'utf8'))
  let m = '# Dört haftalık takvim\n\n`takvim.json` dosyasından üretilir, elle değiştirme. Her günün metni ve sabitlenecek yorumu kopyalanmaya hazır. Neden böyle: [PLAN.md](PLAN.md).\n'
  m += `\n## Açılış, ${tarih(ACILIS[0].tarih)} – ${tarih(ACILIS.at(-1).tarih)}, Instagram, Facebook ve TikTok\n`
  for (const a of ACILIS) {
    m += `\n### ${tarih(a.tarih)} ${GUN[a.gun]}: ${a.ad}\n\n`
    m += `Görsel ${a.kareler.map((k) => `\`${k}.png\``).join(', ')}${a.kareler.length > 1 ? ', bu sırayla kaydırmalı' : ''}.${durum(a)}\n\n`
    m += '```text\n' + METIN[a.metin] + '\n```\n'
    if (a.tarih === ACILIS_REELS.tarih) {
      const r = gunler.find((x) => x.id === ACILIS_REELS.id)
      m += `\nReels \`${r.id}.mp4\`: ${baslik(r)}.${durum(ACILIS_REELS)}\n\n`
      m += '```text\n' + paylasim(r) + '\n```\n\n' + `Sabit yorum: ${sabit(r)}\n`
      m += `\nReels \`${ACILIS_FILMI.dosya}.mp4\`: ${ACILIS_FILMI.ad}.${durum(ACILIS_FILMI)}\n\n`
      m += '```text\n' + METIN[ACILIS_FILMI.metin] + '\n```\n'
    }
    for (const o of ONE_ALINAN.filter((x) => x.tarih === a.tarih)) {
      const r = gunler.find((x) => x.id === o.id)
      m += `\nReels \`${r.id}.mp4\`, ${sure(r)} saniye, saat 18.30: ${baslik(r)}.${durum(o)} ${r.soru}\n\n`
      m += `Cevap: ${cevap(r)}\n\n`
      m += '```text\n' + paylasim(r) + '\n```\n\n' + `Sabit yorum: ${sabit(r)}\n`
    }
    m += ikinci(a.tarih)
  }
  for (const h of [1, 2, 3, 4]) {
    const g = gunler.filter((r) => r.hafta === h)
    m += `\n## ${h}. hafta, ${tarih(g[0].tarih)} – ${tarih(g[6].tarih)}, saat ${saat(g[0])}\n`
    for (const yer of g) {
      const ogle = ikinci(yer.tarih)
      if (Object.values(YERINE).includes(yer.id) || ONE_ALINAN.some((o) => o.id === yer.id)) {
        m += `\n### ${tarih(yer.tarih)} ${GUN[yer.gun]}: yeni video gerekiyor\n\nBu günün videosu (\`${yer.id}.mp4\`) öne alındı.\n` + ogle
        continue
      }
      const r = YERINE[yer.id] ? gunler.find((x) => x.id === YERINE[yer.id]) : yer
      m += `\n### ${tarih(yer.tarih)} ${GUN[yer.gun]}: ${baslik(r)}\n\n`
      m += `Video \`${r.id}.mp4\`, ${sure(r)} saniye.${durum(yer)}`
      m += (r.soru && r.kalip === 'sure' ? ` ${r.ders}: ${r.soru}` : '') + '\n\n'
      if (cevap(r)) m += `Cevap: ${cevap(r)}\n\n`
      m += '```text\n' + paylasim(r) + '\n```\n\n' + `Sabit yorum: ${sabit(r)}\n` + ogle
    }
  }
  writeFileSync(yol('./TAKVIM.md'), m)
  console.log('TAKVIM.md', ACILIS.length + gunler.length, 'gün,', ekler.length, 'ikinci reels')
}
