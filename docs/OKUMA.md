# Fotoğraf okuma: doğruluk ve maliyet

**Durum (22 Aralık 2026): ölçüm yapılmadı.** `ANTHROPIC_API_KEY` boş olduğu için modele tek istek gitmedi. Doğruluk hakkında elimizde sayı yok. Aşağıdaki maliyetler tahmindir.

## Ölçümü başlatmak

Anahtarı `.env.local` dosyasına yaz, sonra:

```bash
bash scripts/okuma-olc.sh
```

- 37 soruyu Haiku 5.5 ve Sonnet 5.6 ile okur, açıklama da yazdırır. Soruların hepsini biz yazdık: 22 YKS, 7 LGS, 4 ALES, 4 KPSS. Beşi şekilli, biri tablolu.
- Sorular kâğıt gibi basılıp gölge, eğim, bulanıklık ve kalem işareti eklenerek fotoğrafa çevrilir. Gerçek telefon fotoğrafı değildir; gerçek fotoğrafta sonuç daha düşük çıkabilir.
- Üç de tuzak var: çok bulanık fotoğraf, alışveriş listesi, tek karede üç soru. Modelin bunlara soru uydurmaması gerekir.
- 5 dolara varınca durur. Sonuç `apps/api/tmp/okuma/sonuc.md` dosyasına yazılır.
- Betik sahte modelle baştan sonra denendi (`SAHTE=1 bash scripts/okuma-olc.sh`), gerçek modelle denenmedi.

## Elimize geçen para

App Store Connect'teki fiyat ekranından, 22 Aralık 2026. Vergi ve Apple komisyonu düşülmüş hâli:

| Abonelik | Fiyat | %30 komisyonla | %15 komisyonla |
|---|---|---|---|
| Aylık | 99,99 TL | 55,41 TL | 67,28 TL |
| Yıllık | 599,99 TL | 332,49 TL (ayda 27,71) | 403,74 TL (ayda 33,65) |

%15, abonenin ikinci yılında ya da Small Business Program'a kabul edilince geçerli.

## Soru başına tahmin

Kur 51,35 TL (TCMB, 21 Aralık 2026 alış). Bir soru, bir okuma ve bir açıklama demek. Görsel ortalama 1.645 token (kendi fotoğraflarımızda hesaplandı). YKS konu listesi yaklaşık 9.000 token ve çıktı uzunlukları (okuma 600–2.000, açıklama 800–3.000) varsayım.

| Model | Soru başına | Ayda 500 soru | Aylık abonede başabaş | Yıllık abonede başabaş |
|---|---|---|---|---|
| Haiku 5.5 | 0,05–0,21 TL | 27–104 TL | 267–1.043 soru | 133–521 soru |
| Sonnet 5.6 | 1,02–4,14 TL | 508–2.071 TL | 13–54 soru | 6–27 soru |

Alt sınır, konu listesi önbellekten okunduğunda geçerli. Kullanıcı azken önbellek çoğu zaman boş olur, yani ilk aylarda üst sınıra yakın kalırız. Sunucu, mail, içgörü cümlesi ve başarısız okumalar bu hesapta yok.

## Ne anlama geliyor

- **Sonnet 5.6 bu fiyatla 500 soruda kesin zarar ettirir.** Varsayılan Haiku 5.5 kaldı.
- **Haiku 5.5 ile 500 soruyu dolduran aylık abone sınırda:** ayda 28 TL kâr ile 49 TL zarar arası.
- **500 soruyu her ay dolduran yıllık abone büyük olasılıkla zarar ettirir:** en iyi durumda başabaş, en kötüde ayda 76 TL zarar.
- Kaç kişinin 500'e ulaşacağını bilmiyoruz.

Karar senin: ölçüm sonrası üst sınıra yakın çıkarsak yıllık fiyatı artırmak ya da aylık soru hakkını düşürmek gerekir. Small Business Program'a başvurmak da geliri yaklaşık beşte bir artırır. Koddan yapılabilecek ilk iş YKS konu listesini kısaltmak; doğruluğu etkileyebileceği için ölçmeden dokunmadım.
