// Günlük takvimi okunur hâle getirir: takvim.json -> TAKVIM.md. Çalıştırma: node sosyal/takvim.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const yol = (f) => fileURLToPath(new URL(f, import.meta.url))
export const gunler = JSON.parse(readFileSync(yol('./takvim.json'), 'utf8'))
const GUN = { Pzt: 'Pazartesi', Sal: 'Salı', Çar: 'Çarşamba', Per: 'Perşembe', Cum: 'Cuma', Cmt: 'Cumartesi', Paz: 'Pazar' }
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
export const saat = (r) => (r.hafta % 2 ? '18.30' : '21.00')
export const baslik = (r) => duz(r.kanca)
export const cevap = (r) =>
  r.kalip === 'sure' ? `${r.dogru}) ${r.siklar['ABCDE'.indexOf(r.dogru)]}. Tuzak ${r.tuzak}: ${r.neden}`
    : r.kalip === 'hata' ? `${r.yer} satırı. ${r.neden} Doğrusu ${r.sonuc}.`
      : r.kalip === 'sozcuk' ? r.ciftler.map((c) => c[c[2] === 'A' ? 0 : 1]).join(', ') : ''
/** Videonun süresi, saniye. Sahnelerdeki hesabın aynısı. */
export const sure = (r) => Math.round(r.kalip === 'sure' ? 10.85 + r.sure + r.cozum.length : r.kalip === 'hata' ? 11.6 + r.sure : r.kalip === 'sozcuk' ? 7.6 + 3.8 * r.ciftler.length : r.kalip === 'hangisi' ? 8.9 + 2.1 * r.secenekler.length : { cek: 17.8, kitapcik: 16.6, tekrar: 17, icgoru: 16.2 }[r.ekran])

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  let m = '# Dört haftalık takvim\n\n`takvim.json` dosyasından üretilir, elle değiştirme. Her günün metni ve sabitlenecek yorumu kopyalanmaya hazır. Neden böyle: [PLAN.md](PLAN.md).\n'
  for (const h of [1, 2, 3, 4]) {
    const g = gunler.filter((r) => r.hafta === h)
    m += `\n## ${h}. hafta, ${tarih(g[0].tarih)} – ${tarih(g[6].tarih)}, saat ${saat(g[0])}\n`
    for (const r of g) {
      m += `\n### ${tarih(r.tarih)} ${GUN[r.gun]}: ${baslik(r)}\n\n`
      m += `Video \`${r.id}.mp4\`, ${sure(r)} saniye.`
      m += (r.soru && r.kalip === 'sure' ? ` ${r.ders}: ${r.soru}` : '') + '\n\n'
      if (cevap(r)) m += `Cevap: ${cevap(r)}\n\n`
      m += '```text\n' + paylasim(r) + '\n```\n\n' + `Sabit yorum: ${sabit(r)}\n`
    }
  }
  writeFileSync(yol('./TAKVIM.md'), m)
  console.log('TAKVIM.md', gunler.length, 'gün')
}
