# Sosyal medya tasarımı

Fikir tek cümle: **akış bir deneme, her gönderi bir soru.** Gönderi bir yanlışla açılır, telafisiyle kapanır.

Panolar `kilavuz/`, örnek gönderiler `gonderi/`, altlarına yazılacak metinler `metinler.json` içinde. Paylaşılanlar `TAKVIM.md` içinde bağlantısıyla işaretli; profil resmi ile Facebook kapağı hesaplarda kullanılıyor.

Gün gün bakmak için `node sosyal/gunler.mjs`: her günün görseli, videosu ve metni `sosyal/gunler/2026-12-25 Cuma/` gibi klasörlere ayrılır (yalnızca yerelde). Takvim değişince yeniden çalıştır.

**Günlük plan [PLAN.md](PLAN.md), dört haftanın metinleri [TAKVIM.md](TAKVIM.md).** Soruların kaynağı `takvim.json`; reels videoları ondan çizilir (`video/reels.sh`), cevaplarını `dogrula.py` yeniden hesaplar.

## Dört parça

| Parça | Kural |
| --- | --- |
| Nokta | Başlığın sonunda, bir tane. Halka: soru açık. Dolu: telafi edildi. Kaydırmalıda sağ alttaki noktalar kaçıncı karede olduğunu gösterir. |
| Kırmızı kalem | Yanlışı çizer, doğrusunu yazar. Süs değildir, bir karede en çok iki yerde. Tek istisna açılış filmi: aynı D üç ayda üç kez çizilir, anlatılan şey tekrarın kendisi. |
| Cevap satırı | Beş yuvarlak, toplanınca logonun T'si. İşaretlenen beyaz ya da lacivert, doğrusu sarı. LGS'de dört şık. |
| Deneme kâğıdı | Soru ve işlem hep beyaz kâğıtta. Şerit hafif eğik durur, sağdan taşar. |

## Renk ve yazı

Zemin seriyi söyler: beyaz soru, mavi söz ve duyuru, sarı yöntem, kırmızı kitapçık ve Reels, gül ile açık mavi ara kare, lacivert süre ve hikâye, gece karanlık tema. Renkler uygulamanın paletinden (`kareler.mjs` içinde `R`).

Başlık Bricolage Grotesque, anlatım Figtree, soru ve işlem STIX Two Text. Üçü de uygulamadaki yazılar.

## Beş seri, bir hafta

| | Seri | Gün | Biçim | Örnek |
| --- | --- | --- | --- | --- |
| A | Günün yanlışı | Pazartesi | 3-4 kare kaydırmalı | `soru-1`…`soru-4`, `soru-lgs`…`soru-lgs-3` |
| B | Yöntem | Çarşamba | Kaydırmalı, tek kare | `neden-1`…`neden-5`, `takvim` |
| C | Deneme akşamı | Pazar | Tek kare | `biliyordum`, `ayni-d` |
| D | Defterden | Cuma | Tek kare, Reels | `gece`, `kitapcik`, `appstore`, `reels-kapak` |
| E | Boya, paylaş | Hafta sonu | Hikâye | `hikaye-form`, `hikaye-soru` |

Bu tablo gönderiler için. Reels her gün çıkar, hangi gün hangi kalıp olduğu `PLAN.md` içinde: soru günleri A, Çarşamba B, Pazar C, Cuma D, Cumartesi E.

Profildeki öne çıkanlar da bir cevap satırı: A Başla, B Sorular, C Yöntem, D Defter, E Destek. Akışta aynı zemin yan yana düşmez.

## Ölçüler

- Gönderi 1080 × 1350, kenar boşluğu 84. Profil ızgarası 3:4 kestiği için yanlardan 34'er piksel gider.
- Hikâye ve Reels kapağı 1080 × 1920. Hikâyede yazı 250 ile 1550. piksel arasında, Reels kapağında başlık ortadaki 3:4 bölümde.
- Profil resmi ve öne çıkanlar 1080 × 1080, yuvarlak kesilir.
- Facebook kapağı 1640 × 624 (`facebook-kapak`). Telefon yanları kırptığı için yazı ve cevap satırı ortadaki 1080 pikselde.

Izgara ve güvenli alan ölçüleri sosyal medya araçlarının yazılarından alındı, Meta'nın kendi belgesinden değil. İlk paylaşımda telefonda bir bakmak gerekir.

## Dil

Kısa cümle, sen dili. Önce olan biteni söyler, sonra ne yapacağını. "Optik öyle demiyor." olur, "Başarı tesadüf değildir!" olmaz.

- Kullanıcı sayısı, yorum, net artışı ya da başarı vaadi yazılmaz.
- Sorular bizim; çıkmış soru ve yayınevi sorusu kullanılmaz. Yayından önce bir kişi daha çözer.
- ÖSYM ve MEB adı, logosu ya da "resmî" havası taşımaz.
- Takipçinin gönderdiği form izni alınmadan paylaşılmaz.

## Yeniden çizmek

```bash
node sosyal/ciz.mjs
```

Tek kare için adı yazılır: `node sosyal/ciz.mjs soru-1`. Plan panoları (`plan/`) videolardan alınmış karelerle çizilir; kareleri `python3 sosyal/olc.py` videoları denetlerken `plan/kare/` içine çıkarır. Yeni kare `kareler.mjs` içindeki listeye eklenir. Uygulama ekranları `store/gorsel/ekran/` içinden gelir.
